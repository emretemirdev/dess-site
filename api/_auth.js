// Ortak yardımcılar: oturum anahtarı (token) üretme/doğrulama.
// "_" ile başlayan dosyalar Vercel'de ayrı bir API adresi olmaz.
import crypto from 'node:crypto';

const SECRET = () => process.env.AUTH_SECRET || process.env.ADMIN_PASSWORD || '';
const TTL_MS = 12 * 60 * 60 * 1000; // 12 saat

const sign = (payload) =>
  crypto.createHmac('sha256', SECRET()).update(payload).digest('base64url');

export function issueToken() {
  const exp = String(Date.now() + TTL_MS);
  return `${exp}.${sign(exp)}`;
}

export function verifyToken(token) {
  if (!token || !SECRET()) return false;
  const [exp, mac] = String(token).split('.');
  if (!exp || !mac || Number(exp) < Date.now()) return false;
  const good = Buffer.from(sign(exp));
  const got = Buffer.from(mac);
  return good.length === got.length && crypto.timingSafeEqual(good, got);
}

export function samePassword(input) {
  const real = process.env.ADMIN_PASSWORD || '';
  if (!real) return false;
  const a = crypto.createHash('sha256').update(String(input || '')).digest();
  const b = crypto.createHash('sha256').update(real).digest();
  return crypto.timingSafeEqual(a, b);
}

export function requireAuth(req, res) {
  const h = req.headers.authorization || '';
  const token = h.startsWith('Bearer ') ? h.slice(7) : '';
  if (!verifyToken(token)) {
    res.status(401).json({ error: 'Oturum süresi doldu, tekrar giriş yapın.' });
    return false;
  }
  return true;
}
