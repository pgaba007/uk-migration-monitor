"""Refresh the bundled directory of current MPs and their public office emails."""
from concurrent.futures import ThreadPoolExecutor
from datetime import date
import json
from pathlib import Path
from tempfile import NamedTemporaryFile
from urllib.parse import urlencode
from urllib.request import Request, urlopen

API = "https://members-api.parliament.uk/api/Members"
TARGET = Path(__file__).resolve().with_name("mp-data.js")
PAGE_SIZE = 20


def read_json(path):
    request = Request(API + path, headers={"User-Agent": "UK-Migration-Monitor/1.0"})
    with urlopen(request, timeout=20) as response:
        return json.load(response)


def member_page(skip):
    query = urlencode({"House": 1, "IsCurrentMember": "true", "take": PAGE_SIZE, "skip": skip})
    return read_json("/Search?" + query)


def directory_row(member):
    contacts = read_json(f"/{member['id']}/Contact")["value"]
    emails = {item["type"]: item["email"] for item in contacts if item.get("email")}
    office_email = emails.get("Constituency office") or emails.get("Parliamentary office") or ""
    return (
        member["latestHouseMembership"]["membershipFrom"],
        member["nameDisplayAs"],
        member["id"],
        office_email,
    )


def main():
    first = member_page(0)
    total = first["totalResults"]
    with ThreadPoolExecutor(max_workers=12) as pool:
        pages = [first, *pool.map(member_page, range(PAGE_SIZE, total, PAGE_SIZE))]
        members = [item["value"] for page in pages for item in page["items"]]
        if not 0 < total <= 650 or len({member["id"] for member in members}) != total or len(members) != total:
            raise RuntimeError("Parliament member list was incomplete or changed during download.")
        rows = sorted(pool.map(directory_row, members), key=lambda row: row[0].casefold())

    if len({row[0] for row in rows}) != total:
        raise RuntimeError("Parliament returned duplicate constituencies.")
    if TARGET.exists():
        previous = json.loads(TARGET.read_text(encoding="utf-8").removeprefix("window.MP_DIRECTORY = ").strip().removesuffix(";"))
        if previous["members"] == [list(row) for row in rows]:
            print("No changes to the MP directory.")
            return

    data = {"checked": date.today().isoformat(), "members": rows}
    output = "window.MP_DIRECTORY = " + json.dumps(data, ensure_ascii=False, separators=(",", ":")).replace("<", "\\u003c") + ";\n"
    with NamedTemporaryFile(dir=TARGET.parent, mode="w", encoding="utf-8", delete=False) as temporary:
        temporary.write(output)
    Path(temporary.name).replace(TARGET)
    print(f"Saved {total} constituencies, with {sum(bool(row[3]) for row in rows)} public office emails.")


if __name__ == "__main__":
    main()
