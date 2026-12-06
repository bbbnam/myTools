// 혈압계 사진을 줄여서 /api/bp-read 로 보내고 Gemini 가 읽은 숫자를 받는다.
// 서버는 주인 계정의 구글 로그인 토큰이 있어야 처리한다.
import { getValidAccessToken } from './googleAuth';

const MAX_SIDE = 1280;

function loadImage(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () => { URL.revokeObjectURL(url); resolve(image); };
    image.onerror = () => { URL.revokeObjectURL(url); reject(new Error('image')); };
    image.src = url;
  });
}

export async function shrinkPhoto(file) {
  const image = await loadImage(file);
  const scale = Math.min(1, MAX_SIDE / Math.max(image.naturalWidth, image.naturalHeight));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(image.naturalWidth * scale);
  canvas.height = Math.round(image.naturalHeight * scale);
  canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height);
  const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
  return dataUrl.slice(dataUrl.indexOf(',') + 1);
}

export async function readBpWithAi(file, { signal } = {}) {
  const image = await shrinkPhoto(file);
  const token = await getValidAccessToken().catch(() => {
    throw new Error('구글 로그인이 필요해요.');
  });
  const timeout = AbortSignal.timeout(30_000);
  const signals = signal ? AbortSignal.any([signal, timeout]) : timeout;
  const res = await fetch('/api/bp-read', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({ image, mimeType: 'image/jpeg' }),
    signal: signals,
  }).catch(error => {
    if (timeout.aborted) throw new Error('AI 인식이 너무 오래 걸려요.');
    throw error;
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'AI 인식에 실패했어요.');
  return data;
}
