// api/me.js
// 혈압 기록 화면을 열어도 되는 계정(ALLOWED_EMAIL)인지 확인한다.
import { checkOwner } from './_lib/owner.js';

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'GET') return res.status(405).json({ error: 'GET only' });
  const owner = await checkOwner(req);
  if (!owner.ok) return res.status(owner.status).json({ reason: owner.reason });
  return res.status(200).json({ ok: true });
}
