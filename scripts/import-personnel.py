#!/usr/bin/env python3
"""Import the private personnel workbook without writing PII to the repository."""

from __future__ import annotations

import argparse
import json
import os
import re
import sys
import urllib.error
import urllib.parse
import urllib.request
from datetime import datetime, timedelta
from decimal import Decimal, InvalidOperation
from pathlib import Path
from xml.etree import ElementTree as ET
from zipfile import ZipFile

MAIN_NS = "http://schemas.openxmlformats.org/spreadsheetml/2006/main"
REL_NS = "http://schemas.openxmlformats.org/officeDocument/2006/relationships"
NS = {"m": MAIN_NS}
ORGANIZATIONS = {
    "HERO": "00000000-0000-4000-8000-000000000001",
    "NIMBO": "00000000-0000-4000-8000-000000000010",
}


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
    for char in re.match(r"[A-Z]+", reference).group(0):
        result = result * 26 + ord(char) - 64
    return result


def normalized(value: object) -> str | None:
    text = re.sub(r"\s+", " ", str(value or "").strip())
    return None if text.lower() in {"", "n/a", "na", "-"} else text


def excel_date(value: object) -> str | None:
    text = normalized(value)
    if text is None:
        return None
    try:
        return (datetime(1899, 12, 30) + timedelta(days=float(text))).date().isoformat()
    except ValueError:
        # The source workbook contains one incomplete day/month value. Keep it
        # null instead of inventing a year for sensitive personnel data.
        if re.fullmatch(r"\d{1,2}/\d{1,2}/", text):
            return None
        for pattern in ("%Y-%m-%d", "%d/%m/%Y", "%d-%m-%Y"):
            try:
                return datetime.strptime(text, pattern).date().isoformat()
            except ValueError:
                pass
    raise ValueError("The workbook contains an unsupported date format")


def money(value: object) -> str:
    text = normalized(value)
    if text is None:
        return "0.00"
    try:
        return str(Decimal(re.sub(r"[^0-9.-]", "", text)).quantize(Decimal("0.01")))
    except InvalidOperation as error:
        raise ValueError("The workbook contains an invalid monetary value") from error


def workbook_rows(path: Path) -> dict[str, list[tuple[int, dict[int, str]]]]:
    with ZipFile(path) as archive:
        strings_root = ET.fromstring(archive.read("xl/sharedStrings.xml"))
        shared = [
            "".join(node.text or "" for node in item.iterfind(".//m:t", NS))
            for item in strings_root.findall("m:si", NS)
        ]
        workbook = ET.fromstring(archive.read("xl/workbook.xml"))
        rels = ET.fromstring(archive.read("xl/_rels/workbook.xml.rels"))
        targets = {item.attrib["Id"]: item.attrib["Target"] for item in rels}
        result: dict[str, list[tuple[int, dict[int, str]]]] = {}
        for sheet in workbook.find("m:sheets", NS):
            name = sheet.attrib["name"]
            if name not in ORGANIZATIONS:
                continue
            relation_id = sheet.attrib[f"{{{REL_NS}}}id"]
            target = ("xl/" + targets[relation_id].lstrip("/")).replace(
                "xl/worksheets/../", "xl/"
            )
            root = ET.fromstring(archive.read(target))
            rows: list[tuple[int, dict[int, str]]] = []
            for row in root.findall(".//m:sheetData/m:row", NS):
                values: dict[int, str] = {}
                for cell in row.findall("m:c", NS):
                    value_node = cell.find("m:v", NS)
                    value = ""
                    if cell.attrib.get("t") == "s" and value_node is not None:
                        value = shared[int(value_node.text)]
                    elif cell.attrib.get("t") == "inlineStr":
                        value = "".join(
                            node.text or "" for node in cell.iterfind(".//m:t", NS)
                        )
                    elif value_node is not None:
                        value = value_node.text or ""
                    values[column_number(cell.attrib["r"])] = value.strip()
                if re.fullmatch(r"\d+(\.0+)?", values.get(1, "")):
                    rows.append((int(row.attrib["r"]), values))
            result[name] = rows
        return result


def employee_payload(sheet: str, row_number: int, row: dict[int, str]) -> dict[str, object]:
    required_text = {
        "employee_number": normalized(row.get(1)),
        "full_name": normalized(row.get(2)),
        "document_number": normalized(row.get(3)),
        "job_title": normalized(row.get(6)),
        "contract_type": normalized(row.get(10)),
        "home_address": normalized(row.get(14)),
        "phone": normalized(row.get(15)),
        "work_email": normalized(row.get(16)),
        "health_provider": normalized(row.get(17)),
        "occupational_risk_provider": normalized(row.get(18)),
        "compensation_fund": normalized(row.get(19)),
        "pension_fund": normalized(row.get(20)),
        "severance_fund": normalized(row.get(21)),
    }
    if any(value is None for value in required_text.values()):
        raise ValueError(f"{sheet} row {row_number} is missing a required field")
    return {
        "organization_id": ORGANIZATIONS[sheet],
        "source_row": row_number,
        **required_text,
        "blood_type": normalized(row.get(4)),
        "clothing_size": normalized(row.get(5)),
        "base_salary": money(row.get(7)),
        "transport_allowance": money(row.get(8)),
        "total_compensation": money(row.get(9)),
        "hire_date": excel_date(row.get(11)),
        "birth_date": excel_date(row.get(12)),
        "termination_date": excel_date(row.get(22)),
        "employment_status": "active",
    }


def upsert(url: str, secret: str, rows: list[dict[str, object]]) -> None:
    endpoint = url.rstrip("/") + "/rest/v1/personnel_employees?on_conflict=organization_id,document_number"
    request = urllib.request.Request(
        endpoint,
        data=json.dumps(rows).encode("utf-8"),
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
        # Do not print the response body: it may contain imported values.
        raise RuntimeError(f"Supabase rejected the import with HTTP {error.code}") from error


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--dry-run", action="store_true")
    arguments = parser.parse_args()
    load_local_environment()
    workbook = os.environ.get("PERSONNEL_WORKBOOK_PATH")
    url = os.environ.get("NEXT_PUBLIC_SUPABASE_URL")
    secret = os.environ.get("SUPABASE_SECRET_KEY")
    if not workbook or (not arguments.dry_run and (not url or not secret)):
        print(
            "Missing PERSONNEL_WORKBOOK_PATH, NEXT_PUBLIC_SUPABASE_URL, or SUPABASE_SECRET_KEY",
            file=sys.stderr,
        )
        return 2
    path = Path(workbook).expanduser().resolve()
    if not path.is_file():
        print("The configured personnel workbook does not exist", file=sys.stderr)
        return 2
    parsed = workbook_rows(path)
    payloads = {
        sheet: [employee_payload(sheet, number, row) for number, row in rows]
        for sheet, rows in parsed.items()
    }
    incomplete_birth_dates = sum(
        row["birth_date"] is None for rows in payloads.values() for row in rows
    )
    if arguments.dry_run:
        for sheet in ("HERO", "NIMBO"):
            print(f"{sheet}: validated {len(payloads.get(sheet, []))} personnel records")
        print(f"Incomplete birth dates kept null: {incomplete_birth_dates}")
        print("Dry run completed; no remote data was changed")
        return 0
    for sheet in ("HERO", "NIMBO"):
        rows = payloads.get(sheet, [])
        if not rows:
            raise ValueError(f"No personnel rows found for {sheet}")
        upsert(url, secret, rows)
        print(f"{sheet}: imported {len(rows)} personnel records")
    print("Personnel import completed without logging personal data")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
