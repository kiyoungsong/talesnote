/** 넥슨 에타 랭킹의 캐릭터 코드(cc) → 이름. tales.nexon.com/Community/Ranking/EtaRank 기준 */
export const CHAR_BY_CODE = [
  "루시안", "보리스", "막시민", "시벨린", "조슈아", "란지에", "이자크", "밀라", "티치엘", "이스핀",
  "나야트레이", "아나이스", "클로에", "벤야", "이솔렛", "로아미니", "녹턴", "리체", "예프넨",
] as const;

export const charName = (code: number) => CHAR_BY_CODE[code] ?? `캐릭터 ${code}`;
export const charCode = (name: string) => CHAR_BY_CODE.indexOf(name as (typeof CHAR_BY_CODE)[number]);
