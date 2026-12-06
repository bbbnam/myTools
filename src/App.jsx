import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { routes } from './routes';
import HomePage from './pages/HomePage';
import HomeLink from './components/common/HomeLink';
import './styles/global.css';

export default function App() {
  return (
    <BrowserRouter>
      {/* 각 도구 화면에서 홈으로 돌아가는 링크 (하단 메뉴 대신) */}
      <HomeLink />
      <Routes>
        {/* 홈 (메뉴 허브) */}
        <Route path="/" element={<HomePage />} />

        {/* routes.js에 등록된 메뉴들 자동 렌더링 (외부 링크는 내부 라우트 없음) */}
        {routes.map(route =>
          route.enabled && !route.external ? (
            <Route
              key={route.id}
              path={route.path}
              element={<route.component />}
            />
          ) : null
        )}

        {/* 없는 경로는 홈으로 */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
