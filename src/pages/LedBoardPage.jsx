import React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import LedDisplay from '../components/led-board/LedDisplay';
import LedControls from '../components/led-board/LedControls';
import LedFullscreen from '../components/led-board/LedFullscreen';
import { useLedBoard } from '../hooks/useLedBoard';
import './LedBoardPage.css';

export default function LedBoardPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const fullscreen = location.state?.ledFullscreen === true;
  const {
    text, setText,
    colorId, setColorId,
    speedId, setSpeedId,
    fontSizeId, setFontSizeId,
    fontId, setFontId,
    isScrolling, setIsScrolling,
  } = useLedBoard();

  const displayProps = { text, colorId, speedId, fontSizeId, fontId, isScrolling };

  return (
    <>
      <div className="led-page" style={fullscreen ? { display: 'none' } : undefined}>
        <header className="led-page__header">
          <h1 className="led-page__title">LED 전광판</h1>
          <p className="led-page__sub">텍스트 입력 후 시작 버튼을 누르세요</p>
        </header>

        {/* 미리보기 */}
        <section className="led-page__preview">
          <LedDisplay {...displayProps} />
        </section>

        {/* 컨트롤 */}
        <section className="led-page__controls">
          <LedControls
            {...displayProps}
            setText={setText}
            setColorId={setColorId}
            setSpeedId={setSpeedId}
            setFontSizeId={setFontSizeId}
            setFontId={setFontId}
            setIsScrolling={setIsScrolling}
            onFullscreen={() => navigate(location, { state: { ...location.state, ledFullscreen: true } })}
          />
        </section>

      </div>

      {/* 전체화면 */}
      <LedFullscreen
        open={fullscreen}
        onClose={() => navigate(-1)}
        {...displayProps}
      />
    </>
  );
}
