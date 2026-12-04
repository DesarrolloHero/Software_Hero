"""Compara el Excel histórico, sin alterar, con una exportación de solo lectura de cotizaciones.

Uso: python3 compare-quotes.py <excel.xlsx> <export.csv> <carpeta_salida>
No escribe en ninguna base de datos. Requiere openpyxl (pip install openpyxl).
Las salidas contienen datos de clientes: guárdalas fuera del repositorio.
"""

import csv
import collections
import datetime as dt
import re
import sys
import unicodedata
from pathlib import Path

import openpyxl

CODE = re.compile(r"^\s*(\d+)\s*-+\s*(\d{2})\s*$")
NULLS = {"", "null", "none"}


def clean(value):
    if value is None:
        return None
    text = re.sub(r"\s+", " ", str(value).replace("\xa0", " ")).strip()
    return None if text.lower() in NULLS else text


def fold(text):
    return unicodedata.normalize("NFKD", text or "").encode("ascii", "ignore").decode().lower().strip()


def number(value):
    if value is None or value == "":
        return None
    if isinstance(value, (int, float)):
        return float(value)
    text = str(value).replace("$", "").replace(" ", "")
    if text.lower() in NULLS:
        return None
    if "," in text and "." in text:
        text = text.replace(",", "") if text.rfind(".") > text.rfind(",") else text.replace(".", "").replace(",", ".")
    elif "," in text:
        text = text.replace(",", "") if len(text.split(",")[-1]) == 3 else text.replace(",", ".")
    try:
        return float(text)
    except ValueError:
        return None


def read_excel(path):
    ws = openpyxl.load_workbook(path, data_only=True).worksheets[0]
    rows = {}
    for row in ws.iter_rows(min_row=2):
        values = [c.value for c in row[:18]]
        if all(v in (None, "") for v in values):
            continue
        if fold(clean(values[1]) or "") == "descripcion":
            continue
        match = CODE.match(str(values[14] or ""))
        rows[row[0].row] = {
            "codigo": f"{int(match.group(1)):03d}-{match.group(2)}" if match else None,
            "codigo_excel": values[14],
            "cliente": clean(values[15]),
            "ejecutivo": clean(values[16]),
            "fecha": values[17],
            "descripcion": clean(values[1]),
            "dias": number(values[2]),
            "cantidad": number(values[3]),
            "valor_unitario": number(values[4]),
            "valor_total_archivo": number(values[5]),
            "costo_unitario": number(values[7]),
            "costo_total_archivo": number(values[10]),
            "proveedor": clean(values[13]),
        }
    return rows


def main():
    excel_path, export_path, out = Path(sys.argv[1]), Path(sys.argv[2]), Path(sys.argv[3])
    out.mkdir(parents=True, exist_ok=True)
    excel = read_excel(excel_path)

    with export_path.open(encoding="utf-8-sig", newline="") as handle:
        db_rows = [{k: clean(v) for k, v in row.items()} for row in csv.DictReader(handle)]
    db_by_line = {int(float(r["line_source_row"])): r for r in db_rows if r.get("line_source_row")}
    db_quotes = {r["code"] for r in db_rows}

    diffs, missing, extra = [], [], []
    counts = collections.Counter()

    def compare(row, field, excel_value, db_value, tol=0.01):
        if isinstance(excel_value, float) or (db_value is not None and number(db_value) is not None and not isinstance(excel_value, str)):
            a, b = number(excel_value) or 0.0, number(db_value) or 0.0
            if abs(a - b) <= tol:
                return
        elif fold(str(excel_value or "")) == fold(str(db_value or "")):
            return
        counts[field] += 1
        diffs.append({"fila_excel": row, "codigo": excel[row]["codigo"], "campo": field, "excel": excel_value, "base": db_value})

    for row, e in excel.items():
        if e["codigo"] is None:
            missing.append({"fila_excel": row, "codigo_excel": e["codigo_excel"], "motivo": "código ilegible"})
            continue
        d = db_by_line.get(row)
        if d is None:
            missing.append({"fila_excel": row, "codigo": e["codigo"], "motivo": "no está en la base"})
            continue
        if d["code"] != e["codigo"]:
            compare(row, "codigo", e["codigo"], d["code"])
        compare(row, "cliente", e["cliente"], d["client_name"])
        compare(row, "ejecutivo", e["ejecutivo"], d["executive_name"])
        if isinstance(e["fecha"], dt.datetime):
            compare(row, "fecha_ejecucion", e["fecha"].date().isoformat(), d["execution_date"])
        compare(row, "descripcion", e["descripcion"] or "Sin descripción (importación)", d["description"])
        compare(row, "dias", e["dias"] if e["dias"] is not None else 1.0, d["days"])
        compare(row, "cantidad", e["cantidad"] if e["cantidad"] is not None else 1.0, d["quantity"])
        compare(row, "valor_unitario", e["valor_unitario"] or 0.0, d["unit_value"])
        compare(row, "costo_unitario", round(e["costo_unitario"] or 0.0, 2), d["unit_cost"])
        compare(row, "valor_total", e["valor_total_archivo"], d["value_total"])
        compare(row, "costo_total", e["costo_total_archivo"], d["cost_total"])
        compare(row, "proveedor", e["proveedor"], d["supplier_name"])

    for row, d in db_by_line.items():
        if row not in excel:
            extra.append({"fila_excel": row, "codigo": d["code"], "motivo": "en base y no en el Excel"})

    def write(name, items, columns):
        with (out / name).open("w", newline="", encoding="utf-8") as handle:
            writer = csv.DictWriter(handle, fieldnames=columns, extrasaction="ignore")
            writer.writeheader()
            writer.writerows(items)

    write("diferencias.csv", diffs, ["fila_excel", "codigo", "campo", "excel", "base"])
    write("faltantes.csv", missing, ["fila_excel", "codigo", "codigo_excel", "motivo"])
    write("sobrantes.csv", extra, ["fila_excel", "codigo", "motivo"])

    print(f"Filas de datos en Excel: {len(excel)}")
    print(f"Líneas en la exportación: {len(db_rows)}; cotizaciones distintas: {len(db_quotes)}")
    print(f"Filas del Excel no encontradas en base: {len(missing)}")
    print(f"Líneas en base sin fila en el Excel: {len(extra)}")
    print("Diferencias por campo:", dict(counts))
    print(f"Total de diferencias: {len(diffs)}. Detalle en {out}")


if __name__ == "__main__":
    main()
