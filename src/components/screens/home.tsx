"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowRight, MagnifyingGlass, Sparkle } from "@phosphor-icons/react";
import { useToast } from "@/components/toast";
import { Medal, Seg } from "@/components/ui";
import { RANK, fmt } from "@/lib/mock";

export function HomeSearch() {
  const toast = useToast();
  const router = useRouter();
  const [q, setQ] = useState("");
  return (
    <form className="mt-6 flex max-w-[520px] items-center gap-2 rounded-full bg-surface py-1.5 pr-1.5 pl-5 shadow-card"
      onSubmit={(e) => { e.preventDefault(); if (!q.trim()) return toast("아이디를 먼저 적어 주세요"); router.push(`/eta/watch?id=${encodeURIComponent(q.trim())}`); }}>
      <MagnifyingGlass size={17} weight="bold" className="text-pri-ink" aria-hidden />
      <label htmlFor="hsq" className="sr-only">캐릭터 아이디</label>
      <input id="hsq" value={q} onChange={(e) => setQ(e.target.value)} placeholder="캐릭터 아이디를 적어 주세요" className="min-w-0 flex-1 border-0 bg-transparent py-2.5 text-base outline-0" />
      <button className="btn">찾기</button>
    </form>
  );
}

type Top = { id: string; ch: string; lv: number; ess: number; gain: number | null };

export function HomeRank({ data }: { data: { 하이아칸: Top[]; 네냐플: Top[] } | null }) {
  const [sv, setSv] = useState<"하이아칸" | "네냐플">("하이아칸");
  const rows: Top[] = data ? data[sv] : RANK[sv].rows.slice(0, 5);
  return (
    <>
      <div className="flex flex-wrap items-center gap-2.5">
        <h2 className="h2"><Sparkle size={20} weight="fill" className="text-star" aria-hidden />오늘의 에타 순위</h2>
        <span className="flex-1" />
        <Seg options={["하이아칸", "네냐플"] as const} value={sv} onChange={setSv} label="서버" />
      </div>
      <table className="tbl mt-2">
        <tbody>
          {rows.map((p, i) => (
            <tr key={p.id + i}>
              <td className="w-[50px]"><Medal i={i} /></td>
              <td><b>{p.id}</b> <span className="text-xs text-sub">{p.ch}</span></td>
              <td className="font-bold text-pri-ink">Lv.{p.lv}</td>
              <td className="r num">{fmt(p.ess)}</td>
              <td className="r num up">{p.gain != null ? `+${fmt(p.gain)}` : ""}</td>
            </tr>
          ))}
          {!rows.length && <tr><td colSpan={5} className="py-8 text-center text-sub">아직 순위 기록이 없어요.</td></tr>}
        </tbody>
      </table>
      <Link href="/eta/rank" className="flex items-center justify-center gap-1 border-t border-line p-3.5 font-bold text-pri-ink">전체 순위 보기 <ArrowRight size={14} weight="bold" aria-hidden /></Link>
    </>
  );
}
