import { issueToken, samePassword, checkPassword, loadUsers, saveUsers, OWNER } from './_auth.js';
import { logAction } from './_log.js';

// Giriş: { username, password }. Yönetici için kullanıcı adı "yonetici" ya da boş.
// Basit deneme sınırı (aynı sunucu örneği içinde): 10 dakikada 8 hatalı deneme.
const tries = new Map();

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Yalnızca POST' });
  const ip = (req.headers['x-forwarded-for'] || '').split(',')[0].trim() || 'x';
  const now = Date.now();
  const rec = tries.get(ip) || { n: 0, t: now };
  if (now - rec.t > 10 * 60 * 1000) { rec.n = 0; rec.t = now; }
  if (rec.n >= 8) return res.status(429).json({ error: 'Çok fazla deneme. 10 dakika sonra tekrar deneyin.' });

  const username = String(req.body?.username || '').trim().toLowerCase();
  const password = String(req.body?.password || '');
  let user = null;
  try {
    if (!username || username === 'yonetici' || username === 'admin') {
      if (!process.env.ADMIN_PASSWORD) return res.status(500).json({ error: 'ADMIN_PASSWORD ortam değişkeni tanımlı değil.' });
      if (samePassword(password)) user = OWNER;
    } else {
      const users = await loadUsers(true);
      const u = users.find((x) => x.username === username);
      if (u && u.active && checkPassword(password, u.hash)) {
        user = u;
        u.lastLogin = new Date().toISOString();
        saveUsers(users).catch(() => {});
      }
    }
  } catch (e) {
    console.error(e);
    return res.status(500).json({ error: 'Giriş yapılamadı: ' + (e.message || 'bilinmiyor') });
  }
  if (!user) {
    rec.n += 1; tries.set(ip, rec);
    return res.status(401).json({ error: 'Kullanıcı adı veya şifre yanlış.' });
  }
  tries.delete(ip);
  await logAction(user, 'Panele giriş yaptı');
  return res.status(200).json({ token: issueToken(user), user: { id: user.id, name: user.name, role: user.role, username: user.username } });
}
