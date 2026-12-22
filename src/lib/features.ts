/**
 * 기능 켜고 끄기. false면 메뉴·홈·화면에서 숨기고, 주소로 들어와도 404가 나요.
 * 데이터를 안정적으로 받을 수 있게 되면 true로 바꾸면 돼요.
 */
export const FEATURES = {
  /** 아이디(캐릭터명) 변경 기록: 넥슨 조회 페이지가 로그인 필요라 자동 수집이 어려워요 */
  nameChange: false,
  /** 넥슨 패치 안내·이벤트: 계속 수집해야 해서 우선 숨겨요 */
  nexonNews: false,
} as const;

export type Feature = keyof typeof FEATURES;
