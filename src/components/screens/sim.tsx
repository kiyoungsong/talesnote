"use client";

import { useState } from "react";
import { DiceFive, Gift, ShoppingCart } from "@phosphor-icons/react";
import { useToast } from "@/components/toast";
import { H2, Note, Seg, cx } from "@/components/ui";
import { fmt } from "@/lib/mock";

const GAMBLE_NOTE = "여기서 나온 결과가 게임에서도 나온다는 뜻은 아니에요. 확률형 아이템에 너무 많이 쓰고 있다면 한국도박문제예방치유원(국번 없이 1336)에서 상담받을 수 있어요.";

/* ---------- 인크립트 (설정 + 굴리기 + 기록) ---------- */
type Log = { n: number; ok: boolean; from: number; to: number; p: number };
const rate = (lv: number) => Math.max(5, 90 - lv * 7);

export function EncryptScreen() {
  const toast = useToast();
  const [kind, setKind] = useState<"비아누" | "에타">("비아누");
  const [goal, setGoal] = useState(10);
  const [disc, setDisc] = useState(false);
  const [run, setRun] = useState({ cur: 0, tries: 0, cost: 0, log: [] as Log[] });
  const each = Math.round((kind === "비아누" ? 120 : 200) * (disc ? 0.8 : 1));

  const roll = (n: number) => {
    const s = { ...run, log: [...run.log] };
    for (let k = 0; k < n && s.cur < goal; k++) {
      const p = rate(s.cur);
      const ok = Math.random() * 100 < p;
      s.tries++; s.cost += each;
      const from = s.cur;
      if (ok) s.cur++;
      s.log.push({ n: s.tries, ok, from, to: s.cur, p });
    }
    if (s.log.length > 200) s.log = s.log.slice(-200);
    setRun(s);
    if (s.cur >= goal && run.cur < goal) toast(`+${goal} 달성! ${s.tries}번 만에 성공했어요`);
  };

  return (
    <>
      <div className="flex flex-wrap items-start gap-5">
        <section className="card flex flex-[1_1_360px] flex-col gap-4 p-[22px]">
          <H2>설정</H2>
          <Seg options={["비아누", "에타"] as const} value={kind} onChange={setKind} label="종류" />
          <label className="fld">목표 단계
            <select value={goal} onChange={(e) => { const g = +e.target.value; setGoal(g); setRun((r) => ({ ...r, cur: Math.min(r.cur, g) })); }}>{[5, 8, 10, 12, 15].map((g) => <option key={g} value={g}>{g}</option>)}</select>
          </label>
          <label className="check px-0 py-1"><input type="checkbox" checked={disc} onChange={(e) => setDisc(e.target.checked)} />20% 할인 적용</label>
          <div className="stat"><div className="text-xs text-sub">단계별 성공 확률 (예시)</div>
            <div className="num mt-1 text-xs leading-[1.8]">{Array.from({ length: goal }, (_, i) => <span key={i}>+{i + 1} <b className="text-pri-ink">{rate(i)}%</b>{i < goal - 1 ? " · " : ""}</span>)}</div>
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="button" className="btn" onClick={() => roll(1)}><DiceFive size={16} weight="bold" aria-hidden /> 1번 굴리기</button>
            <button type="button" className="ghost" onClick={() => roll(10)}>10번</button>
            <button type="button" className="ghost" onClick={() => roll(5000)}>목표까지</button>
            <button type="button" className="ghost" onClick={() => setRun({ cur: 0, tries: 0, cost: 0, log: [] })}>초기화</button>
          </div>
        </section>
        <div className="flex flex-[999_1_560px] flex-col gap-[18px]" aria-live="polite">
          <div className="grid grid-cols-[repeat(auto-fit,minmax(150px,1fr))] gap-3">
            <div className="card p-[18px]"><div className="text-[13px] text-sub">현재 단계</div><div className="num font-jua text-4xl text-pri-ink">+{run.cur}<span className="text-base text-sub"> / {goal}</span></div></div>
            <div className="card p-[18px]"><div className="text-[13px] text-sub">시도</div><div className="num font-jua text-4xl">{run.tries}<span className="text-base"> 번</span></div></div>
            <div className="card p-[18px]"><div className="text-[13px] text-sub">누적 비용</div><div className="num font-jua text-4xl">{fmt(run.cost)}<span className="text-base"> 만</span></div></div>
          </div>
          <div className="h-3 overflow-hidden rounded-full bg-surface2" role="progressbar" aria-valuemin={0} aria-valuemax={goal} aria-valuenow={run.cur} aria-label="목표까지 진행">
            <div className="h-full rounded-full bg-pri" style={{ width: `${(run.cur / goal) * 100}%` }} />
          </div>
          <section className="card px-[22px] py-5">
            <div className="flex items-center"><H2>기록</H2><span className="flex-1" /><button type="button" className="ghost px-3.5 py-1.5" onClick={() => toast("기록을 복사했어요 (시안)")}>기록 복사</button></div>
            <div className="mt-2 max-h-[260px] overflow-auto text-[13px]">
              {run.log.slice(-40).reverse().map((l) => (
                <div key={l.n} className="flex gap-2.5 border-t border-line py-[7px]">
                  <span className="num w-14 text-faint">#{l.n}</span><span className={cx("w-10", l.ok ? "up" : "down")}>{l.ok ? "성공" : "실패"}</span>
                  <span className="num">+{l.from} → +{l.to}</span><span className="num ml-auto text-faint">{l.p}%</span>
                </div>
              ))}
              {!run.log.length && <p className="p-6 text-center text-sub">아직 굴린 기록이 없어요.</p>}
            </div>
          </section>
          <Note>{GAMBLE_NOTE}</Note>
        </div>
      </div>
      <Note tone="t-blue" className="mt-4">재분배, 코어 강화, 신조 렐릭, 장비 강화, 시에나 증폭·기운, 에이라의 망치도 이 &quot;설정 + 굴리기 + 기록&quot; 틀을 써요.</Note>
    </>
  );
}

/* ---------- 뚜뚜 상자 ---------- */
const BOX_ITEMS: [name: string, p: number, tone: string][] = [
  ["별빛 날개", 0.5, "t-pink"], ["젤리 왕관", 1, "t-yel"], ["구름 망토", 2, "t-blue"], ["리본 모자", 4, "t-vio"], ["반짝이 염색약", 8, "t-green"], ["행운 포션", 12, "t-blue"], ["경험치 쿠폰", 20, "t-green"], ["쿠시 주머니", 52.5, "t-yel"],
];
const TOTAL_P = BOX_ITEMS.reduce((a, i) => a + i[1], 0);
const pick = () => { let x = Math.random() * TOTAL_P; for (const it of BOX_ITEMS) { x -= it[1]; if (x <= 0) return it[0]; } return BOX_ITEMS[BOX_ITEMS.length - 1][0]; };
const toneOf = (n: string) => BOX_ITEMS.find((i) => i[0] === n)?.[2] ?? "t-blue";

export function TutuScreen() {
  const toast = useToast();
  const [ver, setVer] = useState<"뚜뚜 Ver.Ⅸ" | "젤리킹 Ver.1">("뚜뚜 Ver.Ⅸ");
  const [sort, setSort] = useState<"확률순" | "많이 얻은 순" | "이름순">("확률순");
  const [st, setSt] = useState({ boxes: 0, opened: 0, got: {} as Record<string, number>, last: [] as string[] });
  const open = (n: number | "all") => {
    if (!st.boxes) return toast("먼저 상자를 사 주세요");
    const k = Math.min(n === "all" ? st.boxes : n, st.boxes);
    const got = { ...st.got }; const last: string[] = [];
    for (let i = 0; i < k; i++) { const g = pick(); got[g] = (got[g] || 0) + 1; if (last.length < 10) last.push(g); }
    setSt({ boxes: st.boxes - k, opened: st.opened + k, got, last });
  };
  let rows = BOX_ITEMS.map(([n, p, t]) => ({ n, p, t, c: st.got[n] || 0 }));
  if (sort === "많이 얻은 순") rows = [...rows].sort((a, b) => b.c - a.c);
  if (sort === "이름순") rows = [...rows].sort((a, b) => a.n.localeCompare(b.n));
  return (
    <div className="flex flex-wrap items-start gap-5">
      <section className="card flex flex-[1_1_340px] flex-col gap-3.5 p-[22px]">
        <H2>상자</H2>
        <Seg options={["뚜뚜 Ver.Ⅸ", "젤리킹 Ver.1"] as const} value={ver} onChange={setVer} label="회차" />
        <div className="grid grid-cols-2 gap-2.5">
          <div className="stat"><div className="text-xs text-sub">남은 상자</div><b className="num text-lg">{st.boxes}개</b></div>
          <div className="stat"><div className="text-xs text-sub">쓴 금액</div><b className="num text-lg">{fmt((st.boxes + st.opened) * 2900)}원</b></div>
        </div>
        <div className="flex flex-wrap gap-2">
          {[1, 10].map((n) => <button key={n} type="button" className="ghost" onClick={() => setSt({ ...st, boxes: st.boxes + n })}><ShoppingCart size={15} weight="bold" aria-hidden /> {n}개 사기</button>)}
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" className="btn" onClick={() => open(1)}><Gift size={16} weight="bold" aria-hidden /> 1개 열기</button>
          <button type="button" className="btn" onClick={() => open(10)}>10개 열기</button>
          <button type="button" className="ghost" onClick={() => open("all")}>전부 열기</button>
        </div>
        {st.last.length > 0 && (
          <div className="rounded-2xl bg-surface2 p-3" aria-live="polite">
            <div className="mb-1.5 text-xs text-sub">방금 나온 것</div>
            <div className="flex flex-wrap gap-1.5">{st.last.map((n, i) => <span key={i} className={cx("pill", toneOf(n))}>{n}</span>)}</div>
          </div>
        )}
        <Note>가격과 확률은 시안용 예시예요. 실제 결제와는 관계없어요. {GAMBLE_NOTE}</Note>
      </section>
      <section className="card flex-[999_1_560px] overflow-hidden pt-5 pb-2">
        <div className="flex flex-wrap items-center gap-2.5 px-5 pb-2"><H2>얻은 아이템</H2><span className="text-[13px] text-sub">{st.opened}개 열었어요</span><span className="flex-1" />
          <Seg options={["확률순", "많이 얻은 순", "이름순"] as const} value={sort} onChange={setSort} label="정렬" /></div>
        <table className="tbl">
          <thead><tr><th>아이템</th><th className="r">확률</th><th className="r">얻은 수</th><th className="w-[35%]">비율</th></tr></thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.n}>
                <td><span className={cx("pill", r.t)}>{r.n}</span></td><td className="r num text-sub">{r.p}%</td><td className="r num"><b>{r.c}</b></td>
                <td><div className="h-2 rounded-full bg-surface2"><div className="h-full rounded-full bg-pri" style={{ width: `${st.opened ? (r.c / st.opened) * 100 : 0}%` }} /></div></td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  );
}
