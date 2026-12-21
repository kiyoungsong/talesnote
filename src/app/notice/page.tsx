import type { Metadata } from "next";
import { PageHero } from "@/components/page-hero";
import { QnaScreen } from "@/components/screens/board";

export const metadata: Metadata = { title: "공지사항" };

export default function NoticePage() {
  return (
    <>
      <PageHero crumbs={["안내", "공지사항"]} title="공지사항" desc="테일즈노트 운영 소식과 업데이트를 알려드려요." />
      <main className="wrap pt-[26px] pb-14"><QnaScreen /></main>
    </>
  );
}
