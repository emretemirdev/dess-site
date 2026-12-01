// Video bağlantısını oynatılabilir hale getirir: yüklenen dosya (mp4/webm), YouTube veya Vimeo.
export function videoInfo(url) {
  const u = String(url || '').trim();
  if (!u) return null;
  let m = u.match(/(?:youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/)|youtu\.be\/)([\w-]{11})/);
  if (m) return { type: 'embed', src: `https://www.youtube-nocookie.com/embed/${m[1]}?rel=0&modestbranding=1` };
  m = u.match(/vimeo\.com\/(?:video\/)?(\d+)/);
  if (m) return { type: 'embed', src: `https://player.vimeo.com/video/${m[1]}?dnt=1` };
  if (/^(https:\/\/|\/(?!\/))\S+\.(mp4|webm|mov)(\?.*)?$/i.test(u)) return { type: 'file', src: u };
  return null;
}
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export function videoHtml(url, { poster = '', autoplay = false, title = 'Video' } = {}) {
  const v = videoInfo(url);
  if (!v) return '';
  if (v.type === 'embed') return `<iframe src="${esc(v.src)}${autoplay ? '&autoplay=1' : ''}" title="${esc(title)}" allow="autoplay; fullscreen; picture-in-picture" allowfullscreen loading="lazy"></iframe>`;
  return `<video src="${esc(v.src)}" controls playsinline preload="metadata"${poster ? ` poster="${esc(poster)}"` : ''}${autoplay ? ' autoplay' : ''}></video>`;
}
if (typeof window !== 'undefined') window.DessVideo = { videoInfo, videoHtml };
