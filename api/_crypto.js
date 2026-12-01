// Kişisel veya iç bilgiler (talepler, notlar, kullanıcılar, hareket kaydı) depoda AES-256-GCM ile şifrelenir.
// Anahtar AUTH_SECRET'tan türetilir; AUTH_SECRET değişirse eski şifreli kayıtlar okunamaz.
import crypto from 'node:crypto';
import { put, list, del } from '@vercel/blob';
import { versions } from './_store.js';

const key = (scope) => crypto.createHash('sha256').update(`dess-${scope}:` + (process.env.AUTH_SECRET || process.env.ADMIN_PASSWORD || '')).digest();

export function seal(obj, scope = 'leads') {
  const iv = crypto.randomBytes(12);
  const c = crypto.createCipheriv('aes-256-gcm', key(scope), iv);
  const data = Buffer.concat([c.update(JSON.stringify(obj), 'utf8'), c.final()]);
  return JSON.stringify({ v: 1, iv: iv.toString('base64'), tag: c.getAuthTag().toString('base64'), data: data.toString('base64') });
}
export function open(text, scope = 'leads') {
  const o = JSON.parse(text);
  const d = crypto.createDecipheriv('aes-256-gcm', key(scope), Buffer.from(o.iv, 'base64'));
  d.setAuthTag(Buffer.from(o.tag, 'base64'));
  return JSON.parse(Buffer.concat([d.update(Buffer.from(o.data, 'base64')), d.final()]).toString('utf8'));
}

// Şifreli, sürümlü kayıt: her yazımda yeni dosya, okumada en yenisi.
export async function readSecret(prefix, scope) {
  const vs = await versions(prefix);
  if (!vs.length) return null;
  const r = await fetch(vs[0].url, { cache: 'no-store' });
  if (!r.ok) return null;
  return open(await r.text(), scope);
}
export async function writeSecret(prefix, obj, scope, keep = 3) {
  await put(prefix + 'data.json', seal(obj, scope), { access: 'public', addRandomSuffix: true, contentType: 'application/octet-stream' });
  const vs = await versions(prefix);
  const old = vs.slice(keep).map((b) => b.url);
  if (old.length) await del(old);
}
export { list, del };
