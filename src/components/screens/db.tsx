"use client";

import { useMemo, useState } from "react";
import { ArrowsLeftRight, CaretDown, CaretUp, X } from "@phosphor-icons/react";
import { CHARS } from "@/lib/mock";
import { IMG_BASE, useGameData, type CollectionItem, type Equipment } from "@/lib/gamedata";
import { Chips, Note, Pager, SearchBox, Seg, cx } from "@/components/ui";

/* ───────────── 공용 ───────────── */
const norm = (s: string) => s.replace(/\s+/g, "").toLowerCase();
const match = (q: string, ...fields: (string | undefined)[]) => !q.trim() || fields.some((f) => f && norm(f).includes(norm(q)));

function usePage<T>(list: T[], per: number, deps: unknown[]) {
  const [page, setPage] = useState(1);
  const key = JSON.stringify(deps);
  const [lastKey, setLastKey] = useState(key);
  if (key !== lastKey) { setLastKey(key); setPage(1); }
  const pages = Math.max(1, Math.ceil(list.length / per));
  const cur = Math.min(page, pages);
  return { view: list.slice((cur - 1) * per, cur * per), page: cur, pages, setPage };
}

const TONES = ["t-blue", "t-vio", "t-green", "t-pink", "t-yel"];
const toneOf = (s: string) => TONES[[...s].reduce((a, c) => a + c.charCodeAt(0), 0) % TONES.length];

/** 아이템 그림. 이미지 주소가 설정돼 있지 않거나 못 불러오면 이름 첫 글자로 자리만 보여줘요 */
function ItemImg({ file, name, folder, className }: { file?: string; name: string; folder: string; className?: string }) {
  const [bad, setBad] = useState(false);
  const label = name.replace(/^[♣◆★☆\s]+/, "").slice(0, 1);
  if (!IMG_BASE || !file || bad) {
    return (
      <span aria-hidden className={cx("flex items-center justify-center rounded-xl font-jua text-pri-ink", toneOf(name), className)}>{label}</span>
    );
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={`${IMG_BASE}/${folder}/${encodeURIComponent(file)}`} alt="" loading="lazy" onError={() => setBad(true)} className={cx("rounded-xl object-contain", className)} />
  );
}

function NewBadge() {
  return <span className="pill ml-1 bg-star px-1.5 py-0 text-[11px] text-[#3a2a00]">N</span>;
}

function Loading({ error }: { error: boolean }) {
  return <p className="card p-10 text-center text-sub">{error ? "데이터를 불러오지 못했어요. 새로고침해 주세요." : "불러오는 중이에요…"}</p>;
}

function Select({ label, value, onChange, options }: { label: string; value: string; onChange: (v: string) => void; options: string[] }) {
  return (
    <label className="fld flex-row items-center gap-2">{label}
      <select className="inp w-auto max-w-[260px] px-3 py-2 text-sm" value={value} onChange={(e) => onChange(e.target.value)}>
        {options.map((o) => <option key={o}>{o}</option>)}
      </select>
    </label>
  );
}

const uniq = (xs: string[]) => [...new Set(xs.filter(Boolean))];

/* ───────────── 장비 ───────────── */
const EQ_CATS = ["전체", "무기", "손목", "갑옷", "아티팩트", "장비 세트", "효과"] as const;
const MAIN_STATS = ["찌르기", "베기", "마법공격", "물리방어", "마법방어"] as const;
const ALL_STATS = ["찌르기", "베기", "물리방어", "마법공격", "마법방어", "명중", "회피", "민첩", "크리티컬"];
const range = (v?: [number | null, number | null, number | null]) =>
  !v || (v[0] == null && v[1] == null) || (!v[0] && !v[1]) ? "–" : v[0] === v[1] || v[1] == null ? `${v[0]}` : `${v[0]}~${v[1]}`;

export function EquipmentScreen() {
  const { data, error } = useGameData("equipment");
  const [cat, setCat] = useState<(typeof EQ_CATS)[number]>("전체");
  const [type, setType] = useState("전체 분류");
  const [ch, setCh] = useState("전체 캐릭터");
  const [q, setQ] = useState("");
  const [newOnly, setNewOnly] = useState(false);
  const [open, setOpen] = useState<string | null>(null);

  const types = useMemo(() => ["전체 분류", ...uniq((data ?? []).filter((e) => cat === "전체" || e.cat === cat).map((e) => e.type))], [data, cat]);
  const list = (data ?? []).filter((e) =>
    (cat === "전체" || e.cat === cat) && (type === "전체 분류" || e.type === type) &&
    (ch === "전체 캐릭터" || !e.ch.length || e.ch.includes(ch)) && (!newOnly || e.new) && match(q, e.name, e.type, e.mat.join(" ")));
  const { view, page, pages, setPage } = usePage(list, 20, [cat, type, ch, q, newOnly]);

  if (!data) return <Loading error={error} />;
  return (
    <>
      <div className="card flex flex-col gap-3 px-5 py-4">
        <Chips options={EQ_CATS} value={cat} onChange={(v) => { setCat(v); setType("전체 분류"); }} label="카테고리" />
        <div className="flex flex-wrap items-center gap-3">
          <Select label="분류" value={type} onChange={setType} options={types} />
          <Select label="캐릭터" value={ch} onChange={setCh} options={["전체 캐릭터", ...CHARS]} />
          <label className="check px-2 py-1"><input type="checkbox" checked={newOnly} onChange={(e) => setNewOnly(e.target.checked)} />새로 들어온 것만</label>
          <SearchBox className="min-w-[200px] flex-1" value={q} onChange={setQ} placeholder="장비 이름·재료로 찾기" label="장비 검색" />
        </div>
      </div>
      <section className="card mt-[18px] overflow-hidden pt-1.5">
        <div className="overflow-x-auto">
          <table className="tbl">
            <thead><tr><th /><th>이름</th><th>분류</th><th>착용</th>{MAIN_STATS.map((k) => <th key={k} className="r">{k}</th>)}<th /></tr></thead>
            <tbody>
              {view.map((e) => {
                const key = e.name + e.no;
                const isOpen = open === key;
                return (
                  <EquipRow key={key} e={e} open={isOpen} onToggle={() => setOpen(isOpen ? null : key)} />
                );
              })}
              {!list.length && <tr><td colSpan={10} className="py-10 text-center text-sub">찾는 장비가 없어요.</td></tr>}
            </tbody>
          </table>
        </div>
        <div className="flex flex-wrap items-center justify-between px-[18px] py-1">
          <span className="text-[13px] text-sub">{list.length}개 · 줄을 누르면 전체 능력치와 재료를 볼 수 있어요</span>
          <Pager page={page} pages={pages} onPage={setPage} />
        </div>
      </section>
    </>
  );
}

function EquipRow({ e, open, onToggle }: { e: Equipment; open: boolean; onToggle: () => void }) {
  return (
    <>
      <tr className={cx("cursor-pointer", open && "sel")} tabIndex={0} onClick={onToggle} onKeyDown={(ev) => ev.key === "Enter" && onToggle()} aria-expanded={open}>
        <td className="w-14"><ItemImg file={e.img} name={e.name} folder="equipment" className="size-10" /></td>
        <td><b>{e.name}</b>{e.new && <NewBadge />}</td>
        <td><span className="pill t-blue">{e.cat}</span> <span className="text-[13px] text-sub">{e.type}</span></td>
        <td className="text-[13px]">{e.lv ? `Lv.${e.lv}` : ""}<div className="max-w-[160px] truncate text-xs text-sub">{e.ch.length ? e.ch.join(", ") : "공용"}</div></td>
        {MAIN_STATS.map((k) => <td key={k} className="r num">{range(e.st[k])}</td>)}
        <td className="text-sub">{open ? <CaretUp size={14} weight="bold" /> : <CaretDown size={14} weight="bold" />}</td>
      </tr>
      {open && (
        <tr className="bg-surface2/60">
          <td colSpan={10} className="px-5 py-4">
            <div className="grid gap-4 md:grid-cols-[2fr_1fr]">
              <div>
                <div className="mb-1.5 text-xs text-sub">능력치 (최소~최대 / 한계)</div>
                <div className="grid grid-cols-[repeat(auto-fill,minmax(130px,1fr))] gap-2">
                  {ALL_STATS.map((k) => (
                    <div key={k} className="stat py-2"><div className="text-xs text-sub">{k}</div><b className="num text-sm">{range(e.st[k])}</b>{!!e.st[k]?.[2] && !!(e.st[k]![0] || e.st[k]![1]) && <span className="num text-xs text-faint"> / {e.st[k]![2]}</span>}</div>
                  ))}
                </div>
              </div>
              <div className="text-[13px] leading-[1.8]">
                {e.req && <div><span className="text-sub">요구 스탯</span> <b>{e.req}</b></div>}
                <div><span className="text-sub">착용</span> <b>{e.ch.length ? e.ch.join(", ") : "공용"}{e.lv ? ` · Lv.${e.lv}` : ""}</b></div>
                {e.mat.length > 0 && <div className="mt-1"><span className="text-sub">재료</span><ul className="m-0 list-disc pl-5">{e.mat.map((m) => <li key={m}>{m}</li>)}</ul></div>}
                {e.no && <div className="text-faint">아이템 번호 <span className="num">{e.no}</span></div>}
              </div>
            </div>
          </td>
        </tr>
      )}
    </>
  );
}

/* ───────────── 어빌리티 ───────────── */
export function AbilityScreen() {
  const { data, error } = useGameData("ability");
  const [kind, setKind] = useState("전체");
  const [part, setPart] = useState("전체 부위");
  const [q, setQ] = useState("");
  if (!data) return <Loading error={error} />;
  const kinds = ["전체", ...uniq(data.map((a) => a.kind))];
  const parts = ["전체 부위", ...uniq(data.map((a) => a.part))];
  const list = data.filter((a) => (kind === "전체" || a.kind === kind) && (part === "전체 부위" || a.part === part) && match(q, a.name, a.base, ...a.adds));
  return (
    <>
      <div className="card flex flex-col gap-3 px-5 py-4">
        <Chips options={kinds} value={kind} onChange={setKind} label="종류" />
        <div className="flex flex-wrap items-center gap-3">
          <Select label="부위" value={part} onChange={setPart} options={parts} />
          <SearchBox className="min-w-[200px] flex-1" value={q} onChange={setQ} placeholder="이름·효과로 찾기" label="어빌리티 검색" />
        </div>
      </div>
      <div className="mt-[18px] grid grid-cols-[repeat(auto-fill,minmax(300px,1fr))] gap-[18px]">
        {list.map((a) => (
          <section key={a.name + a.part} className="card p-5">
            <div className="flex items-center gap-2"><b className="flex-1 font-jua text-[19px] font-normal">{a.name}</b>{a.new && <NewBadge />}</div>
            <div className="mt-1 flex gap-1.5"><span className={cx("pill", toneOf(a.kind))}>{a.kind}</span><span className="pill bg-surface2 text-sub">{a.part}</span></div>
            <div className="mt-3 text-[13px]"><span className="text-sub">기본 효과{a.baseP && a.baseP !== "고정" ? ` (${a.baseP})` : ""}</span><div className="font-bold">{a.base || "–"}</div></div>
            {a.adds.length > 0 && (
              <div className="mt-2 text-[13px]"><span className="text-sub">추가 효과{a.addP ? ` · 획득 확률 ${a.addP}` : ""}</span>
                <ul className="m-0 mt-0.5 list-disc pl-5">{a.adds.map((x) => <li key={x}>{x}</li>)}</ul>
              </div>
            )}
          </section>
        ))}
      </div>
      {!list.length && <p className="card mt-[18px] p-10 text-center text-sub">찾는 어빌리티가 없어요.</p>}
    </>
  );
}

/* ───────────── 부가옵션 ───────────── */
const GRADES = ["전체", "노말", "밸류어블", "레어", "스페셜"] as const;
const GRADE_TONE: Record<string, string> = { 노말: "t-blue", 밸류어블: "t-green", 레어: "t-vio", 스페셜: "t-yel" };

export function OptionScreen() {
  const { data, error } = useGameData("option");
  const [part, setPart] = useState("전체");
  const [grade, setGrade] = useState<(typeof GRADES)[number]>("전체");
  const [div, setDiv] = useState<"전체" | "일반" | "스크롤">("전체");
  const [q, setQ] = useState("");
  const parts = ["전체", ...uniq((data ?? []).map((o) => o.part))];
  const list = (data ?? []).filter((o) => (part === "전체" || o.part === part) && (grade === "전체" || o.grade === grade) && (div === "전체" || o.div === div) && match(q, o.text, o.desc));
  const { view, page, pages, setPage } = usePage(list, 30, [part, grade, div, q]);
  if (!data) return <Loading error={error} />;
  return (
    <>
      <div className="card flex flex-col gap-3 px-5 py-4">
        <Chips options={parts} value={part} onChange={setPart} label="부위" />
        <div className="flex flex-wrap items-center gap-3">
          <Chips options={GRADES} value={grade} onChange={setGrade} label="등급" />
          <Seg options={["전체", "일반", "스크롤"] as const} value={div} onChange={setDiv} label="구분" />
          <SearchBox className="min-w-[200px] flex-1" value={q} onChange={setQ} placeholder="옵션 문구로 찾기 (예: 크리티컬)" label="옵션 검색" />
        </div>
      </div>
      <section className="card mt-[18px] overflow-hidden pt-1.5">
        <div className="overflow-x-auto">
          <table className="tbl">
            <thead><tr><th>부위</th><th>등급</th><th>옵션</th><th>장비 레벨</th><th>구분</th></tr></thead>
            <tbody>
              {view.map((o) => (
                <tr key={o.no + o.text}>
                  <td className="whitespace-nowrap">{o.part}</td>
                  <td><span className={cx("pill", GRADE_TONE[o.grade] ?? "t-blue")}>{o.grade}</span></td>
                  <td>{o.text}{o.desc && <div className="text-xs text-sub">{o.desc}</div>}</td>
                  <td className="num whitespace-nowrap text-sub">{o.lv}</td>
                  <td className="whitespace-nowrap text-sub">{o.div}{o.scroll && ` · ${o.scroll}`}</td>
                </tr>
              ))}
              {!list.length && <tr><td colSpan={5} className="py-10 text-center text-sub">찾는 옵션이 없어요.</td></tr>}
            </tbody>
          </table>
        </div>
        <div className="flex flex-wrap items-center justify-between px-[18px] py-1">
          <span className="text-[13px] text-sub">{list.length}개</span>
          <Pager page={page} pages={pages} onPage={setPage} />
        </div>
      </section>
    </>
  );
}

/* ───────────── 아바타 · 확장 무기 · 확장 의상 · 헤어 ───────────── */
type Kind = "avatar" | "weapon" | "costume" | "hair";
const KIND_CONF: Record<Kind, { noun: string; typeLabel: string; chars: boolean }> = {
  avatar: { noun: "아바타", typeLabel: "부위", chars: false },
  weapon: { noun: "확장 무기", typeLabel: "무기 종류", chars: true },
  costume: { noun: "확장 의상", typeLabel: "종류", chars: true },
  hair: { noun: "헤어", typeLabel: "종류", chars: true },
};
/** 얻는 곳 이름에서 회차 숫자를 떼어 묶어요: "카리스마 헤어 8회차" → "카리스마 헤어" */
const srcGroup = (s: string) => s.replace(/\s*\(?\d+(~\d+)?회(차)?\)?\s*$/, "").replace(/\s*\d+회차$/, "").trim() || s;

export function CollectionScreen({ kind }: { kind: Kind }) {
  const conf = KIND_CONF[kind];
  const { data, error } = useGameData(kind);
  const [type, setType] = useState("전체");
  const [ch, setCh] = useState("전체 캐릭터");
  const [src, setSrc] = useState("전체 얻는 곳");
  const [q, setQ] = useState("");
  const [newOnly, setNewOnly] = useState(false);
  const [exOnly, setExOnly] = useState(false);
  const [mode, setMode] = useState<"갤러리" | "리스트">("갤러리");
  const [sel, setSel] = useState<CollectionItem | null>(null);

  const types = useMemo(() => ["전체", ...uniq((data ?? []).map((x) => x.type))], [data]);
  const srcs = useMemo(() => {
    const count = new Map<string, number>();
    for (const x of data ?? []) for (const s of new Set(x.src.map(srcGroup))) count.set(s, (count.get(s) ?? 0) + 1);
    return ["전체 얻는 곳", ...[...count].sort((a, b) => b[1] - a[1]).map(([s]) => s)];
  }, [data]);
  const list = (data ?? []).filter((x) =>
    (type === "전체" || x.type === type) && (ch === "전체 캐릭터" || !x.ch.length || x.ch.includes(ch)) &&
    (src === "전체 얻는 곳" || x.src.some((s) => srcGroup(s) === src)) && (!newOnly || x.new) && (!exOnly || x.ex) &&
    match(q, x.name, ...x.src));
  const { view, page, pages, setPage } = usePage(list, mode === "갤러리" ? 48 : 30, [type, ch, src, q, newOnly, exOnly, mode]);

  if (!data) return <Loading error={error} />;
  return (
    <>
      <div className="card flex flex-col gap-3 px-5 py-4">
        {types.length > 2 && <Chips options={types} value={type} onChange={setType} label={conf.typeLabel} />}
        <div className="flex flex-wrap items-center gap-3">
          {conf.chars && <Select label="캐릭터" value={ch} onChange={setCh} options={["전체 캐릭터", ...CHARS]} />}
          {srcs.length > 1 && <Select label="얻는 곳" value={src} onChange={setSrc} options={srcs} />}
          {data.some((x) => x.new) && <label className="check px-2 py-1"><input type="checkbox" checked={newOnly} onChange={(e) => setNewOnly(e.target.checked)} />새로 들어온 것만</label>}
          {data.some((x) => x.ex) && <label className="check px-2 py-1"><input type="checkbox" checked={exOnly} onChange={(e) => setExOnly(e.target.checked)} />月-아이템 교환 가능</label>}
          <span className="flex-1" />
          <Seg options={["갤러리", "리스트"] as const} value={mode} onChange={setMode} label="보기 방식" />
        </div>
        <SearchBox value={q} onChange={setQ} placeholder={`${conf.noun} 이름·얻는 곳으로 찾기`} label={`${conf.noun} 검색`} />
      </div>

      <div className="mt-[18px]">
        {mode === "갤러리" ? (
          <div className="gal">
            {view.map((x) => (
              <button key={x.name + x.no} type="button" onClick={() => setSel(x)} className="gal-item cursor-pointer border-0 text-left">
                <ItemImg file={x.img} name={x.name} folder={kind} className="aspect-square w-full text-3xl" />
                <b className="text-[13px]">{x.name}{x.new && <NewBadge />}</b>
                <span className="truncate text-xs text-sub">{[x.type, x.ch.join(", ")].filter(Boolean).join(" · ") || "\u00a0"}</span>
              </button>
            ))}
          </div>
        ) : (
          <section className="card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="tbl">
                <thead><tr><th /><th>이름</th><th>{conf.typeLabel}</th>{conf.chars && <th>캐릭터</th>}<th>얻는 곳</th><th className="r">확률</th></tr></thead>
                <tbody>
                  {view.map((x) => (
                    <tr key={x.name + x.no} className="cursor-pointer" tabIndex={0} onClick={() => setSel(x)} onKeyDown={(e) => e.key === "Enter" && setSel(x)}>
                      <td className="w-14"><ItemImg file={x.img} name={x.name} folder={kind} className="size-10" /></td>
                      <td><b>{x.name}</b>{x.new && <NewBadge />}</td>
                      <td className="text-sub">{x.type || "–"}</td>
                      {conf.chars && <td className="max-w-[180px] truncate text-sub">{x.ch.join(", ") || "전체"}</td>}
                      <td className="max-w-[300px] text-[13px]">{x.src.join(" / ") || "–"}</td>
                      <td className="r num text-[13px] text-sub">{x.p.join(" / ")}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}
        {!list.length && <p className="card p-10 text-center text-sub">찾는 {conf.noun}이(가) 없어요.</p>}
        <div className="flex flex-wrap items-center justify-between px-1 py-1">
          <span className="text-[13px] text-sub">{list.length}개</span>
          <Pager page={page} pages={pages} onPage={setPage} />
        </div>
      </div>

      {!IMG_BASE && <Note className="mt-2">아이템 그림 파일은 아직 연결 전이라 이름 첫 글자로 자리만 표시하고 있어요.</Note>}
      {sel && <ItemDialog item={sel} kind={kind} onClose={() => setSel(null)} />}
    </>
  );
}

function ItemDialog({ item, kind, onClose }: { item: CollectionItem; kind: Kind; onClose: () => void }) {
  return (
    <div role="dialog" aria-modal="true" aria-label={item.name} className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onClick={onClose}
      onKeyDown={(e) => e.key === "Escape" && onClose()}>
      <div className="card relative w-full max-w-[520px] p-6" onClick={(e) => e.stopPropagation()}>
        <button type="button" autoFocus aria-label="닫기" onClick={onClose} className="absolute top-3 right-3 inline-flex size-9 cursor-pointer items-center justify-center rounded-xl border-0 bg-surface2"><X size={16} weight="bold" /></button>
        <div className="flex gap-4">
          <ItemImg file={item.img2 || item.img} name={item.name} folder={kind} className="size-28 flex-none text-4xl" />
          <div className="min-w-0">
            <h2 className="m-0 font-jua text-[24px] font-normal">{item.name}{item.new && <NewBadge />}</h2>
            <div className="mt-1 flex flex-wrap gap-1.5">
              {item.type && <span className="pill t-blue">{item.type}</span>}
              {item.ex && <span className="pill t-green inline-flex items-center gap-1"><ArrowsLeftRight size={12} weight="bold" aria-hidden />月-아이템 교환 가능</span>}
            </div>
            {item.ch.length > 0 && <div className="mt-2 text-[13px]"><span className="text-sub">캐릭터</span> <b>{item.ch.join(", ")}</b></div>}
            {item.no && <div className="text-xs text-faint">번호 <span className="num">{item.no}</span></div>}
          </div>
        </div>
        <div className="mt-4">
          <div className="text-xs text-sub">얻는 곳</div>
          {item.src.length ? (
            <ul className="m-0 mt-1 list-none p-0">
              {item.src.map((s, i) => (
                <li key={s + i} className="flex gap-2 border-t border-line py-2 text-[13px]"><span className="flex-1">{s}</span>{item.p[i] && <span className="num text-sub">{item.p[i]}</span>}</li>
              ))}
            </ul>
          ) : <p className="m-0 mt-1 text-[13px] text-sub">기록된 얻는 곳이 없어요.</p>}
        </div>
        {item.dye && <div className="mt-3 text-[13px]"><span className="text-sub">염색</span> {item.dye.join(", ")}</div>}
      </div>
    </div>
  );
}

export const AvatarScreen = () => <CollectionScreen kind="avatar" />;
export const WeaponScreen = () => <CollectionScreen kind="weapon" />;
export const CostumeScreen = () => <CollectionScreen kind="costume" />;
export const HairScreen = () => <CollectionScreen kind="hair" />;
