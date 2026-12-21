"use client";

import { useState } from "react";
import { useToast } from "@/components/toast";
import { Chips, Note, Seg, cx } from "@/components/ui";
import { fmt } from "@/lib/mock";

/* ---------- 사냥터 1킬 (입력 + 결과) ---------- */
const FIELDS = [["시오칸하임 대장간", 24500000], ["골고다 협곡", 31000000], ["공허의 영역", 18800000]] as const;
const BONUS: [key: string, label: string, opts: number[]][] = [
  ["gem", "강화석 부가", [0, 45, 46, 47, 48]], ["fever", "피버", [0, 8, 10, 13]], ["undead", "언데드", [0, 11, 13, 15]], ["title", "칭호", [0, 15, 20]], ["snipe", "저격 연마", [25, 31, 37, 40]],
];
const INIT = { f: 0, mode: "1타 대미지" as "1타 대미지" | "에타 레벨", lv: 90, dmg: 2500000, hits: 5, b: { gem: 45, fever: 10, undead: 0, title: 15, snipe: 25 } as Record<string, number> };

export function OneKillScreen() {
  const toast = useToast();
  const [st, setSt] = useState(INIT);
  const HP = FIELDS[st.f][1];
  const sum = Object.values(st.b).reduce((a, v) => a + v, 0);
  const one = st.mode === "에타 레벨" ? st.lv * 28000 : st.dmg;
  const base = one * st.hits, total = base * (1 + sum / 100), pct = (total / HP) * 100, kill = total >= HP;
  const R = 2 * Math.PI * 46;
  return (
    <>
      <div className="flex flex-wrap items-start gap-5">
        <section className="card flex flex-[999_1_600px] flex-col gap-[18px] p-[22px]">
          <Chips options={FIELDS.map((f) => f[0])} value={FIELDS[st.f][0]} onChange={(v) => setSt({ ...st, f: FIELDS.findIndex((f) => f[0] === v) })} label="사냥터" />
          <div><Seg options={["1타 대미지", "에타 레벨"] as const} value={st.mode} onChange={(mode) => setSt({ ...st, mode })} label="입력 방식" /></div>
          <div className="grid grid-cols-[repeat(auto-fit,minmax(160px,1fr))] gap-3">
            {st.mode === "에타 레벨"
              ? <label className="fld">에타 레벨<input type="number" min={1} max={100} value={st.lv} onChange={(e) => setSt({ ...st, lv: +e.target.value })} /></label>
              : <label className="fld">1타 대미지<input type="number" value={st.dmg} onChange={(e) => setSt({ ...st, dmg: +e.target.value })} /></label>}
            <label className="fld">스킬 타수
              <select value={st.hits} onChange={(e) => setSt({ ...st, hits: +e.target.value })}>{[4, 5, 6].map((h) => <option key={h} value={h}>{h}타</option>)}</select>
            </label>
          </div>
          <div>
            <h2 className="h2 mb-2.5 text-lg">추가 대미지</h2>
            <div className="grid grid-cols-[repeat(auto-fit,minmax(120px,1fr))] gap-2.5">
              {BONUS.map(([k, label, opts]) => (
                <label key={k} className="fld text-xs">{label}
                  <select value={st.b[k]} onChange={(e) => setSt({ ...st, b: { ...st.b, [k]: +e.target.value } })}>{opts.map((o) => <option key={o} value={o}>{o}%</option>)}</select>
                </label>
              ))}
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="button" className="ghost" onClick={() => toast("조건이 담긴 링크를 복사했어요 (시안)")}>이 조건 링크 복사</button>
            <button type="button" className="ghost" onClick={() => setSt(INIT)}>처음 값으로</button>
          </div>
        </section>
        <aside className="card flex-[1_1_340px] p-6" aria-live="polite">
          <div className="flex items-center gap-4">
            <div className="relative size-[110px] flex-none">
              <svg width="110" height="110" viewBox="0 0 110 110" aria-hidden>
                <circle cx="55" cy="55" r="46" fill="none" stroke="var(--surface2)" strokeWidth="11" />
                <circle cx="55" cy="55" r="46" fill="none" stroke={kill ? "var(--good)" : "var(--pri)"} strokeWidth="11" strokeLinecap="round" strokeDasharray={`${(R * Math.min(pct, 100)) / 100} ${R}`} transform="rotate(-90 55 55)" />
              </svg>
              <b className="num absolute inset-0 flex items-center justify-center text-xl">{Math.min(pct, 999).toFixed(1)}%</b>
            </div>
            <div>
              <div className="text-[13px] text-sub">HP {fmt(HP)} 기준</div>
              <div className={cx("font-jua text-[26px]", kill && "text-good")}>{kill ? "한 번에 잡아요" : `${Math.ceil(HP / total)}번 공격해야 해요`}</div>
            </div>
          </div>
          <div className="mt-[18px] grid grid-cols-2 gap-2.5">
            <div className="stat"><div className="text-xs text-sub">한 번 공격 대미지</div><b className="num text-lg">{fmt(total)}</b></div>
            <div className="stat"><div className="text-xs text-sub">1킬까지</div><b className="num text-lg">{kill ? "충분해요" : `${fmt(HP - total)} 부족`}</b></div>
          </div>
          <div className="mt-4 flex flex-col gap-1.5 border-t border-line pt-3 text-[13px]">
            <div className="flex justify-between"><span className="text-sub">1타 × 타수</span><b className="num">{fmt(base)}</b></div>
            <div className="flex justify-between"><span className="text-sub">추가 대미지 합</span><b className="num">+{sum}%</b></div>
          </div>
          <p className="mt-3 mb-0 text-xs text-faint">시안용 단순식이에요. 실제 공식으로 바꿔야 해요.</p>
        </aside>
      </div>
      <Note className="mt-4">장비 재료, 상속서, 인크립트 최적화, 무기 강화 대미지, 에타, 계수·대미지 계산기도 &quot;왼쪽 입력 + 오른쪽 결과&quot; 틀을 써요.</Note>
    </>
  );
}

/* ---------- 경험치 버프 (체크 + 합계, 같이 못 쓰는 버프 잠금) ---------- */
const BUFFS: [name: string, pct: number, group?: string][] = [
  ["경험치 증폭제", 50, "a"], ["고급 경험치 증폭제", 100, "a"], ["PC방 혜택", 30], ["프리미엄 패스", 20], ["길드 버프", 10], ["이벤트 경험치", 100, "b"],
  ["주말 경험치 2배", 100, "b"], ["펫 경험치", 15], ["소울 링크 경험치", 8], ["칭호 경험치", 5], ["에타 보너스", 12], ["파티 보너스", 20],
];

export function ExpBuffScreen() {
  const [base, setBase] = useState(100000);
  const [on, setOn] = useState([0, 2, 4, 7]);
  const groups: Record<string, number> = {};
  on.forEach((i) => { const g = BUFFS[i][2]; if (g) groups[g] = i; });
  const mult = on.reduce((m, i) => m * (1 + BUFFS[i][1] / 100), 1);
  return (
    <>
      <div className="flex flex-wrap items-start gap-5">
        <section className="card flex-[999_1_600px] p-[22px]">
          <label className="fld max-w-[280px]">사냥터 기본 경험치<input type="number" value={base} onChange={(e) => setBase(+e.target.value)} /></label>
          <h2 className="h2 mt-[18px] mb-2 text-lg">버프</h2>
          <div className="grid grid-cols-[repeat(auto-fill,minmax(230px,1fr))] gap-1">
            {BUFFS.map(([name, p, g], i) => {
              const locked = !!g && groups[g] !== undefined && groups[g] !== i;
              return (
                <label key={name} className={cx("check", locked && "locked")} title={locked ? "같이 쓸 수 없는 버프가 켜져 있어요" : undefined}>
                  <input type="checkbox" checked={on.includes(i)} disabled={locked} onChange={(e) => setOn(e.target.checked ? [...on, i] : on.filter((x) => x !== i))} />
                  <span className="flex-1">{name}</span><span className="pill t-vio">×{(1 + p / 100).toFixed(2)}</span>
                  {locked && <span className="text-[11px] text-faint">잠김</span>}
                </label>
              );
            })}
          </div>
          <p className="mt-2.5 mb-0 text-xs text-faint">같이 쓸 수 없는 버프는 하나를 켜면 나머지가 자동으로 잠겨요.</p>
        </section>
        <aside className="card flex-[1_1_320px] p-6" aria-live="polite">
          <div className="text-[13px] text-sub">최종 배율</div>
          <div className="num font-jua text-[44px] text-pri-ink">×{mult.toFixed(2)}</div>
          <div className="stat mt-2"><div className="text-xs text-sub">한 마리 경험치</div><b className="num text-lg">{fmt(base * mult)}</b></div>
          <div className="mt-4 flex flex-col gap-1.5 text-[13px]">
            <div className="flex justify-between"><span className="text-sub">기본</span><b className="num">{fmt(base)}</b></div>
            {on.map((i) => <div key={i} className="flex justify-between"><span className="text-sub">× {BUFFS[i][0]}</span><b className="num">{(1 + BUFFS[i][1] / 100).toFixed(2)}</b></div>)}
          </div>
        </aside>
      </div>
      <Note className="mt-4">레어 버프, 명중 계산기, 주간 시드 한도도 이 &quot;체크 + 합계&quot; 틀을 써요.</Note>
    </>
  );
}
