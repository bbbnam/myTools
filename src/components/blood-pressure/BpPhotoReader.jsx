import React, { useEffect, useRef, useState } from 'react';
import { hasCompleteReading, scanBpFrame } from '../../utils/bpScan';
import { readBpWithAi } from '../../utils/bpAiRead';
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
  const [aiState, setAiState] = useState('reading'); // reading | failed
  const [aiTry, setAiTry] = useState(0);
  const onResultRef = useRef(onResult);
  onResultRef.current = onResult;

  useEffect(() => {
    const objectUrl = URL.createObjectURL(photo);
    setUrl(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [photo]);

  useEffect(() => {
    const controller = new AbortController();
    setAiState('reading');
    readBpWithAi(photo, { signal: controller.signal })
      .then(result => {
        if (result.systolic && result.diastolic) {
          onResultRef.current({ ...result, pulse: result.pulse ?? '' });
          return;
        }
        setAiState('failed');
        setStatus('AI가 숫자를 다 읽지 못했어요. 가이드를 숫자 세 줄에 맞추고 숫자 읽기를 누르거나, 직접 입력해 주세요.');
      })
      .catch(error => {
        if (controller.signal.aborted) return;
        setAiState('failed');
        setStatus(`${error.message} 가이드를 숫자 세 줄에 맞추고 숫자 읽기를 누르거나, 직접 입력해 주세요.`);
      });
    return () => controller.abort();
  }, [photo, aiTry]);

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
        <p role="status">{aiState === 'reading'
          ? 'AI가 사진에서 혈압 숫자를 읽고 있어요.'
          : status || '사진을 눌러 가이드를 옮기고, 크기를 조절해 숫자 세 줄에 맞춰 주세요.'}</p>
        <button type="button" className="slot-btn" onClick={onClose}>닫기</button>
      </div>
      {url && (
        <div className="bp-scanner__preview">
          <img ref={imageRef} src={url} alt="선택한 혈압계 사진" onClick={moveGuide}
            onLoad={() => setReady(true)}
            onError={() => setStatus('이 사진을 열 수 없어요. 다른 사진을 선택해 주세요.')} />
          {aiState === 'failed' && <BpScanGuide guideRef={guideRef} readings={readings}
            style={{ left: `${guide.x * 100}%`, top: `${guide.y * 100}%`, width: `${guide.width}%` }} />}
        </div>
      )}
      {ready && aiState === 'failed' && (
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
          <button type="button" className="slot-btn" onClick={() => setAiTry(n => n + 1)}>AI로 다시 읽기</button>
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
