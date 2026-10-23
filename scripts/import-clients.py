#!/usr/bin/env python3
"""Validate and import the private clients workbook without logging row data."""

from __future__ import annotations

import argparse
import json
import os
import re
import sys
import urllib.error
import urllib.request
from pathlib import Path
from xml.etree import ElementTree as ET
from zipfile import ZipFile

MAIN_NS = "http://schemas.openxmlformats.org/spreadsheetml/2006/main"
REL_NS = "http://schemas.openxmlformats.org/officeDocument/2006/relationships"
NS = {"m": MAIN_NS}
HERO_ORGANIZATION_ID = "00000000-0000-4000-8000-000000000001"


def load_local_environment(path: Path = Path(".env.local")) -> None:
    if not path.is_file():
        return
    for raw_line in path.read_text(encoding="utf-8").splitlines():
        line = raw_line.strip()
        if line and not line.startswith("#") and "=" in line:
            name, value = line.split("=", 1)
            os.environ.setdefault(name.strip(), value.strip().strip("'\""))


def column_number(reference: str) -> int:
    result = 0
    for char in re.match(r"[A-Z]+", reference).group():
        result = result * 26 + ord(char) - 64
    return result


def normalized(value: object) -> str | None:
    text = re.sub(r"\s+", " ", str(value or "").strip())
    return None if text.casefold() in {"", "n/a", "na", "-"} else text


def worksheet_rows(path: Path) -> list[tuple[int, dict[int, str]]]:
    with ZipFile(path) as archive:
        shared: list[str] = []
        if "xl/sharedStrings.xml" in archive.namelist():
            root = ET.fromstring(archive.read("xl/sharedStrings.xml"))
            shared = [
                "".join(node.text or "" for node in item.iterfind(".//m:t", NS))
                for item in root.findall("m:si", NS)
            ]
        workbook = ET.fromstring(archive.read("xl/workbook.xml"))
        sheet = workbook.find("m:sheets/m:sheet", NS)
        if sheet is None:
            raise ValueError("The workbook has no worksheets")
        rels = ET.fromstring(archive.read("xl/_rels/workbook.xml.rels"))
        targets = {item.attrib["Id"]: item.attrib["Target"] for item in rels}
        target = targets[sheet.attrib[f"{{{REL_NS}}}id"]].lstrip("/")
        target = target if target.startswith("xl/") else f"xl/{target}"
        root = ET.fromstring(archive.read(target))
        rows: list[tuple[int, dict[int, str]]] = []
        for row in root.findall(".//m:sheetData/m:row", NS):
            number = int(row.attrib["r"])
            if number < 4:
                continue
            values: dict[int, str] = {}
            for cell in row.findall("m:c", NS):
                value_node = cell.find("m:v", NS)
                value = "" if value_node is None else value_node.text or ""
                if cell.attrib.get("t") == "s":
                    value = shared[int(value)]
                values[column_number(cell.attrib["r"])] = value.strip()
            rows.append((number, values))
        return rows


def payload(row_number: int, row: dict[int, str]) -> dict[str, object]:
    name = normalized(row.get(3))
    if name is None:
        raise ValueError(f"Row {row_number} is missing client name")
    return {
        "organization_id": HERO_ORGANIZATION_ID,
        "source_row": row_number,
        "classification_one": normalized(row.get(1)),
        "classification_two": normalized(row.get(2)),
        "name": name,
        "identification": normalized(row.get(4)),
        "address": normalized(row.get(5)),
        "phones": normalized(row.get(6)),
        "city": normalized(row.get(7)),
        "status": "active",
    }


def upsert(url: str, secret: str, rows: list[dict[str, object]]) -> None:
    endpoint = url.rstrip("/") + "/rest/v1/clients?on_conflict=organization_id,name,identification"
    request = urllib.request.Request(
        endpoint,
        data=json.dumps(rows).encode(),
        method="POST",
        headers={
            "apikey": secret,
            "Authorization": f"Bearer {secret}",
            "Content-Type": "application/json",
            "Prefer": "resolution=merge-duplicates,return=minimal",
        },
    )
    try:
        with urllib.request.urlopen(request, timeout=30) as response:
            if response.status not in (200, 201, 204):
                raise RuntimeError(f"Supabase returned HTTP {response.status}")
    except urllib.error.HTTPError as error:
        if error.code == 404:
            raise RuntimeError(
                "Supabase no encuentra la tabla clients; aplica primero "
                "supabase/migrations/202610020003_clients.sql"
            ) from error
        raise RuntimeError(f"Supabase rejected the client import with HTTP {error.code}") from error


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--dry-run", action="store_true")
    parser.add_argument("--workbook")
    arguments = parser.parse_args()
    load_local_environment()
    workbook = arguments.workbook or os.environ.get("CLIENTS_WORKBOOK_PATH")
    url = os.environ.get("NEXT_PUBLIC_SUPABASE_URL")
    secret = os.environ.get("SUPABASE_SECRET_KEY")
    if not workbook or (not arguments.dry_run and (not url or not secret)):
        print("Missing CLIENTS_WORKBOOK_PATH, NEXT_PUBLIC_SUPABASE_URL, or SUPABASE_SECRET_KEY", file=sys.stderr)
        return 2
    path = Path(workbook).expanduser().resolve()
    if not path.is_file():
        print("The configured clients workbook does not exist", file=sys.stderr)
        return 2
    rows = [payload(number, values) for number, values in worksheet_rows(path)]
    keys = {(str(row["name"]).casefold(), str(row["identification"]).casefold()) for row in rows}
    if len(keys) != len(rows):
        raise ValueError("Client name and identification pairs must be unique inside the workbook")
    if arguments.dry_run:
        print(f"Validated {len(rows)} client records for Agencia Hero")
        print(f"Records without identification: {sum(row['identification'] is None for row in rows)}")
        print("Dry run completed; no remote data was changed")
        return 0
    upsert(url or "", secret or "", rows)
    print(f"Imported {len(rows)} client records without logging client data")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
