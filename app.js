import { config } from './config.js';
import { validToken, decodeDelivery, videoSource, requestedVpnType } from './model.mjs';
const $ = id => document.getElementById(id);
const params = new URL(location.href).searchParams, token = params.get('key');
let values = {}, expiryTimer;
function setType(type) {
  const express = type === 'EXPRESSVPN', name = express ? 'ExpressVPN' : 'Outline VPN';
  document.title = 'Your ' + name + ' | Linn Diamond Shop';
  $('plan').textContent = name;
  $('intro-copy').textContent = 'Your ' + name + ' details and setup guide, all in one place.';
  $('intro-my').textContent = express ? 'Email နှင့် Password ကို copy ကူးပြီး ExpressVPN app တွင် ဝင်ရောက်ပါ။' : 'VPN key ကို copy ကူးပြီး Outline app ထဲတွင် ထည့်သွင်းပါ။';
  $('outline-fields').hidden = express; $('express-fields').hidden = !express;
  $('outline-guide').hidden = express; $('express-guide').hidden = !express;
  $('video').replaceChildren();
  const source = videoSource(express ? config.expressTutorialUrl : config.tutorialUrl);
  if (source) {
    const media = document.createElement(source.type); media.src = source.url;
    if (source.type === 'iframe') { media.title = name + ' setup tutorial'; media.loading = 'lazy'; media.referrerPolicy = 'no-referrer'; media.allowFullscreen = true; }
    else { media.controls = true; media.preload = 'metadata'; }
    $('video').append(media);
  } else { const note = document.createElement('p');note.textContent = 'The video guide will be added soon. For now, follow the steps above.';$('video').append(note); }
}
function clearCredentials() {
  values = {}; for (const id of ['access-key','account-email','account-password']) $(id).value = '';
  $('account-password').type = 'password'; $('show-password').textContent = 'Show password'; $('show-password').setAttribute('aria-pressed','false');
  $('delivery').hidden = true; clearTimeout(expiryTimer);
}
async function load() {
  clearCredentials(); $('retry').hidden = true; $('copy-status').textContent = '';
  let requested;
  try { requested = requestedVpnType(params.get('type')); } catch (error) { $('status').textContent = error.message; return; }
  setType(requested || 'OUTLINE');
  if (!validToken(token)) { $('status').textContent = 'Open the complete delivery link from your Linn Diamond Shop order to view your VPN details.'; return; }
  $('status').textContent = 'Loading your VPN delivery…';
  try {
    const response = await fetch('https://firestore.googleapis.com/v1/projects/' + encodeURIComponent(config.projectId) + '/databases/(default)/documents/outlineDeliveries/' + encodeURIComponent(token), { cache: 'no-store', credentials: 'omit', referrerPolicy: 'no-referrer', signal: AbortSignal.timeout(15000) });
    if ([403,404].includes(response.status)) throw Error('This delivery link is unavailable or expired. Contact the shop for help.');
    if (!response.ok) throw Error('Unable to load your delivery right now. Please try again.');
    const delivery = decodeDelivery(await response.json());
    // Firebase owns the type; changing the URL cannot reinterpret credentials.
    if (requested && delivery.type !== requested) throw Error('This link’s VPN type does not match the order. Open the original delivery link from the shop.');
    setType(delivery.type); $('plan').textContent = delivery.plan;
    if (delivery.type === 'EXPRESSVPN') {
      values = { email: delivery.email, password: delivery.password };
      $('account-email').value = delivery.email; $('account-password').value = delivery.password;
    } else { values = { key: delivery.key }; $('access-key').value = delivery.key; }
    $('status').textContent = 'Your VPN details are ready.'; $('delivery').hidden = false;
    $('expiry').textContent = 'Delivery link available until ' + new Date(delivery.expires).toLocaleString() + '. VPN validity follows your purchased plan.';
    const checkExpiry = () => {
      if (Date.now() >= delivery.expires) { clearCredentials(); $('status').textContent = 'This delivery link has expired. Contact the shop for help.'; }
      else expiryTimer = setTimeout(checkExpiry, Math.min(delivery.expires-Date.now(),60000));
    }; checkExpiry();
  } catch (error) {
    clearCredentials();
    $('status').textContent = error.name === 'TimeoutError' || error instanceof TypeError ? 'Could not connect. Check your internet connection and try again.' : error.message;
    $('retry').hidden = false;
  }
}
$('retry').addEventListener('click',load);
for (const [button,field,input] of [['copy','key','access-key'],['copy-email','email','account-email'],['copy-password','password','account-password']]) {
  $(button).addEventListener('click',async()=>{
    if (!values[field]) return;
    try { await navigator.clipboard.writeText(values[field]); $('copy-status').textContent = (field === 'key' ? 'VPN key' : field === 'email' ? 'Email' : 'Password') + ' copied.'; }
    catch {
      if(field==='password') { $('account-password').type='text';$('show-password').textContent='Hide password';$('show-password').setAttribute('aria-pressed','true'); }
      $(input).focus();$(input).select();$('copy-status').textContent='Press and hold the selected value to copy, or use Ctrl+C / Cmd+C.';
    }
  });
}
$('show-password').addEventListener('click',()=>{
  const show = $('account-password').type === 'password';
  $('account-password').type = show ? 'text' : 'password';$('show-password').textContent = show ? 'Hide password' : 'Show password';$('show-password').setAttribute('aria-pressed',String(show));
});
load();

