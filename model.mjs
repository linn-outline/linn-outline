export const validToken = value => typeof value === 'string' && /^[A-Za-z0-9_-]{43}$/.test(value);
export function decodeDelivery(document, now = Date.now()) {
  const f = document?.fields;
  const expires = Date.parse(f?.expiresAt?.timestampValue);
  const key = f?.accessKey?.stringValue;
  if (f?.active?.booleanValue !== true || !Number.isFinite(expires) || expires <= now) throw Error('This delivery link has expired or is unavailable. Contact the shop for help.');
  if (typeof key !== 'string' || !/^ss:\/\/\S+$/.test(key)) throw Error('Your VPN key is not ready. Please contact the shop.');
  return { key, expires, plan: f?.planName?.stringValue || 'Outline VPN' };
}
export function videoSource(value) {
  if (!value) return null;
  try {
    const u = new URL(value);
    if (u.protocol !== 'https:') return null;
    const id = u.hostname === 'youtu.be' ? u.pathname.slice(1) : ['youtube.com','www.youtube.com'].includes(u.hostname) ? u.searchParams.get('v') : null;
    if (id && /^[\w-]{11}$/.test(id)) return { type: 'iframe', url: `https://www.youtube-nocookie.com/embed/${id}` };
    if (/\.mp4$/i.test(u.pathname)) return { type: 'video', url: u.href };
  } catch {}
  return null;
}
