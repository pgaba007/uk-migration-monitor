"""Run the site's updater, verify official sources, and write a health report."""
from datetime import datetime, timezone
from pathlib import Path
from urllib.request import Request, urlopen
import json
import subprocess
import sys

ROOT = Path(__file__).resolve().parent
SOURCES = {
    "ONS long-term migration": "https://www.ons.gov.uk/peoplepopulationandcommunity/populationandmigration/internationalmigration/bulletins/longterminternationalmigrationprovisional/latest",
    "Home Office monthly migration releases": "https://www.gov.uk/government/collections/monthly-statistical-releases-on-migration",
    "Home Office immigration statistics": "https://www.gov.uk/government/collections/immigration-statistics-quarterly-release",
    "HMRC non-UK national statistics": "https://www.gov.uk/government/collections/income-tax-nics-tax-credits-and-child-benefit-statistics-for-non-uk-nationals",
    "DWP Universal Credit statistics": "https://www.gov.uk/government/collections/universal-credit-statistics",
    "HM Treasury public spending statistics": "https://www.gov.uk/government/collections/national-statistics-release",
}
UA = {"User-Agent": "UK-Migration-Monitor/1.0 (data-health checker)"}

def reachable(url):
    request = Request(url, headers=UA, method="HEAD")
    with urlopen(request, timeout=30) as response:
        return 200 <= response.status < 400

def main():
    checks = []
    updater = subprocess.run([sys.executable, str(ROOT / "update_data.py")], cwd=ROOT, capture_output=True, text=True)
    checks.append({"name": "Monthly visa updater", "ok": updater.returncode == 0, "detail": (updater.stdout or updater.stderr).strip()})
    for name, url in SOURCES.items():
        try:
            checks.append({"name": name, "ok": reachable(url), "detail": url})
        except Exception as exc:
            checks.append({"name": name, "ok": False, "detail": f"{url} ({exc})"})
    for name in ("index.html", "styles.css", "app.js", "data.js", "fiscal.js", "nationality-data.js"):
        checks.append({"name": f"Required file: {name}", "ok": (ROOT / name).exists(), "detail": name})
    checked = datetime.now(timezone.utc).isoformat()
    healthy = all(item["ok"] for item in checks)
    payload = {"checkedAt": checked, "healthy": healthy, "checks": checks}
    (ROOT / "data-health.json").write_text(json.dumps(payload, indent=2), encoding="utf-8")
    lines = ["# UK Migration Monitor update report", "", f"Checked: {checked}", f"Overall: {'PASS' if healthy else 'REVIEW NEEDED'}", ""]
    lines += [f"- {'PASS' if item['ok'] else 'FAIL'}: {item['name']} — {item['detail']}" for item in checks]
    (ROOT / "LAST_UPDATE_REPORT.md").write_text("\n".join(lines) + "\n", encoding="utf-8")
    print(lines[3])
    return 0 if healthy else 1

if __name__ == "__main__":
    raise SystemExit(main())
