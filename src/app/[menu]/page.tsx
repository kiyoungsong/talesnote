import { notFound, redirect } from "next/navigation";
import { MENU, hrefOf } from "@/lib/menu";

export function generateStaticParams() {
  return MENU.map((m) => ({ menu: m.key }));
}

/** /eta 처럼 메뉴만 들어오면 그 메뉴의 첫 화면으로 보냅니다. */
export default async function MenuIndex({ params }: PageProps<"/[menu]">) {
  const { menu } = await params;
  const m = MENU.find((x) => x.key === menu);
  if (!m) notFound();
  redirect(hrefOf(m.key, m.items[0].slug));
}
