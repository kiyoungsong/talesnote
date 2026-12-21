import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";
import { Header } from "@/components/header";
import { ToastProvider } from "@/components/toast";

export const metadata: Metadata = {
  title: { default: "테일즈노트", template: "%s · 테일즈노트" },
  description: "테일즈위버 에타 순위, 계산기, 시뮬레이터, 도감을 한 권에 모은 팬 사이트",
};

// 화면이 그려지기 전에 저장된 테마(없으면 기기 설정)를 적용해서 깜빡임을 막습니다.
const themeScript = `(function(){try{var t=localStorage.getItem('tn-theme');if(!t)t=matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light';document.documentElement.dataset.theme=t}catch(e){}})()`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ko" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link href="https://fonts.googleapis.com/css2?family=Jua&family=Noto+Sans+KR:wght@400;500;700;900&display=swap" rel="stylesheet" />
      </head>
      <body className="flex min-h-screen flex-col antialiased">
        <ToastProvider>
          <a href="#main" className="sr-only focus:not-sr-only">본문으로 건너뛰기</a>
          <Header />
          <div id="main" className="flex-1">{children}</div>
          <footer className="border-t border-line2 bg-surface">
            <div className="wrap flex flex-wrap items-center gap-4 py-6 text-[13px] text-sub">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/logo.png" alt="테일즈노트" width={114} height={30} className="h-[30px] w-auto dark:hidden" />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/logo-dark.png" alt="테일즈노트" width={114} height={30} className="hidden h-[30px] w-auto dark:block" />
              <span className="min-w-[240px] flex-1">넥슨코리아와 무관한 팬 사이트입니다. 게임 데이터의 권리는 넥슨코리아에 있어요.</span>
              <Link href="/notice">공지사항</Link>
              <Link href="/privacy">개인정보처리방침</Link>
            </div>
          </footer>
        </ToastProvider>
      </body>
    </html>
  );
}
