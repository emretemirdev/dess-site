import { issueToken, samePassword } from './_auth.js';

// Basit deneme sınırı (aynı sunucu örneği içinde): 10 dakikada 8 hatalı deneme.
const tries = new Map();

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Yalnızca POST' });
  if (!process.env.ADMIN_PASSWORD) {
    return res.status(500).json({ error: 'ADMIN_PASSWORD ortam değişkeni tanımlı değil.' });
  }
  const ip = (req.headers['x-forwarded-for'] || '').split(',')[0].trim() || 'x';
  const now = Date.now();
  const rec = tries.get(ip) || { n: 0, t: now };
  if (now - rec.t > 10 * 60 * 1000) { rec.n = 0; rec.t = now; }
  if (rec.n >= 8) return res.status(429).json({ error: 'Çok fazla deneme. 10 dakika sonra tekrar deneyin.' });

  const password = req.body && req.body.password;
  if (!samePassword(password)) {
    rec.n += 1; tries.set(ip, rec);
    return res.status(401).json({ error: 'Şifre yanlış.' });
  }
  tries.delete(ip);
  return res.status(200).json({ token: issueToken() });
}
