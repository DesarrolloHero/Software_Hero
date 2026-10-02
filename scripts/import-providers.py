#!/usr/bin/env python3
"""Validate and import the private providers workbook without logging row data."""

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
        if not line or line.startswith("#") or "=" not in line:
            continue
        name, value = line.split("=", 1)
        os.environ.setdefault(name.strip(), value.strip().strip("'\""))


def column_number(reference: str) -> int:
    result = 0
    match = re.match(r"[A-Z]+", reference)
    if match is None:
        raise ValueError("Invalid cell reference")
    for char in match.group(0):
        result = result * 26 + ord(char) - 64
    return result


def normalized(value: object) -> str | None:
    text = re.sub(r"\s+", " ", str(value or "").strip())
    return None if text.lower() in {"", "n/a", "na", "-"} else text


def worksheet_rows(path: Path) -> list[tuple[int, dict[int, str]]]:
    with ZipFile(path) as archive:
        shared: list[str] = []
        if "xl/sharedStrings.xml" in archive.namelist():
            root = ET.fromstring(archive.read("xl/sharedStrings.xml"))
            shared = ["".join(node.text or "" for node in item.iterfind(".//m:t", NS)) for item in root.findall("m:si", NS)]
        workbook = ET.fromstring(archive.read("xl/workbook.xml"))
        sheet = workbook.find("m:sheets/m:sheet", NS)
        if sheet is None:
            raise ValueError("The workbook has no worksheets")
        rels = ET.fromstring(archive.read("xl/_rels/workbook.xml.rels"))
        targets = {item.attrib["Id"]: item.attrib["Target"] for item in rels}
        target = ("xl/" + targets[sheet.attrib[f"{{{REL_NS}}}id"]].lstrip("/")).replace("xl/worksheets/../", "xl/")
        root = ET.fromstring(archive.read(target))
        rows: list[tuple[int, dict[int, str]]] = []
        for row in root.findall(".//m:sheetData/m:row", NS):
            values: dict[int, str] = {}
            for cell in row.findall("m:c", NS):
                value_node = cell.find("m:v", NS)
                if cell.attrib.get("t") == "s" and value_node is not None:
                    value = shared[int(value_node.text or "0")]
                elif cell.attrib.get("t") == "inlineStr":
                    value = "".join(node.text or "" for node in cell.iterfind(".//m:t", NS))
                else:
                    value = value_node.text if value_node is not None and value_node.text else ""
                values[column_number(cell.attrib["r"])] = value.strip()
            if int(row.attrib["r"]) > 1 and normalized(values.get(1)):
                rows.append((int(row.attrib["r"]), values))
        return rows


def formal(value: object) -> bool | None:
    text = (normalized(value) or "").casefold()
    if text in {"si", "sí", "yes"}:
        return True
    if text in {"no"}:
        return False
    return None


def payload(row_number: int, row: dict[int, str]) -> dict[str, object]:
    name = normalized(row.get(1))
    service = normalized(row.get(4))
    if name is None or service is None:
        raise ValueError(f"Row {row_number} is missing name or service")
    return {
        "organization_id": HERO_ORGANIZATION_ID,
        "source_row": row_number,
        "name": name,
        "contact": normalized(row.get(2)),
        "is_formal": formal(row.get(3)),
        "service": service,
        "account_manager": normalized(row.get(5)),
        "notes": normalized(row.get(6)),
        "status": "active",
    }


def upsert(url: str, secret: str, rows: list[dict[str, object]]) -> None:
    endpoint = url.rstrip("/") + "/rest/v1/providers?on_conflict=organization_id,name"
    request = urllib.request.Request(endpoint, data=json.dumps(rows).encode(), method="POST", headers={
        "apikey": secret, "Authorization": f"Bearer {secret}", "Content-Type": "application/json",
        "Prefer": "resolution=merge-duplicates,return=minimal",
    })
    try:
        with urllib.request.urlopen(request, timeout=30) as response:
            if response.status not in (200, 201, 204):
                raise RuntimeError(f"Supabase returned HTTP {response.status}")
    except urllib.error.HTTPError as error:
        raise RuntimeError(f"Supabase rejected the provider import with HTTP {error.code}") from error


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--dry-run", action="store_true")
    parser.add_argument("--workbook")
    arguments = parser.parse_args()
    load_local_environment()
    workbook = arguments.workbook or os.environ.get("PROVIDERS_WORKBOOK_PATH")
    url = os.environ.get("NEXT_PUBLIC_SUPABASE_URL")
    secret = os.environ.get("SUPABASE_SECRET_KEY")
    if not workbook or (not arguments.dry_run and (not url or not secret)):
        print("Missing PROVIDERS_WORKBOOK_PATH, NEXT_PUBLIC_SUPABASE_URL, or SUPABASE_SECRET_KEY", file=sys.stderr)
        return 2
    path = Path(workbook).expanduser().resolve()
    if not path.is_file():
        print("The configured providers workbook does not exist", file=sys.stderr)
        return 2
    rows = [payload(number, values) for number, values in worksheet_rows(path)]
    if len({str(row["name"]).casefold() for row in rows}) != len(rows):
        raise ValueError("Provider names must be unique inside the source workbook")
    if arguments.dry_run:
        print(f"Validated {len(rows)} provider records for Agencia Hero")
        print(f"Records without contact: {sum(row['contact'] is None for row in rows)}")
        print("Dry run completed; no remote data was changed")
        return 0
    upsert(url or "", secret or "", rows)
    print(f"Imported {len(rows)} provider records without logging provider data")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
