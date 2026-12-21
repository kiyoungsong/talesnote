"use client";

import { useState } from "react";
import { ArrowSquareOut, CaretLeft, CaretRight } from "@phosphor-icons/react";
import { fmt, rng } from "@/lib/mock";
import { Chips, H2, Note, SearchBox, cx } from "@/components/ui";

/* ---------- 패치 아카이브 ---------- */
type Kind = "정식" | "테스트" | "버전";
const KIND_TONE: Record<Kind, string> = { 정식: "t-blue", 테스트: "t-yel", 버전: "t-green" };
const PATCHES = Array.from({ length: 40 }, (_, i) => {
  const d = new Date(2026, 11, 17 - i * 7);
  const k: Kind = (["정식", "테스트", "버전"] as const)[i % 3];
  return {
    t: `${d.getMonth() + 1}/${d.getDate()} ${["정기 서버 패치 안내", "업데이트 안내", "테스트 서버 업데이트", "클라이언트 버전 업데이트"][i % 4]}`,
    k,
    d: `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, "0")}.${String(d.getDate()).padStart(2, "0")}`,
  };
});

export function PatchScreen() {
  const [f, setF] = useState<"전체" | Kind>("전체");
  const [q, setQ] = useState("");
  const [sel, setSel] = useState(0);
  const list = PATCHES.map((p, i) => ({ p, i })).filter(({ p }) => (f === "전체" || p.k === f) && p.t.includes(q));
  const s = PATCHES[sel];
  return (
    <div className="flex flex-wrap items-start gap-5">
      <section className="card flex-[1_1_400px] overflow-hidden">
        <div className="flex flex-col gap-2.5 px-[18px] py-4">
          <Chips options={["전체", "정식", "테스트", "버전"] as const} value={f} onChange={setF} label="종류" />
          <SearchBox value={q} onChange={setQ} placeholder="제목으로 찾기" label="패치 검색" />
        </div>
        <div className="max-h-[560px] overflow-auto">
          {list.slice(0, 14).map(({ p, i }) => (
            <button key={i} type="button" onClick={() => setSel(i)} className={cx("flex w-full cursor-pointer items-center gap-2.5 border-0 border-t border-line bg-transparent px-[18px] py-3 text-left", i === sel && "bg-pri-soft")}>
              <span className={cx("pill", KIND_TONE[p.k])}>{p.k}</span><span className="flex-1">{p.t}</span><span className="num text-xs text-sub">{p.d}</span>
            </button>
          ))}
          {!list.length && <p className="p-8 text-center text-sub">찾는 패치가 없어요.</p>}
        </div>
        <p className="m-0 border-t border-line px-[18px] py-2.5 text-xs text-faint">{list.length}건 중 {Math.min(14, list.length)}건 표시</p>
      </section>
      <article className="card flex-[999_1_560px] px-7 py-[26px]">
        <span className={cx("pill", KIND_TONE[s.k])}>{s.k}</span>
        <h2 className="mt-2 mb-0.5 font-jua text-[28px] font-normal">{s.t}</h2>
        <div className="num text-[13px] text-sub">{s.d} · <a href="#" className="inline-flex items-center gap-1 text-pri-ink">넥슨 원문 보기 <ArrowSquareOut size={13} weight="bold" aria-hidden /></a></div>
        <div className="mt-[18px] leading-[1.8]">
          <h3 className="mt-[18px] mb-1.5 text-base font-bold">점검 시간</h3><p className="m-0 text-sub">오전 7시 ~ 오전 10시 (3시간)</p>
          <h3 className="mt-[18px] mb-1.5 text-base font-bold">주요 변경</h3>
          <ul className="m-0 list-disc pl-5"><li>겨울 이벤트 맵이 열려요.</li><li>일부 스킬의 대미지 계수가 바뀌어요.</li><li>뚜뚜 상자 Ver.Ⅸ 판매가 끝나요.</li></ul>
          <h3 className="mt-[18px] mb-1.5 text-base font-bold">버그 수정</h3>
          <ul className="m-0 list-disc pl-5"><li>특정 사냥터에서 몬스터가 다시 나오지 않던 문제를 고쳤어요.</li></ul>
          <Note className="mt-5">본문은 넥슨 공지에서 가져와 보관해요. 지금 보이는 내용은 시안용 예시예요.</Note>
        </div>
      </article>
    </div>
  );
}

/* ---------- 이벤트 달력 ---------- */
type Ev = { n: string; s: Date; e: Date; tone: string; always?: boolean };
const EVENTS: Ev[] = [
  { n: "트윈문 축제", s: new Date(2026, 11, 17), e: new Date(2027, 0, 21), tone: "t-pink" },
  { n: "스페셜 출석체크", s: new Date(2026, 11, 3), e: new Date(2026, 11, 23), tone: "t-yel" },
  { n: "겨울 사냥 보너스", s: new Date(2026, 10, 1), e: new Date(2027, 1, 28), tone: "t-blue", always: true },
  { n: "뚜뚜 상자 Ver.Ⅸ", s: new Date(2026, 11, 10), e: new Date(2026, 11, 17), tone: "t-vio" },
  { n: "주말 경험치 2배", s: new Date(2026, 11, 26), e: new Date(2026, 11, 27), tone: "t-green" },
];
const TODAY = new Date(2026, 11, 21);

export function EventScreen() {
  const [ym, setYm] = useState({ y: 2026, m: 11 });
  const first = new Date(ym.y, ym.m, 1);
  const start = new Date(first);
  start.setDate(1 - first.getDay());
  const cells = Array.from({ length: 42 }, (_, i) => { const d = new Date(start); d.setDate(start.getDate() + i); return d; });
  const move = (k: number) => setYm(({ y, m }) => { const n = m + k; return { y: y + Math.floor(n / 12), m: ((n % 12) + 12) % 12 }; });
  const left = (e: Ev) => Math.ceil((+e.e - +TODAY) / 864e5);
  return (
    <div className="flex flex-wrap items-start gap-5">
      <section className="card flex-[999_1_640px] p-[22px]">
        <div className="mb-3.5 flex flex-wrap items-center gap-2.5">
          <button type="button" className="inline-flex size-10 cursor-pointer items-center justify-center rounded-[14px] border-0 bg-surface2" aria-label="이전 달" onClick={() => move(-1)}><CaretLeft size={18} weight="bold" /></button>
          <h2 className="h2 min-w-[150px] justify-center">{ym.y}년 {ym.m + 1}월</h2>
          <button type="button" className="inline-flex size-10 cursor-pointer items-center justify-center rounded-[14px] border-0 bg-surface2" aria-label="다음 달" onClick={() => move(1)}><CaretRight size={18} weight="bold" /></button>
          <span className="flex-1" />
          <SearchBox className="w-[220px]" placeholder="이벤트 찾기" label="이벤트 검색" />
        </div>
        <div className="grid grid-cols-7 gap-1.5">
          {["일", "월", "화", "수", "목", "금", "토"].map((d) => <div key={d} className="p-1 text-center text-xs text-sub">{d}</div>)}
          {cells.map((d, i) => {
            const evs = EVENTS.filter((e) => !e.always && d >= e.s && d <= e.e);
            return (
              <div key={i} className={cx("flex min-h-24 flex-col gap-[3px] overflow-hidden rounded-[14px] bg-surface2 p-1.5 text-xs", d.getMonth() !== ym.m && "opacity-40", +d === +TODAY && "shadow-[inset_0_0_0_2px_var(--pri)]")}>
                <b className="num">{d.getDate()}</b>
                {evs.map((e) => <span key={e.n} title={e.n} className={cx("truncate rounded-md px-1.5 py-px text-[11px]", e.tone)}>{e.n}</span>)}
              </div>
            );
          })}
        </div>
      </section>
      <aside className="card flex-[1_1_300px] p-[22px]">
        <H2>진행 중</H2>
        {EVENTS.filter((e) => e.s <= TODAY && e.e >= TODAY).map((e) => (
          <div key={e.n} className="mt-1.5 flex items-center gap-2.5 border-t border-line py-3"><span className={cx("pill", e.tone)}>{e.always ? "상시" : `D-${left(e)}`}</span><b className="flex-1">{e.n}</b></div>
        ))}
        <H2 className="mt-4">곧 시작</H2>
        <div className="mt-1.5 flex items-center gap-2.5 border-t border-line py-3"><span className="pill t-green">12.26</span><b className="flex-1">주말 경험치 2배</b></div>
      </aside>
    </div>
  );
}

/* ---------- 소울 링크 (탭 + 표) ---------- */
const SL_TABS = ["링크 스탯", "크리", "최종 대미지", "무기 강화", "갑옷 강화", "경험치", "엘소 주간", "코어 전이 Ⅰ", "코어 전이 Ⅱ", "코어 전이 Ⅲ"] as const;
export function SoulLinkScreen() {
  const [t, setT] = useState<(typeof SL_TABS)[number]>(SL_TABS[0]);
  const r = rng(SL_TABS.indexOf(t) + 3);
  const grades = ["노말", "레어", "유니크", "레전드", "미스틱"];
  const tones = ["t-blue", "t-green", "t-vio", "t-yel", "t-pink"];
  const pct = t.includes("경험치") || t.includes("크리") ? "%" : "";
  return (
    <>
      <div className="card px-[18px] py-3.5"><Chips options={SL_TABS} value={t} onChange={setT} label="항목" /></div>
      <section className="card mt-[18px] overflow-hidden pt-1.5">
        <div className="overflow-x-auto">
          <table className="tbl">
            <thead><tr><th>등급</th><th className="r">확률</th><th className="r">필요 에타 레벨</th><th className="r">전투력</th><th>효과</th><th>재료</th></tr></thead>
            <tbody>
              {grades.map((g, i) => (
                <tr key={g}>
                  <td><span className={cx("pill", tones[i])}>{g}</span></td>
                  <td className="r num">{[52, 30, 12, 5, 1][i]}.00%</td>
                  <td className="r num">Lv.{[1, 21, 41, 61, 81][i]}</td>
                  <td className="r num">{fmt((i + 1) * 1200 + r() * 300)}</td>
                  <td>{t} +{(i + 1) * 2 + Math.floor(r() * 3)}{pct}</td>
                  <td className="text-sub">소울 조각 {(i + 1) * 10}개 · 쿠시 {fmt((i + 1) * 50)}만</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      <Note className="mt-4">스킬 정보, 전투·경험치·레어 버프, 크라운, 에타 정보도 이 &quot;탭 + 표&quot; 틀을 그대로 써요.</Note>
    </>
  );
}
