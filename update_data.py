"""Refresh the monthly Home Office visa application series in data.js.

Uses only the Python standard library. Run from this directory:
    python update_data.py
"""
from datetime import date
from html import unescape
from pathlib import Path
from urllib.request import Request, urlopen
from zipfile import ZipFile
import io, json, re, xml.etree.ElementTree as ET

ROOT = Path(__file__).resolve().parent
COLLECTION = "https://www.gov.uk/government/collections/monthly-statistical-releases-on-migration"
UA = {"User-Agent": "UK-Migration-Monitor/1.0 (official-statistics updater)"}

def get(url):
    with urlopen(Request(url, headers=UA), timeout=45) as response:
        return response.read()

def latest_ods_url():
    collection = get(COLLECTION).decode("utf-8", "replace")
    releases = re.findall(r'href="([^"]*monthly-entry-clearance-visa-applications[^"#]*)"', collection)
    if not releases:
        raise RuntimeError("Could not find a monthly release on GOV.UK")
    page_url = unescape(releases[0])
    if page_url.startswith("/"):
        page_url = "https://www.gov.uk" + page_url
    page = get(page_url).decode("utf-8", "replace")
    assets = re.findall(r'href="(https://assets\.publishing\.service\.gov\.uk/[^"]+\.ods)"', page)
    if not assets:
        raise RuntimeError("Could not find the official ODS table")
    return unescape(assets[0])

def parse_ods(raw):
    table_ns = "urn:oasis:names:tc:opendocument:xmlns:table:1.0"
    text_ns = "urn:oasis:names:tc:opendocument:xmlns:text:1.0"
    office_ns = "urn:oasis:names:tc:opendocument:xmlns:office:1.0"
    with ZipFile(io.BytesIO(raw)) as archive:
        root = ET.fromstring(archive.read("content.xml"))
    table = next(t for t in root.findall(f".//{{{table_ns}}}table") if t.attrib.get(f"{{{table_ns}}}name") == "Monthly_Vis_01")
    out = []
    months = {"January":"Jan","February":"Feb","March":"Mar","April":"Apr","May":"May","June":"Jun","July":"Jul","August":"Aug","September":"Sep","October":"Oct","November":"Nov","December":"Dec"}
    for row in table.findall(f"{{{table_ns}}}table-row"):
        values = []
        for cell in row.findall(f"{{{table_ns}}}table-cell"):
            value = " ".join("".join(p.itertext()) for p in cell.findall(f".//{{{text_ns}}}p")).strip() or cell.attrib.get(f"{{{office_ns}}}value", "")
            repeat = min(int(cell.attrib.get(f"{{{table_ns}}}number-columns-repeated", "1")), 15)
            values.extend([value] * repeat)
        if len(values) > 10 and values[0].isdigit() and int(values[0]) >= 2024:
            out.append([int(values[0]), months[values[1]], *[int(v.replace(",", "")) for v in values[2:11]]])
    return out

def main():
    url = latest_ods_url()
    rows = parse_ods(get(url))
    target = ROOT / "data.js"
    text = target.read_text(encoding="utf-8")
    replacement = "monthly: " + json.dumps(rows, separators=(",", ":")) + ",\n  system2026:"
    text, count = re.subn(r"monthly:\s*\[.*?\],\s*\n\s*system2026:", replacement, text, flags=re.S)
    if count != 1:
        raise RuntimeError("Could not safely locate the monthly dataset in data.js")
    text = re.sub(r'updated:\s*"[^"]+"', f'updated: "{date.today().isoformat()}"', text, count=1)
    target.write_text(text, encoding="utf-8")
    print(f"Updated {len(rows)} months from {url}")

if __name__ == "__main__":
    main()
