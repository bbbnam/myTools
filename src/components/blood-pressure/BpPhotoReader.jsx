// 찍거나 고른 사진을 Gemini 로 읽어 수축기·이완기·맥박 칸을 채운다. 사진은 어디에도 저장하지 않는다.
import React, { useEffect, useRef, useState } from 'react';
import { readBpWithAi } from '../../utils/bpAiRead';
import './BpCamera.css';

export default function BpPhotoReader({ photo, onResult, onClose }) {
  const [url, setUrl] = useState('');
  const [status, setStatus] = useState('reading'); // reading | failed
  const [message, setMessage] = useState('');
  const [attempt, setAttempt] = useState(0);
  const onResultRef = useRef(onResult);
  onResultRef.current = onResult;

  useEffect(() => {
    const objectUrl = URL.createObjectURL(photo);
    setUrl(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [photo]);

  useEffect(() => {
    const controller = new AbortController();
    setStatus('reading');
    readBpWithAi(photo, { signal: controller.signal })
      .then(result => {
        if (result.systolic && result.diastolic) {
          onResultRef.current({ ...result, pulse: result.pulse ?? '' });
          return;
        }
        setStatus('failed');
        setMessage('사진에서 혈압 숫자를 읽지 못했어요. 다시 찍거나 직접 입력해 주세요.');
      })
      .catch(error => {
        if (controller.signal.aborted) return;
        setStatus('failed');
        setMessage(`${error.message} 다시 읽거나 직접 입력해 주세요.`);
      });
    return () => controller.abort();
  }, [photo, attempt]);

  return (
    <section className="bp-camera" aria-label="혈압 사진 읽기">
      <div className="bp-camera__header">
        <p role="status">{status === 'reading' ? 'AI가 사진에서 혈압 숫자를 읽고 있어요.' : message}</p>
        <button type="button" className="slot-btn" onClick={onClose}>닫기</button>
      </div>
      {url && <img className="bp-camera__photo" src={url} alt="읽을 혈압계 사진" />}
      {status === 'failed' && (
        <button type="button" className="slot-btn" onClick={() => setAttempt(n => n + 1)}>다시 읽기</button>
      )}
    </section>
  );
}
