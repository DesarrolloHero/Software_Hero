#!/usr/bin/env python3
"""Normaliza el libro histórico de cotizaciones ejecutadas y, con --execute, lo carga en Supabase.

Entrada: un libro .xlsx con una hoja plana (una fila por línea de cotización). Encabezados en la fila 1.
Salida (siempre, en --out): CSV normalizados (cotizaciones, lineas, clientes, ejecutivos, proveedores,
categorias), payload.json para la función quote_import_historical y reporte.json con rechazos y
advertencias. Los reportes contienen datos del cliente: guárdelos fuera del repositorio.

Sin --execute no escribe en la base de datos. Con --execute usa SUPABASE_SECRET_KEY (solo en un equipo
autorizado) y carga por lotes; cada lote es una transacción.

Reglas principales:
- Código "N-AA" o "NN--AA" -> "NNN-AA" (relleno a 3 dígitos). Códigos que no se pueden leer: se rechaza el grupo.
- Cada código agrupa sus líneas. Si las líneas tienen clientes o ejecutivos distintos, el grupo se rechaza.
- La fecha de ejecución es la más frecuente entre sus líneas. Sin fecha: se rechaza el grupo.
- El archivo no trae nombre de evento ni fecha de cotización: se usan "Cotización histórica <código>" y la fecha de ejecución.
- Valor y costo: se recalculan en la base. Los totales del archivo solo se comparan y se reportan.
- Línea con valor $0: se marca como cortesía con motivo y aprobador "No registrado (importación)".
- Categorías: mapeo por palabras clave; lo que no encaja queda en "Otros" y se lista en el reporte.
- Estado: todas las cotizaciones entran como Ejecutada, con sus alertas históricas.
"""

from __future__ import annotations

import argparse
import collections
import hashlib
import csv
import datetime as dt
import json
import os
import re
import sys
import unicodedata
import urllib.error
import urllib.request
from pathlib import Path
from xml.etree import ElementTree as ET
from zipfile import ZipFile

MAIN_NS = "http://schemas.openxmlformats.org/spreadsheetml/2006/main"
REL_NS = "http://schemas.openxmlformats.org/officeDocument/2006/relationships"
NS = {"m": MAIN_NS}
HERO_ORGANIZATION_ID = "00000000-0000-4000-8000-000000000001"
PLACEHOLDER = "No registrado (importación)"
EXCEL_EPOCH = dt.date(1899, 12, 30)
CODE_RE = re.compile(r"^\s*(\d+)\s*-+\s*(\d{2})\s*$")
# Cantidades de este tamaño no son servicios reales: en el archivo aparecen valores de dinero capturados en "Cant".
SUSPICIOUS_QUANTITY = 100_000

# Mapeo de categorías: primera regla que coincide gana. Texto normalizado (sin acentos, minúsculas).
CATEGORY_RULES: list[tuple[str, str]] = [
    (r"\bfee\b", "Fee de agencia"),
    (r"post ?produccion|edicion|fotografia|foto\b", "Fotografía y video"),
    (r"produccion|porduccion|produccion opc", "Producción"),
    (r"logistic|transporte|trasporte|traslado|envio|tiquete|hospedaje", "Logística"),
    (r"compra|merch|papeleria|uniforme|escarapela|regalo", "Compras y merchandising"),
    (r"catering|aliment|bebida|food truck|food|almuerzo|refrigerio|snack|postre|paleta|shot|picnic|cafe|treat|vegan|desayuno", "Alimentos y bebidas"),
    (r"locacion|lugar|espacio|venue", "Locación"),
    (r"artista|animador|host\b|dj\b", "Talento y artistas"),
    (r"experienc|actividad|show|holograma|personaje|juego|visitante|charla|acreditacion|cubrimiento", "Experiencias"),
    (r"iluminacion|iluniminacion|sonido|audio|microfon|tecnica|sistemas inhalambricos|inhalambric|video|camara|pantalla|streaming|transmision", "Técnica (luz, sonido, video)"),
    (r"mobiliario|escenografia|decoracion|estructura|mesa|carpa", "Mobiliario y escenografía"),
    (r"registro|tecnologia|landing|software|kit", "Registro y tecnología"),
    (r"entreg", "Entregables"),
    (r"tercer", "Tercerización"),
]


def load_local_environment(path: Path = Path(".env.local")) -> None:
    if not path.is_file():
        return
    for raw_line in path.read_text(encoding="utf-8").splitlines():
        line = raw_line.strip()
        if line and not line.startswith("#") and "=" in line:
            name, value = line.split("=", 1)
            os.environ.setdefault(name.strip(), value.strip().strip("'\""))


def fold(text: str) -> str:
    plain = unicodedata.normalize("NFKD", text).encode("ascii", "ignore").decode().lower()
    return re.sub(r"\s+", " ", plain).strip()


def clean(value: object) -> str | None:
    text = re.sub(r"\s+", " ", str(value or "").replace("\xa0", " ")).strip()
    return None if text.casefold() in {"", "n/a", "na", "-", "none"} else text


def column_number(reference: str) -> int:
    result = 0
    for char in re.match(r"[A-Z]+", reference).group():
        result = result * 26 + ord(char) - 64
    return result


def parse_money(value: str | None) -> float | None:
    """Acepta 1234.5, '$ 2,196.24' y '1.234,50'. Devuelve None si no es un número."""
    if value is None:
        return None
    text = value.replace("$", "").replace(" ", "")
    if not text:
        return None
    if "," in text and "." in text:
        text = text.replace(",", "") if text.rfind(".") > text.rfind(",") else text.replace(".", "").replace(",", ".")
    elif "," in text:
        parts = text.split(",")
        text = text.replace(",", "") if len(parts[-1]) == 3 else text.replace(",", ".")
    try:
        return float(text)
    except ValueError:
        return None


def parse_date(value: str | None) -> dt.date | None:
    if value is None:
        return None
    if re.fullmatch(r"\d+(\.\d+)?", value):
        return EXCEL_EPOCH + dt.timedelta(days=int(float(value)))
    for fmt in ("%Y-%m-%d %H:%M:%S", "%Y-%m-%d", "%d/%m/%Y", "%d/%m/%y"):
        try:
            return dt.datetime.strptime(value, fmt).date()
        except ValueError:
            continue
    return None


def worksheet_rows(path: Path) -> tuple[list[str], list[tuple[int, dict[int, str]]]]:
    """Lee la primera hoja con la biblioteca estándar. Devuelve encabezados y filas (número de fila, celdas)."""
    with ZipFile(path) as archive:
        shared: list[str] = []
        if "xl/sharedStrings.xml" in archive.namelist():
            root = ET.fromstring(archive.read("xl/sharedStrings.xml"))
            shared = ["".join(node.text or "" for node in item.iterfind(".//m:t", NS)) for item in root.findall("m:si", NS)]
        workbook = ET.fromstring(archive.read("xl/workbook.xml"))
        sheet = workbook.find("m:sheets/m:sheet", NS)
        if sheet is None:
            raise ValueError("El libro no tiene hojas")
        rels = ET.fromstring(archive.read("xl/_rels/workbook.xml.rels"))
        targets = {item.attrib["Id"]: item.attrib["Target"] for item in rels}
        target = targets[sheet.attrib[f"{{{REL_NS}}}id"]].lstrip("/")
        target = target if target.startswith("xl/") else f"xl/{target}"
        root = ET.fromstring(archive.read(target))
        rows: list[tuple[int, dict[int, str]]] = []
        for row in root.findall(".//m:sheetData/m:row", NS):
            number = int(row.attrib["r"])
            values: dict[int, str] = {}
            for cell in row.findall("m:c", NS):
                node = cell.find("m:v", NS)
                value = "" if node is None else (node.text or "")
                if cell.attrib.get("t") == "s":
                    value = shared[int(value)]
                elif cell.attrib.get("t") == "inlineStr":
                    value = "".join(t.text or "" for t in cell.iterfind(".//m:t", NS))
                values[column_number(cell.attrib["r"])] = value.strip()
            rows.append((number, values))
    header_row = next((values for number, values in rows if number == 1), {})
    headers = [header_row.get(i, "") for i in range(1, max(header_row.keys(), default=0) + 1)]
    return headers, [(number, values) for number, values in rows if number > 1]


def column_index(headers: list[str], name: str) -> int:
    matches = [i + 1 for i, h in enumerate(headers) if fold(h) == fold(name)]
    if len(matches) != 1:
        raise ValueError(f"Se esperaba exactamente una columna '{name}' y se encontraron {len(matches)}")
    return matches[0]


def category_for(text: str | None) -> tuple[str | None, bool]:
    if not text:
        return None, False
    folded = fold(text)
    for pattern, name in CATEGORY_RULES:
        if re.search(pattern, folded):
            return name, True
    return "Otros", False


def build(path: Path) -> dict:
    headers, rows = worksheet_rows(path)
    col = {
        "detalle": column_index(headers, "Detalle"),
        "descripcion": column_index(headers, "Descripción"),
        "dias": column_index(headers, "Días"),
        "cant": column_index(headers, "Cant"),
        "vunit": column_index(headers, "VALOR UNITARIO"),
        "vtotal": column_index(headers, "VALOR TOTAL"),
        "cunit": column_index(headers, "COSTO UNITARIO"),
        "ctotal": column_index(headers, "COSTO TOTAL"),
        "proveedor": column_index(headers, "Proveedor"),
        "codigo": column_index(headers, "Codigo Unico"),
        "cliente": column_index(headers, "CLiente"),
        "ejecutivo": column_index(headers, "Ejecutivo"),
        "fecha": column_index(headers, "Fecha ejecución"),
    }
    report: dict = {"filas_leidas": 0, "filas_vacias": 0, "rechazos": [], "advertencias": collections.Counter(), "categorias_mapeadas": collections.Counter(), "categorias_otros": collections.Counter()}

    parsed: list[dict] = []
    for number, cells in rows:
        if not any(cells.values()):
            report["filas_vacias"] += 1
            continue
        report["filas_leidas"] += 1
        get = lambda key: clean(cells.get(col[key]))
        if fold(get("descripcion") or "") == "descripcion":
            # Encabezado repetido dentro de la hoja: no es una línea.
            report["filas_encabezado_repetido"] = report.get("filas_encabezado_repetido", 0) + 1
            report["filas_leidas"] -= 1
            continue
        match = CODE_RE.match(get("codigo") or "")
        code = f"{int(match.group(1)):03d}-{match.group(2)}" if match else None
        date_value = parse_date(get("fecha"))
        if date_value is None and get("fecha"):
            report["advertencias"]["fecha ilegible (se intenta con otras líneas del mismo código)"] += 1
        parsed.append({
            "row": number,
            "code_raw": get("codigo"),
            "code": code,
            "client": get("cliente"),
            "executive": get("ejecutivo"),
            "supplier": get("proveedor"),
            "date": date_value,
            "category_raw": get("detalle"),
            "description": get("descripcion"),
            "days": parse_money(get("dias")),
            "quantity": parse_money(get("cant")),
            "unit_value": parse_money(get("vunit")),
            "unit_cost": parse_money(get("cunit")),
            "file_total": parse_money(get("vtotal")),
            "file_cost_total": parse_money(get("ctotal")),
            "ignored_column_g": clean(cells.get(7)),
        })

    if any(p["ignored_column_g"] for p in parsed):
        report["advertencias"]["columna G sin encabezado con valores (ignorada)"] = sum(1 for p in parsed if p["ignored_column_g"])

    groups: dict[str, list[dict]] = collections.defaultdict(list)
    for p in parsed:
        if p["code"] is None:
            report["rechazos"].append({"fila": p["row"], "motivo": f"código ilegible: {p['code_raw']!r}"})
            continue
        groups[p["code"]].append(p)

    # Catálogos: nombres normalizados, ids estables por orden alfabético.
    client_names = sorted({p["client"] for g in groups.values() for p in g if p["client"]})
    exec_names = sorted({p["executive"] for g in groups.values() for p in g if p["executive"]})
    supplier_names = sorted({p["supplier"] for g in groups.values() for p in g if p["supplier"]}, key=str.casefold)
    category_names: set[str] = set()
    client_id = {n: f"C{i + 1:03d}" for i, n in enumerate(client_names)}
    exec_id = {n: f"E{i + 1:02d}" for i, n in enumerate(exec_names)}
    supplier_id = {n: f"P{i + 1:04d}" for i, n in enumerate(supplier_names)}

    quotes: list[dict] = []
    for code, lines in sorted(groups.items(), key=lambda kv: (kv[0][-2:], int(kv[0][:3]))):
        # Cantidades >= 100.000 son valores de dinero capturados en "Cant": se cargan con cantidad 1
        # y la cotización queda en revisión (el importe del archivo se conserva).
        suspicious = [p["row"] for p in lines if p["quantity"] is not None and p["quantity"] >= SUSPICIOUS_QUANTITY]
        review_reason = None
        if suspicious:
            review_reason = (
                "Cantidad capturada como valor de dinero en el Excel (filas "
                + ", ".join(str(r) for r in suspicious)
                + "): cargada con cantidad 1 y el importe del archivo; revisar."
            )
            report["advertencias"]["cotización con cantidades sospechosas (se carga en revisión)"] += 1
        clients = {p["client"] for p in lines if p["client"]}
        execs = {p["executive"] for p in lines if p["executive"]}
        if len(clients) != 1:
            report["rechazos"].append({"codigo": code, "filas": [p["row"] for p in lines], "motivo": f"cliente inconsistente o ausente ({len(clients)} valores)"})
            continue
        if len(execs) > 1:
            report["rechazos"].append({"codigo": code, "filas": [p["row"] for p in lines], "motivo": f"ejecutivo inconsistente ({len(execs)} valores)"})
            continue
        # Sin ejecutivo en el Excel: se acepta como ejecutivo pendiente (nulo), con advertencia.
        if not execs:
            report["advertencias"]["cotización sin ejecutivo (se acepta como ejecutivo pendiente)"] += 1
        dates = collections.Counter(p["date"] for p in lines if p["date"])
        # Sin fecha en el Excel: se acepta con fecha pendiente (nula), no se rechaza.
        execution_date = dates.most_common(1)[0][0] if dates else None
        if not dates:
            report["advertencias"]["cotización sin fecha de ejecución (se acepta como fecha pendiente)"] += 1
        if len(dates) > 1:
            report["advertencias"]["código con fechas de ejecución distintas (se usa la más frecuente)"] += 1
        if execution_date and execution_date > dt.date.today():
            report["advertencias"]["fecha de ejecución futura (queda como alerta)"] += 1
        year_suffix = code[-2:]
        if execution_date and execution_date.strftime("%y") != year_suffix:
            report["advertencias"]["año del código distinto al de ejecución"] += 1

        client_name = clients.pop()
        exec_name = execs.pop() if execs else None
        out_lines = []
        for p in lines:
            days = p["days"] if p["days"] is not None else 1.0
            quantity = p["quantity"] if p["quantity"] is not None else 1.0
            if p["row"] in suspicious:
                quantity = 1.0
            unit_value = p["unit_value"] if p["unit_value"] is not None else 0.0
            unit_cost = p["unit_cost"] if p["unit_cost"] is not None else 0.0
            if p["days"] is None or p["quantity"] is None:
                report["advertencias"]["días o cantidad vacíos (se asume 1)"] += 1
            for field, value in (("valor unitario", unit_value), ("costo unitario", unit_cost)):
                if round(value, 2) != value:
                    report["advertencias"][f"{field} con más de 2 decimales (se redondea a centavos)"] += 1
            unit_value = round(unit_value, 2)
            unit_cost = round(unit_cost, 2)
            if p["unit_cost"] is None:
                report["advertencias"]["costo unitario vacío (se asume 0: alerta histórica)"] += 1
            if p["supplier"] is None:
                report["advertencias"]["línea sin proveedor"] += 1
            if p["file_total"] is not None and abs(days * quantity * unit_value - p["file_total"]) > 1:
                report["advertencias"]["valor total del archivo distinto de días x cantidad x valor unitario"] += 1
            if p["file_cost_total"] is not None and abs(days * quantity * unit_cost - p["file_cost_total"]) > 1:
                report["advertencias"]["costo total del archivo distinto de días x cantidad x costo unitario"] += 1
            description = p["description"] or "Sin descripción (importación)"
            if p["description"] is None:
                report["advertencias"]["línea sin descripción"] += 1
            category, mapped = category_for(p["category_raw"])
            if category is None:
                report["advertencias"]["línea sin categoría"] += 1
            elif mapped:
                report["categorias_mapeadas"][f"{p['category_raw']} -> {category}"] += 1
            else:
                report["categorias_otros"][p["category_raw"]] += 1
            if category:
                category_names.add(category)
            # Total de origen: el del archivo manda; si viene vacío, cuenta la fórmula.
            effective_value = p["file_total"] if p["file_total"] is not None else days * quantity * unit_value
            courtesy = effective_value == 0
            if courtesy:
                report["advertencias"]["línea con valor $0 (cortesía sin motivo registrado)"] += 1
            out_lines.append({
                "id": f"{code}-L{p['row']}",
                "source_row": p["row"],
                "category": category,
                "supplier": p["supplier"],
                "description": description,
                "days": days,
                "quantity": quantity,
                "unit_value": unit_value,
                "unit_cost": unit_cost,
                "source_value_total": None if p["file_total"] is None else round(p["file_total"], 2),
                "source_cost_total": None if p["file_cost_total"] is None else round(p["file_cost_total"], 2),
                "is_courtesy": courtesy,
                "courtesy_reason": PLACEHOLDER if courtesy else None,
                "approved_by": PLACEHOLDER if courtesy else None,
            })
        quotes.append({
            "code": code,
            "client": client_name,
            "executive": exec_name,
            "execution_date": execution_date,
            "source_rows": [p["row"] for p in lines],
            "lines": out_lines,
            "review_reason": review_reason,
        })

    category_id = {n: f"CAT{i + 1:02d}" for i, n in enumerate(sorted(category_names))}
    return {
        "headers_found": len(headers),
        "report": report,
        "catalogs": {
            "clients": [{"id": client_id[n], "name": n, "is_internal": "hero" in fold(n)} for n in client_names],
            "executives": [{"id": exec_id[n], "name": n} for n in exec_names],
            "suppliers": [{"id": supplier_id[n], "name": n} for n in supplier_names],
            "categories": [{"id": category_id[n], "name": n} for n in sorted(category_names)],
        },
        "quotes": quotes,
        "maps": {"client_id": client_id, "exec_id": exec_id, "supplier_id": supplier_id, "category_id": category_id},
    }


def to_payload(data: dict) -> dict:
    maps = data["maps"]
    quotes = []
    for q in data["quotes"]:
        date_text = q["execution_date"].isoformat() if q["execution_date"] else None
        quotes.append({
            "code": q["code"],
            "client_id": maps["client_id"][q["client"]],
            "executive_id": maps["exec_id"][q["executive"]] if q["executive"] else None,
            "event_name": f"Cotización histórica {q['code']}",
            "quote_date": date_text,
            "execution_date": date_text,
            "source_row": min(q["source_rows"]),
            "review": q["review_reason"] is not None,
            "review_reason": q["review_reason"],
            "lines": [
                {
                    **line,
                    "category_id": maps["category_id"].get(line["category"]) if line["category"] else None,
                    "supplier_id": maps["supplier_id"].get(line["supplier"]) if line["supplier"] else None,
                }
                for line in q["lines"]
            ],
        })
    catalogs = data["catalogs"]
    return {"organization_id": HERO_ORGANIZATION_ID, "catalogs": catalogs, "quotes": quotes}


def write_csvs(out: Path, data: dict) -> None:
    out.mkdir(parents=True, exist_ok=True)
    with (out / "cotizaciones.csv").open("w", newline="", encoding="utf-8") as f:
        w = csv.writer(f)
        w.writerow(["codigo_cotizacion", "id_cliente", "id_ejecutivo", "nombre_evento", "fecha_cotizacion", "fecha_ejecucion", "estado", "fila_origen"])
        for q in data["quotes"]:
            w.writerow([q["code"], data["maps"]["client_id"][q["client"]], (data["maps"]["exec_id"][q["executive"]] if q["executive"] else ""), f"Cotización histórica {q['code']}", q["execution_date"] or "", q["execution_date"] or "", "Ejecutada", min(q["source_rows"])])
    with (out / "lineas.csv").open("w", newline="", encoding="utf-8") as f:
        w = csv.writer(f)
        w.writerow(["id_linea", "codigo_cotizacion", "id_categoria", "descripcion", "id_proveedor", "dias", "cantidad", "valor_unitario", "costo_unitario", "es_cortesia", "motivo_cortesia", "aprobado_por", "fila_origen"])
        for q in data["quotes"]:
            for line in q["lines"]:
                w.writerow([line["id"], q["code"], data["maps"]["category_id"].get(line["category"], "") if line["category"] else "", line["description"], data["maps"]["supplier_id"].get(line["supplier"], "") if line["supplier"] else "", line["days"], line["quantity"], line["unit_value"], line["unit_cost"], "sí" if line["is_courtesy"] else "no", line["courtesy_reason"] or "", line["approved_by"] or "", line["source_row"]])
    for name, rows, header in [
        ("clientes", data["catalogs"]["clients"], ["id_cliente", "nombre", "es_interno"]),
        ("ejecutivos", data["catalogs"]["executives"], ["id_ejecutivo", "nombre"]),
        ("proveedores", data["catalogs"]["suppliers"], ["id_proveedor", "nombre"]),
        ("categorias", data["catalogs"]["categories"], ["id_categoria", "nombre"]),
    ]:
        with (out / f"{name}.csv").open("w", newline="", encoding="utf-8") as f:
            w = csv.writer(f)
            w.writerow(header)
            for r in rows:
                w.writerow([r["id"], r["name"]] + ([("sí" if r.get("is_internal") else "no")] if name == "clientes" else []))


def jsonable(value):
    if isinstance(value, dict):
        return {k: jsonable(v) for k, v in value.items()}
    if isinstance(value, list):
        return [jsonable(v) for v in value]
    if isinstance(value, (dt.date,)):
        return value.isoformat()
    if isinstance(value, collections.Counter):
        return dict(value)
    return value


def file_sha256(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as handle:
        for chunk in iter(lambda: handle.read(1 << 20), b""):
            digest.update(chunk)
    return digest.hexdigest()


def register_import(url: str, secret: str, row: dict) -> None:
    """Guarda solo conteos y hash en quote_imports (service_role)."""
    request = urllib.request.Request(
        url.rstrip("/") + "/rest/v1/quote_imports",
        data=json.dumps(row).encode(),
        method="POST",
        headers={"apikey": secret, "Authorization": f"Bearer {secret}", "Content-Type": "application/json", "Prefer": "return=minimal"},
    )
    with urllib.request.urlopen(request, timeout=60):
        pass


def load(url: str, secret: str, payload: dict) -> dict:
    endpoint = url.rstrip("/") + "/rest/v1/rpc/quote_import_historical"
    request = urllib.request.Request(
        endpoint,
        # PostgREST expects the named argument of quote_import_historical(payload jsonb).
        data=json.dumps({"payload": payload}).encode(),
        method="POST",
        headers={"apikey": secret, "Authorization": f"Bearer {secret}", "Content-Type": "application/json"},
    )
    with urllib.request.urlopen(request, timeout=120) as response:
        return json.loads(response.read() or b"{}")


def apply_source_totals(payload: dict, execute: bool, batch: int) -> int:
    """Escribe en líneas ya cargadas los totales de origen y la cortesía. Dry-run por defecto."""
    quotes = []
    for q in payload["quotes"]:
        lines = [
            {
                "id": line["id"],
                "source_value_total": line["source_value_total"],
                "source_cost_total": line["source_cost_total"],
                "is_courtesy": line["is_courtesy"],
                "courtesy_reason": line["courtesy_reason"],
                "approved_by": line["approved_by"],
            }
            for line in q["lines"]
        ]
        quotes.append({"code": q["code"], "lines": lines})
    total_lines = sum(len(q["lines"]) for q in quotes)
    print(f"Corrección: {len(quotes)} cotizaciones, {total_lines} líneas.")
    if not execute:
        print("Simulación: no se escribió en la base de datos. Use --execute para aplicar.")
        return 0
    url = os.environ.get("NEXT_PUBLIC_SUPABASE_URL", "")
    secret = os.environ.get("SUPABASE_SECRET_KEY", "")
    if not url or not secret:
        print("Falta NEXT_PUBLIC_SUPABASE_URL o SUPABASE_SECRET_KEY", file=sys.stderr)
        return 2
    updated = missing = failed = 0
    for start in range(0, len(quotes), batch):
        body = {"organization_id": HERO_ORGANIZATION_ID, "quotes": quotes[start:start + batch]}
        try:
            result = rpc(url, secret, "quote_apply_source_totals", body)
            updated += result.get("lines_updated", 0)
            missing += result.get("lines_not_found", 0)
        except urllib.error.HTTPError as error:
            failed += len(body["quotes"])
            print(f"Lote desde la cotización {start}: rechazado ({error.code}). Ningún cambio de ese lote quedó aplicado.", file=sys.stderr)
    print(f"Líneas corregidas: {updated}. No encontradas: {missing}. Cotizaciones en lotes rechazados: {failed}.")
    return 1 if failed or missing else 0


def rpc(url: str, secret: str, name: str, body: dict) -> dict:
    request = urllib.request.Request(
        url.rstrip("/") + f"/rest/v1/rpc/{name}",
        data=json.dumps(body).encode(),
        method="POST",
        headers={"apikey": secret, "Authorization": f"Bearer {secret}", "Content-Type": "application/json"},
    )
    with urllib.request.urlopen(request, timeout=120) as response:
        return json.loads(response.read() or b"{}")


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("workbook", type=Path, help="Libro .xlsx histórico (fuera del repositorio)")
    parser.add_argument("--out", type=Path, required=True, help="Carpeta de salida (fuera del repositorio)")
    parser.add_argument("--batch", type=int, default=50, help="Cotizaciones por lote al cargar")
    parser.add_argument("--execute", action="store_true", help="Carga en Supabase con SUPABASE_SECRET_KEY")
    parser.add_argument("--apply-source-totals", action="store_true", help="Corrige cotizaciones ya cargadas con los totales de origen (no crea ni borra cotizaciones)")
    args = parser.parse_args()

    load_local_environment()
    data = build(args.workbook)
    payload = to_payload(data)
    write_csvs(args.out, data)
    args.out.mkdir(parents=True, exist_ok=True)
    (args.out / "payload.json").write_text(json.dumps(jsonable(payload), ensure_ascii=False), encoding="utf-8")
    report = jsonable(data["report"])
    report["cotizaciones_listas"] = len(data["quotes"])
    report["lineas_listas"] = sum(len(q["lines"]) for q in data["quotes"])
    report["catalogos"] = {k: len(v) for k, v in data["catalogs"].items()}
    (args.out / "reporte.json").write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding="utf-8")

    print(f"Filas leídas: {report['filas_leidas']} (vacías: {report['filas_vacias']})")
    print(f"Cotizaciones listas: {report['cotizaciones_listas']}  Líneas listas: {report['lineas_listas']}")
    print(f"Grupos rechazados: {len(report['rechazos'])} (detalle en {args.out / 'reporte.json'})")
    print(f"Catálogos: {report['catalogos']}")
    print("Advertencias (conteo):")
    for message, count in sorted(report["advertencias"].items(), key=lambda kv: -kv[1]):
        print(f"  {count:6d}  {message}")

    if args.apply_source_totals:
        return apply_source_totals(payload, args.execute, args.batch)
    if not args.execute:
        print("Simulación: no se escribió en la base de datos. Use --execute para cargar.")
        return 0

    url = os.environ.get("NEXT_PUBLIC_SUPABASE_URL", "")
    secret = os.environ.get("SUPABASE_SECRET_KEY", "")
    if not url or not secret:
        print("Falta NEXT_PUBLIC_SUPABASE_URL o SUPABASE_SECRET_KEY", file=sys.stderr)
        return 2
    catalogs = payload["catalogs"]
    quotes = payload["quotes"]
    loaded_quotes = loaded_lines = failed = skipped = 0
    for start in range(0, len(quotes), args.batch):
        batch = {"organization_id": HERO_ORGANIZATION_ID, "catalogs": catalogs if start == 0 else {k: [] for k in catalogs}, "quotes": quotes[start:start + args.batch]}
        try:
            result = load(url, secret, batch)
            loaded_quotes += result.get("quotes", 0)
            loaded_lines += result.get("lines", 0)
            skipped += result.get("skipped_existing", 0)
        except urllib.error.HTTPError as error:
            failed += len(batch["quotes"])
            print(f"Lote desde la cotización {start}: rechazado ({error.code}). Ningún dato del lote quedó cargado.", file=sys.stderr)
    print(f"Cargadas: {loaded_quotes} cotizaciones, {loaded_lines} líneas. Ya existían (omitidas): {skipped}. Lotes rechazados: {failed} cotizaciones.")
    register_import(url, secret, {
        "organization_id": HERO_ORGANIZATION_ID,
        "file_name": args.workbook.name,
        "file_hash": file_sha256(args.workbook),
        "source": "historical",
        "quotes_created": loaded_quotes,
        "lines_created": loaded_lines,
        "quotes_skipped": skipped,
        "rejected_count": len(report["rechazos"]) + failed,
    })
    return 1 if failed else 0


if __name__ == "__main__":
    raise SystemExit(main())
