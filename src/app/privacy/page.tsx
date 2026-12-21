import type { Metadata } from "next";
import { PageHero } from "@/components/page-hero";

export const metadata: Metadata = { title: "개인정보처리방침" };

export default function PrivacyPage() {
  return (
    <>
      <PageHero crumbs={["안내", "개인정보처리방침"]} title="개인정보처리방침" desc="테일즈노트가 어떤 정보를 어떻게 다루는지 알려드려요." />
      <main className="wrap pt-[26px] pb-14">
        <article className="card max-w-[760px] p-7 leading-[1.8]">
          <h2 className="h2">개인정보처리방침 (초안)</h2>
          <p className="text-sub">
            테일즈노트는 회원가입이 없어요. 게시판은 브라우저가 만든 무작위 키와 IP 해시로만 본인 글을 확인해요. 정식 문구는 서비스를 열기 전에 채워 넣을 예정이에요.
          </p>
        </article>
      </main>
    </>
  );
}
