// Oturum ve kullanıcılar.
// - Yönetici: kullanıcı adı "yonetici" (veya boş) + ADMIN_PASSWORD ortam değişkeni. Her şeye erişir.
// - Ekip üyeleri: panelin Ekip sekmesinden eklenir; şifreleri scrypt ile özetlenip şifreli olarak saklanır.
//   Roller: "admin" (ekip yönetimi dahil her şey) ve "editor" (içerik, blog, talepler, görseller).
// Oturum anahtarı 12 saat geçerlidir. Bir üye devre dışı bırakılır veya şifresi sıfırlanırsa
// açık oturumları bir sonraki istekte kapanır.
import crypto from 'node:crypto';
import { readSecret, writeSecret } from './_crypto.js';

const SECRET = () => process.env.AUTH_SECRET || process.env.ADMIN_PASSWORD || '';
const TTL_MS = 12 * 60 * 60 * 1000;
const USERS = 'users/';
export const OWNER = { id: 'owner', name: 'Yönetici', username: 'yonetici', role: 'admin', v: 0, active: true };

const sign = (s) => crypto.createHmac('sha256', SECRET()).update(s).digest('base64url');
const pack = (o) => { const b = Buffer.from(JSON.stringify(o)).toString('base64url'); return `${b}.${sign(b)}`; };
function unpack(token) {
  if (!token || !SECRET()) return null;
  const [b, mac] = String(token).split('.');
  if (!b || !mac) return null;
  const good = Buffer.from(sign(b)), got = Buffer.from(mac);
  if (good.length !== got.length || !crypto.timingSafeEqual(good, got)) return null;
  try { const o = JSON.parse(Buffer.from(b, 'base64url').toString()); return o.exp > Date.now() ? o : null; } catch { return null; }
}

export const issueToken = (u) => pack({ t: 's', u: u.id, n: u.name, r: u.role, v: u.v || 0, exp: Date.now() + TTL_MS });
export const issuePreview = () => pack({ t: 'p', exp: Date.now() + 60 * 60 * 1000 });
export const verifyPreview = (t) => !!(t && unpack(t)?.t === 'p');

export function samePassword(input) {
  const real = process.env.ADMIN_PASSWORD || '';
  if (!real) return false;
  const a = crypto.createHash('sha256').update(String(input || '')).digest();
  const b = crypto.createHash('sha256').update(real).digest();
  return crypto.timingSafeEqual(a, b);
}
export function hashPassword(pw) {
  const salt = crypto.randomBytes(16).toString('hex');
  return `${salt}:${crypto.scryptSync(String(pw), salt, 32).toString('hex')}`;
}
export function checkPassword(pw, stored) {
  const [salt, h] = String(stored || '').split(':');
  if (!salt || !h) return false;
  const a = crypto.scryptSync(String(pw || ''), salt, 32), b = Buffer.from(h, 'hex');
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

// Kullanıcı listesi (kısa süreli önbellekle)
let cache = { at: 0, users: null };
export async function loadUsers(fresh = false) {
  if (!fresh && cache.users && Date.now() - cache.at < 15000) return cache.users;
  let users = [];
  try { users = (await readSecret(USERS, 'users'))?.users || []; } catch (e) { console.error('Kullanıcılar okunamadı', e); }
  cache = { at: Date.now(), users };
  return users;
}
export async function saveUsers(users) {
  await writeSecret(USERS, { users }, 'users', 3);
  cache = { at: Date.now(), users };
}

const bearer = (req) => { const h = req.headers.authorization || ''; return h.startsWith('Bearer ') ? h.slice(7) : ''; };

// Geçerli oturumun kullanıcısını döndürür; yoksa null.
export async function sessionUser(req) {
  const p = unpack(bearer(req));
  if (!p || p.t !== 's') return null;
  if (p.u === 'owner') return OWNER;
  const u = (await loadUsers()).find((x) => x.id === p.u);
  if (!u || !u.active || (u.v || 0) !== p.v) return null;
  return { id: u.id, name: u.name, username: u.username, role: u.role };
}

// Giriş zorunlu uç noktalar için. role: 'admin' verilirse yalnızca yöneticiler geçer.
export async function requireAuth(req, res, role) {
  const u = await sessionUser(req);
  if (!u) { res.status(401).json({ error: 'Oturum süresi doldu, tekrar giriş yapın.' }); return null; }
  if (role === 'admin' && u.role !== 'admin') { res.status(403).json({ error: 'Bu işlem için yönetici yetkisi gerekiyor.' }); return null; }
  return u;
}
