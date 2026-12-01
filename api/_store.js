// Vercel Blob üzerinde sürümlü JSON saklama.
// Her kayıt yeni bir dosya olarak yazılır (CDN'de eski kopya kalmasın diye); okumada en yenisi alınır.
import { put, list, del } from '@vercel/blob';

export async function versions(prefix) {
  const all = [];
  let cursor;
  do {
    const r = await list({ prefix, cursor, limit: 100 });
    all.push(...r.blobs);
    cursor = r.hasMore ? r.cursor : undefined;
  } while (cursor);
  return all.sort((a, b) => new Date(b.uploadedAt) - new Date(a.uploadedAt));
}

export async function readLatest(prefix) {
  const vs = await versions(prefix);
  if (!vs.length) return null;
  const r = await fetch(vs[0].url, { cache: 'no-store' });
  return r.ok ? r.json() : null;
}

export async function writeVersion(prefix, name, obj, keep = 10) {
  const blob = await put(prefix + name, JSON.stringify(obj), {
    access: 'public',
    addRandomSuffix: true,
    contentType: 'application/json',
  });
  const vs = await versions(prefix);
  const old = vs.slice(keep).map((b) => b.url);
  if (old.length) await del(old);
  return blob;
}
