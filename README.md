# 테일즈노트

테일즈위버 팬 사이트. 서비스를 종료하는 테일즈DB(talesdb.xyz)를 대신하려고 새로 만들고 있어요.

- **Next.js 16** (App Router, Cache Components) + **React 19**
- **Tailwind CSS 4**: 색은 `src/app/globals.css`의 CSS 변수로 관리해요. 라이트·다크 모드를 함께 지원해요.
- **Phosphor Icons** (`@phosphor-icons/react`)
- 배포: **Vercel** / DB: **Supabase** (연결 예정)

> 지금 화면의 숫자는 모두 시안용 가짜 데이터(`src/lib/mock.ts`)예요.

## 실행

```bash
npm install
npm run dev     # http://localhost:3000
npm run build   # 배포 전 확인
npm run lint
```

## 폴더 구조

```
src/
  app/
    page.tsx                 홈
    [menu]/page.tsx          /eta → 메뉴의 첫 화면으로 이동
    [menu]/[item]/page.tsx   모든 하위 화면 (빌드할 때 미리 만들어 둠)
    notice/, privacy/
  components/
    header.tsx               상단 메뉴, 메가메뉴, 모바일 메뉴, 테마 전환
    page-hero.tsx            화면 제목 영역
    ui.tsx                   공용 컴포넌트 (Seg, Chips, Pager, Medal …)
    screens/                 대표 화면 18종 (eta, info, db, calc, sim, board, addon)
  lib/
    menu.ts                  사이트맵. tpl이 "~xxx"면 대표 화면 xxx의 틀을 쓸 예정
    mock.ts                  가짜 데이터
tools/                       테일즈DB 백업·Supabase 가져오기 스크립트, 스키마
```

메뉴나 화면을 더하려면 `src/lib/menu.ts`에 항목을 넣고, 새 틀이면 `src/components/screens/`에 컴포넌트를 만든 뒤 `screens/index.tsx`에 등록하면 돼요.

## Vercel 배포

1. Vercel에서 **Add New → Project**를 누르고 이 GitHub 저장소를 가져와요.
2. Framework는 Next.js로 자동 인식돼요. 빌드 설정은 그대로 둬요.
3. Supabase를 연결할 때 `.env.example`의 값을 Vercel의 Environment Variables에 넣어요.

`main`에 푸시하면 자동으로 배포되고, 다른 브랜치나 PR에는 미리보기 주소가 생겨요.

## 데이터 백업 (2026-12-31까지)

테일즈DB가 닫히기 전에 `tools/`의 백업 스크립트를 돌려 두세요. 사용법은 `tools/README.md`에 있어요.
