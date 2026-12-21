import os
import re
import time
from datetime import datetime
from zoneinfo import ZoneInfo
from bs4 import BeautifulSoup
import requests

SUPABASE_URL = os.environ["SUPABASE_URL"].rstrip("/")
SUPABASE_KEY = os.environ["SUPABASE_SERVICE_ROLE_KEY"]
SERVER_NO = int(os.environ.get("SERVER_NO", "7"))
BASE_URL = "https://tales.nexon.com/Community/Ranking/EtaRank"
KST = ZoneInfo("Asia/Seoul")

HEADERS = {
    "User-Agent": (
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
        "AppleWebKit/537.36 (KHTML, like Gecko) "
        "Chrome/131.0.0.0 Safari/537.36"
    ),
    "Referer": "https://tales.nexon.com/Community/Ranking/EtaRank",
}


def parse_int(text: str) -> int:
    digits = re.sub(r"[^\d-]", "", text or "")
    return int(digits) if digits else 0


def fetch_page(sc: int, cc: int | None, page: int, pagesize: int = 50) -> list[dict]:
    params = {"sc": sc, "pagesize": pagesize, "page": page}
    if cc is not None:
        params["cc"] = cc

    resp = requests.get(BASE_URL, params=params, headers=HEADERS, timeout=20)
    resp.raise_for_status()

    soup = BeautifulSoup(resp.text, "html.parser")
    rows = []

    for tr in soup.select("table tbody tr"):
        cols = [td.get_text(" ", strip=True) for td in tr.find_all("td")]
        if len(cols) < 4:
            continue

        rank_val = parse_int(cols[0])
        char_full = cols[1].strip()
        parts = char_full.split(" ", 1)
        char_class = parts[0]
        user_id = parts[1] if len(parts) > 1 else char_full

        rows.append({
            "rank": rank_val,
            "character_class": char_class,
            "user_id": user_id,
            "character_code": cc,
            "level": parse_int(cols[2]),
            "essence": parse_int(cols[3]),
        })
    return rows


def post_rows(table: str, rows: list[dict], on_conflict: str | None = None) -> None:
    if not rows:
        return
    url = f"{SUPABASE_URL}/rest/v1/{table}"
    prefer = "return=minimal"
    if on_conflict:
        url += f"?on_conflict={on_conflict}"
        prefer = "resolution=merge-duplicates,return=minimal"

    headers = {
        "apikey": SUPABASE_KEY,
        "Authorization": f"Bearer {SUPABASE_KEY}",
        "Content-Type": "application/json",
        "Prefer": prefer,
    }
    resp = requests.post(url, headers=headers, json=rows, timeout=30)
    resp.raise_for_status()


def main() -> None:
    now_kst = datetime.now(KST)
    snap_date = now_kst.date().isoformat()
    char_codes: list[int | None] = [None, 0, 3, 11]
    pagesize = 50
    total_rows = 0
    page_counter = 0

    for cc in char_codes:
        page = 1
        while True:
            page_rows = fetch_page(sc=SERVER_NO, cc=cc, page=page, pagesize=pagesize)
            if not page_rows:
                break

            page_counter += 1
            is_last = len(page_rows) < pagesize
            staging_row = [{
                "snap_date": snap_date,
                "server": SERVER_NO,
                "page": page_counter,
                "rows": page_rows,
                "last": is_last,
                "fetched_at": datetime.now(KST).isoformat(),
            }]
            post_rows(
                "eta_staging",
                staging_row,
                on_conflict="snap_date,server,page",
            )
            total_rows += len(page_rows)
            print(f"server={SERVER_NO} cc={cc} page={page} (staging_page={page_counter}) -> {len(page_rows)} rows")
            if is_last:
                break
            page += 1
            time.sleep(1.0)

    log_row = [{
        "snap_date": snap_date,
        "collected_at": datetime.now(KST).isoformat(),
        "source_updated_at": None,
        "row_count": total_rows,
    }]
    post_rows("eta_collect_log", log_row)
    print(f"done: {total_rows} rows across {page_counter} staging pages")


if __name__ == "__main__":
    main()