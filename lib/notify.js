// Yeni teklif talebini e-postayla bildirir: FormSubmit (formsubmit.co) ücretsiz form-e-posta hizmeti.
// Üyelik ya da şifre gerekmez. Bir adrese ilk gönderimde FormSubmit o adrese "Activate Form" e-postası yollar;
// içindeki düğmeye bir kez basıldıktan sonra tüm talepler doğrudan gelir.
export async function notifyLead(to, lead) {
  const addr = String(to || '').trim();
  if (!addr) return false;
  const body = {
    _subject: `Yeni teklif talebi: ${lead.name}${lead.brand ? ` (${lead.brand})` : ''}`,
    _template: 'table',
    _captcha: 'false',
    Ad: lead.name,
    Marka: lead.brand || '-',
    'Telefon / e-posta': lead.contact,
  };
  for (const a of lead.answers || []) body[a.q] = (a.a || []).join(', ') || '-';
  if (lead.note) body.Not = lead.note;
  body.Site = lead.lang === 'en' ? 'İngilizce' : 'Türkçe';
  body['Tüm talepler'] = `${location.origin}/admin`;
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(lead.contact || '')) body._replyto = lead.contact;
  try {
    const r = await fetch(`https://formsubmit.co/ajax/${encodeURIComponent(addr).replace(/%40/g, "@")}`, {
      method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(body),
    });
    return r.ok;
  } catch { return false; }
}
if (typeof window !== 'undefined') window.DessNotify = { notifyLead };
