import React, { useEffect, useRef, useState } from 'react';
import { BP_SCAN_ROWS, readLcdRow } from '../../utils/bpScan';
import './BpScanner.css';

const GUIDE_VARIANTS = [
  { shift: 0, margin: 0 },
  { shift: 0, margin: .08 },
  { shift: -.1, margin: .04 },
  { shift: .1, margin: .04 },
];

function scanRow(context, video, region, row) {
  const { canvas } = context;
  const values = new Set();

  for (const { shift, margin } of GUIDE_VARIANTS) {
    const height = region.height * row.height;
    const top = region.top + region.height * row.top + height * (shift - margin);
    const paddedHeight = height * (1 + 2 * margin);
    const sideMargin = region.width * margin;
    const left = region.left - sideMargin;
    const width = region.width + 2 * sideMargin;
    if (left < 0 || top < 0 || left + width > video.videoWidth
      || top + paddedHeight > video.videoHeight) continue;

    canvas.width = 240;
    canvas.height = Math.max(1, Math.round(240 * paddedHeight / width));
    context.drawImage(video, left, top, width, paddedHeight, 0, 0, canvas.width, canvas.height);
    const value = readLcdRow(context.getImageData(0, 0, canvas.width, canvas.height));
    if (value >= row.min && value <= row.max) values.add(value);
  }
  return values.size === 1 ? values.values().next().value : null;
}

export default function BpScanner({ onResult, onClose }) {
  const videoRef = useRef(null);
  const guideRef = useRef(null);
  const [error, setError] = useState('');
  const [readings, setReadings] = useState(null);

  useEffect(() => {
    const video = videoRef.current;
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('2d', { willReadFrequently: true });
    let stopped = false;
    let stream;
    let timer;
    let previous = '';

    const scan = () => {
      if (video.readyState < 2) return;
      const frame = video.getBoundingClientRect();
      const guide = guideRef.current.getBoundingClientRect();
      if (!frame.width || !frame.height || guide.top < frame.top || guide.bottom > frame.bottom) {
        previous = '';
        return;
      }
      const scaleX = video.videoWidth / frame.width;
      const scaleY = video.videoHeight / frame.height;
      const region = {
        left: (guide.left - frame.left) * scaleX,
        top: (guide.top - frame.top) * scaleY,
        width: guide.width * scaleX,
        height: guide.height * scaleY,
      };
      const result = Object.fromEntries(
        BP_SCAN_ROWS.map(row => [row.key, scanRow(context, video, region, row)]),
      );
      const current = JSON.stringify(result);
      if (current !== previous) setReadings(result);
      const complete = Object.values(result).every(value => value !== null);
      if (complete && result.systolic > result.diastolic && current === previous) {
        clearInterval(timer);
        onResult(result);
      }
      previous = current;
    };

    async function start() {
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 } },
          audio: false,
        });
        if (stopped) {
          stream.getTracks().forEach(track => track.stop());
          return;
        }
        video.srcObject = stream;
        await video.play();
        if (!stopped) timer = window.setInterval(scan, 350);
      } catch {
        stream?.getTracks().forEach(track => track.stop());
        if (!stopped) setError('카메라를 열 수 없어요. 브라우저의 카메라 권한을 확인해 주세요.');
      }
    }

    if (navigator.mediaDevices?.getUserMedia && context) {
      start();
    } else {
      setError('이 브라우저에서는 카메라 스캔을 사용할 수 없어요.');
    }
    return () => {
      stopped = true;
      window.clearInterval(timer);
      stream?.getTracks().forEach(track => track.stop());
    };
  }, [onResult]);

  return (
    <section className="bp-scanner" aria-label="혈압계 스캔">
      <div className="bp-scanner__header">
        <p role="status">{error || '혈압계를 정면으로 비추고 숫자만 각 칸에 맞춰 주세요.'}</p>
        <button type="button" className="slot-btn" onClick={onClose}>닫기</button>
      </div>
      {!error && (
        <div className="bp-scanner__preview">
          <video ref={videoRef} autoPlay playsInline muted />
          <div className="bp-scanner__guide" ref={guideRef} aria-hidden="true">
            {BP_SCAN_ROWS.map(row => (
              <div key={row.key} style={{ top: `${row.top * 100}%`, height: `${row.height * 100}%` }}>
                <span className={readings?.[row.key] ? 'bp-scanner__read' : ''}>
                  {row.label}{readings?.[row.key] ? ` ${readings[row.key]}` : ''}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
      {!error && readings && (
        <p className="bp-scanner__tip">
          숫자가 표시되지 않는 줄은 화면 반사를 피하고, 숫자가 칸 경계에 닿지 않도록 맞춰 주세요.
        </p>
      )}
    </section>
  );
}
