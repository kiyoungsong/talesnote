"use client";

import { useMemo, useState } from "react";
import { DownloadSimple, Plus, X } from "@phosphor-icons/react";
import { A1, A2, CHARS, RANK, fmt, rng, type Server } from "@/lib/mock";
import { useToast } from "@/components/toast";
import { Chips, H2, Medal, Move, Pager, SearchBox, Seg, cx } from "@/components/ui";
import Link from "next/link";

const SERVERS = ["하이아칸", "네냐플", "통합"] as const;

/* ---------- 에타 순위 ---------- */
export function RankScreen() {
  const toast = useToast();
  const [sv, setSv] = useState<Server>("하이아칸");
  const [ch, setCh] = useState("전체");
  const [q, setQ] = useState("");
  const [cmp, setCmp] = useState("어제");
  const [page, setPage] = useState(1);
  const [sel, setSel] = useState(0);
  const data = RANK[sv];
  const list = data.rows.filter((p) => (ch === "전체" || p.ch === ch) && p.id.includes(q));
  const per = 20;
  const pages = Math.max(1, Math.ceil(list.length / per));
  const cur = Math.min(page, pages);
  const view = list.slice((cur - 1) * per, cur * per);
  const s = data.rows[sel] ?? data.rows[0];

  const line = useMemo(() => {
    const r = rng(s.rank * 13 + 3);
    const pts = Array.from({ length: 30 }, () => s.gain * (0.4 + r())).reduce<number[]>((a, d) => [...a, (a.at(-1) ?? s.ess * 0.9) + d], []);
    const mn = Math.min(...pts), mx = Math.max(...pts);
    return pts.map((p, k) => `${((k / 29) * 276 + 2).toFixed(1)},${(84 - ((p - mn) / (mx - mn || 1)) * 74).toFixed(1)}`).join(" ");
  }, [s]);

  return (
    <>
      <div className="card flex flex-col gap-3 px-5 py-4">
        <div className="flex flex-wrap items-center gap-3">
          <Seg options={SERVERS} value={sv} onChange={(v) => { setSv(v); setPage(1); setSel(0); }} label="서버" />
          <label className="fld flex-row items-center gap-2">비교
            <select className="inp w-auto px-3 py-2 text-sm" value={cmp} onChange={(e) => setCmp(e.target.value)}>
              {["어제", "1주 전", "1달 전"].map((o) => <option key={o}>{o}</option>)}
            </select>
          </label>
          <label className="fld flex-row items-center gap-2">날짜
            <select className="inp w-auto px-3 py-2 text-sm"><option>2026-12-21 (오늘)</option><option>2026-12-20</option><option>2026-12-19</option></select>
          </label>
          <SearchBox className="min-w-[200px] flex-1" value={q} onChange={(v) => { setQ(v); setPage(1); }} placeholder="아이디로 찾기" label="아이디 검색" />
        </div>
        <Chips options={["전체", ...CHARS]} value={ch} onChange={(v) => { setCh(v); setPage(1); }} label="캐릭터" />
      </div>

      <div className="mt-[18px] grid gap-[18px] md:grid-cols-3">
        {data.rows.slice(0, 3).map((p, i) => (
          <div key={p.id + i} className="card flex items-center gap-3.5 px-5 py-[18px]">
            <Medal i={i} big />
            <div className="min-w-0 flex-1"><div className="truncate font-jua text-[21px]">{p.id}</div><div className="text-[13px] text-sub">{p.ch} · Lv.{p.lv}</div></div>
            <div className="text-right"><b className="num">{fmt(p.ess)}</b><div className="up num text-xs">+{p.gain}</div></div>
          </div>
        ))}
      </div>

      <div className="mt-[18px] flex flex-wrap items-start gap-5">
        <section className="card flex-[999_1_620px] overflow-hidden pt-1.5">
          <div className="overflow-x-auto">
            <table className="tbl">
              <thead><tr><th>순위</th><th>{cmp} 대비</th><th>아이디</th><th>캐릭터</th><th>에타</th><th className="r">보유 정수</th><th className="r">획득</th></tr></thead>
              <tbody>
                {view.map((p) => (
                  <tr key={p.rank} className={cx("cursor-pointer", p.rank - 1 === sel && "sel")} tabIndex={0}
                    onClick={() => setSel(p.rank - 1)} onKeyDown={(e) => e.key === "Enter" && setSel(p.rank - 1)}>
                    <td className="num"><b>{p.rank}</b></td><td className="num text-xs"><Move m={p.move} /></td><td><b>{p.id}</b></td>
                    <td className="text-sub">{p.ch}</td><td className="font-bold text-pri-ink">Lv.{p.lv}</td><td className="r num">{fmt(p.ess)}</td><td className="r num up">+{p.gain}</td>
                  </tr>
                ))}
                {!view.length && <tr><td colSpan={7} className="py-10 text-center text-sub">조건에 맞는 모험가가 없어요.</td></tr>}
              </tbody>
            </table>
          </div>
          <div className="flex flex-wrap items-center justify-between px-[18px] py-1">
            <span className="text-[13px] text-sub">{sv} {fmt(data.total)}명 · 20명씩</span>
            <Pager page={cur} pages={pages} last={Math.ceil(data.total / 20)} onPage={setPage} />
          </div>
        </section>

        <aside className="card flex-[1_1_300px] p-[22px]" aria-live="polite">
          <div className="text-xs text-sub">선택한 모험가</div>
          <div className="font-jua text-[26px]">{s.id}</div>
          <div className="text-[13px] text-sub">{s.ch} · {sv} · 에타 Lv.{s.lv}</div>
          <div className="mt-4 text-[13px] text-sub">최근 30일 보유 정수</div>
          <svg viewBox="0 0 280 90" width="100%" height="90" role="img" aria-label="최근 30일 정수 그래프">
            <polyline points={`2,88 ${line} 278,88`} fill="var(--chart-fill)" />
            <polyline points={line} fill="none" stroke="var(--pri)" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
          </svg>
          <div className="mt-3 grid grid-cols-2 gap-2.5">
            <div className="stat"><div className="text-xs text-sub">30일 획득</div><b className="num up text-lg">+{fmt(s.gain * 28)}</b></div>
            <div className="stat"><div className="text-xs text-sub">순위 변동</div><b className="num text-lg"><Move m={s.move} /></b></div>
          </div>
          <button type="button" className="btn mt-3.5 w-full" onClick={() => toast(`'${s.id}'을(를) 성장 추적에 넣었어요`)}><Plus size={16} weight="bold" aria-hidden /> 성장 추적에 추가</button>
          <Link href="/eta/moves" className="mt-2.5 block text-center text-[13px] text-sub">아이디 변경 기록 보기</Link>
        </aside>
      </div>
    </>
  );
}

/* ---------- 성장 추적 ---------- */
const PERIODS = ["1일", "1주일", "1개월", "3개월", "6개월", "전체"] as const;
export function WatchScreen() {
  const toast = useToast();
  const [ids, setIds] = useState(["은하수항해사", "별빛대장장이", "여름비"]);
  const [sv, setSv] = useState<"하이아칸" | "네냐플">("하이아칸");
  const [per, setPer] = useState<(typeof PERIODS)[number]>("1개월");
  const [add, setAdd] = useState("");
  const rows = ids.map((id, i) => {
    const r = rng(id.length * 97 + i);
    const lv0 = Math.floor(60 + r() * 35), lv1 = Math.min(100, lv0 + Math.floor(r() * 6));
    const e0 = Math.floor(2000 + r() * 40000), g = Math.floor(200 + r() * 4000), r0 = Math.floor(10 + r() * 900);
    return { id, ch: CHARS[Math.floor(r() * 19)], lv0, lv1, e1: e0 + g, g, r0, r1: Math.max(1, r0 - Math.floor(g / 40)) };
  });
  const submit = () => {
    const more = add.split(/[\n,\t]+/).map((s) => s.trim()).filter(Boolean);
    if (!more.length) return toast("아이디를 적어 주세요");
    setIds((v) => [...new Set([...v, ...more])]);
    setAdd("");
  };
  return (
    <div className="flex flex-wrap items-start gap-5">
      <section className="card flex flex-[1_1_340px] flex-col gap-3.5 p-[22px]">
        <H2>조건</H2>
        <Seg options={["하이아칸", "네냐플"] as const} value={sv} onChange={setSv} label="서버" />
        <Chips options={PERIODS} value={per} onChange={setPer} label="기간" />
        <div className="grid grid-cols-2 gap-2.5">
          <label className="fld">시작<input type="date" defaultValue="2026-11-21" /></label>
          <label className="fld">끝<input type="date" defaultValue="2026-12-21" /></label>
        </div>
        <label className="fld">아이디 추가 (엑셀 한 열을 그대로 붙여넣어도 돼요)
          <textarea rows={3} value={add} onChange={(e) => setAdd(e.target.value)} placeholder="아이디를 한 줄에 하나씩" />
        </label>
        <button type="button" className="btn" onClick={submit}>목록에 넣기</button>
        <div className="flex flex-wrap gap-1.5" aria-label="지켜보는 아이디">
          {ids.map((id) => (
            <span key={id} className="chip inline-flex cursor-default items-center gap-1">{id}
              <button type="button" aria-label={`${id} 빼기`} className="cursor-pointer border-0 bg-transparent p-0 text-sub" onClick={() => setIds((v) => v.filter((x) => x !== id))}><X size={12} weight="bold" /></button>
            </span>
          ))}
        </div>
        <p className="m-0 text-xs text-faint">목록은 이 브라우저에만 서버별로 저장돼요.</p>
      </section>
      <section className="card flex-[999_1_620px] overflow-hidden pt-[18px] pb-1.5">
        <div className="flex items-center gap-2.5 px-5 pb-1.5"><H2>{per} 동안의 변화</H2><span className="flex-1" />
          <button type="button" className="ghost" onClick={() => toast("CSV 파일을 내려받아요 (시안)")}><DownloadSimple size={15} weight="bold" aria-hidden /> CSV 내려받기</button></div>
        <div className="overflow-x-auto">
          <table className="tbl">
            <thead><tr><th>아이디</th><th>캐릭터</th><th>에타 레벨</th><th className="r">보유 정수</th><th className="r">획득 정수</th><th className="r">전체 순위</th></tr></thead>
            <tbody>
              {rows.map((o) => (
                <tr key={o.id}>
                  <td><b>{o.id}</b></td><td className="text-sub">{o.ch}</td>
                  <td>Lv.{o.lv0} → <b className="text-pri-ink">Lv.{o.lv1}</b></td>
                  <td className="r num">{fmt(o.e1)}</td><td className="r num up">+{fmt(o.g)}</td>
                  <td className="r num">{o.r0}위 → <b>{o.r1}위</b> <Move m={o.r0 - o.r1} /></td>
                </tr>
              ))}
              {!rows.length && <tr><td colSpan={6} className="py-10 text-center text-sub">아직 지켜보는 아이디가 없어요.</td></tr>}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

/* ---------- 진입·이탈 ---------- */
export function MovesScreen() {
  const [sv, setSv] = useState<"하이아칸" | "네냐플">("하이아칸");
  const r = rng(sv.length * 5);
  const nm = () => A1[Math.floor(r() * 20)] + A2[Math.floor(r() * 20)];
  const tables: { title: string; tone: string; head: string[]; rows: React.ReactNode[][] }[] = [
    { title: "아이디 변경", tone: "t-vio", head: ["예전 아이디", "새 아이디", "캐릭터"], rows: Array.from({ length: 4 }, () => [nm(), <b key="b">{nm()}</b>, CHARS[Math.floor(r() * 19)]]) },
    { title: "순위 진입", tone: "t-green", head: ["아이디", "캐릭터", "진입 순위"], rows: Array.from({ length: 5 }, () => [<b key="b">{nm()}</b>, CHARS[Math.floor(r() * 19)], <span key="s" className="num up">{Math.floor(6000 + r() * 900)}위</span>]) },
    { title: "순위 이탈", tone: "t-pink", head: ["아이디", "캐릭터", "마지막 순위"], rows: Array.from({ length: 3 }, () => [<b key="b">{nm()}</b>, CHARS[Math.floor(r() * 19)], <span key="s" className="num down">{Math.floor(6800 + r() * 150)}위</span>]) },
  ];
  return (
    <>
      <div className="card flex flex-wrap items-center gap-3 px-5 py-4">
        <Seg options={["하이아칸", "네냐플"] as const} value={sv} onChange={setSv} label="서버" />
        <label className="fld flex-row items-center gap-2">기준 날짜<input type="date" defaultValue="2026-12-21" className="w-auto px-3 py-2" /></label>
        <SearchBox className="min-w-[220px] flex-1" placeholder="예전 아이디나 지금 아이디로 기록 찾기" label="아이디 기록 검색" />
      </div>
      <div className="mt-[18px] flex flex-wrap items-start gap-5">
        {tables.map((t) => (
          <section key={t.title} className="card flex-[1_1_340px] overflow-hidden pt-5 pb-2">
            <div className="flex items-center gap-2 px-5 pb-1.5"><h2 className="h2">{t.title}</h2><span className={cx("pill", t.tone)}>{t.rows.length}건</span></div>
            <div className="overflow-x-auto"><table className="tbl"><thead><tr>{t.head.map((h) => <th key={h}>{h}</th>)}</tr></thead>
              <tbody>{t.rows.map((row, i) => <tr key={i}>{row.map((c, k) => <td key={k}>{c}</td>)}</tr>)}</tbody></table></div>
          </section>
        ))}
      </div>
    </>
  );
}

/* ---------- 인구 통계 ---------- */
const COLS = ["#4a4de0", "#e0569a", "#23a35f", "#e0a400", "#2f8fe0", "#9b5de5"];
export function PopulationScreen() {
  const toast = useToast();
  const [sv, setSv] = useState<Server>("통합");
  const [y, setY] = useState<"인원" | "증감">("인원");
  const [per, setPer] = useState<"1주일" | "1개월" | "3개월" | "6개월">("3개월");
  const [band, setBand] = useState("전체");
  const [on, setOn] = useState(["루시안", "예프넨", "이솔렛", "보리스"]);
  const r = rng(per.length + band.length);
  const days = per === "1주일" ? 7 : per === "1개월" ? 30 : per === "3개월" ? 90 : 180;
  const series = on.map((_, i) => { let v = 200 + i * 90 + r() * 150; return Array.from({ length: days }, () => (v += (r() - 0.35) * 4)); });
  const all = series.flat();
  const mn = Math.min(...all), mx = Math.max(...all), W = 760, H = 240;
  const path = (s: number[]) => s.map((v, k) => `${((k / (days - 1)) * W).toFixed(1)},${(H - 10 - ((v - mn) / (mx - mn || 1)) * (H - 30)).toFixed(1)}`).join(" ");
  const cards = CHARS.map((c) => ({ c, n: Math.floor(150 + r() * 600), d: Math.round((r() - 0.3) * 12) }));
  const toggle = (c: string) => {
    if (on.includes(c)) setOn(on.filter((x) => x !== c));
    else if (on.length < 6) setOn([...on, c]);
    else toast("선은 6개까지 볼 수 있어요");
  };
  return (
    <>
      <div className="card flex flex-col gap-3 px-5 py-4">
        <div className="flex flex-wrap items-center gap-3">
          <Seg options={SERVERS} value={sv} onChange={setSv} label="서버" />
          <Seg options={["인원", "증감"] as const} value={y} onChange={setY} label="세로 기준" />
          <Chips options={["1주일", "1개월", "3개월", "6개월"] as const} value={per} onChange={setPer} label="기간" />
        </div>
        <div className="flex flex-wrap items-center gap-2.5"><span className="text-[13px] text-sub">에타 레벨 구간</span>
          <Chips options={["전체", "1-20", "21-40", "41-60", "61-80", "81-90", "91-100"]} value={band} onChange={setBand} label="레벨 구간" /></div>
      </div>
      <div className="mt-[18px] flex flex-wrap items-start gap-5">
        <section className="card flex-[999_1_620px] p-[22px]">
          <H2>캐릭터별 인원 추이</H2>
          <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label="캐릭터별 에타 인원 추이 선 그래프" className="mt-3.5 overflow-visible">
            {[0, 1, 2, 3].map((g) => <line key={g} x1="0" x2={W} y1={20 + g * ((H - 30) / 3)} y2={20 + g * ((H - 30) / 3)} stroke="var(--line)" />)}
            {series.map((s, i) => <polyline key={i} points={path(s)} fill="none" stroke={COLS[i]} strokeWidth="2.5" strokeLinejoin="round" />)}
          </svg>
          <div className="mt-2.5 flex flex-wrap gap-3.5 text-[13px]">
            {on.map((c, i) => <span key={c} className="flex items-center gap-1.5"><i className="h-1 w-3.5 rounded-sm" style={{ background: COLS[i] }} />{c}</span>)}
          </div>
          <p className="mt-2.5 mb-0 text-xs text-faint">아래 카드를 눌러 선을 켜고 끌 수 있어요 (최대 6명).</p>
        </section>
        <section className="card flex-[1_1_300px] p-[22px]">
          <H2>{per} 동안 쓰인 재료</H2>
          <div className="mt-3 grid gap-2.5">
            <div className="stat"><div className="text-xs text-sub">소모 라피스 (추정)</div><b className="num text-lg">{fmt(18000 + r() * 9000)}개</b></div>
            <div className="stat"><div className="text-xs text-sub">설계자의 반지 (추정)</div><b className="num text-lg">{fmt(300 + r() * 200)}개</b></div>
          </div>
          <p className="text-xs text-faint">레벨 구간을 넘은 기록으로 거꾸로 계산한 값이에요.</p>
        </section>
      </div>
      <div className="mt-[18px] grid grid-cols-[repeat(auto-fill,minmax(150px,1fr))] gap-3">
        {cards.map(({ c, n, d }) => {
          const active = on.includes(c);
          return (
            <button key={c} type="button" aria-pressed={active} onClick={() => toggle(c)}
              className={cx("card cursor-pointer px-4 py-3.5 text-left", active ? "shadow-[0_0_0_2px_var(--pri)]" : "shadow-soft")}>
              <div className="text-xs text-sub">{c}</div>
              <b className="num text-xl">{n}명</b> <span className={cx("text-xs", d >= 0 ? "up" : "down")}>{d >= 0 ? "+" : ""}{d}%</span>
            </button>
          );
        })}
      </div>
    </>
  );
}

/* ---------- 에타 돌파 ---------- */
export function BreakthroughScreen() {
  const [sv, setSv] = useState<"하이아칸" | "네냐플">("하이아칸");
  const [band, setBand] = useState("81");
  const [per, setPer] = useState("1개월");
  const r = rng(+band + per.length);
  const groups = CHARS.slice(0, 8).map((c) => ({
    c,
    rows: Array.from({ length: 1 + Math.floor(r() * 3) }, () => ({ id: A1[Math.floor(r() * 20)] + A2[Math.floor(r() * 20)], d: `12.${String(1 + Math.floor(r() * 21)).padStart(2, "0")}`, lap: Math.floor(200 + r() * 800) })),
  }));
  return (
    <>
      <div className="card flex flex-wrap items-center gap-3 px-5 py-4">
        <Seg options={["하이아칸", "네냐플"] as const} value={sv} onChange={setSv} label="서버" />
        <span className="text-[13px] text-sub">돌파 구간</span>
        <Chips options={["21", "41", "61", "81", "91"]} value={band} onChange={setBand} label="돌파 구간" />
        <Chips options={["1주일", "1개월", "3개월", "전체"]} value={per} onChange={setPer} label="기간" />
      </div>
      <div className="mt-[18px] grid grid-cols-[repeat(auto-fill,minmax(270px,1fr))] gap-[18px]">
        {groups.map((g) => (
          <section key={g.c} className="card px-5 py-[18px]">
            <div className="flex items-center gap-2"><b className="font-jua text-[19px] font-normal">{g.c}</b><span className="pill t-vio">{g.rows.length}명</span></div>
            {g.rows.map((x, i) => (
              <div key={i} className="mt-1.5 flex gap-2.5 border-t border-line py-2 text-[13px]">
                <b className="flex-1">{x.id}</b><span className="num text-sub">{x.d} 돌파</span><span className="num text-faint">라피스 {x.lap}</span>
              </div>
            ))}
          </section>
        ))}
      </div>
    </>
  );
}
