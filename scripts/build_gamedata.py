"""테일즈DB 백업 CSV(게임 DB 7종) → 사이트용 JSON (public/data/*.json)

사용: python scripts/build_gamedata.py [백업 sheets 폴더]
기본 폴더: tools/talesdb-backup/data/sheets
패치로 시트가 바뀌면 CSV를 고치고 이 스크립트를 다시 돌린 뒤 커밋하면 돼요.
"""
import csv
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SRC = Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT / "tools/talesdb-backup/data/sheets"
OUT = ROOT / "public/data"
OUT.mkdir(parents=True, exist_ok=True)


def rows(name):
    with open(SRC / f"{name}.csv", encoding="utf-8") as f:
        return list(csv.reader(f))


def s(v):
    v = (v or "").strip()
    return "" if v in ("-", "—") else v


def num(v):
    v = s(v).replace(",", "")
    try:
        return int(v)
    except ValueError:
        try:
            return float(v)
        except ValueError:
            return None


def split(v, sep=r"\s*/\s*"):
    v = s(v)
    return [x for x in re.split(sep, v) if x] if v else []


def chars(v):
    v = s(v)
    if not v or v == "전체":
        return []
    return [x.strip() for x in re.split(r"[,/]", v) if x.strip()]


labels = json.loads((SRC / "labels.json").read_text(encoding="utf-8"))
NEW = {k: set(v.get("new", [])) for k, v in labels.items()}


def save(name, data):
    (OUT / f"{name}.json").write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(f"{name}: {len(data)}개")


# ───── 장비 ─────
STATS = ["찌르기", "베기", "물리방어", "마법공격", "마법방어", "명중", "회피", "민첩", "크리티컬"]
eq = []
for r in rows("equipment")[2:]:
    r += [""] * (44 - len(r))
    if not s(r[1]):
        continue
    st = {}
    for i, k in enumerate(STATS):
        mn, mx, lm = (num(x) for x in r[4 + i * 3: 7 + i * 3])
        if any(x is not None for x in (mn, mx, lm)):
            st[k] = [mn, mx, lm]
    eq.append({
        "img": s(r[0]), "name": s(r[1]), "cat": s(r[2]), "type": s(r[3]), "st": st,
        "ch": chars(r[31]), "lv": num(r[32]), "req": s(r[33]),
        "mat": [s(x) for x in r[34:40] if s(x)], "no": s(r[40]),
        "new": s(r[1]) in NEW.get("equipment", set()),
    })
save("equipment", eq)

# ───── 어빌리티 ─────
ab = []
for r in rows("ability")[1:]:
    r += [""] * (16 - len(r))
    if not s(r[3]):
        continue
    ab.append({
        "img": s(r[0]), "part": s(r[1]), "kind": s(r[2]), "name": s(r[3]),
        "baseP": s(r[4]), "base": s(r[5]), "addP": s(r[6]),
        "adds": [s(x) for x in r[7:15] if s(x)], "no": s(r[15]),
        "new": s(r[3]) in NEW.get("ability", set()),
    })
save("ability", ab)


# ───── 아바타 / 확장 무기 / 확장 의상 / 헤어 (같은 모양) ─────
def collection(name, *, type_col=5, char_col=None, no_col=7, dye_col=None):
    out = []
    for r in rows(name)[1:]:
        r += [""] * 12
        if not s(r[2]):
            continue
        item = {
            "img": s(r[0]), "img2": s(r[1]), "name": s(r[2]),
            "src": split(r[3]), "p": split(r[4]), "type": s(r[type_col]),
            "ex": s(r[6]).upper() == "O",
            "ch": chars(r[char_col]) if char_col is not None else [],
            "no": s(r[no_col]),
            "new": s(r[2]) in NEW.get(name, set()),
        }
        if dye_col is not None and s(r[dye_col]):
            item["dye"] = [x.strip() for x in s(r[dye_col]).split(",") if x.strip()]
        out.append(item)
    save(name, out)


collection("avatar")
collection("weapon", char_col=7, no_col=8)
collection("costume", char_col=7, no_col=8)
collection("hair", char_col=7, no_col=8, dye_col=9)

# ───── 부가옵션 ─────
bo = []
for r in rows("bonus")[1:]:
    r += [""] * 10
    if not s(r[4]):
        continue
    bo.append({
        "no": s(r[0]), "div": s(r[1]), "part": s(r[2]), "grade": re.sub(r"^[ⓝⓥⓡⓢ]", "", s(r[3])),
        "text": s(r[4]), "lv": s(r[5]), "cat": s(r[6]), "scroll": s(r[7]), "desc": s(r[8]), "use": s(r[9]),
    })
save("option", bo)

# ───── 정보 메뉴용 JSON (그대로 복사) ─────
ASSETS = SRC.parent.parent / "assets"  # tools/talesdb-backup/assets
for name, out in [("skill-info", "skill-info"), ("mastery-info", "mastery-info"), ("eta_info", "eta-info")]:
    data = json.loads((ASSETS / f"{name}.json").read_text(encoding="utf-8"))
    (OUT / f"{out}.json").write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(f"{out}: 복사")
