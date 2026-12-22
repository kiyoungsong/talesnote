// 사이트 전체 메뉴 (테일즈DB 기능 분석 기준 8개 메뉴)
// tpl: 이 화면이 쓰는 화면 틀. 앞에 "~"가 붙으면 아직 따로 만들지 않고 대표 화면의 틀을 같이 쓴다는 뜻.

import { FEATURES, type Feature } from "./features";

export type MenuItem = { slug: string; name: string; tpl: string; desc: string; feature?: Feature };
export type Menu = { key: string; name: string; items: MenuItem[] };

const ALL_MENU: Menu[] = [
  {
    key: "eta",
    name: "에타",
    items: [
      { slug: "rank", name: "에타 순위", tpl: "rank", desc: "넥슨 공식 랭킹을 매일 아침 모아서 변동까지 보여줘요." },
      { slug: "watch", name: "성장 추적", tpl: "watch", desc: "지켜볼 아이디를 넣으면 두 날짜 사이에 얼마나 자랐는지 비교해 줘요." },
      { slug: "moves", name: "진입·이탈", tpl: "moves", desc: "하루 동안 순위에 새로 들어오고 나간 모험가를 모아 봐요." },
      { slug: "population", name: "인구 통계", tpl: "population", desc: "캐릭터별로 에타 인원이 어떻게 바뀌는지 보여줘요." },
      { slug: "breakthrough", name: "에타 돌파", tpl: "breakthrough", desc: "레벨 구간을 넘은 모험가를 캐릭터별로 모아 봐요." },
    ],
  },
  {
    key: "info",
    name: "정보",
    items: [
      { slug: "patch", name: "테일즈 업데이트", tpl: "patch", desc: "넥슨 패치 안내를 한곳에 모아 검색할 수 있어요.", feature: "nexonNews" },
      { slug: "event", name: "이벤트", tpl: "event", desc: "진행 중인 이벤트와 남은 날짜를 달력으로 확인해요.", feature: "nexonNews" },
      { slug: "skill", name: "스킬 정보", tpl: "~soullink", desc: "캐릭터별 스킬 위력과 계수를 정리했어요." },
      { slug: "seed", name: "주간 시드 한도", tpl: "~expbuff", desc: "사냥터별 주간 시드 한도를 합산해요." },
      { slug: "battle", name: "전투 버프", tpl: "~soullink", desc: "공격·피격 피해량 그룹별 한도를 정리했어요." },
      { slug: "expbuff", name: "경험치 버프", tpl: "~soullink", desc: "경험치 버프 종류와 같이 쓸 수 없는 조합을 정리했어요." },
      { slug: "rarebuff", name: "레어 버프", tpl: "~soullink", desc: "레어 버프 종류를 정리했어요." },
      { slug: "crown", name: "크라운", tpl: "~soullink", desc: "크라운 정보를 정리했어요." },
      { slug: "soullink", name: "소울 링크", tpl: "soullink", desc: "항목별 등급 확률과 필요한 에타 레벨, 효과, 재료를 한 표로 정리했어요." },
      { slug: "etainfo", name: "에타 정보", tpl: "~soullink", desc: "에타 구간별 필요 재료와 레벨별 능력치를 정리했어요." },
    ],
  },
  {
    key: "db",
    name: "DB",
    items: [
      { slug: "equipment", name: "장비", tpl: "equipment", desc: "장비의 착용 조건과 능력치를 찾아봐요." },
      { slug: "ability", name: "어빌리티", tpl: "~equipment", desc: "어빌리티 옵션과 확률을 찾아봐요." },
      { slug: "avatar", name: "아바타", tpl: "avatar", desc: "아바타를 부위와 얻는 곳으로 찾아봐요." },
      { slug: "weapon", name: "확장 무기", tpl: "~avatar", desc: "확장 무기를 캐릭터와 얻는 곳으로 찾아봐요." },
      { slug: "costume", name: "확장 의상", tpl: "~avatar", desc: "확장 의상을 캐릭터와 얻는 곳으로 찾아봐요." },
      { slug: "hair", name: "헤어", tpl: "~avatar", desc: "헤어를 얻는 곳으로 찾아봐요." },
      { slug: "option", name: "부가옵션", tpl: "~equipment", desc: "부위·등급별 부가옵션을 찾아봐요." },
    ],
  },
  {
    key: "calc",
    name: "계산기",
    items: [
      { slug: "material", name: "장비 재료", tpl: "~onekill", desc: "목표 장비까지 필요한 재료와 비용을 계산해요." },
      { slug: "inherit", name: "상속서", tpl: "~onekill", desc: "필요한 상속 주문서 수를 계산해요." },
      { slug: "encrypt", name: "인크립트 최적화", tpl: "~onekill", desc: "가장 싼 주문서 조합을 찾아요." },
      { slug: "weapon", name: "무기 강화 대미지", tpl: "~onekill", desc: "강화 단계별 추가 대미지 등급을 확인해요." },
      { slug: "eta", name: "에타", tpl: "~onekill", desc: "목표 레벨까지 필요한 재료와 일수를 계산해요." },
      { slug: "coef", name: "계수·대미지", tpl: "~onekill", desc: "부위별 계수와 대미지를 계산해요." },
      { slug: "hit", name: "명중", tpl: "~expbuff", desc: "사냥터별 필요 명중을 채우는지 확인해요." },
      { slug: "onekill", name: "사냥터 1킬", tpl: "onekill", desc: "내 공격이 한 번에 몬스터를 잡는지 바로 확인해요." },
      { slug: "exp", name: "경험치 버프", tpl: "expbuff", desc: "켜 둔 버프를 고르면 최종 배율과 계산 과정을 보여줘요." },
      { slug: "rare", name: "레어 버프", tpl: "~expbuff", desc: "켜 둔 레어 버프의 최종 배율을 계산해요." },
    ],
  },
  {
    key: "sim",
    name: "시뮬레이터",
    items: [
      { slug: "redist", name: "재분배", tpl: "~encrypt", desc: "레벨업 스탯 분배를 굴려 봐요." },
      { slug: "avatar", name: "아바타", tpl: "~avatar", desc: "아바타를 입혀 보고 코디를 저장해요." },
      { slug: "encrypt", name: "인크립트", tpl: "encrypt", desc: "한 번씩 직접 굴려 보거나 목표까지 자동으로 돌려 봐요." },
      { slug: "core", name: "코어 강화", tpl: "~encrypt", desc: "코어 강화를 굴려 봐요." },
      { slug: "relic", name: "신조 렐릭", tpl: "~encrypt", desc: "신조 렐릭 강화를 굴려 봐요." },
      { slug: "enhance", name: "장비 강화", tpl: "~encrypt", desc: "장비 강화를 굴려 봐요." },
      { slug: "siena", name: "시에나 증폭", tpl: "~encrypt", desc: "시에나 증폭을 굴려 봐요." },
      { slug: "sienaaura", name: "시에나 기운", tpl: "~encrypt", desc: "시에나 기운을 재설정해 봐요." },
      { slug: "eira", name: "에이라의 망치", tpl: "~encrypt", desc: "에이라의 망치 최적 전략을 확인해요." },
      { slug: "tutu", name: "뚜뚜 상자", tpl: "tutu", desc: "상자를 사서 열어 보고, 무엇이 몇 개 나왔는지 모아 봐요." },
      { slug: "stats", name: "누적 확률", tpl: "~population", desc: "모든 이용자가 굴린 결과를 모아 봐요." },
    ],
  },
  {
    key: "board",
    name: "게시판",
    items: [
      { slug: "qna", name: "문의·건의", tpl: "qna", desc: "로그인 없이 자동으로 붙는 별명으로 글을 남길 수 있어요." },
      { slug: "coordi", name: "코디 게시판", tpl: "coordi", desc: "아바타 시뮬레이터에서 꾸민 코디를 자랑해요." },
    ],
  },
  {
    key: "addon",
    name: "애드온",
    items: [
      { slug: "overlay", name: "채팅 오버레이", tpl: "addon", desc: "게임과 함께 쓰면 편한 작은 프로그램과 도구예요." },
      { slug: "etaalert", name: "에타 알림", tpl: "addon", desc: "게임과 함께 쓰면 편한 작은 프로그램과 도구예요." },
      { slug: "baseball", name: "금고 숫자야구", tpl: "baseball", desc: "부른 숫자의 판정을 누르면 남은 후보와 다음 숫자를 알려줘요." },
    ],
  },
];

/** 꺼진 기능(features.ts)의 화면은 빼고 보여줘요 */
export const MENU: Menu[] = ALL_MENU
  .map((m) => ({ ...m, items: m.items.filter((i) => !i.feature || FEATURES[i.feature]) }))
  .filter((m) => m.items.length > 0);

export const TPL_NAME: Record<string, string> = {
  rank: "순위 표", watch: "성장 추적", moves: "변동 표", population: "추이 차트", breakthrough: "구간 돌파 표",
  patch: "아카이브 목록+본문", event: "달력", soullink: "탭형 정보 표", equipment: "DB 표", avatar: "DB 갤러리",
  onekill: "계산기 폼", expbuff: "체크 계산기", encrypt: "강화 시뮬레이터", tutu: "상자 시뮬레이터",
  qna: "게시판 목록", coordi: "갤러리 게시판", addon: "프로그램 소개", baseball: "풀이 도구",
};

export const hrefOf = (menu: string, slug: string) => `/${menu}/${slug}`;

export function findItem(menu: string, slug?: string) {
  const m = MENU.find((x) => x.key === menu);
  if (!m) return null;
  const item = slug ? m.items.find((i) => i.slug === slug) : m.items[0];
  if (!item) return null;
  return { menu: m, item };
}

/** "~tpl" 화면이 따라가는 대표 화면 */
export function ownerOf(tpl: string) {
  for (const m of MENU) for (const i of m.items) if (i.tpl === tpl) return { menu: m, item: i };
  return null;
}
