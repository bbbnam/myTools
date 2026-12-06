// api/bp-read.js
// 혈압계 사진을 Gemini 에 보내 수축기·이완기·맥박 숫자를 읽는다.
// 환경변수: GEMINI_API_KEY (필수), GEMINI_MODEL (선택, 쉼표로 여러 개. 앞 모델이 바쁘면(503·429) 다음 모델로)
// 2026-12-06: gemini-flash-latest 는 생각 단계 때문에 한 번에 115초 걸려서 Flash-Lite + 생각 낮춤으로 바꿈

import { checkOwner } from './_lib/owner.js';

const GEMINI_BASE = 'https://generativelanguage.googleapis.com/v1beta/models';
const MAX_IMAGE_CHARS = 4_000_000; // base64 약 3MB. 화면에서 1280px JPEG 로 줄여 보내므로 넉넉함
const MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const TIMEOUT_MS = 25_000;
const DEFAULT_MODELS = 'gemini-flash-lite-latest,gemini-flash-latest';

const RANGES = {
  systolic: [60, 250],
  diastolic: [40, 150],
  pulse: [30, 250],
};

const PROMPT = `이 사진은 가정용 혈압계 화면이다.
화면에 표시된 숫자를 읽어라.
맨 위 작은 줄의 날짜(예: 3-3)와 시각(예: 22:53)은 혈압이 아니니 무시한다.
- systolic: 수축기(최고) 혈압. 보통 가장 위의 큰 숫자 (SYS)
- diastolic: 이완기(최저) 혈압. 보통 가운데 숫자 (DIA)
- pulse: 맥박. 보통 아래쪽 작은 숫자 (PUL, 하트 표시)
숫자는 7세그먼트 LCD 라서 기울어져 있거나 반사가 있을 수 있다.
확실히 읽을 수 없는 값은 추측하지 말고 null 로 둔다.
혈압계 화면이 아니면 모두 null 로 둔다.`;

const SCHEMA = {
  type: 'OBJECT',
  properties: {
    systolic: { type: 'INTEGER', nullable: true },
    diastolic: { type: 'INTEGER', nullable: true },
    pulse: { type: 'INTEGER', nullable: true },
  },
  required: ['systolic', 'diastolic', 'pulse'],
};

function sameSite(req) {
  const origin = req.headers.origin;
  if (!origin) return true; // 같은 주소에서 보낸 일부 요청은 Origin 이 없음
  try {
    return new URL(origin).host === req.headers.host;
  } catch {
    return false;
  }
}

export function cleanReading(raw) {
  const result = {};
  for (const [key, [min, max]] of Object.entries(RANGES)) {
    const value = Number(raw?.[key]);
    result[key] = Number.isInteger(value) && value >= min && value <= max ? value : null;
  }
  if (result.systolic !== null && result.diastolic !== null
    && result.systolic <= result.diastolic) {
    result.systolic = null;
    result.diastolic = null;
  }
  return result;
}

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' });
  if (!sameSite(req)) return res.status(403).json({ error: 'forbidden' });

  const owner = await checkOwner(req);
  if (!owner.ok) {
    return res.status(owner.status).json({ reason: owner.reason, error: '혈압 기록 주인 계정으로 로그인해야 쓸 수 있어요.' });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return res.status(503).json({ error: 'GEMINI_API_KEY 가 설정되지 않았어요.' });

  const { image, mimeType } = req.body || {};
  if (typeof image !== 'string' || !image || image.length > MAX_IMAGE_CHARS
    || !MIME_TYPES.includes(mimeType)) {
    return res.status(400).json({ error: '사진 데이터가 올바르지 않아요.' });
  }

  const models = (process.env.GEMINI_MODEL || DEFAULT_MODELS).split(',').map(m => m.trim()).filter(Boolean);
  const startedAt = Date.now();
  const remaining = () => TIMEOUT_MS - (Date.now() - startedAt);

  const callGemini = (model, withThinking) => fetch(`${GEMINI_BASE}/${encodeURIComponent(model)}:generateContent`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
    signal: AbortSignal.timeout(Math.max(1, remaining())),
    body: JSON.stringify({
      contents: [{
        parts: [
          { inline_data: { mime_type: mimeType, data: image } },
          { text: PROMPT },
        ],
      }],
      generationConfig: {
        temperature: 0,
        responseMimeType: 'application/json',
        responseSchema: SCHEMA,
        ...(withThinking ? { thinkingConfig: { thinkingLevel: 'low' } } : {}),
      },
    }),
  });

  async function callModel(model) {
    let googleRes = await callGemini(model, true);
    if (googleRes.status === 400) {
      // 이 모델이 thinkingLevel 을 받지 않으면 설정 없이 한 번 더
      const body = await googleRes.clone().json().catch(() => ({}));
      if (/thinking/i.test(body?.error?.message || '')) googleRes = await callGemini(model, false);
    }
    return googleRes;
  }

  try {
    let googleRes;
    for (const model of models) {
      if (remaining() < 2000) break;
      googleRes = await callModel(model);
      if (googleRes.status !== 503 && googleRes.status !== 429) break;
      const body = await googleRes.clone().json().catch(() => ({}));
      console.warn('gemini busy', model, googleRes.status, body?.error?.message);
    }

    const data = await googleRes.json().catch(() => ({}));
    if (!googleRes.ok) {
      const status = googleRes.status === 429 ? 429 : 502;
      console.error('gemini error', googleRes.status, data?.error?.message);
      return res.status(status).json({
        error: status === 429
          ? '오늘 무료 사용량을 다 썼거나 너무 자주 요청했어요. 잠시 뒤 다시 해 주세요.'
          : googleRes.status === 503
            ? 'AI 인식 서버가 지금 바빠요. 잠시 뒤 다시 해 주세요.'
            : 'AI 인식 서버에서 오류가 났어요.',
      });
    }

    console.log('bp-read', data?.modelVersion, `${Date.now() - startedAt}ms`);
    const text = data?.candidates?.[0]?.content?.parts?.map(part => part.text || '').join('') || '';
    let parsed = null;
    try { parsed = JSON.parse(text); } catch { /* 아래에서 빈 결과로 처리 */ }
    return res.status(200).json(cleanReading(parsed));
  } catch (err) {
    console.error('bp-read failed', err?.name, `${Date.now() - startedAt}ms`);
    if (err?.name === 'TimeoutError') {
      return res.status(504).json({ error: 'AI 인식이 너무 오래 걸려요.' });
    }
    return res.status(502).json({ error: 'AI 인식 서버에 연결하지 못했어요.' });
  }
}
