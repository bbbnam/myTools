import React, { useEffect, useRef, useState } from 'react';
import { scanBpFrame, hasCompleteReading } from '../../utils/bpScan';
import BpScanGuide from './BpScanGuide';
import './BpScanner.css';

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
      const result = scanBpFrame(context, {
        element: video, width: video.videoWidth, height: video.videoHeight,
      }, guideRef.current);
      const current = JSON.stringify(result);
      if (current !== previous) setReadings(result);
      if (hasCompleteReading(result) && current === previous) {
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
          <BpScanGuide guideRef={guideRef} readings={readings} />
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
