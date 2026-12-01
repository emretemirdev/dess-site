// Teklif talepleri.
// POST   (herkese açık) → sihirbazdan gelen talebi şifreleyerek "leads/" altına kaydeder, e-posta bildirimi gönderir
// GET    (giriş gerekli) → tüm talepler, yeniden eskiye
// PATCH  (giriş gerekli) → { id, status } durum, { id, note } iç not ekler, { id, delNote } not siler
// PUT    (giriş gerekli) → { templates } hazır yanıt şablonları
// DELETE (giriş gerekli) → { id } talebi kalıcı olarak siler
//
// Talepler, notlar ve şablonlar AES-256-GCM ile şifrelenir (anahtar AUTH_SECRET'tan türetilir; _crypto.js).
// E-posta bildirimi için Vercel Marketplace'teki Resend entegrasyonu gerekir (RESEND_API_KEY).
import { put, list, del } from '@vercel/blob';
import { Resend } from 'resend';
import { requireAuth } from './_auth.js';
import { readLatest } from './_store.js';
import { seal, open, readSecret, writeSecret } from './_crypto.js';
import { loadContent } from './_layout.js';
import { logAction } from './_log.js';

const PREFIX = 'leads/';
const META = 'leadmeta2/'; // şifreli: durumlar, iç notlar, hazır yanıt şablonları
const STATUSES = ['new', 'contacted', 'offered', 'won', 'lost'];
const ST_TR = { new: 'Yeni', contacted: 'Görüşüldü', offered: 'Teklif verildi', won: 'Anlaşıldı', lost: 'Olmadı' };
const DEFAULT_TEMPLATES = [
  { id: 't1', name: 'İlk dönüş', text: 'Merhaba {ad}, Dess Creative’den yazıyorum. {marka} için talebinizi aldık, teşekkür ederiz. İhtiyaçlarınızı daha iyi anlamak için kısa bir görüşme yapabilir miyiz? Size uygun bir gün ve saat yazarsanız planlayalım.' },
  { id: 't2', name: 'Toplantı önerisi', text: 'Merhaba {ad}, {marka} için hazırladığımız fikirleri konuşmak isteriz. Şişli’deki stüdyomuzda ya da online görüşebiliriz. Bu hafta hangi gün size uygun?' },
  { id: 't3', name: 'Teklif gönderildi', text: 'Merhaba {ad}, {marka} için hazırladığımız teklifi e-posta adresinize gönderdik. Aklınıza takılan bir şey olursa buradan yazabilirsiniz.' },
];

async function readMeta() {
  let m = null;
  try { m = await readSecret(META, 'leadmeta'); } catch (e) { console.error(e); }
  if (!m) { // eski şifresiz durum kaydından taşı
    const old = (await readLatest('leadmeta/').catch(() => null)) || {};
    m = { status: old.status || {} };
  }
  m.status = m.status || {}; m.notes = m.notes || {};
  if (!Array.isArray(m.templates)) m.templates = DEFAULT_TEMPLATES;
  return m;
}
const saveMeta = (m) => writeSecret(META, m, 'leadmeta', 3);

const str = (v, n) => String(v ?? '').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').trim().slice(0, n);
const hits = new Map();
const limited = (ip) => {
  const now = Date.now(), r = hits.get(ip) || { n: 0, t: now };
  if (now - r.t > 10 * 60 * 1000) { r.n = 0; r.t = now; }
  r.n += 1; hits.set(ip, r);
  return r.n > 5;
};
const escH = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

async function notify(lead) {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) return 'skipped';
  let to = process.env.LEAD_EMAIL_TO;
  if (!to) { try { to = (await loadContent()).contact?.email; } catch { /* yoksay */ } }
  if (!to) return 'no-recipient';
  const rows = [['Ad', lead.name], ['Marka', lead.brand], ['İletişim', lead.contact], ...lead.answers.map((a) => [a.q, a.a.join(', ')]), ['Not', lead.note], ['Dil', lead.lang.toUpperCase()]]
    .filter(([, v]) => v).map(([k, v]) => `<tr><td style="padding:6px 14px 6px 0;color:#666;vertical-align:top">${escH(k)}</td><td style="padding:6px 0">${escH(v).replace(/\n/g, '<br>')}</td></tr>`).join('');
  const email = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(lead.contact) ? lead.contact : undefined;
  const { error } = await new Resend(apiKey).emails.send({
    from: process.env.LEAD_EMAIL_FROM || 'Dess web sitesi <onboarding@resend.dev>',
    to: to.split(',').map((s) => s.trim()).filter(Boolean),
    replyTo: email,
    subject: `Yeni teklif talebi: ${lead.name}${lead.brand ? ` (${lead.brand})` : ''}`,
    html: `<div style="font:15px/1.5 Arial,sans-serif;color:#222"><h2 style="margin:0 0 12px">Siteden yeni teklif talebi</h2><table style="border-collapse:collapse">${rows}</table><p style="margin-top:18px;color:#666">Tüm talepler yönetim panelindeki <b>Talepler</b> sekmesinde.</p></div>`,
  });
  if (error) throw new Error(error.message || 'Resend hatası');
  return 'sent';
}

async function allLeads() {
  const blobs = [];
  let cursor;
  do { const r = await list({ prefix: PREFIX, cursor, limit: 1000 }); blobs.push(...r.blobs); cursor = r.hasMore ? r.cursor : undefined; } while (cursor && blobs.length < 1000);
  blobs.sort((a, b) => new Date(b.uploadedAt) - new Date(a.uploadedAt));
  const meta = await readMeta();
  const out = [];
  for (let i = 0; i < Math.min(blobs.length, 500); i += 20) {
    const part = await Promise.all(blobs.slice(i, i + 20).map(async (b) => {
      try {
        const r = await fetch(b.url, { cache: 'no-store' });
        const lead = open(await r.text());
        return { ...lead, id: b.pathname, status: meta.status[b.pathname] || 'new', notes: meta.notes[b.pathname] || [] };
      } catch (e) { return { id: b.pathname, at: b.uploadedAt, error: 'Okunamadı (anahtar değişmiş olabilir)', status: 'new', notes: [] }; }
    }));
    out.push(...part);
  }
  return { leads: out, templates: meta.templates };
}

export default async function handler(req, res) {
  try {
    if (req.method === 'POST') {
      const b = req.body || {};
      if (b.hp) return res.status(200).json({ ok: true }); // bot tuzağı
      const ip = (req.headers['x-forwarded-for'] || '').split(',')[0].trim() || 'x';
      if (limited(ip)) return res.status(429).json({ error: 'Çok fazla deneme. Biraz sonra tekrar deneyin.' });
      const lead = {
        at: new Date().toISOString(),
        name: str(b.name, 100), brand: str(b.brand, 120), contact: str(b.contact, 120), note: str(b.note, 1500),
        lang: b.lang === 'en' ? 'en' : 'tr',
        answers: (Array.isArray(b.answers) ? b.answers : []).slice(0, 8).map((x) => ({ q: str(x?.q, 60), a: (Array.isArray(x?.a) ? x.a : []).slice(0, 10).map((v) => str(v, 100)).filter(Boolean) })),
        consent: b.kvkk === true,
      };
      const digits = lead.contact.replace(/\D/g, '');
      if (!lead.name) return res.status(400).json({ error: 'Ad gerekli.' });
      if (digits.length < 7 && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(lead.contact)) return res.status(400).json({ error: 'Telefon veya e-posta gerekli.' });
      if (!lead.consent) return res.status(400).json({ error: 'Aydınlatma metni onayı gerekli.' });
      await put(`${PREFIX}${lead.at.slice(0, 10)}.json`, seal(lead), { access: 'public', addRandomSuffix: true, contentType: 'application/octet-stream' });
      let mail = 'skipped';
      try { mail = await notify(lead); } catch (e) { console.error('E-posta gönderilemedi:', e); mail = 'failed'; }
      return res.status(200).json({ ok: true, mail });
    }

    const user = await requireAuth(req, res);
    if (!user) return;
    res.setHeader('Cache-Control', 'no-store');

    if (req.method === 'GET') return res.status(200).json({ ...(await allLeads()), email: !!process.env.RESEND_API_KEY });

    // Hazır yanıt şablonlarını kaydet
    if (req.method === 'PUT') {
      const t = Array.isArray(req.body?.templates) ? req.body.templates : null;
      if (!t) return res.status(400).json({ error: 'Şablon listesi gerekli.' });
      const meta = await readMeta();
      meta.templates = t.slice(0, 20).map((x, i) => ({ id: str(x.id, 20) || 't' + i, name: str(x.name, 60) || 'Şablon', text: str(x.text, 2000) }));
      await saveMeta(meta);
      await logAction(user, 'Hazır yanıt şablonlarını güncelledi');
      return res.status(200).json({ ok: true, templates: meta.templates });
    }

    const id = String(req.body?.id || '');
    if (!id.startsWith(PREFIX)) return res.status(400).json({ error: 'Geçersiz talep.' });
    const meta = await readMeta();

    if (req.method === 'PATCH') {
      const who = req.body?.name ? ` (${str(req.body.name, 60)})` : '';
      if (req.body?.status != null) {
        const status = String(req.body.status);
        if (!STATUSES.includes(status)) return res.status(400).json({ error: 'Geçersiz durum.' });
        meta.status[id] = status;
        await saveMeta(meta);
        await logAction(user, `Talep durumu: ${ST_TR[status]}${who}`);
        return res.status(200).json({ ok: true });
      }
      if (req.body?.note != null) {
        const text = str(req.body.note, 1000);
        if (!text) return res.status(400).json({ error: 'Not boş olamaz.' });
        (meta.notes[id] = meta.notes[id] || []).push({ at: new Date().toISOString(), by: user.name, text });
        await saveMeta(meta);
        await logAction(user, `Talebe not ekledi${who}`);
        return res.status(200).json({ ok: true, notes: meta.notes[id] });
      }
      if (req.body?.delNote != null) {
        const arr = meta.notes[id] || [];
        arr.splice(Number(req.body.delNote), 1);
        meta.notes[id] = arr;
        await saveMeta(meta);
        return res.status(200).json({ ok: true, notes: arr });
      }
      return res.status(400).json({ error: 'Değişiklik belirtilmedi.' });
    }
    if (req.method === 'DELETE') {
      const { blobs } = await list({ prefix: id, limit: 5 });
      const hit = blobs.find((x) => x.pathname === id);
      if (hit) await del(hit.url);
      delete meta.status[id]; delete meta.notes[id];
      await saveMeta(meta);
      await logAction(user, `Talebi sildi${req.body?.name ? ` (${str(req.body.name, 60)})` : ''}`);
      return res.status(200).json({ ok: true });
    }
    res.setHeader('Allow', 'GET, POST, PUT, PATCH, DELETE');
    return res.status(405).json({ error: 'Desteklenmeyen istek' });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ error: 'Sunucu hatası: ' + (e.message || 'bilinmiyor') });
  }
}
