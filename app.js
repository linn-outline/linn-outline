import { config } from './config.js';
import { validToken, decodeDelivery, videoSource } from './model.mjs';
const $ = id => document.getElementById(id);
const token = new URL(location.href).searchParams.get('key');
let accessKey = '', expiryTimer;
const source = videoSource(config.tutorialUrl);
if (source) {
  const media = document.createElement(source.type);
  media.src = source.url;
  if (source.type === 'iframe') { media.title = 'Outline VPN setup tutorial'; media.loading = 'lazy'; media.referrerPolicy = 'no-referrer'; media.allowFullscreen = true; }
  else { media.controls = true; media.preload = 'metadata'; }
  $('video').replaceChildren(media);
}
function clearKey() { accessKey = ''; $('access-key').value = ''; $('delivery').hidden = true; clearTimeout(expiryTimer); }
async function load() {
  clearKey(); $('retry').hidden = true; $('copy-status').textContent = '';
  if (!validToken(token)) { $('status').textContent = 'Open the complete delivery link from your Linn Diamond Shop order to view your key.'; return; }
  $('status').textContent = 'Loading your VPN key securely…';
  try {
    const response = await fetch(`https://firestore.googleapis.com/v1/projects/${encodeURIComponent(config.projectId)}/databases/(default)/documents/outlineDeliveries/${encodeURIComponent(token)}`, { cache: 'no-store', credentials: 'omit', referrerPolicy: 'no-referrer', signal: AbortSignal.timeout(15000) });
    if ([403,404].includes(response.status)) throw Error('This delivery link is unavailable or expired. Contact the shop for help.');
    if (!response.ok) throw Error('Unable to load your key right now. Please try again.');
    const delivery = decodeDelivery(await response.json());
    accessKey = delivery.key; $('access-key').value = accessKey; $('plan').textContent = delivery.plan;
    $('status').textContent = 'Your key is ready to copy.'; $('delivery').hidden = false;
    $('expiry').textContent = `Delivery link available until ${new Date(delivery.expires).toLocaleString()}. VPN validity follows your purchased plan.`;
    const checkExpiry = () => {
      if (Date.now() >= delivery.expires) { clearKey(); $('status').textContent = 'This delivery link has expired. Contact the shop for help.'; }
      else expiryTimer = setTimeout(checkExpiry, Math.min(delivery.expires - Date.now(), 60000));
    }; checkExpiry();
  } catch (error) {
    $('status').textContent = error.name === 'TimeoutError' || error instanceof TypeError ? 'Could not connect. Check your internet connection and try again.' : error.message;
    $('retry').hidden = false;
  }
}
$('retry').addEventListener('click', load);
$('copy').addEventListener('click', async () => {
  if (!accessKey) return;
  try { await navigator.clipboard.writeText(accessKey); $('copy-status').textContent = 'Copied! Open Outline and add your key.'; }
  catch { $('access-key').focus(); $('access-key').select(); $('copy-status').textContent = 'Press and hold the selected key to copy, or use Ctrl+C / Cmd+C.'; }
});
load();
