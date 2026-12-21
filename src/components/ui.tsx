"use client";

import { CaretDown, CaretUp, MagnifyingGlass, Sparkle } from "@phosphor-icons/react";
import type { ReactNode } from "react";
import { rng } from "@/lib/mock";

export const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(" ");

export function Spark({ size = 20, className }: { size?: number; className?: string }) {
  return <Sparkle size={size} weight="fill" className={cx("text-star", className)} aria-hidden />;
}

export function H2({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <h2 className={cx("h2", className)}>
      <Spark />
      {children}
    </h2>
  );
}

export function Seg<T extends string>({ options, value, onChange, label }: { options: readonly T[]; value: T; onChange: (v: T) => void; label: string }) {
  return (
    <div className="seg" role="group" aria-label={label}>
      {options.map((o) => (
        <button key={o} type="button" aria-pressed={o === value} onClick={() => onChange(o)}>
          {o}
        </button>
      ))}
    </div>
  );
}

export function Chips<T extends string>({ options, value, onChange, label, render }: { options: readonly T[]; value: T; onChange: (v: T) => void; label: string; render?: (o: T) => ReactNode }) {
  return (
    <div className="flex flex-wrap gap-1.5" role="group" aria-label={label}>
      {options.map((o) => (
        <button key={o} type="button" className="chip" aria-pressed={o === value} onClick={() => onChange(o)}>
          {render ? render(o) : o}
        </button>
      ))}
    </div>
  );
}

export function SearchBox({ value, onChange, placeholder, label, className }: { value?: string; onChange?: (v: string) => void; placeholder: string; label: string; className?: string }) {
  return (
    <label className={cx("search", className)}>
      <MagnifyingGlass size={17} weight="bold" className="text-pri-ink" aria-hidden />
      <span className="sr-only">{label}</span>
      <input value={value} onChange={onChange ? (e) => onChange(e.target.value) : undefined} placeholder={placeholder} />
    </label>
  );
}

export function Medal({ i, big }: { i: number; big?: boolean }) {
  return <span className={cx("medal num", i < 3 ? `m${i + 1}` : "mx", big && "size-12 rounded-2xl text-[22px]")}>{i + 1}</span>;
}

export function Move({ m }: { m: number }) {
  if (m > 0) return <span className="up inline-flex items-center"><CaretUp size={11} weight="fill" aria-hidden />{m}<span className="sr-only">순위 오름</span></span>;
  if (m < 0) return <span className="down inline-flex items-center"><CaretDown size={11} weight="fill" aria-hidden />{-m}<span className="sr-only">순위 내림</span></span>;
  return <span className="same">–</span>;
}

export function Pager({ page, pages, onPage }: { page: number; pages: number; last?: number; onPage: (p: number) => void }) {
  if (pages <= 1) return null;
  const start = Math.max(1, Math.min(page - 2, pages - 4));
  const end = Math.min(pages, start + 4);
  const btn = (p: number) => (
    <button key={p} type="button" onClick={() => onPage(p)} aria-current={p === page ? "page" : undefined}
      className={cx("h-[34px] min-w-[34px] cursor-pointer rounded-xl border-0 px-1.5 font-bold", p === page ? "bg-pri text-white" : "bg-transparent text-sub")}>
      {p}
    </button>
  );
  return (
    <nav className="flex items-center justify-center gap-1 p-3.5" aria-label="페이지">
      {start > 1 && <>{btn(1)}{start > 2 && <span className="text-faint">…</span>}</>}
      {Array.from({ length: end - start + 1 }, (_, k) => btn(start + k))}
      {end < pages && <>{end < pages - 1 && <span className="text-faint">…</span>}{btn(pages)}</>}
    </nav>
  );
}

export function Note({ children, tone = "t-yel", className }: { children: ReactNode; tone?: string; className?: string }) {
  return <p className={cx("note m-0", tone, className)}>{children}</p>;
}

/** 시안용 임시 아바타 그림 (실제 데이터에서는 아바타 이미지로 바뀜) */
export function AvaArt({ seed }: { seed: number }) {
  const r = rng(seed * 31 + 7);
  const hues = [[255, 214, 102], [143, 197, 255], [247, 168, 184], [127, 207, 176], [196, 170, 255], [255, 170, 120]];
  const c1 = hues[Math.floor(r() * 6)], c2 = hues[Math.floor(r() * 6)], bg = hues[Math.floor(r() * 6)];
  const rgb = (a: number[]) => `rgb(${a.join(",")})`;
  return (
    <div className="flex aspect-square items-center justify-center rounded-[14px]" style={{ background: `rgba(${bg.join(",")},.25)` }}>
      <svg viewBox="0 0 60 70" width="70%" aria-hidden>
        <ellipse cx="30" cy="66" rx="16" ry="3" fill="rgba(0,0,0,.1)" />
        <rect x="18" y="34" width="24" height="26" rx="10" fill={rgb(c1)} />
        <circle cx="30" cy="22" r="13" fill="#ffe3c8" />
        <path d="M17 22a13 13 0 0 1 26 0c0-4-6-11-13-11s-13 7-13 11z" fill={rgb(c2)} />
        <circle cx="25" cy="23" r="1.6" fill="#3a2a2a" />
        <circle cx="35" cy="23" r="1.6" fill="#3a2a2a" />
        <path d="M27 28q3 2 6 0" stroke="#3a2a2a" strokeWidth="1.2" fill="none" strokeLinecap="round" />
      </svg>
    </div>
  );
}
