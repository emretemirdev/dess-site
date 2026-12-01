// Ekip yönetimi ve hareket kaydı.
// GET                      (yönetici) → { users, log }
// POST {action:'add', name, username, password, role}       (yönetici)
// POST {action:'update', id, name?, role?, active?, password?} (yönetici; şifre sıfırlanırsa açık oturumlar kapanır)
// POST {action:'delete', id}                                  (yönetici)
// POST {action:'password', current, next}                     (her kullanıcı kendi şifresini değiştirir)
import crypto from 'node:crypto';
import { requireAuth, loadUsers, saveUsers, hashPassword, checkPassword } from './_auth.js';
import { logAction, readLog } from './_log.js';

const ROLES = { admin: 'Yönetici', editor: 'Editör' };
const pub = (u) => ({ id: u.id, name: u.name, username: u.username, role: u.role, active: u.active, createdAt: u.createdAt, lastLogin: u.lastLogin || null });
const cleanName = (s) => String(s || '').replace(/\s+/g, ' ').trim().slice(0, 60);
const cleanUser = (s) => String(s || '').trim().toLowerCase();

export default async function handler(req, res) {
  try {
    res.setHeader('Cache-Control', 'no-store');
    if (req.method === 'GET') {
      if (!(await requireAuth(req, res, 'admin'))) return;
      const [users, log] = await Promise.all([loadUsers(true), readLog()]);
      return res.status(200).json({ users: users.map(pub), log });
    }
    if (req.method !== 'POST') return res.status(405).json({ error: 'Desteklenmeyen istek' });
    const b = req.body || {};

    if (b.action === 'password') {
      const me = await requireAuth(req, res);
      if (!me) return;
      if (me.id === 'owner') return res.status(400).json({ error: 'Yönetici şifresi Vercel’deki ADMIN_PASSWORD değişkeninden değiştirilir.' });
      if (String(b.next || '').length < 8) return res.status(400).json({ error: 'Yeni şifre en az 8 karakter olmalı.' });
      const users = await loadUsers(true);
      const u = users.find((x) => x.id === me.id);
      if (!u || !checkPassword(b.current, u.hash)) return res.status(400).json({ error: 'Mevcut şifre yanlış.' });
      u.hash = hashPassword(b.next); u.v = (u.v || 0) + 1;
      await saveUsers(users);
      await logAction(me, 'Kendi şifresini değiştirdi');
      return res.status(200).json({ ok: true, relogin: true });
    }

    const me = await requireAuth(req, res, 'admin');
    if (!me) return;
    const users = await loadUsers(true);

    if (b.action === 'add') {
      const name = cleanName(b.name), username = cleanUser(b.username), role = ROLES[b.role] ? b.role : 'editor';
      if (!name) return res.status(400).json({ error: 'Ad gerekli.' });
      if (!/^[a-z0-9._-]{3,30}$/.test(username)) return res.status(400).json({ error: 'Kullanıcı adı 3-30 karakter olmalı; yalnızca küçük harf, rakam, nokta, tire.' });
      if (['yonetici', 'admin'].includes(username) || users.some((x) => x.username === username)) return res.status(400).json({ error: 'Bu kullanıcı adı kullanılıyor.' });
      if (String(b.password || '').length < 8) return res.status(400).json({ error: 'Şifre en az 8 karakter olmalı.' });
      const u = { id: 'u' + crypto.randomBytes(5).toString('hex'), name, username, role, active: true, v: 0, hash: hashPassword(b.password), createdAt: new Date().toISOString() };
      users.push(u);
      await saveUsers(users);
      await logAction(me, `Ekibe ${name} (${ROLES[role]}) eklendi`);
      return res.status(200).json({ ok: true, user: pub(u) });
    }

    const u = users.find((x) => x.id === b.id);
    if (!u) return res.status(404).json({ error: 'Kullanıcı bulunamadı.' });

    if (b.action === 'update') {
      const changes = [];
      if (b.name != null && cleanName(b.name)) { u.name = cleanName(b.name); changes.push('adı'); }
      if (b.role && ROLES[b.role] && b.role !== u.role) { u.role = b.role; u.v = (u.v || 0) + 1; changes.push(`rolü: ${ROLES[b.role]}`); }
      if (typeof b.active === 'boolean' && b.active !== u.active) { u.active = b.active; u.v = (u.v || 0) + 1; changes.push(b.active ? 'tekrar etkinleştirildi' : 'devre dışı bırakıldı'); }
      if (b.password) {
        if (String(b.password).length < 8) return res.status(400).json({ error: 'Şifre en az 8 karakter olmalı.' });
        u.hash = hashPassword(b.password); u.v = (u.v || 0) + 1; changes.push('şifresi sıfırlandı');
      }
      await saveUsers(users);
      if (changes.length) await logAction(me, `${u.name}: ${changes.join(', ')}`);
      return res.status(200).json({ ok: true, user: pub(u) });
    }
    if (b.action === 'delete') {
      await saveUsers(users.filter((x) => x.id !== u.id));
      await logAction(me, `${u.name} ekipten çıkarıldı`);
      return res.status(200).json({ ok: true });
    }
    return res.status(400).json({ error: 'Bilinmeyen işlem.' });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ error: 'Sunucu hatası: ' + (e.message || 'bilinmiyor') });
  }
}
