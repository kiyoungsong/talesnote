"use client";

import { useEffect, useMemo, useState } from "react";
import { DownloadSimple, Plus, X } from "@phosphor-icons/react";
import { A1, A2, CHARS, RANK, fmt, rng, type Server } from "@/lib/mock";
import { useToast } from "@/components/toast";
import { Chips, H2, Medal, Move, Note, Pager, SearchBox, Seg, cx } from "@/components/ui";
import { useApi } from "@/lib/use-api";
import { FEATURES } from "@/lib/features";
import Link from "next/link";

const SERVERS = ["하이아칸", "네냐플", "통합"] as const;

/* ---------- 에타 순위 ---------- */
type Row = { ref: number; rank: number; id: string; ch: string; lv: number; ess: number; gain: number | null; move: number | null };
type RankRes = { date: string | null; dates: string[]; cmpDate: string | null; total: number; serverTotal: number; rows: Row[] };

/** DB가 없을 때(로컬 시안) 쓰는 가짜 결과 */
function mockRank(sv: Server, ch: string, q: string, page: number): RankRes {
  const all = RANK[sv].rows.filter((p) => (ch === "전체" || p.ch === ch) && p.id.includes(q));
  return { date: null, dates: [], cmpDate: null, total: all.length, serverTotal: RANK[sv].total, rows: all.slice((page - 1) * 20, page * 20).map((r) => ({ ...r, ref: r.rank })) };
}

function useDebounced<T>(v: T, ms = 300) {
  const [d, setD] = useState(v);
  useEffect(() => { const t = setTimeout(() => setD(v), ms); return () => clearTimeout(t); }, [v, ms]);
  return d;
}

export function RankScreen() {
  const toast = useToast();
  const [sv, setSv] = useState<Server>("하이아칸");
  const [ch, setCh] = useState("전체");
  const [q, setQ] = useState("");
  const [cmp, setCmp] = useState<"어제" | "1주 전" | "1달 전">("어제");
  const [date, setDate] = useState("");
  const [page, setPage] = useState(1);
  const [sel, setSel] = useState<Row | null>(null);
  const dq = useDebounced(q);

  const params = new URLSearchParams({ server: sv, cmp, ch, q: dq, page: String(page), ...(date && { date }) });
  const api = useApi<RankRes>(`/api/eta/rank?${params}`);
  const top = useApi<RankRes>(`/api/eta/rank?${new URLSearchParams({ server: sv, cmp, ...(date && { date }) })}`);
  const res = api.nodb ? mockRank(sv, ch, dq, page) : api.data;
  const topRows = (top.nodb ? mockRank(sv, "전체", "", 1) : top.data)?.rows.slice(0, 3) ?? [];
  const pages = Math.max(1, Math.ceil((res?.total ?? 0) / 20));
  const s = sel ?? res?.rows[0] ?? null;

  const hist = useApi<{ d: string; ess: number }[]>(s && !api.nodb ? `/api/eta/user/${s.ref}` : null);
  const line = useMemo(() => {
    let pts: number[];
    if (hist.data?.length) pts = hist.data.map((h) => h.ess);
    else if (s && api.nodb) {
      const r = rng(s.rank * 13 + 3);
      pts = Array.from({ length: 30 }, () => (s.gain ?? 0) * (0.4 + r())).reduce<number[]>((a, d) => [...a, (a.at(-1) ?? s.ess * 0.9) + d], []);
    } else return "";
    if (pts.length < 2) pts = [pts[0] ?? 0, pts[0] ?? 0];
    const mn = Math.min(...pts), mx = Math.max(...pts), n = pts.length - 1;
    return pts.map((p, k) => `${((k / n) * 276 + 2).toFixed(1)},${(84 - ((p - mn) / (mx - mn || 1)) * 74).toFixed(1)}`).join(" ");
  }, [hist.data, s, api.nodb]);
  const h = hist.data;
  const g30 = h && h.length > 1 ? h[h.length - 1].ess - h[0].ess : s && api.nodb ? (s.gain ?? 0) * 28 : null;

  const reset = <T,>(f: (v: T) => void) => (v: T) => { f(v); setPage(1); setSel(null); };
  const shownDate = res?.date ? `${res.date}${res.date === res.dates[0] ? " (최신)" : ""}` : "";

  return (
    <>
      <div className="card flex flex-col gap-3 px-5 py-4">
        <div className="flex flex-wrap items-center gap-3">
          <Seg options={SERVERS} value={sv} onChange={reset(setSv)} label="서버" />
          <label className="fld flex-row items-center gap-2">비교
            <select className="inp w-auto px-3 py-2 text-sm" value={cmp} onChange={(e) => reset(setCmp)(e.target.value as typeof cmp)}>
              {(["어제", "1주 전", "1달 전"] as const).map((o) => <option key={o}>{o}</option>)}
            </select>
          </label>
          <label className="fld flex-row items-center gap-2">날짜
            <select className="inp w-auto px-3 py-2 text-sm" value={date || res?.date || ""} onChange={(e) => reset(setDate)(e.target.value)} disabled={!res?.dates.length}>
              {res?.dates.length ? res.dates.map((d, i) => <option key={d} value={d}>{d}{i === 0 ? " (최신)" : ""}</option>) : <option value="">{shownDate || "최신"}</option>}
            </select>
          </label>
          <SearchBox className="min-w-[200px] flex-1" value={q} onChange={(v) => { setQ(v); setPage(1); setSel(null); }} placeholder="아이디로 찾기" label="아이디 검색" />
        </div>
        <Chips options={["전체", ...CHARS]} value={ch} onChange={reset(setCh)} label="캐릭터" />
      </div>

      {api.nodb && <Note className="mt-3">DB가 연결되지 않아 시안용 예시 데이터를 보여주고 있어요.</Note>}
      {api.error && <Note tone="t-pink" className="mt-3">{api.error}</Note>}

      <div className="mt-[18px] grid gap-[18px] md:grid-cols-3">
        {topRows.map((p, i) => (
          <div key={p.ref} className="card flex items-center gap-3.5 px-5 py-[18px]">
            <Medal i={i} big />
            <div className="min-w-0 flex-1"><div className="truncate font-jua text-[21px]">{p.id}</div><div className="text-[13px] text-sub">{p.ch} · Lv.{p.lv}</div></div>
            <div className="text-right"><b className="num">{fmt(p.ess)}</b><div className="up num text-xs">{p.gain != null ? `+${fmt(p.gain)}` : ""}</div></div>
          </div>
        ))}
      </div>

      <div className="mt-[18px] flex flex-wrap items-start gap-5">
        <section className={cx("card flex-[999_1_620px] overflow-hidden pt-1.5 transition-opacity", api.loading && "opacity-60")} aria-busy={api.loading}>
          <div className="overflow-x-auto">
            <table className="tbl">
              <thead><tr><th>{ch === "전체" ? (sv === "통합" ? "통합 순위" : "순위") : `${ch} 순위`}</th><th>{cmp} 대비</th><th>아이디</th><th>캐릭터</th><th>에타</th><th className="r">보유 정수</th><th className="r">획득</th></tr></thead>
              <tbody>
                {res?.rows.map((p) => (
                  <tr key={p.ref} className={cx("cursor-pointer", s?.ref === p.ref && "sel")} tabIndex={0}
                    onClick={() => setSel(p)} onKeyDown={(e) => e.key === "Enter" && setSel(p)}>
                    <td className="num"><b>{p.rank}</b></td>
                    <td className="num text-xs">{p.move == null ? <span className="pill t-green px-1.5 text-[11px]">NEW</span> : <Move m={p.move} />}</td>
                    <td><b>{p.id}</b></td>
                    <td className="text-sub">{p.ch}</td><td className="font-bold text-pri-ink">Lv.{p.lv}</td><td className="r num">{fmt(p.ess)}</td>
                    <td className={cx("r num", (p.gain ?? 0) > 0 ? "up" : "same")}>{p.gain == null ? "–" : p.gain > 0 ? `+${fmt(p.gain)}` : fmt(p.gain)}</td>
                  </tr>
                ))}
                {res && !res.rows.length && <tr><td colSpan={7} className="py-10 text-center text-sub">조건에 맞는 모험가가 없어요.</td></tr>}
                {!res && <tr><td colSpan={7} className="py-10 text-center text-sub">불러오는 중이에요…</td></tr>}
              </tbody>
            </table>
          </div>
          <div className="flex flex-wrap items-center justify-between px-[18px] py-1">
            <span className="text-[13px] text-sub">{sv} {fmt(res?.serverTotal ?? 0)}명{res && res.total !== res.serverTotal ? ` 중 ${fmt(res.total)}명` : ""} · 20명씩</span>
            <Pager page={page} pages={pages} onPage={(p) => { setPage(p); setSel(null); }} />
          </div>
        </section>

        <aside className="card flex-[1_1_300px] p-[22px]" aria-live="polite">
          {s ? (
            <>
              <div className="text-xs text-sub">선택한 모험가</div>
              <div className="font-jua text-[26px]">{s.id}</div>
              <div className="text-[13px] text-sub">{s.ch} · {sv} · 에타 Lv.{s.lv}</div>
              <div className="mt-4 text-[13px] text-sub">최근 30일 보유 정수</div>
              <svg viewBox="0 0 280 90" width="100%" height="90" role="img" aria-label="최근 30일 정수 그래프">
                {line && <>
                  <polyline points={`2,88 ${line} 278,88`} fill="var(--chart-fill)" />
                  <polyline points={line} fill="none" stroke="var(--pri)" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
                </>}
              </svg>
              <div className="mt-3 grid grid-cols-2 gap-2.5">
                <div className="stat"><div className="text-xs text-sub">30일 획득</div><b className="num up text-lg">{g30 == null ? "–" : `+${fmt(g30)}`}</b></div>
                <div className="stat"><div className="text-xs text-sub">순위 변동</div><b className="num text-lg">{s.move == null ? "–" : <Move m={s.move} />}</b></div>
              </div>
              <button type="button" className="btn mt-3.5 w-full" onClick={() => toast(`'${s.id}'을(를) 성장 추적에 넣었어요`)}><Plus size={16} weight="bold" aria-hidden /> 성장 추적에 추가</button>
              <Link href="/eta/moves" className="mt-2.5 block text-center text-[13px] text-sub">진입·이탈 보기</Link>
            </>
          ) : <p className="text-sub">표에서 모험가를 골라 주세요.</p>}
        </aside>
      </div>
    </>
  );
}

/* ---------- 성장 추적 ---------- */
const PERIODS = ["1일", "1주일", "1개월", "3개월", "6개월", "전체"] as const;
const PER_DAYS: Record<(typeof PERIODS)[number], number> = { "1일": 1, "1주일": 7, "1개월": 30, "3개월": 90, "6개월": 183, "전체": 400 };
type WatchRes = { from: string | null; to: string | null; rows: { id: string; ch: string | null; lv0: number | null; lv1: number | null; e0: number | null; e1: number | null; r0: number | null; r1: number | null }[] };

export function WatchScreen() {
  const toast = useToast();
  const [ids, setIds] = useState<string[]>([]);
  const [sv, setSv] = useState<"하이아칸" | "네냐플">("하이아칸");
  const [per, setPer] = useState<(typeof PERIODS)[number]>("1개월");
  // 날짜를 직접 고르기 전에는 "가장 최근 수집일부터 N일 전"으로 서버가 계산해요
  const [range, setRange] = useState<{ from: string; to: string } | null>(null);
  const [add, setAdd] = useState("");
  const pickPer = (p: (typeof PERIODS)[number]) => { setPer(p); setRange(null); };
  const qs = new URLSearchParams({ server: sv, ids: ids.join(","), ...(range ?? { days: String(PER_DAYS[per]) }) });
  const api = useApi<WatchRes>(ids.length ? `/api/eta/watch?${qs}` : null);
  const shown = range ?? { from: api.data?.from ?? "", to: api.data?.to ?? "" };
  const rows = api.nodb || !ids.length
    ? ids.map((id, i) => {
        const r = rng(id.length * 97 + i);
        const lv0 = Math.floor(60 + r() * 35), lv1 = Math.min(100, lv0 + Math.floor(r() * 6));
        const e0 = Math.floor(2000 + r() * 40000), g = Math.floor(200 + r() * 4000), r0 = Math.floor(10 + r() * 900);
        return { id, ch: CHARS[Math.floor(r() * 19)] as string | null, lv0, lv1, e0, e1: e0 + g, r0, r1: Math.max(1, r0 - Math.floor(g / 40)) } as WatchRes["rows"][number];
      })
    : api.data?.rows ?? [];
  const submit = () => {
    const more = add.split(/[\n,\t]+/).map((s) => s.trim()).filter(Boolean);
    if (!more.length) return toast("아이디를 적어 주세요");
    setIds((v) => [...new Set([...v, ...more])].slice(0, 200));
    setAdd("");
  };
  const csv = () => {
    const head = "아이디,캐릭터,시작 레벨,끝 레벨,시작 정수,끝 정수,획득 정수,시작 순위,끝 순위";
    const body = rows.map((o) => [o.id, o.ch ?? "", o.lv0 ?? "", o.lv1 ?? "", o.e0 ?? "", o.e1 ?? "", o.e0 != null && o.e1 != null ? o.e1 - o.e0 : "", o.r0 ?? "", o.r1 ?? ""].join(","));
    const url = URL.createObjectURL(new Blob(["\ufeff" + [head, ...body].join("\n")], { type: "text/csv" }));
    const el = document.createElement("a"); el.href = url; el.download = `성장추적_${sv}_${shown.from}_${shown.to}.csv`; el.click(); URL.revokeObjectURL(url);
  };
  return (
    <div className="flex flex-wrap items-start gap-5">
      <section className="card flex flex-[1_1_340px] flex-col gap-3.5 p-[22px]">
        <H2>조건</H2>
        <Seg options={["하이아칸", "네냐플"] as const} value={sv} onChange={setSv} label="서버" />
        <Chips options={PERIODS} value={per} onChange={pickPer} label="기간" />
        <div className="grid grid-cols-2 gap-2.5">
          <label className="fld">시작<input type="date" value={shown.from} onChange={(e) => setRange({ ...shown, from: e.target.value })} /></label>
          <label className="fld">끝<input type="date" value={shown.to} onChange={(e) => setRange({ ...shown, to: e.target.value })} /></label>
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
        <p className="m-0 text-xs text-faint">한 번에 200명까지 볼 수 있어요.{api.data?.from && ` 실제 비교 날짜: ${api.data.from} → ${api.data.to}`}</p>
      </section>
      <section className="card flex-[999_1_620px] overflow-hidden pt-[18px] pb-1.5">
        <div className="flex items-center gap-2.5 px-5 pb-1.5"><H2>{per} 동안의 변화</H2><span className="flex-1" />
          <button type="button" className="ghost" onClick={csv} disabled={!rows.length}><DownloadSimple size={15} weight="bold" aria-hidden /> CSV 내려받기</button></div>
        <div className="overflow-x-auto">
          <table className="tbl">
            <thead><tr><th>아이디</th><th>캐릭터</th><th>에타 레벨</th><th className="r">보유 정수</th><th className="r">획득 정수</th><th className="r">전체 순위</th></tr></thead>
            <tbody>
              {rows.map((o) => {
                const none = o.lv0 == null && o.lv1 == null;
                const g = o.e0 != null && o.e1 != null ? o.e1 - o.e0 : null;
                return (
                  <tr key={o.id}>
                    <td><b>{o.id}</b></td><td className="text-sub">{o.ch ?? "–"}</td>
                    {none ? <td colSpan={4} className="text-sub">이 기간 순위 기록이 없어요. 아이디와 서버를 확인해 주세요.</td> : <>
                      <td>{o.lv0 != null ? `Lv.${o.lv0}` : "–"} → <b className="text-pri-ink">{o.lv1 != null ? `Lv.${o.lv1}` : "–"}</b></td>
                      <td className="r num">{o.e1 != null ? fmt(o.e1) : "–"}</td>
                      <td className="r num up">{g != null ? `+${fmt(g)}` : "–"}</td>
                      <td className="r num">{o.r0 ?? "–"}위 → <b>{o.r1 ?? "–"}위</b> {o.r0 != null && o.r1 != null && <Move m={o.r0 - o.r1} />}</td>
                    </>}
                  </tr>
                );
              })}
              {api.loading && <tr><td colSpan={6} className="py-4 text-center text-sub">불러오는 중이에요…</td></tr>}
              {!rows.length && <tr><td colSpan={6} className="py-10 text-center text-sub">왼쪽에 아이디를 넣으면 기간 동안의 변화를 보여줘요.</td></tr>}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

/* ---------- 진입·이탈 ---------- */
type MoveItem = { kind: "in" | "out"; server: string; ref: number; id: string; ch: string; lv: number; ess: number; rank: number };
type MovesRes = { date: string | null; prev: string | null; dates: string[]; rows: MoveItem[] };

function mockMoves(): MovesRes {
  const r = rng(11);
  const nm = () => A1[Math.floor(r() * 20)] + A2[Math.floor(r() * 20)];
  const rows: MoveItem[] = [];
  for (const server of ["하이아칸", "네냐플"])
    for (const kind of ["in", "in", "in", "out", "out"] as const)
      rows.push({ kind, server, ref: rows.length, id: nm(), ch: CHARS[Math.floor(r() * 19)], lv: 1 + Math.floor(r() * 5), ess: Math.floor(r() * 200), rank: Math.floor(6000 + r() * 900) });
  return { date: null, prev: null, dates: [], rows };
}

export function MovesScreen() {
  const [sv, setSv] = useState<"하이아칸" | "네냐플">("하이아칸");
  const [date, setDate] = useState("");
  const [q, setQ] = useState("");
  const api = useApi<MovesRes>(`/api/eta/moves${date ? `?date=${date}` : ""}`);
  const res = api.nodb ? mockMoves() : api.data;
  const mine = (res?.rows ?? []).filter((x) => x.server === sv && x.id.includes(q.trim()));
  const tables = [
    { title: "순위 진입", tone: "t-green", kind: "in" as const, rankHead: "진입 순위", cls: "up", empty: "새로 들어온 모험가가 없어요." },
    { title: "순위 이탈", tone: "t-pink", kind: "out" as const, rankHead: "마지막 순위", cls: "down", empty: "순위에서 빠진 모험가가 없어요." },
  ];
  return (
    <>
      <div className="card flex flex-wrap items-center gap-3 px-5 py-4">
        <Seg options={["하이아칸", "네냐플"] as const} value={sv} onChange={setSv} label="서버" />
        <label className="fld flex-row items-center gap-2">기준 날짜
          <select className="inp w-auto px-3 py-2 text-sm" value={date || res?.date || ""} onChange={(e) => setDate(e.target.value)} disabled={!res?.dates.length}>
            {res?.dates.length ? res.dates.map((d, i) => <option key={d} value={d}>{d}{i === 0 ? " (최신)" : ""}</option>) : <option value="">최신</option>}
          </select>
        </label>
        <SearchBox className="min-w-[220px] flex-1" value={q} onChange={setQ} placeholder="아이디로 찾기" label="아이디 검색" />
      </div>
      {res?.prev && <p className="mt-2.5 mb-0 px-1 text-[13px] text-sub">{res.prev} → {res.date} 사이의 변화예요.</p>}
      {api.nodb && <Note className="mt-3">DB가 연결되지 않아 시안용 예시 데이터를 보여주고 있어요.</Note>}
      {api.error && <Note tone="t-pink" className="mt-3">{api.error}</Note>}
      <div className={cx("mt-[18px] flex flex-wrap items-start gap-5 transition-opacity", api.loading && "opacity-60")}>
        {tables.map((t) => {
          const rows = mine.filter((x) => x.kind === t.kind).sort((a, b) => a.rank - b.rank);
          return (
            <section key={t.title} className="card flex-[1_1_380px] overflow-hidden pt-5 pb-2">
              <div className="flex items-center gap-2 px-5 pb-1.5"><h2 className="h2">{t.title}</h2><span className={cx("pill", t.tone)}>{rows.length}명</span></div>
              <div className="max-h-[560px] overflow-auto">
                <table className="tbl">
                  <thead><tr><th>아이디</th><th>캐릭터</th><th>에타</th><th className="r">정수</th><th className="r">{t.rankHead}</th></tr></thead>
                  <tbody>
                    {rows.map((x) => (
                      <tr key={x.ref}><td><b>{x.id}</b></td><td className="text-sub">{x.ch}</td><td className="font-bold text-pri-ink">Lv.{x.lv}</td><td className="r num">{fmt(x.ess)}</td><td className={cx("r num", t.cls)}>{fmt(x.rank)}위</td></tr>
                    ))}
                    {res && !rows.length && <tr><td colSpan={5} className="py-8 text-center text-sub">{t.empty}</td></tr>}
                    {!res && <tr><td colSpan={5} className="py-8 text-center text-sub">불러오는 중이에요…</td></tr>}
                  </tbody>
                </table>
              </div>
            </section>
          );
        })}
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
  const api = useApi<{ dates: string[]; series: Record<string, number[]> }>(`/api/eta/population?${new URLSearchParams({ server: sv, per, band })}`);
  const days = per === "1주일" ? 7 : per === "1개월" ? 30 : per === "3개월" ? 90 : 180;
  const mock = Object.fromEntries(CHARS.map((c, i) => { let v = 200 + (i % 6) * 90 + r() * 150; return [c, Array.from({ length: days }, () => Math.round(v += (r() - 0.35) * 4))]; }));
  const data = api.data && !api.nodb ? api.data.series : api.nodb ? mock : {};
  const raw = on.map((c) => data[c] ?? []);
  const series = y === "증감" ? raw.map((s) => s.map((v) => v - (s[0] ?? 0))) : raw;
  const len = Math.max(2, ...series.map((s) => s.length));
  const all = series.flat();
  const mn = all.length ? Math.min(...all) : 0, mx = all.length ? Math.max(...all) : 1, W = 760, H = 240;
  const path = (s: number[]) => s.map((v, k) => `${((k / (len - 1)) * W).toFixed(1)},${(H - 10 - ((v - mn) / (mx - mn || 1)) * (H - 30)).toFixed(1)}`).join(" ");
  const cards = CHARS.map((c) => {
    const s = data[c] ?? [];
    const n = s.at(-1) ?? 0, f = s[0] ?? 0;
    return { c, n, d: f ? Math.round(((n - f) / f) * 1000) / 10 : 0 };
  });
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
          <p className="text-xs text-faint">레벨 구간을 넘은 기록으로 거꾸로 계산할 예정이에요. 지금 숫자는 예시예요.</p>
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
type BtRow = { d: string; server: string; ref: number; id: string; ch: string; lv: number; ess: number };
type BtRes = { from: string | null; to: string | null; rows: BtRow[] };

function mockBreak(level: number): BtRes {
  const r = rng(level);
  const rows: BtRow[] = Array.from({ length: 24 }, (_, i) => ({
    d: `2026-12-${String(1 + Math.floor(r() * 21)).padStart(2, "0")}`, server: r() < 0.8 ? "하이아칸" : "네냐플", ref: i,
    id: A1[Math.floor(r() * 20)] + A2[Math.floor(r() * 20)], ch: CHARS[Math.floor(r() * 19)], lv: level, ess: Math.floor(r() * 900),
  }));
  return { from: null, to: null, rows };
}

export function BreakthroughScreen() {
  const [sv, setSv] = useState<"하이아칸" | "네냐플">("하이아칸");
  const [band, setBand] = useState("81");
  const [per, setPer] = useState("1개월");
  const [ch, setCh] = useState("전체");
  const [q, setQ] = useState("");
  const api = useApi<BtRes>(`/api/eta/breakthrough?${new URLSearchParams({ level: band, per })}`);
  const res = api.nodb ? mockBreak(+band) : api.data;
  const rows = (res?.rows ?? []).filter((x) => x.server === sv && (ch === "전체" || x.ch === ch) && x.id.includes(q.trim()));
  const groups = CHARS.map((c) => ({ c, rows: rows.filter((x) => x.ch === c) })).filter((g) => g.rows.length).sort((a, b) => b.rows.length - a.rows.length);
  const md = (d: string) => `${Number(d.slice(5, 7))}.${Number(d.slice(8, 10))}`;
  return (
    <>
      <div className="card flex flex-col gap-3 px-5 py-4">
        <div className="flex flex-wrap items-center gap-3">
          <Seg options={["하이아칸", "네냐플"] as const} value={sv} onChange={setSv} label="서버" />
          <span className="text-[13px] text-sub">돌파 레벨</span>
          <Chips options={["21", "41", "61", "81", "91"]} value={band} onChange={setBand} label="돌파 레벨" render={(o) => <>Lv.{o}</>} />
          <Chips options={["1주일", "1개월", "3개월", "전체"]} value={per} onChange={setPer} label="기간" />
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <SearchBox className="min-w-[200px] flex-1" value={q} onChange={setQ} placeholder="아이디로 찾기" label="아이디 검색" />
        </div>
        <Chips options={["전체", ...CHARS]} value={ch} onChange={setCh} label="캐릭터" />
      </div>
      <div className="mt-2.5 flex flex-wrap items-center gap-2 px-1 text-[13px] text-sub">
        {res?.from && <span>{res.from} ~ {res.to} 동안 Lv.{band}을 넘은 모험가</span>}
        <span className="pill t-vio">{rows.length}명</span>
      </div>
      {api.nodb && <Note className="mt-3">DB가 연결되지 않아 시안용 예시 데이터를 보여주고 있어요.</Note>}
      {api.error && <Note tone="t-pink" className="mt-3">{api.error}</Note>}
      <div className={cx("mt-[18px] grid grid-cols-[repeat(auto-fill,minmax(270px,1fr))] gap-[18px] transition-opacity", api.loading && "opacity-60")}>
        {groups.map((g) => (
          <section key={g.c} className="card px-5 py-[18px]">
            <div className="flex items-center gap-2"><b className="font-jua text-[19px] font-normal">{g.c}</b><span className="pill t-vio">{g.rows.length}명</span></div>
            {g.rows.map((x) => (
              <div key={x.ref + x.d} className="mt-1.5 flex gap-2.5 border-t border-line py-2 text-[13px]">
                <b className="flex-1 truncate">{x.id}</b><span className="num text-sub">{md(x.d)} 돌파</span><span className="num text-faint">정수 {fmt(x.ess)}</span>
              </div>
            ))}
          </section>
        ))}
      </div>
      {res && !groups.length && <p className="card mt-[18px] p-10 text-center text-sub">이 기간에 Lv.{band}을 넘은 모험가가 없어요.</p>}
      {!res && <p className="mt-[18px] text-center text-sub">불러오는 중이에요…</p>}
    </>
  );
}
