// ============================================================
// routes.js — 앱의 모든 메뉴/페이지를 여기서 등록합니다.
// 새 기능 추가 시: 이 배열에 항목 하나만 추가하면 끝!
// ============================================================

import LedBoardPage      from './pages/LedBoardPage';
import BloodPressurePage from './pages/BloodPressurePage';
import TemplateMemoPage  from './pages/TemplateMemoPage';

// 외부 링크 메뉴는 component/path 대신 external:true + href 를 사용합니다.
export const routes = [
  {
    id: 'led-board',
    path: '/led',
    label: 'LED 전광판',
    icon: '📺',
    description: '텍스트를 LED 전광판으로 표시',
    component: LedBoardPage,
    enabled: true,
    // 폰에 따로 설치한 LED 앱(led.webmanifest, 시작 주소 /led)이 쓰므로 주소는 살려 두고 홈 메뉴에서만 숨김
    hidden: true,
  },
  {
    id: 'blood-pressure',
    path: '/bp',
    label: '혈압 기록',
    icon: '❤️',
    description: '혈압·몸무게 기록 및 Google Sheets 연동',
    component: BloodPressurePage,
    enabled: true,
  },
  {
    id: 'template-memo',
    path: '/memo',
    label: '템플릿 메모',
    icon: '📝',
    description: '템플릿 기반 다이어리 메모와 검색/달력 조회',
    component: TemplateMemoPage,
    enabled: true,
  },
  {
    id: 'escape707',
    label: '체크아웃 10분 전',
    icon: '🏨',
    description: '호텔 707호 방탈출 추리 게임 · 탈출 시간 랭킹',
    external: true,
    href: 'https://ten-minutes-to-checkout.vercel.app/',
    enabled: true,
  },
  {
    id: 'learnkit',
    label: '학습',
    icon: '📚',
    description: '언어 학습 · 회화 · 퀴즈 (LearnKit)',
    external: true,
    href: 'https://learnkit-wine.vercel.app/',
    enabled: true,
  },
  {
    id: 'colorplay',
    label: '색칠 친구들',
    icon: '🎨',
    description: '색칠한 캐릭터가 큰 화면에서 3D로 움직여요 (colorplay)',
    external: true,
    href: 'https://colorplay-gteo.vercel.app/',
    enabled: true,
  },
];