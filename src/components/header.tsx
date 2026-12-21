"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { List, Moon, Sun, UserCircle, X } from "@phosphor-icons/react";
import { MENU, hrefOf } from "@/lib/menu";
import { cx } from "./ui";

function ThemeButton() {
  const toggle = () => {
    const root = document.documentElement;
    const next = root.dataset.theme === "dark" ? "light" : "dark";
    root.dataset.theme = next;
    try { localStorage.setItem("tn-theme", next); } catch {}
  };
  return (
    <button type="button" onClick={toggle} aria-label="라이트·다크 모드 바꾸기"
      className="inline-flex size-10 flex-none cursor-pointer items-center justify-center rounded-[14px] border-0 bg-surface2">
      <Moon size={19} weight="bold" className="dark:hidden" aria-hidden />
      <Sun size={19} weight="bold" className="hidden dark:block" aria-hidden />
    </button>
  );
}

export function Header() {
  const path = usePathname();
  const cur = path.split("/")[1] ?? "";
  const [open, setOpen] = useState(false);
  const [mobile, setMobile] = useState(false);

  // 페이지가 바뀌면 열린 메뉴를 닫아요 (렌더 중 상태 보정)
  const [seen, setSeen] = useState(path);
  if (seen !== path) { setSeen(path); setOpen(false); setMobile(false); }
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") { setOpen(false); setMobile(false); } };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  const subMenu = MENU.find((m) => m.key === cur);
  const showMega = open || mobile;

  return (
    <>
      <header className="sticky top-0 z-20 border-b border-line2 backdrop-blur-md" style={{ background: "var(--head)" }} onMouseLeave={() => setOpen(false)}>
        <div className="wrap flex h-[72px] items-center gap-5">
          <Link href="/" aria-label="테일즈노트 홈" className="flex-none">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/logo.png" alt="테일즈노트" width={167} height={44} className="block h-11 w-auto dark:hidden" />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/logo-dark.png" alt="테일즈노트" width={167} height={44} className="hidden h-11 w-auto dark:block" />
          </Link>
          <nav aria-label="주 메뉴" className="hidden h-full flex-1 items-center gap-0.5 lg:flex" onMouseEnter={() => setOpen(true)} onFocus={() => setOpen(true)}>
            <Link href="/" className={cx("rounded-full px-3.5 py-2", cur === "" ? "bg-pri-soft font-bold text-pri-ink" : "font-medium hover:bg-surface2")} aria-current={cur === "" ? "page" : undefined}>홈</Link>
            {MENU.map((m) => (
              <Link key={m.key} href={hrefOf(m.key, m.items[0].slug)} aria-current={m.key === cur ? "true" : undefined}
                className={cx("rounded-full px-3.5 py-2", m.key === cur ? "bg-pri-soft font-bold text-pri-ink" : "font-medium hover:bg-surface2")}>
                {m.name}
              </Link>
            ))}
          </nav>
          <span className="flex-1 lg:hidden" />
          <ThemeButton />
          <Link href="/eta/watch" className="btn hidden sm:inline-flex"><UserCircle size={18} weight="bold" aria-hidden /> 내 캐릭터 찾기</Link>
          <button type="button" className="inline-flex size-10 flex-none cursor-pointer items-center justify-center rounded-[14px] border-0 bg-surface2 lg:hidden"
            aria-label={mobile ? "전체 메뉴 닫기" : "전체 메뉴 열기"} aria-expanded={mobile} onClick={() => setMobile((v) => !v)}>
            {mobile ? <X size={20} weight="bold" /> : <List size={20} weight="bold" />}
          </button>
        </div>

        {showMega && (
          <div className={cx("border-b border-line2 bg-surface shadow-[0_20px_40px_rgba(20,30,80,.12)]", mobile ? "fixed inset-x-0 top-[72px] bottom-0 overflow-auto" : "absolute inset-x-0 top-[72px]")}>
            <div className="wrap grid grid-cols-2 gap-x-3 gap-y-5 py-5 lg:grid-cols-7">
              {MENU.map((m) => (
                <div key={m.key}>
                  <h4 className="m-0 mb-2 font-jua text-[17px] font-normal text-pri-ink">{m.name}</h4>
                  {m.items.map((i) => (
                    <Link key={i.slug} href={hrefOf(m.key, i.slug)} className="block py-1 text-[13px] text-sub hover:text-ink hover:underline">
                      {i.name}
                    </Link>
                  ))}
                </div>
              ))}
            </div>
          </div>
        )}
      </header>

      {subMenu && subMenu.items.length > 1 && (
        <div className="border-b border-line2 bg-surface">
          <div className="wrap flex gap-1 overflow-x-auto py-2 [scrollbar-width:none]">
            {subMenu.items.map((i) => {
              const on = path === hrefOf(subMenu.key, i.slug);
              return (
                <Link key={i.slug} href={hrefOf(subMenu.key, i.slug)} aria-current={on ? "page" : undefined}
                  className={cx("rounded-full px-3.5 py-[7px] text-[13px] whitespace-nowrap", on ? "bg-pri font-bold text-white" : "text-sub hover:bg-surface2 hover:text-ink")}>
                  {i.name}
                </Link>
              );
            })}
          </div>
        </div>
      )}
    </>
  );
}
