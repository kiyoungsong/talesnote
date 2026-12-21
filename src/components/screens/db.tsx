"use client";

import { useState } from "react";
import { Diamond, HandFist, ShieldChevron, Sparkle, Stack, Sword, type Icon } from "@phosphor-icons/react";
import { rng } from "@/lib/mock";
import { AvaArt, Chips, Note, SearchBox, Seg, cx } from "@/components/ui";

/* ---------- 장비 DB (표) ---------- */
const CATS = ["전체", "무기", "손목", "갑옷", "세트", "아티팩트", "효과"] as const;
type Cat = Exclude<(typeof CATS)[number], "전체">;
const CAT_ICON: Record<Cat, Icon> = { 무기: Sword, 손목: HandFist, 갑옷: ShieldChevron, 세트: Stack, 아티팩트: Diamond, 효과: Sparkle };
const CAT_TONE: Record<Cat, string> = { 무기: "t-vio", 손목: "t-blue", 갑옷: "t-green", 세트: "t-yel", 아티팩트: "t-pink", 효과: "t-blue" };
const TYPES: Record<Cat, string[]> = { 무기: ["소드", "보우", "스태프", "대거", "건틀렛"], 손목: ["브레이슬릿", "건틀릿"], 갑옷: ["아머", "로브", "코트"], 세트: ["세트"], 아티팩트: ["렐릭", "오브"], 효과: ["효과"] };
const TIERS = ["아카드", "인퍼널", "아퀼루스", "어비스", "이클립스"];

const ITEMS = (() => {
  const r = rng(42);
  const out: { c: Cat; name: string; lv: number; isNew: boolean; s: number[]; no: number }[] = [];
  (Object.keys(TYPES) as Cat[]).forEach((c) => TIERS.forEach((n, ni) => TYPES[c].forEach((t) => out.push({ c, name: `${n} ${t}`, lv: 60 + ni * 8, isNew: ni === 4 && r() < 0.5, s: Array.from({ length: 4 }, () => Math.floor(100 + ni * 120 + r() * 80)), no: Math.floor(100000 + r() * 899999) }))));
  return out;
})();

export function EquipmentScreen() {
  const [c, setC] = useState<(typeof CATS)[number]>("전체");
  const [q, setQ] = useState("");
  const [newOnly, setNewOnly] = useState(false);
  const list = ITEMS.filter((i) => (c === "전체" || i.c === c) && i.name.includes(q) && (!newOnly || i.isNew));
  return (
    <>
      <div className="card flex flex-col gap-3 px-5 py-4">
        <div className="flex flex-wrap items-center gap-3">
          <Chips options={CATS} value={c} onChange={setC} label="카테고리" />
          <label className="check px-2 py-1"><input type="checkbox" checked={newOnly} onChange={(e) => setNewOnly(e.target.checked)} />새로 들어온 것만</label>
        </div>
        <SearchBox value={q} onChange={setQ} placeholder="장비 이름으로 찾기" label="장비 검색" />
      </div>
      <section className="card mt-[18px] overflow-hidden pt-1.5">
        <div className="overflow-x-auto">
          <table className="tbl">
            <thead><tr><th /><th>이름</th><th>분류</th><th className="r">착용 레벨</th><th className="r">찌르기</th><th className="r">베기</th><th className="r">마법 공격</th><th className="r">명중</th><th>아이템 번호</th></tr></thead>
            <tbody>
              {list.slice(0, 14).map((i) => {
                const I = CAT_ICON[i.c];
                return (
                  <tr key={i.name}>
                    <td className="w-14"><span className={cx("ico-badge size-9 rounded-xl", CAT_TONE[i.c])}><I size={18} weight="bold" aria-hidden /></span></td>
                    <td><b>{i.name}</b> {i.isNew && <span className="pill bg-star px-1.5 text-[11px] text-[#3a2a00]">N</span>}</td>
                    <td><span className={cx("pill", CAT_TONE[i.c])}>{i.c}</span></td>
                    <td className="r num">Lv.{i.lv}</td>
                    {i.s.map((v, k) => <td key={k} className="r num">{v}~{v + 40}</td>)}
                    <td className="num text-faint">{i.no}</td>
                  </tr>
                );
              })}
              {!list.length && <tr><td colSpan={9} className="py-10 text-center text-sub">찾는 장비가 없어요.</td></tr>}
            </tbody>
          </table>
        </div>
        <p className="m-0 px-[18px] py-2 text-xs text-faint">{list.length}개 중 {Math.min(14, list.length)}개 표시 · 어빌리티·부가옵션 DB도 이 표 틀을 써요.</p>
      </section>
    </>
  );
}

/* ---------- 아바타 DB (갤러리/리스트) ---------- */
const PARTS = ["전체", "투구", "머리", "몸", "다리", "효과"] as const;
const SRCS = ["전체", "캐시 상자", "이벤트", "제작", "뚜뚜 상자", "출석 보상"];
const AVATARS = (() => {
  const r = rng(9);
  const names = ["별자리", "눈꽃", "봄날", "달빛", "바다", "숲속", "여름밤", "유리", "초콜릿", "토끼", "고양이", "기사단"];
  return Array.from({ length: 48 }, (_, i) => ({ seed: i + 1, n: `${names[i % 12]} ${["모자", "헤어", "코트", "부츠", "오라"][i % 5]}`, part: PARTS[1 + (i % 5)], src: SRCS[1 + Math.floor(r() * 5)], isNew: i < 5 }));
})();

export function AvatarScreen() {
  const [part, setPart] = useState<(typeof PARTS)[number]>("전체");
  const [mode, setMode] = useState<"갤러리" | "리스트">("갤러리");
  const [src, setSrc] = useState("전체");
  const [q, setQ] = useState("");
  const items = AVATARS.filter((a) => (part === "전체" || a.part === part) && (src === "전체" || a.src === src) && a.n.includes(q));
  return (
    <>
      <div className="card flex flex-col gap-3 px-5 py-4">
        <div className="flex flex-wrap items-center gap-3">
          <Chips options={PARTS} value={part} onChange={setPart} label="부위" /><span className="flex-1" />
          <Seg options={["갤러리", "리스트"] as const} value={mode} onChange={setMode} label="보기 방식" />
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <label className="fld flex-row items-center gap-2">얻는 곳
            <select className="inp w-auto px-3 py-2" value={src} onChange={(e) => setSrc(e.target.value)}>{SRCS.map((s) => <option key={s}>{s}</option>)}</select>
          </label>
          <SearchBox className="min-w-[220px] flex-1" value={q} onChange={setQ} placeholder="아바타 이름으로 찾기" label="아바타 검색" />
        </div>
      </div>
      <div className="mt-[18px]">
        {mode === "갤러리" ? (
          <div className="gal">
            {items.map((a) => (
              <div key={a.seed} className="gal-item">
                <AvaArt seed={a.seed} />
                <b className="text-[13px]">{a.n} {a.isNew && <span className="pill bg-star px-1.5 text-[11px] text-[#3a2a00]">N</span>}</b>
                <span className="text-xs text-sub">{a.part} · {a.src}</span>
              </div>
            ))}
          </div>
        ) : (
          <section className="card overflow-hidden">
            <table className="tbl"><thead><tr><th /><th>이름</th><th>부위</th><th>얻는 곳</th></tr></thead>
              <tbody>{items.map((a) => <tr key={a.seed}><td className="w-16"><div className="w-11"><AvaArt seed={a.seed} /></div></td><td><b>{a.n}</b></td><td>{a.part}</td><td className="text-sub">{a.src}</td></tr>)}</tbody>
            </table>
          </section>
        )}
        {!items.length && <p className="p-10 text-center text-sub">찾는 아바타가 없어요.</p>}
      </div>
      <Note className="mt-4">아바타 그림은 시안용 임시 그림이에요. 확장 무기·확장 의상·헤어 DB도 이 갤러리/리스트 틀을 써요.</Note>
    </>
  );
}
