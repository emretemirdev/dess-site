// Hareket kaydı: kim, ne zaman, ne yaptı. Son 300 kayıt şifreli olarak saklanır.
import { readSecret, writeSecret } from './_crypto.js';

const PREFIX = 'log/';
export async function readLog() {
  try { return (await readSecret(PREFIX, 'log'))?.entries || []; } catch (e) { console.error(e); return []; }
}
export async function logAction(user, text) {
  try {
    const entries = await readLog();
    entries.unshift({ at: new Date().toISOString(), by: user?.name || '?', uid: user?.id || '', text: String(text).slice(0, 300) });
    await writeSecret(PREFIX, { entries: entries.slice(0, 300) }, 'log', 2);
  } catch (e) { console.error('Hareket kaydı yazılamadı', e); }
}
