import React, { useEffect, useRef, useState } from 'react';
import { hasCompleteReading, scanBpFrame } from '../../utils/bpScan';
import BpScanGuide from './BpScanGuide';
import './BpScanner.css';

const INITIAL_GUIDE = { x: .5, y: .48, width: 30 };

export default function BpPhotoReader({ photo, onResult, onClose }) {
  const imageRef = useRef(null);
  const guideRef = useRef(null);
  const [url, setUrl] = useState('');
  const [guide, setGuide] = useState(INITIAL_GUIDE);
  const [ready, setReady] = useState(false);
  const [status, setStatus] = useState('');
  const [readings, setReadings] = useState(null);

  useEffect(() => {
    const objectUrl = URL.createObjectURL(photo);
    setUrl(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [photo]);

  function readPhoto() {
    const image = imageRef.current;
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('2d', { willReadFrequently: true });
    const result = context && scanBpFrame(context, {
      element: image, width: image.naturalWidth, height: image.naturalHeight,
    }, guideRef.current);
    if (hasCompleteReading(result)) {
      onResult(result);
      return;
    }
    setReadings(result);
    setStatus('가이드 위치와 크기를 맞춘 뒤 숫자 읽기를 다시 눌러 주세요.');
  }

  function moveGuide(event) {
    const rect = imageRef.current.getBoundingClientRect();
    const x = Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width));
    const y = Math.max(0, Math.min(1, (event.clientY - rect.top) / rect.height));
    setGuide(current => ({ ...current, x, y }));
    setReadings(null);
    setStatus('');
  }

  return (
    <section className="bp-scanner" aria-label="혈압 사진 읽기">
      <div className="bp-scanner__header">
        <p role="status">{status || '사진을 눌러 가이드를 옮기고, 크기를 조절해 숫자 세 줄에 맞춰 주세요.'}</p>
        <button type="button" className="slot-btn" onClick={onClose}>닫기</button>
      </div>
      {url && (
        <div className="bp-scanner__preview">
          <img ref={imageRef} src={url} alt="선택한 혈압계 사진" onClick={moveGuide}
            onLoad={() => { setReady(true); readPhoto(); }}
            onError={() => setStatus('이 사진을 열 수 없어요. 다른 사진을 선택해 주세요.')} />
          <BpScanGuide guideRef={guideRef} readings={readings}
            style={{ left: `${guide.x * 100}%`, top: `${guide.y * 100}%`, width: `${guide.width}%` }} />
        </div>
      )}
      {ready && (
        <div className="bp-scanner__header">
          <label className="bp-scanner__size">가이드 크기
            <input type="range" min="12" max="75" value={guide.width}
              onChange={event => {
                setGuide(current => ({ ...current, width: Number(event.target.value) }));
                setReadings(null);
                setStatus('');
              }} />
          </label>
          <button type="button" className="slot-btn" onClick={readPhoto}>숫자 읽기</button>
        </div>
      )}
      {readings && Object.values(readings).some(value => value !== null) && (
        <button type="button" className="slot-btn" onClick={() => onResult(
          Object.fromEntries(Object.entries(readings).map(([key, value]) => [key, value ?? ''])),
        )}>
          읽힌 값 입력
        </button>
      )}
    </section>
  );
}
