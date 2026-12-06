// 앱 화면 안에서 카메라를 열고, 촬영 버튼을 누른 순간의 화면 한 장만 넘긴다.
// 사진 파일을 만들지 않으므로 폰 갤러리에 남지 않는다.
import React, { useEffect, useRef, useState } from 'react';
import './BpCamera.css';

const MAX_SIDE = 1280;

export default function BpCamera({ onCapture, onClose, onFallback }) {
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let stopped = false;

    async function start() {
      if (!navigator.mediaDevices?.getUserMedia) {
        setError('이 브라우저에서는 앱 안 카메라를 쓸 수 없어요.');
        return;
      }
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 } },
          audio: false,
        });
        if (stopped) {
          stream.getTracks().forEach(track => track.stop());
          return;
        }
        streamRef.current = stream;
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
        if (!stopped) setReady(true);
      } catch {
        if (!stopped) setError('카메라를 열 수 없어요. 브라우저의 카메라 권한을 확인해 주세요.');
      }
    }

    start();
    return () => {
      stopped = true;
      streamRef.current?.getTracks().forEach(track => track.stop());
    };
  }, []);

  function capture() {
    const video = videoRef.current;
    const scale = Math.min(1, MAX_SIDE / Math.max(video.videoWidth, video.videoHeight));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(video.videoWidth * scale);
    canvas.height = Math.round(video.videoHeight * scale);
    canvas.getContext('2d').drawImage(video, 0, 0, canvas.width, canvas.height);
    streamRef.current?.getTracks().forEach(track => track.stop());
    canvas.toBlob(blob => blob && onCapture(blob), 'image/jpeg', 0.85);
  }

  return (
    <section className="bp-camera" aria-label="혈압계 촬영">
      <div className="bp-camera__header">
        <p role="status">{error || '혈압계 화면의 숫자가 잘 보이게 비추고 촬영 버튼을 눌러 주세요.'}</p>
        <button type="button" className="slot-btn" onClick={onClose}>닫기</button>
      </div>
      {error ? (
        <button type="button" className="slot-btn" onClick={onFallback}>기본 카메라로 찍기</button>
      ) : (
        <>
          <video ref={videoRef} className="bp-camera__video" autoPlay playsInline muted />
          <button type="button" className="bp-camera__shutter" disabled={!ready} onClick={capture}>
            촬영
          </button>
        </>
      )}
    </section>
  );
}
