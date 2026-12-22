import Image from "next/image";
import Link from "next/link";
import { ArrowRight, CaretUp, ChartLineUp, Clock, Gift, GlobeHemisphereEast, GlobeHemisphereWest, LockKey, MagicWand, Shield, Sparkle, Sword, TrendUp, UsersThree } from "@phosphor-icons/react/dist/ssr";
import type { Icon } from "@phosphor-icons/react";
import { ArrowsLeftRight, ChartBar, Trophy } from "@phosphor-icons/react/dist/ssr";
import { FEATURES } from "@/lib/features";
import { HomeRank, HomeSearch } from "@/components/screens/home";
import { AvaArt } from "@/components/ui";
import { coordiItems, fmt } from "@/lib/mock";
import { hasDb } from "@/lib/supabase";
import { getPopulationSummary, getRankPage } from "@/lib/eta";
import { getEvents, getPatches } from "@/lib/info";

type Stat = [label: string, value: string, delta: string, I: Icon, tone: string, up: boolean];
const MOCK_STATS: Stat[] = [
  ["에타 전체 인구", "8,512", "어제보다 5명 · 1주 +53", UsersThree, "t-vio", true],
  ["하이아칸", "6,956", "어제보다 4명 · 1주 +45", GlobeHemisphereEast, "t-blue", true],
  ["네냐플", "1,556", "어제보다 1명 · 1주 +8", GlobeHemisphereWest, "t-green", true],
  ["순위 갱신", "08:13", "오늘 아침 · 12.21", Clock, "t-yel", false],
];
const signed = (n: number) => (n > 0 ? `+${fmt(n)}` : n < 0 ? fmt(n) : "0");

/** 홈에 쓸 실제 데이터. DB가 없거나 실패하면 null → 시안 숫자를 보여줘요. */
async function loadHome() {
  if (!hasDb) return null;
  try {
    const [sum, hai, nen, patches, events] = await Promise.all([
      getPopulationSummary(),
      getRankPage({ server: "하이아칸", cmp: "어제", ch: "전체", q: "", page: 1, per: 5 }),
      getRankPage({ server: "네냐플", cmp: "어제", ch: "전체", q: "", page: 1, per: 5 }),
      FEATURES.nexonNews ? getPatches().catch(() => []) : Promise.resolve([]),
      FEATURES.nexonNews ? getEvents().catch(() => []) : Promise.resolve([]),
    ]);
    if (!sum) return null;
    const line = (k: { now: number; day: number; week: number }) => `어제보다 ${signed(k.day)}명 · 1주 ${signed(k.week)}`;
    const at = sum.collectedAt ? new Date(sum.collectedAt) : null;
    const hhmm = at ? at.toLocaleTimeString("ko-KR", { timeZone: "Asia/Seoul", hour: "2-digit", minute: "2-digit", hour12: false }) : "–";
    const md = sum.date ? `${Number(sum.date.slice(5, 7))}.${Number(sum.date.slice(8, 10))}` : "";
    const stats: Stat[] = [
      ["에타 전체 인구", fmt(sum.all.now), line(sum.all), UsersThree, "t-vio", sum.all.day >= 0],
      ["하이아칸", fmt(sum.hai.now), line(sum.hai), GlobeHemisphereEast, "t-blue", sum.hai.day >= 0],
      ["네냐플", fmt(sum.nen.now), line(sum.nen), GlobeHemisphereWest, "t-green", sum.nen.day >= 0],
      ["순위 갱신", hhmm, `수집일 ${md}`, Clock, "t-yel", false],
    ];
    // "오늘"은 가장 최근 수집일 기준 (페이지를 미리 만들어 두기 때문에 실행 시각 대신 써요)
    const today = sum.date ?? "";
    const dd = (a: string, b: string) => Math.round((Date.parse(a) - Date.parse(b)) / 864e5);
    const tones = ["t-pink", "t-yel", "t-blue", "t-vio", "t-green"];
    const ev = events.filter((e) => e.s && e.e && e.s <= today && e.e >= today).sort((a, b) => a.e!.localeCompare(b.e!)).slice(0, 4)
      .map((e, i) => {
        const left = dd(e.e!, today), long = dd(e.e!, e.s!) > 60;
        return [e.n, long ? "상시" : `${Number(e.e!.slice(5, 7))}월 ${Number(e.e!.slice(8, 10))}일까지`, long ? "상시" : `D-${left}`, tones[i % 5]];
      });
    const news = patches.slice(0, 4).map((p) => ["패치", p.t, p.d.slice(5), "t-blue"]);
    return { stats, top: { 하이아칸: hai.rows, 네냐플: nen.rows }, events: ev, news };
  } catch (e) {
    console.error("홈 데이터를 불러오지 못했어요", e);
    return null;
  }
}
const ETA_LINKS: [string, string, string, string, Icon][] = [
  ["성장 추적", "/eta/watch", "아이디를 넣고 기간별 성장을 비교해요", "t-vio", ChartLineUp],
  ["진입·이탈", "/eta/moves", "순위에 새로 들어오고 나간 모험가", "t-green", ArrowsLeftRight],
  ["인구 통계", "/eta/population", "캐릭터별 에타 인원 추이", "t-blue", ChartBar],
  ["에타 돌파", "/eta/breakthrough", "레벨 구간을 넘은 모험가", "t-yel", Trophy],
];
const MOCK_EVENTS = [["트윈문 축제", "1월 21일까지", "D-31", "t-pink"], ["스페셜 출석체크", "12월 23일까지", "D-2", "t-yel"], ["겨울 사냥 보너스", "상시", "상시", "t-blue"]];
const MOCK_NEWS = [["패치", "12/17 정기 서버 패치 안내", "12.17", "t-blue"], ["패치", "12/10 정기 서버 패치 안내", "12.10", "t-blue"], ["공지", "테일즈노트 시안 공개", "12.21", "t-green"], ["공지", "데이터 이전 안내", "12.20", "t-green"]];
const TOOLS: [string, string, string, Icon][] = [
  ["사냥터 1킬", "/calc/onekill", "t-blue", Sword], ["경험치 버프", "/calc/exp", "t-pink", TrendUp], ["인크립트 시뮬", "/sim/encrypt", "t-vio", MagicWand], ["뚜뚜 상자", "/sim/tutu", "t-yel", Gift],
  ["장비 DB", "/db/equipment", "t-green", Shield], ["성장 추적", "/eta/watch", "t-vio", ChartLineUp], ["인구 통계", "/eta/population", "t-pink", ChartBar], ["금고 숫자야구", "/addon/baseball", "t-blue", LockKey],
];

function H2({ children }: { children: React.ReactNode }) {
  return <h2 className="h2"><Sparkle size={20} weight="fill" className="text-star" aria-hidden />{children}</h2>;
}

export default async function Home() {
  const live = await loadHome();
  const STATS = live?.stats ?? MOCK_STATS;
  const EVENTS = live?.events ?? MOCK_EVENTS;
  const NEWS = live?.news ?? MOCK_NEWS;
  return (
    <>
      <section className="relative overflow-hidden" style={{ background: "var(--hero)" }}>
        <div aria-hidden className="absolute -top-[120px] right-20 size-[380px] rounded-full" style={{ background: "radial-gradient(circle, var(--glow) 0%, transparent 70%)" }} />
        <Sparkle size={26} weight="fill" aria-hidden className="absolute top-14 left-[39%] text-star" />
        <div className="wrap relative flex flex-wrap items-center gap-7 pt-12 pb-14">
          <div className="min-w-[300px] flex-1">
            <span className="pill t-green">매일 아침 갱신</span> <span className="text-[13px] text-sub">하이아칸 · 네냐플 에타 기록</span>
            <h1 className="mt-4 mb-0 font-jua text-[clamp(36px,5vw,58px)] leading-[1.2] font-normal">오늘의 모험을<br /><span className="text-pri-ink">한 장씩</span> 기록해요</h1>
            <p className="mt-3.5 mb-0 text-[17px] text-sub">에타 순위, 계산기, 시뮬레이터, 도감을 한 권에 모았어요.</p>
            <HomeSearch />
          </div>
          <div className="relative hidden flex-none md:block">
            <Image src="/hero-book.png" alt="펼친 책 위에 새싹과 노란 물방울 친구가 있는 그림" width={470} height={358} priority className="bob block h-auto max-w-full" />
            <div className="card absolute bottom-1 -left-2.5 rounded-2xl px-3.5 py-2.5"><div className="text-xs text-sub">오늘 방문</div><b className="num text-[17px]">1,284명</b> <span className="text-xs text-faint">누적 412,903</span></div>
          </div>
        </div>
      </section>

      <main className="wrap pt-[26px] pb-14">
        <div className="grid grid-cols-[repeat(auto-fit,minmax(220px,1fr))] gap-[18px]">
          {STATS.map(([k, v, d, I, tone, up]) => (
            <div key={k} className="card flex items-center gap-3.5 px-[22px] py-5">
              <span className={`ico-badge ${tone}`}><I size={22} weight="bold" aria-hidden /></span>
              <div>
                <div className="text-[13px] text-sub">{k}</div>
                <div className="num font-jua text-[30px] leading-tight">{v}</div>
                <div className={`inline-flex items-center gap-1 text-xs font-medium ${up ? "text-good" : "text-sub"}`}>{up && <CaretUp size={10} weight="fill" aria-hidden />}{d}</div>
              </div>
            </div>
          ))}
        </div>

        <div className="mt-[22px] flex flex-wrap items-start gap-5">
          <section className="card flex-[999_1_560px] px-[22px] pt-[22px] pb-2"><HomeRank data={live?.top ?? null} /></section>
          {FEATURES.nexonNews ? (
          <section className="card flex-[1_1_340px] p-[22px]">
            <H2>진행 중 이벤트</H2>
            {!EVENTS.length && <p className="border-t border-line py-3 text-sub">진행 중인 이벤트가 없어요.</p>}
            {EVENTS.map(([n, until, d, tone]) => (
              <Link key={n} href="/info/event" className="flex items-center gap-2.5 border-t border-line py-[11px]"><span className={`pill ${tone}`}>{d}</span><b className="flex-1">{n}</b><span className="text-xs text-sub">{until}</span></Link>
            ))}
            <div className="mt-[18px]"><H2>새소식</H2></div>
            {NEWS.map(([k, t, d, tone]) => (
              <Link key={t} href="/info/patch" className="flex items-center gap-2.5 border-t border-line py-[11px]"><span className={`pill ${tone}`}>{k}</span><span className="flex-1">{t}</span><span className="num text-xs text-sub">{d}</span></Link>
            ))}
          </section>
          ) : (
          <section className="card flex-[1_1_340px] p-[22px]">
            <H2>에타 더 보기</H2>
            {ETA_LINKS.map(([n, href, desc, tone, I]) => (
              <Link key={n} href={href} className="flex items-center gap-3 border-t border-line py-3">
                <span className={`ico-badge size-9 rounded-xl ${tone}`}><I size={18} weight="bold" aria-hidden /></span>
                <span className="flex-1"><b className="block">{n}</b><span className="text-xs text-sub">{desc}</span></span>
              </Link>
            ))}
          </section>
          )}
        </div>

        <div className="mt-[22px] flex flex-wrap items-start gap-5">
          <section className="card flex-[999_1_560px] p-[22px]">
            <div className="flex items-center"><H2>코디 게시판 최신</H2><span className="flex-1" /><Link href="/board/coordi" className="text-[13px] text-sub">더보기</Link></div>
            <div className="mt-3.5 grid grid-cols-[repeat(auto-fill,minmax(110px,1fr))] gap-3">
              {coordiItems(8).map((c) => (
                <Link key={c.seed} href="/board/coordi" className="flex flex-col gap-1.5 rounded-[18px] bg-surface2 p-2"><AvaArt seed={c.seed} /><b className="text-xs">{c.title}</b></Link>
              ))}
            </div>
          </section>
          <Link href="/addon/overlay" className="card flex flex-[1_1_340px] flex-col gap-2 p-[22px]" style={{ background: "linear-gradient(160deg, var(--pri-soft), var(--surface))" }}>
            <span className="pill t-vio self-start">애드온</span>
            <div className="font-jua text-2xl">채팅 오버레이</div>
            <p className="m-0 text-sub">키워드 알림, 경험치 추적, 던전 타이머를 게임 화면 위에 띄워요.</p>
            <span className="mt-auto inline-flex items-center gap-1 font-bold text-pri-ink">자세히 보기 <ArrowRight size={14} weight="bold" aria-hidden /></span>
          </Link>
        </div>

        <section className="mt-7">
          <div className="mb-3.5"><H2>모험가 도구함</H2></div>
          <div className="grid grid-cols-[repeat(auto-fill,minmax(200px,1fr))] gap-3.5">
            {TOOLS.map(([n, href, tone, I]) => (
              <Link key={n} href={href} className="card flex items-center gap-3 p-[18px] shadow-soft"><span className={`ico-badge ${tone}`}><I size={22} weight="bold" aria-hidden /></span><b>{n}</b></Link>
            ))}
          </div>
        </section>
      </main>
    </>
  );
}
