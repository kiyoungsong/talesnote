import type { ReactNode } from "react";
import { CaretRight, Sparkle } from "@phosphor-icons/react/dist/ssr";

export function PageHero({ crumbs, title, desc, right }: { crumbs: string[]; title: string; desc: string; right?: ReactNode }) {
  return (
    <section className="relative overflow-hidden" style={{ background: "var(--hero)" }}>
      <div aria-hidden className="absolute -top-[120px] right-20 size-[380px] rounded-full" style={{ background: "radial-gradient(circle, var(--glow) 0%, transparent 70%)" }} />
      <Sparkle size={22} weight="fill" aria-hidden className="absolute top-7 left-[55%] text-star" />
      <div className="wrap relative flex flex-wrap items-end gap-5 py-7">
        <div className="min-w-[260px] flex-1">
          <div className="flex items-center gap-1 text-[13px] text-sub">
            {crumbs.map((c, i) => (
              <span key={i} className="inline-flex items-center gap-1">
                {i > 0 && <CaretRight size={11} weight="bold" aria-hidden />}
                {c}
              </span>
            ))}
          </div>
          <h1 className="mt-1 mb-0 font-jua text-[30px] font-normal md:text-[40px]">{title}</h1>
          <p className="mt-1 mb-0 text-[15px] text-sub">{desc}</p>
        </div>
        {right}
      </div>
    </section>
  );
}
