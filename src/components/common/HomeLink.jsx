// 각 도구 화면 맨 위의 「← My Tools」 링크. 홈과, 따로 설치해 쓰는 LED 앱(/led)에서는 숨긴다.
import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import './HomeLink.css';

export default function HomeLink() {
  const location = useLocation();
  if (location.pathname === '/' || location.pathname.startsWith('/led')) return null;
  return (
    <nav className="home-link">
      <Link to="/" className="home-link__a">← My Tools</Link>
    </nav>
  );
}
