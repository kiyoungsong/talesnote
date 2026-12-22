"use client";

import { useState } from "react";
import { useGameData, type SkillBlock } from "@/lib/gamedata";
import { Chips, H2, Note, SearchBox, Seg, cx } from "@/components/ui";

function Loading({ error }: { error: boolean }) {
  return <p className="card p-10 text-center text-sub">{error ? "데이터를 불러오지 못했어요. 새로고침해 주세요." : "불러오는 중이에요…"}</p>;
}
const norm = (s: string) => s.replace(/\s+/g, "").toLowerCase();

/* ───────────── 스킬 정보 ───────────── */
function Table({ rows }: { rows: string[][] }) {
  const [head, ...body] = rows;
  return (
    <div className="mt-2 overflow-x-auto rounded-xl border border-line">
      <table className="tbl text-[13px]">
        <thead><tr>{head.map((h, i) => <th key={i} className={i ? "r" : ""}>{h}</th>)}</tr></thead>
        <tbody>{body.map((r, i) => <tr key={i}>{r.map((c, k) => <td key={k} className={cx("num", k > 0 && "r")}>{c}</td>)}</tr>)}</tbody>
      </table>
    </div>
  );
}

const hasPower = (blocks: SkillBlock[]) => blocks.some((b) => b.t?.[0]?.some((h) => h.includes("위력")));

export function SkillScreen() {
  const { data, error } = useGameData("skill-info");
  const mastery = useGameData("mastery-info");
  const [ch, setCh] = useState("루시안");
  const [q, setQ] = useState("");
  const [powerOnly, setPowerOnly] = useState(false);
  if (!data) return <Loading error={error} />;
  const key = data.chars.find((c) => c.name === ch)?.key;
  const skills = data.skills.filter((s) => s.c === key && (!powerOnly || hasPower(s.blocks)) &&
    (!q.trim() || norm(s.name + s.blocks.map((b) => b.p ?? "").join(" ")).includes(norm(q))));
  const ms = mastery.data?.chars[ch] ?? [];
  return (
    <>
      <div className="card flex flex-col gap-3 px-5 py-4">
        <Chips options={data.chars.map((c) => c.name)} value={ch} onChange={setCh} label="캐릭터" />
        <div className="flex flex-wrap items-center gap-3">
          <label className="check px-2 py-1"><input type="checkbox" checked={powerOnly} onChange={(e) => setPowerOnly(e.target.checked)} />위력 있는 스킬만</label>
          <SearchBox className="min-w-[200px] flex-1" value={q} onChange={setQ} placeholder="스킬 이름·설명으로 찾기" label="스킬 검색" />
        </div>
      </div>
      <p className="mt-2.5 mb-0 px-1 text-xs text-faint">넥슨 스킬 안내 기준 ({data.updated}) · {skills.length}개</p>

      {ms.length > 0 && !q && (
        <section className="card mt-[14px] p-5">
          <H2>마스터리</H2>
          <p className="m-0 mt-1 text-xs text-sub">묶음마다 셋 중 하나를 골라요.</p>
          {ms.map((group, gi) => (
            <div key={gi} className="mt-3">
              <div className="mb-1.5 text-xs font-bold text-pri-ink">{gi + 1}번째 선택</div>
              <div className="grid gap-2.5 md:grid-cols-3">
                {group.map((m) => (
                  <div key={m.id} className="stat"><b>{m.name}</b><p className="m-0 mt-1 text-[13px] leading-[1.6] text-sub">{m.desc}</p>{m.effect && <p className="m-0 mt-1 text-xs">{m.effect}</p>}</div>
                ))}
              </div>
            </div>
          ))}
        </section>
      )}

      <div className="mt-[14px] grid gap-[14px] lg:grid-cols-2">
        {skills.map((s) => {
          const paras = s.blocks.filter((b) => b.p && !/^[①-⑳]$/.test(b.p.trim()));
          const tables = s.blocks.filter((b) => b.t);
          return (
            <article key={s.id} className="card p-5">
              <h3 className="m-0 font-jua text-[20px] font-normal">{s.name}</h3>
              <div className="mt-1.5 text-[13px] leading-[1.7]">{paras.map((b, i) => <p key={i} className={cx("m-0", i > 0 && "text-sub")}>{b.p}</p>)}</div>
              {tables.length > 0 && (
                <details className="mt-2">
                  <summary className="cursor-pointer text-[13px] font-bold text-pri-ink">레벨별 표 보기 ({tables.length})</summary>
                  {tables.map((b, i) => <Table key={i} rows={b.t!} />)}
                </details>
              )}
            </article>
          );
        })}
      </div>
      {!skills.length && <p className="card mt-[14px] p-10 text-center text-sub">찾는 스킬이 없어요.</p>}
    </>
  );
}

/* ───────────── 에타 정보 ───────────── */
const LV_COLS: [keyof import("@/lib/gamedata").EtaInfo["levels"][number], string][] = [
  ["lv", "레벨"], ["exp", "필요 경험치"], ["seed", "필요 Seed"], ["water", "경험의 정수"], ["sub", "추가 재료"],
  ["dmg", "대미지"], ["hp", "HP"], ["def", "방어"], ["stat", "스탯"], ["awaken", "각성"],
];

export function EtaInfoScreen() {
  const { data, error } = useGameData("eta-info");
  const [view, setView] = useState<"구간별 재료" | "레벨별 능력치">("구간별 재료");
  const [band, setBand] = useState("전체");
  if (!data) return <Loading error={error} />;
  const bands = ["전체", "1-20", "21-40", "41-60", "61-80", "81-90", "91-100"];
  const [lo, hi] = band === "전체" ? [1, 100] : band.split("-").map(Number);
  const levels = data.levels.filter((l) => l.lv >= lo && l.lv <= hi);
  return (
    <>
      <div className="card flex flex-wrap items-center gap-3 px-5 py-4">
        <Seg options={["구간별 재료", "레벨별 능력치"] as const} value={view} onChange={setView} label="보기" />
        {view === "레벨별 능력치" && <Chips options={bands} value={band} onChange={setBand} label="레벨 구간" />}
      </div>
      <section className="card mt-[18px] overflow-hidden pt-1.5">
        <div className="overflow-x-auto">
          {view === "구간별 재료" ? (
            <table className="tbl">
              <thead><tr>{data.summary[0].map((h, i) => <th key={i} className={i ? "r whitespace-nowrap" : ""}>{h === "비고" ? "누적 정수" : h}</th>)}</tr></thead>
              <tbody>
                {data.summary.slice(1).map((r, i) => (
                  <tr key={i} className={r[0].includes("→") && r[0].split("→").map(Number).reduce((a, b) => b - a) === 1 ? "bg-pri-soft/60" : ""}>
                    {r.map((c, k) => <td key={k} className={cx("num whitespace-nowrap", k ? "r" : "font-bold")}>{c || "–"}</td>)}
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <table className="tbl">
              <thead><tr>{LV_COLS.map(([, h], i) => <th key={h} className={i ? "r whitespace-nowrap" : ""}>{h}</th>)}</tr></thead>
              <tbody>
                {levels.map((l) => (
                  <tr key={l.lv}>{LV_COLS.map(([k], i) => <td key={k} className={cx("num whitespace-nowrap", i ? "r" : "font-bold text-pri-ink", k === "sub" && "text-left text-[13px]")}>{k === "lv" ? `Lv.${l.lv}` : l[k] || "–"}</td>)}</tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </section>
      <Note className="mt-4">{view === "구간별 재료" ? "색칠된 줄은 구간을 넘기는 돌파 단계예요. 누적 정수는 1레벨부터 그 구간 끝까지 필요한 경험의 정수예요." : "추가 재료는 그 레벨을 올릴 때 경험의 정수와 함께 드는 재료예요."}</Note>
    </>
  );
}
