// 시안용 예시 데이터. Supabase를 붙이면 src/lib/data.ts에서 이 함수들을 실제 조회로 바꿉니다.

export const CHARS = ["루시안", "보리스", "막시민", "시벨린", "조슈아", "란지에", "이자크", "티치엘", "클로에", "이스핀", "나야트레이", "아나이스", "밀라", "벤야", "이솔렛", "로아미니", "녹턴", "예프넨", "리체"];
export const A1 = ["은하수", "새벽의", "달무리", "푸른", "늦은", "고요한", "별빛", "종이", "모래", "여름", "구름", "밤", "유리병", "작은", "하얀", "붉은", "조용한", "느린", "빛나는", "오래된"];
export const A2 = ["항해사", "서고", "잉크", "저녁", "망치", "대장장이", "학", "시계", "비", "다리", "까마귀", "편지", "여우", "토끼", "노래", "정원", "산책", "등불", "상자", "기사"];

/** 같은 시드면 같은 값을 내는 난수 (서버·브라우저 렌더 결과를 맞추기 위함) */
export function rng(seed: number) {
  let x = seed >>> 0 || 1;
  return () => {
    x ^= x << 13; x >>>= 0;
    x ^= x >> 17;
    x ^= x << 5; x >>>= 0;
    return x / 4294967296;
  };
}

export type Server = "하이아칸" | "네냐플" | "통합";
export type RankRow = { rank: number; id: string; ch: string; lv: number; ess: number; gain: number; move: number };

function people(server: "하이아칸" | "네냐플") {
  const r = rng(server === "하이아칸" ? 7 : 11);
  const total = server === "하이아칸" ? 6956 : 1556;
  let ess = server === "하이아칸" ? 47784 : 12004;
  const rows: RankRow[] = [];
  for (let i = 0; i < 220; i++) {
    const id = A1[Math.floor(r() * A1.length)] + A2[Math.floor(r() * A2.length)] + (r() < 0.35 ? Math.floor(r() * 99) : "");
    const lv = i < 3 ? 100 : i < 40 ? (r() < 0.5 ? 100 : 90) : Math.max(21, Math.floor(95 - i / 3 - r() * 8));
    rows.push({ rank: i + 1, id, ch: CHARS[Math.floor(r() * CHARS.length)], lv, ess: Math.round(ess), gain: Math.round(20 + r() * 220), move: i < 2 ? 0 : Math.round((r() - 0.5) * 6) });
    ess *= i < 3 ? 0.3 + r() * 0.5 : 0.985 - r() * 0.01;
  }
  return { total, rows };
}

const H = people("하이아칸");
const N = people("네냐플");
export const RANK: Record<Server, { total: number; rows: RankRow[] }> = {
  하이아칸: H,
  네냐플: N,
  통합: {
    total: H.total + N.total,
    rows: [...H.rows.slice(0, 140), ...N.rows.slice(0, 80)].sort((a, b) => b.ess - a.ess).map((p, i) => ({ ...p, rank: i + 1 })),
  },
};

export const fmt = (n: number) => Math.round(n).toLocaleString("ko-KR");

export function coordiItems(n: number) {
  const t = ["겨울 산책 코디", "파란 기사단", "봄 소풍", "달밤의 마법사", "초콜릿 데이트", "숲속 탐험가", "눈꽃 축제", "해변의 오후", "도서관 사서", "고양이 카페"];
  return Array.from({ length: n }, (_, i) => ({ seed: i + 3, title: t[i % 10], ch: CHARS[(i * 5) % 19], like: 5 + ((i * 37) % 60), who: A1[i % 20] + A2[(i * 3) % 20] }));
}
