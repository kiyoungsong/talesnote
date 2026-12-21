"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ArrowRight, BellRinging, Desktop, DownloadSimple, Image as ImageIcon, LockKey } from "@phosphor-icons/react";
import { useToast } from "@/components/toast";
import { H2 } from "@/components/ui";

/* ---------- 애드온 소개 ---------- */
export function AddonScreen() {
  const toast = useToast();
  const apps = [
    { n: "채팅 오버레이", os: "Windows", ver: "v6.0.0", tone: "t-vio", I: Desktop, d: "채팅 필터·색상, 키워드 알림, 경험치 추적, 던전 타이머, 필드 보스 알림, 일일·주간 숙제 추적" },
    { n: "에타 알림", os: "Windows", ver: "v1.2", tone: "t-green", I: BellRinging, d: "에타 레벨이 오르면 바로 알려줘요. 지켜볼 아이디를 여러 개 넣을 수 있어요." },
  ];
  return (
    <div className="grid grid-cols-[repeat(auto-fit,minmax(320px,1fr))] gap-[18px]">
      {apps.map(({ n, os, ver, tone, I, d }) => (
        <section key={n} className="card flex flex-col gap-2.5 p-6">
          <div className="flex items-center gap-2"><span className={`ico-badge ${tone}`}><I size={22} weight="bold" aria-hidden /></span><span className={`pill ${tone}`}>{os}</span><span className="pill bg-surface2 text-sub">{ver}</span></div>
          <div className="font-jua text-[26px]">{n}</div>
          <p className="m-0 leading-[1.7] text-sub">{d}</p>
          <div className="flex aspect-[16/8] flex-col items-center justify-center gap-1.5 rounded-2xl bg-surface2 text-faint"><ImageIcon size={30} weight="bold" aria-hidden />화면 미리보기 자리</div>
          <div className="mt-1 flex gap-2">
            <button type="button" className="btn btn-sm" onClick={() => toast("내려받기를 시작해요 (시안)")}><DownloadSimple size={15} weight="bold" aria-hidden /> 내려받기</button>
            <button type="button" className="ghost">사용법</button>
          </div>
        </section>
      ))}
      <Link href="/addon/baseball" className="card flex flex-col gap-2.5 p-6">
        <div className="flex items-center gap-2"><span className="ico-badge t-blue"><LockKey size={22} weight="bold" aria-hidden /></span><span className="pill t-blue">웹에서 바로</span></div>
        <div className="font-jua text-[26px]">기숙사 금고를 열어라!</div>
        <p className="m-0 leading-[1.7] text-sub">3자리 숫자야구 풀이기예요. 판정을 누르면 남은 후보와 다음에 부를 숫자를 알려줘요.</p>
        <span className="mt-auto inline-flex items-center gap-1 font-bold text-pri-ink">바로 쓰기 <ArrowRight size={14} weight="bold" aria-hidden /></span>
      </Link>
    </div>
  );
}

/* ---------- 금고 숫자야구 풀이 ---------- */
const ALL = (() => { const c: string[] = []; for (let a = 1; a < 10; a++) for (let b = 1; b < 10; b++) for (let d = 1; d < 10; d++) if (a !== b && b !== d && a !== d) c.push(`${a}${b}${d}`); return c; })();
const judge = (g: string, s: string) => { let S = 0, B = 0; for (let i = 0; i < 3; i++) { if (g[i] === s[i]) S++; else if (s.includes(g[i])) B++; } return `${S}S${B}B`; };
const RESULTS = ["0S0B", "0S1B", "0S2B", "0S3B", "1S0B", "1S1B", "1S2B", "2S0B", "3S0B"];

export function BaseballScreen() {
  const toast = useToast();
  const [hist, setHist] = useState<{ g: string; r: string }[]>([]);
  const cand = useMemo(() => hist.reduce((c, h) => c.filter((x) => judge(h.g, x) === h.r), ALL), [hist]);
  const next = useMemo(() => {
    if (!cand.length) return "—";
    if (cand.length > 60) return cand[0];
    let best = cand[0], bs = Infinity;
    for (const g of cand) { const m: Record<string, number> = {}; cand.forEach((c) => { const k = judge(g, c); m[k] = (m[k] || 0) + 1; }); const w = Math.max(...Object.values(m)); if (w < bs) { bs = w; best = g; } }
    return best;
  }, [cand]);
  const label = (r: string) => `${r[0]} 스트라이크 ${r[2]} 볼`;
  return (
    <div className="flex flex-wrap items-start gap-5">
      <section className="card flex-[1_1_360px] p-6 text-center">
        <div className="text-[13px] text-sub">다음에 부를 숫자</div>
        <div className="num font-jua text-7xl tracking-[8px] text-pri-ink">{next}</div>
        <div className="text-[13px] text-sub">남은 후보 <b className="num text-ink">{cand.length}</b>개</div>
        {cand.length > 0 ? (
          <div className="mt-[18px]">
            <div className="mb-2 text-[13px] text-sub">&quot;{next}&quot;의 판정을 눌러 주세요</div>
            <div className="flex flex-wrap justify-center gap-1.5">
              {RESULTS.map((r) => <button key={r} type="button" className="chip" onClick={() => { setHist([...hist, { g: next, r }]); if (r === "3S0B") toast("금고가 열렸어요!"); }}>{label(r)}</button>)}
            </div>
          </div>
        ) : <p className="down">조건에 맞는 숫자가 없어요. 판정을 다시 확인해 주세요.</p>}
        <button type="button" className="ghost mt-[18px]" onClick={() => setHist([])}>처음부터</button>
      </section>
      <section className="card flex-[1_1_300px] p-[22px]">
        <H2>지금까지</H2>
        {hist.map((h, i) => <div key={i} className="mt-1.5 flex gap-3 border-t border-line py-2.5"><span className="num text-faint">{i + 1}</span><b className="num">{h.g}</b><span className="pill t-vio">{h.r}</span></div>)}
        {!hist.length && <p className="text-sub">아직 부른 숫자가 없어요.</p>}
        {cand.length > 0 && cand.length <= 12 && <div className="mt-3 text-[13px] text-sub">남은 후보: <span className="num">{cand.join(", ")}</span></div>}
      </section>
    </div>
  );
}
