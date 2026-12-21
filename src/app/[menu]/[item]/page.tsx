import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PageHero } from "@/components/page-hero";
import { Screen } from "@/components/screens";
import { MENU, TPL_NAME, findItem, hrefOf, ownerOf } from "@/lib/menu";

export function generateStaticParams() {
  return MENU.flatMap((m) => m.items.map((i) => ({ menu: m.key, item: i.slug })));
}

export async function generateMetadata({ params }: PageProps<"/[menu]/[item]">): Promise<Metadata> {
  const { menu, item } = await params;
  const found = findItem(menu, item);
  return found ? { title: found.item.name, description: found.item.desc } : {};
}

/** 화면 제목 오른쪽에 붙는 작은 정보 */
function heroRight(tpl: string) {
  if (tpl === "rank")
    return <div className="card rounded-[18px] px-[18px] py-3"><div className="text-xs text-sub">순위 갱신</div><b className="num text-lg text-pri-ink">오늘 08:13</b></div>;
  if (tpl === "avatar") return <Link href="/sim/avatar" className="btn">아바타 시뮬레이터 열기</Link>;
  if (tpl === "coordi") return <Link href="/sim/avatar" className="btn">내 코디 올리기</Link>;
  if (tpl === "qna") return <div className="card rounded-2xl px-4 py-2.5 text-[13px]"><span className="text-sub">내 별명</span> <b>엉뚱한 파랑이510</b></div>;
  return null;
}

export default async function Page({ params }: PageProps<"/[menu]/[item]">) {
  const { menu, item } = await params;
  const found = findItem(menu, item);
  if (!found) notFound();
  const { menu: m, item: it } = found;
  const shared = it.tpl.startsWith("~");
  const owner = shared ? ownerOf(it.tpl.slice(1)) : null;

  return (
    <>
      <PageHero crumbs={[m.name, it.name]} title={it.name} desc={it.desc} right={shared ? null : heroRight(it.tpl)} />
      <main className="wrap pt-[26px] pb-14">
        {shared && owner ? (
          <section className="card mx-auto max-w-[640px] p-8 text-center">
            <Image src="/hero-book.png" alt="" width={180} height={137} className="mx-auto h-auto opacity-90" />
            <h2 className="mt-2.5 mb-1 font-jua text-[26px] font-normal">&quot;{TPL_NAME[it.tpl.slice(1)]}&quot; 틀을 그대로 써요</h2>
            <p className="mt-0 mb-[18px] text-sub">{it.name} 화면은 아래 대표 화면에 입력 항목과 표 내용만 바꿔 넣어 만들 예정이에요.</p>
            <Link className="btn" href={hrefOf(owner.menu.key, owner.item.slug)}>대표 화면 보기: {owner.item.name}</Link>
          </section>
        ) : (
          <Screen tpl={it.tpl} />
        )}
      </main>
    </>
  );
}
