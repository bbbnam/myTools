// api/_lib/owner.js
// 요청의 구글 access_token 이 이 앱(GOOGLE_CLIENT_ID)에서 받은 것이고,
// 이메일이 ALLOWED_EMAIL 과 같은지 구글에 확인한다. (_ 로 시작하는 파일은 Vercel 이 API 주소로 만들지 않음)

export async function checkOwner(req) {
  const allowed = (process.env.ALLOWED_EMAIL || '').trim().toLowerCase();
  if (!allowed) return { ok: false, status: 503, reason: 'NO_ALLOWED_EMAIL' };

  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7).trim() : '';
  if (!token) return { ok: false, status: 401, reason: 'NOT_LOGGED_IN' };

  let info;
  try {
    const res = await fetch(
      `https://oauth2.googleapis.com/tokeninfo?access_token=${encodeURIComponent(token)}`,
      { signal: AbortSignal.timeout(5000) },
    );
    if (!res.ok) return { ok: false, status: 401, reason: 'INVALID_TOKEN' };
    info = await res.json();
  } catch {
    return { ok: false, status: 502, reason: 'GOOGLE_UNREACHABLE' };
  }

  const clientId = process.env.GOOGLE_CLIENT_ID;
  if (clientId && info.aud !== clientId && info.azp !== clientId) {
    return { ok: false, status: 401, reason: 'INVALID_TOKEN' };
  }
  if (!info.email) return { ok: false, status: 403, reason: 'NO_EMAIL' };
  if (String(info.email_verified) !== 'true' || info.email.toLowerCase() !== allowed) {
    return { ok: false, status: 403, reason: 'NOT_OWNER' };
  }
  return { ok: true };
}
