"use client";

import Link from "next/link";
import { useState } from "react";
import { ChatCircle, Heart, LockSimple, PencilSimple } from "@phosphor-icons/react";
import { useToast } from "@/components/toast";
import { AvaArt, Chips, Pager, SearchBox, cx } from "@/components/ui";
import { CHARS, coordiItems } from "@/lib/mock";

/* ---------- 문의·건의 (목록) ---------- */
type Cat = "버그" | "건의" | "문의";
const TONE: Record<Cat, string> = { 버그: "t-pink", 건의: "t-blue", 문의: "t-green" };
const POSTS: { c: Cat; t: string; cm: number; done: boolean; secret: boolean }[] = [
  { c: "버그", t: "랭킹에서 네냐플 서버가 어제 날짜로 보여요", cm: 3, done: true, secret: false },
  { c: "건의", t: "성장 추적에 메모 칸이 있으면 좋겠어요", cm: 5, done: false, secret: false },
  { c: "문의", t: "대장간 계산기 칭호 값이 맞는지 궁금해요", cm: 2, done: true, secret: true },
  { c: "건의", t: "다크모드에서 표 글씨가 조금 흐려요", cm: 1, done: false, secret: false },
  { c: "버그", t: "아바타 DB 갤러리 이미지가 안 나와요", cm: 4, done: true, secret: false },
  { c: "문의", t: "데이터는 언제 갱신되나요?", cm: 1, done: true, secret: false },
];

export function QnaScreen({ empty = false, noun = "글" }: { empty?: boolean; noun?: string } = {}) {
  const toast = useToast();
  const [c, setC] = useState<"전체" | Cat>("전체");
  const [open, setOpen] = useState(-1);
  const list = (empty ? [] : POSTS).map((p, i) => ({ p, i })).filter(({ p }) => c === "전체" || p.c === c);
  return (
    <>
      <section className="card overflow-hidden">
        <div className="flex flex-wrap items-center gap-2.5 px-5 py-4">
          <Chips options={["전체", "버그", "건의", "문의"] as const} value={c} onChange={(v) => { setC(v); setOpen(-1); }} label="카테고리" />
          <SearchBox className="min-w-[200px] flex-1" placeholder="제목이나 내용으로 찾기" label="글 검색" />
          <button type="button" className="btn btn-sm" onClick={() => toast("글쓰기 창이 열려요 (시안)")}><PencilSimple size={15} weight="bold" aria-hidden /> 글쓰기</button>
        </div>
        {list.map(({ p, i }) => (
          <div key={i} className="border-t border-line">
            <button type="button" aria-expanded={open === i} onClick={() => setOpen(open === i ? -1 : i)} className="flex w-full cursor-pointer items-center gap-3 border-0 bg-transparent px-5 py-3.5 text-left">
              <span className={cx("pill", TONE[p.c])}>{p.c}</span>
              <span className="flex-1">
                {p.secret && <LockSimple size={14} weight="fill" className="mr-1 inline text-sub" aria-label="비밀글" />}
                {p.t} <span className="num text-[13px] font-bold text-pri-ink">[{p.cm}]</span>
              </span>
              {p.done ? <span className="pill t-green">답변 완료</span> : <span className="pill bg-surface2 text-sub">대기</span>}
              <span className="num text-xs text-sub">12.{21 - i}</span>
            </button>
            {open === i && (
              <div className="px-5 pt-1 pb-[18px]">
                <div className="rounded-2xl bg-surface2 px-4 py-3.5 leading-[1.7]">{p.secret ? "비밀글이에요. 쓴 사람과 운영자만 볼 수 있어요." : "어제부터 이런 증상이 있어요. 확인 부탁드려요!"}</div>
                {p.done && <div className="mt-2.5 rounded-2xl bg-pri-soft px-4 py-3.5 leading-[1.7]"><b className="text-pri-ink">운영자 답변</b><br />확인해서 고쳤어요. 알려주셔서 고마워요!</div>}
                <div className="mt-2.5 flex gap-2">
                  <button type="button" className="ghost px-3.5 py-1.5"><Heart size={15} weight="bold" aria-hidden /> 좋아요</button>
                  <button type="button" className="ghost px-3.5 py-1.5"><ChatCircle size={15} weight="bold" aria-hidden /> 댓글 달기</button>
                </div>
              </div>
            )}
          </div>
        ))}
        {empty && !list.length && (
          <div className="border-t border-line px-5 py-14 text-center text-sub">
            아직 올라온 {noun}이 없어요.<br />궁금한 점이나 바라는 기능을 첫 {noun}로 남겨 주세요.
          </div>
        )}
        {!empty && <Pager page={1} pages={3} last={8} onPage={() => {}} />}
      </section>
    </>
  );
}

/* ---------- 코디 게시판 (갤러리) ---------- */
const COORDI = coordiItems(20);
const COUNTS = COORDI.reduce<Record<string, number>>((a, c) => ((a[c.ch] = (a[c.ch] || 0) + 1), a), {});

export function CoordiScreen({ empty = false }: { empty?: boolean } = {}) {
  const [ch, setCh] = useState("전체");
  const [liked, setLiked] = useState<Record<number, boolean>>({});
  if (empty) {
    return (
      <section className="card px-6 py-14 text-center">
        <p className="m-0 text-sub">아직 올라온 코디가 없어요.<br />아바타 시뮬레이터에서 꾸민 코디를 첫 번째로 올려 주세요.</p>
        <Link href="/sim/avatar" className="btn mt-5 inline-flex">아바타 시뮬레이터 열기</Link>
      </section>
    );
  }
  const items = COORDI.filter((c) => ch === "전체" || c.ch === ch);
  const opts = ["전체", ...CHARS.filter((c) => COUNTS[c])];
  return (
    <>
      <div className="card px-[18px] py-3.5">
        <Chips options={opts} value={ch} onChange={setCh} label="캐릭터" render={(o) => <>{o} <span className="num opacity-70">{o === "전체" ? COORDI.length : COUNTS[o]}</span></>} />
      </div>
      <div className="gal mt-[18px] grid-cols-[repeat(auto-fill,minmax(180px,1fr))]">
        {items.map((c) => (
          <article key={c.seed} className="gal-item">
            <AvaArt seed={c.seed} />
            <b>{c.title}</b>
            <div className="flex items-center gap-1.5 text-xs">
              <span className="flex-1 text-sub">{c.ch} · {c.who}</span>
              <button type="button" aria-pressed={!!liked[c.seed]} aria-label="좋아요" onClick={() => setLiked({ ...liked, [c.seed]: !liked[c.seed] })}
                className={cx("inline-flex cursor-pointer items-center gap-1 border-0 bg-transparent font-bold", liked[c.seed] ? "text-bad" : "text-sub")}>
                <Heart size={15} weight={liked[c.seed] ? "fill" : "bold"} aria-hidden /> {c.like + (liked[c.seed] ? 1 : 0)}
              </button>
            </div>
          </article>
        ))}
      </div>
    </>
  );
}
