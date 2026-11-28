import React, { useEffect, useRef } from 'react';
import { LED_COLORS, SPEEDS, FONTS } from './LedDisplay';
import { useAutoFitFontSize } from '../../hooks/useAutoFitFontSize';
import './LedFullscreen.css';

// 세로 화면은 꽉 채우면 답답해서 여백을 남긴다 (가로는 한 줄이라 꽉 채워도 잘 읽힘)
const PORTRAIT_SCALE = 0.85;
const WRAP_CLASS = 'led-fullscreen__text--wrap';

// 열릴 때마다 새로 마운트해야 크기 측정 훅이 살아있는 ref를 잡는다
export default function LedFullscreen({ open, ...rest }) {
  if (!open) return null;
  return <FullscreenView {...rest} />;
}

function FullscreenView({ onClose, text, colorId, speedId, fontId, isScrolling }) {
  const stageRef     = useRef(null);
  const textRef      = useRef(null);

  const color = LED_COLORS.find(c => c.id === colorId) || LED_COLORS[0];
  const speed = SPEEDS.find(s => s.id === speedId)     || SPEEDS[1];
  const font  = FONTS.find(f => f.id === fontId)       || FONTS[0];

  const rawText     = text.trim() || '텍스트를 입력하세요';
  const scrollText  = rawText.replace(/\n+/g, '   ·   ');
  const staticLines = rawText.split('\n');

  // 전체화면에서는 글자 크기 설정 대신 화면에 꽉 차는 최대 크기를 계산해서 쓴다.
  // 방향 판정도 훅이 실제 화면 크기로 하므로 회전 순서와 무관하게 일관된다.
  const { fontSize: fittedSize, isLandscape } = useAutoFitFontSize({
    containerRef: stageRef,
    textRef,
    isScrolling,
    portraitScale: PORTRAIT_SCALE,
    wrapClass: WRAP_CLASS,
    signature: `${rawText}|${fontId}|${isScrolling}`,
  });

  // 세로 화면은 줄바꿈 허용, 가로 화면은 한 줄 유지
  const wrapText = !isScrolling && !isLandscape;

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = previousOverflow; };
  }, []);

  useEffect(() => {
    const handler = (event) => { if (event.key === 'Escape') onClose(); };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [onClose]);

  useEffect(() => {
    if (!navigator.wakeLock) return;

    let active = true;
    let requesting = false;
    let wakeLock;
    const keepScreenOn = async () => {
      if (document.hidden || requesting || (wakeLock && !wakeLock.released)) return;
      requesting = true;
      try {
        const lock = await navigator.wakeLock.request('screen');
        if (active) {
          wakeLock = lock;
        } else {
          await lock.release();
        }
      } catch {
        // 브라우저가 화면 켜짐 유지를 허용하지 않아도 전광판을 표시한다.
      } finally {
        requesting = false;
      }
    };

    keepScreenOn();
    document.addEventListener('visibilitychange', keepScreenOn);
    return () => {
      active = false;
      document.removeEventListener('visibilitychange', keepScreenOn);
      if (wakeLock && !wakeLock.released) wakeLock.release().catch(() => {});
    };
  }, []);

  const textStyle = {
    fontFamily: font.family,
    color: color.color,
    textShadow: `0 0 10px ${color.glow}, 0 0 30px ${color.glow}, 0 0 60px ${color.glow}`,
    // 측정 전 첫 프레임에 엉뚱한 크기가 번쩍이지 않도록 숨긴다
    fontSize: fittedSize ? `${fittedSize}px` : '10px',
    visibility: fittedSize ? 'visible' : 'hidden',
  };

  return (
    <div
      className="led-fullscreen"
      style={{ '--led-color': color.color, '--led-glow': color.glow }}
    >
      <div className="led-fullscreen__stage" ref={stageRef}>
        {isScrolling ? (
          <div
            ref={textRef}
            className="led-fullscreen__ticker"
            style={{ ...textStyle, animationDuration: `${speed.duration}s` }}
          >
            <span>{scrollText}</span>
          </div>
        ) : (
          <div
            ref={textRef}
            className={`led-fullscreen__text${wrapText ? ` ${WRAP_CLASS}` : ''}`}
            style={textStyle}
          >
            {staticLines.map((line, i) => (
              <React.Fragment key={i}>
                {line}
                {i < staticLines.length - 1 && <br />}
              </React.Fragment>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
