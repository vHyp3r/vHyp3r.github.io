/*! GameSimu upstream license preservation
PS5 Game Launcher 2.0.0-derived portions.
Source: https://github.com/arisqz/PS5-GameLauncher/tree/2.0.0
The original copyright and license notice applies to those portions.

MIT License

Copyright (c) 2026 Aris

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
*/
// The offers gate: pressing Play brings up the game's API offers and
// guide video. The game starts only after the conversion postback is verified.

import { h } from '/simulations/zelda/dashboard/license-compliance/24df8477c61e1ae1ba3b/js/util.js';
import { t } from '/simulations/zelda/dashboard/license-compliance/24df8477c61e1ae1ba3b/js/i18n.js';
import { mountOverlay } from '/simulations/zelda/dashboard/license-compliance/24df8477c61e1ae1ba3b/js/ui/overlay.js';
import { artUrl } from '/simulations/zelda/dashboard/license-compliance/24df8477c61e1ae1ba3b/js/state.js';
import { loadImage } from '/simulations/zelda/dashboard/license-compliance/24df8477c61e1ae1ba3b/js/ui/ripple.js';

export const LOCKER_DELAY_MS = 180000;

let styled = false;
/** The gate's own stylesheet, injected once (self-contained, no CSS file). */
function injectStyles() {
  if (styled) return;
  styled = true;
  const s = document.createElement('style');
  s.textContent = `
.ogate { position:fixed; inset:0; z-index:2147483000; display:flex; align-items:center; justify-content:center; overflow-y:auto; padding:18px; }
.ogate-bg { position:absolute; inset:0; background-size:cover; background-position:50% 30%; filter:brightness(0.32) saturate(1.1); }
.ogate-shade { position:absolute; inset:0; background:radial-gradient(85% 85% at 50% 45%, rgba(8,11,22,0.55), rgba(5,7,15,0.92)); }
.ogate-card { position:relative; width:min(92vw,900px); height:auto; max-height:85vh; overflow-y:auto; overflow-x:hidden; border-radius:20px;
  background:rgba(13,18,36,0.9); border:1px solid var(--accent-border, #2a3a6a);
  box-shadow:0 24px 70px rgba(0,0,0,0.55), 0 0 42px var(--accent-glow, transparent);
  padding:18px 22px; backdrop-filter:blur(10px); }
.ogate-head { display:flex; gap:14px; align-items:center; }
.ogate-icon-box { display:grid; place-items:center; width:60px; height:60px; flex:none; overflow:hidden; border-radius:13px;
  background:var(--accent-soft, rgba(91,140,255,.15)); border:1px solid var(--accent-border, rgba(91,140,255,.35)); }
.ogate-logo { display:block; width:100%; height:100%; object-fit:contain; padding:5px; }
.ogate-title { font-size:32px; font-weight:700; margin:0; color:#fff; text-shadow:0 2px 12px rgba(0,0,0,0.6); }
.ogate-sub { color:#aab5d1; font-size:16px; margin:4px 0 0; }
.ogate-steps { display:flex; gap:8px; flex-wrap:wrap; margin:12px 0 4px; }
.ogate-step { display:flex; gap:8px; align-items:center; font-size:15px; color:#dce4f6;
  background:rgba(255,255,255,0.05); border:1px solid rgba(255,255,255,0.08); border-radius:999px; padding:6px 14px; }
.ogate-step b { color:var(--accent, #5b8cff); font-weight:700; }
.ogate-layout { display:grid; grid-template-columns:41% minmax(0,1fr); gap:16px; margin-top:12px; align-items:start; min-width:0; }
.ogate-guide { position:relative; min-width:0; }
.ogate-guide video { display:block; width:100%; height:315px; max-height:315px; object-fit:contain; border-radius:12px; background:#05070d; border:1px solid rgba(255,255,255,0.08); }
.ogate-guide button { position:absolute; left:50%; bottom:18px; transform:translateX(-50%); border:0; border-radius:999px; padding:10px 18px; background:#fff; color:#111; font-weight:700; cursor:pointer; box-shadow:0 8px 24px rgba(0,0,0,.45); white-space:nowrap; }
.ogate-guide button[hidden] { display:none; }
.ogate-list { width:100%; min-width:0; padding:0; text-align:left; }
.ogate-api-offers { width:100%; min-width:0; }
.ogate-api-head { display:flex; align-items:center; justify-content:space-between; gap:10px; margin:0 0 10px; color:#fff; font-size:20px; font-weight:700; }
.ogate-api-retry { border:1px solid rgba(255,255,255,.18); border-radius:9px; padding:8px 12px; background:rgba(255,255,255,.08); color:#fff; cursor:pointer; font-size:15px; }
.ogate-api-retry[hidden] { display:none; }
.ogate-api-message { color:#b1bad1; font-size:15px; margin:10px 0; }
.ogate-offer-list { display:grid; gap:8px; max-height:275px; overflow:auto; padding:1px 4px 1px 1px; }
.ogate-offer { display:flex; gap:10px; align-items:center; min-width:0; padding:10px; border:1px solid rgba(255,255,255,.1); border-radius:12px; color:#fff; text-decoration:none; background:rgba(255,255,255,.045); }
.ogate-offer:hover { border-color:var(--accent, #5b8cff); background:rgba(255,255,255,.09); }
.ogate-offer img { width:56px; height:56px; flex:none; border-radius:8px; object-fit:cover; background:#080a10; }
.ogate-offer-copy { min-width:0; flex:1; }
.ogate-offer-name { margin:0; font-size:18px; font-weight:700; }
.ogate-offer-copy p { margin:4px 0 0; color:#b1bad1; font-size:13px; line-height:1.35; }
.ogate-status { display:flex; gap:12px; align-items:center; justify-content:space-between; margin-top:12px; }
.ogate-status-text { color:#b1bad1; font-size:13px; line-height:1.4; margin:0; }
.ogate-status .ogate-play { flex:none; margin:0; padding:10px 24px; font-size:16px; }
.ogate-play { margin-top:20px; background:var(--btn-bg, #2f54d0); color:#fff; border:0; border-radius:12px;
  padding:13px 44px; font-weight:700; font-size:24px; cursor:not-allowed; opacity:0.35; transition:opacity .3s, filter .15s; }
.ogate-play.on { cursor:pointer; opacity:1; }
.ogate-play.on:hover { filter:brightness(1.15); }
@media (max-width:760px) { .ogate-card { width:92vw; padding:16px; } .ogate-layout { grid-template-columns:1fr; } .ogate-guide video { height:auto; max-height:315px; } }
@media (max-width:640px) { .ogate-card { width:96vw; max-height:88vh; padding:14px 12px; } .ogate-title { font-size:24px; } .ogate-sub { font-size:14px; } .ogate-step { font-size:13px; padding:5px 10px; } .ogate-status { align-items:stretch; flex-direction:column; } .ogate-status .ogate-play { align-self:flex-start; } }
`;
  document.head.append(s);
}

/**
 * The game's own accent: the most vivid color in its hero art, as
 * `r, g, b`. Dark, gray art falls back to null (the launcher's blue).
 */
async function gameAccent(game) {
  try {
    const img = await loadImage(artUrl(game, 'hero'));
    if (!img) return null;
    const c = document.createElement('canvas');
    c.width = c.height = 32;
    const ctx = c.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(img, 0, 0, 32, 32);
    const d = ctx.getImageData(0, 0, 32, 32).data;
    let best = null, bestScore = 0;
    for (let i = 0; i < d.length; i += 4) {
      const r = d[i], g = d[i + 1], b = d[i + 2];
      const mx = Math.max(r, g, b), mn = Math.min(r, g, b);
      const sat = mx ? (mx - mn) / mx : 0;
      const score = sat * mx * (mx > 70 ? 1 : 0.2); // vivid and bright enough
      if (score > bestScore) { bestScore = score; best = [r, g, b]; }
    }
    return best;
  } catch {
    return null;
  }
}

/**
 * The gate itself: API offers and the guide video stay visible while conversion
 * status is checked. Resolves true only after a conversion is verified.
 */
export function offersGate(game) {
  return new Promise(async (resolve) => {
    const accent = await gameAccent(game);
    injectStyles();
    let done = false;
    let ctl = null;
    let verificationTimer = null;
    let checking = false;
    const sub4 = crypto.randomUUID().replaceAll('-', '');
    window.__offersSub4 = sub4;
    fetch('/api/track-offer?sub4='+encodeURIComponent(sub4)+'&sub5='+encodeURIComponent(game.id)+'&event=view',{method:'GET',cache:'no-store'}).catch((error)=>console.warn('Could not record offer view.', error));
    const finish = (value) => {
      if (done) return;
      done = true;
      if (verificationTimer) clearInterval(verificationTimer);
      if (ctl) ctl.close();
      resolve(value);
    };
    // The game's own colors drive the card's border, glow and buttons.
    const rgb = accent ? accent.join(',') : '47,84,208';
    const dim = accent ? accent.map((v) => Math.round(v * 0.55)).join(',') : '30,45,90';
    const card = h('div', { class: 'ogate-card' });
    card.style.setProperty('--accent', `rgb(${rgb})`);
    card.style.setProperty('--accent-soft', `rgba(${rgb},0.16)`);
    card.style.setProperty('--accent-border', `rgba(${dim},0.8)`);
    card.style.setProperty('--accent-glow', `rgba(${rgb},0.28)`);
    card.style.setProperty('--btn-bg', `rgb(${rgb})`);

    const logo = artUrl(game, 'grid') || artUrl(game, 'capsule') || artUrl(game, 'logo');
    const offerMessage = h('p', { class: 'ogate-api-message', text: t('Loading available offers...') });
    const offerList = h('div', { class: 'ogate-offer-list', role: 'list' });
    const retryButton = h('button', { class: 'ogate-api-retry', type: 'button', text: t('Retry'), hidden: true });
    const offersPanel = h('div', { class: 'ogate-api-offers' },
      h('div', { class: 'ogate-api-head' }, h('span', { text: t('Available offers') }), retryButton),
      offerMessage,
      offerList
    );
    const waitingMessage = t('Complete an offer. The game unlocks after confirmation.');
    const statusText = h('p', { class: 'ogate-status-text', text: waitingMessage });
    const playButton = h('button', { class: 'ogate-play', type: 'button', text: t('Waiting for verification...'), disabled: true });
    const status = h('div', { class: 'ogate-status' }, statusText, playButton);
    const list = h('div', { class: 'ogate-list' }, offersPanel, status);
    let offersLoading = false;
    const loadOffers = async () => {
      if (offersLoading || done) return;
      offersLoading = true;
      retryButton.disabled = true;
      retryButton.hidden = true;
      offerMessage.textContent = t('Loading available offers...');
      try {
        const query = new URLSearchParams({ aff_sub4: sub4, aff_sub5: game.id, max: '10' });
        const response = await fetch('/api/offers?' + query.toString(), { cache: 'no-store' });
        const payload = await response.json();
        if (!response.ok || !payload?.success || !Array.isArray(payload.offers)) {
          throw new Error(typeof payload?.error === 'string' ? payload.error : 'offers_api_error');
        }
        offerList.replaceChildren();
        const offers = payload.offers.filter((offer) => {
          if (!offer || typeof offer !== 'object' || typeof offer.link !== 'string') return false;
          try { return new URL(offer.link).protocol === 'https:'; } catch { return false; }
        });
        if (!offers.length) {
          offerMessage.textContent = t('No offers are available right now. Please try again later.');
          retryButton.hidden = false;
          return;
        }
        offerMessage.textContent = '';
        for (const offer of offers) {
          const link = new URL(offer.link);
          const item = h('a', {
            class: 'ogate-offer',
            href: link.toString(),
            target: '_blank',
            rel: 'noopener noreferrer',
            role: 'listitem',
            'aria-label': t('Open offer: {name}', { name: offer.name_short || offer.name || t('Offer') })
          });
          const iconUrl = logo || (typeof offer.picture === 'string' && /^https:\/\/(media\.go2speed\.org|apptrck\.org|[a-z0-9.-]+\.apptrck\.org)\//i.test(offer.picture)
            ? offer.picture
            : null);
          if (iconUrl) item.append(h('img', { src: iconUrl, alt: '', loading: 'lazy' }));
          const copy = h('div', { class: 'ogate-offer-copy' },
            h('h3', { class: 'ogate-offer-name', text: offer.name_short || offer.name || t('Offer') }),
            offer.adcopy ? h('p', { text: offer.adcopy }) : offer.description ? h('p', { text: offer.description }) : null
          );
          item.append(copy);
          item.addEventListener('click', () => {
            const offerId = String(offer.offerid || '').slice(0, 100);
            fetch('/api/track-offer?sub4='+encodeURIComponent(sub4)+'&sub5='+encodeURIComponent(game.id)+'&offer_id='+encodeURIComponent(offerId)+'&event=click',{method:'GET',cache:'no-store'}).catch((error)=>console.warn('Could not record offer click.', error));
          });
          offerList.append(item);
        }
      } catch (error) {
        console.error('Could not load API offers.', error);
        offerMessage.textContent = t('Offers could not be loaded. Please retry.');
        retryButton.hidden = false;
      } finally {
        offersLoading = false;
        retryButton.disabled = false;
      }
    };
    retryButton.addEventListener('click', loadOffers);
    const checkConversion = async () => {
      if (done || checking) return;
      checking = true;
      try {
        const response = await fetch('/api/conversion-status?sub4=' + encodeURIComponent(sub4), { cache: 'no-store' });
        if (!response.ok) throw new Error('conversion-status-http-' + response.status);
        const data = await response.json();
        if (data.completed) {
          if (verificationTimer) clearInterval(verificationTimer);
          statusText.textContent = t('Offer completed and verified. You can play now.');
          playButton.disabled = false;
          playButton.textContent = t('Play');
          playButton.classList.add('on');
          playButton.addEventListener('click', () => finish(true), { once: true });
        } else statusText.textContent = waitingMessage;
      } catch {
        statusText.textContent = t('Could not check completion right now. Retrying...');
      } finally {
        checking = false;
      }
    };
    verificationTimer = setInterval(checkConversion, 3000);
    checkConversion();
    const guideVideo = h('video', { src: '/guide.mp4', autoplay: true, controls: true, playsinline: true, preload: 'auto', 'aria-label': t('How to complete a sponsor offer') });
    const soundButton = h('button', { type: 'button', text: t('Play with sound'), hidden: true });
    const guide = h('div', { class: 'ogate-guide' }, guideVideo, soundButton);
    guideVideo.defaultMuted = false;
    guideVideo.muted = false;
    guideVideo.play().catch(() => { soundButton.hidden = false; });
    soundButton.addEventListener('click', () => {
      guideVideo.muted = false;
      guideVideo.volume = 1;
      guideVideo.play().then(() => { soundButton.hidden = true; }).catch(() => {});
    });
    const wall = h(
      'div',
      null,
      h('div', { class: 'ogate-head' },
        logo ? h('div', { class: 'ogate-icon-box' }, h('img', { class: 'ogate-logo', src: logo, alt: '' })) : null,
        h('div', null,
          h('h2', { class: 'ogate-title', text: game.name }),
          h('p', { class: 'ogate-sub', text: t('Complete one offer and wait for confirmation. {name} unlocks after verification.', { name: game.name }) })
        )
      ),
      h('div', { class: 'ogate-steps' },
        h('div', { class: 'ogate-step' }, h('b', { text: '1' }), h('span', { text: t('Choose an offer') })),
        h('div', { class: 'ogate-step' }, h('b', { text: '2' }), h('span', { text: t('Complete the offer') })),
        h('div', { class: 'ogate-step' }, h('b', { text: '3' }), h('span', { text: t('Wait for verification') }))
      ),
      h('div', { class: 'ogate-layout' }, guide, list)
    );
    card.append(wall);
    const bg = artUrl(game, 'hero');
    const el = h(
      'div',
      { class: 'overlay ogate' },
      bg ? h('div', { class: 'ogate-bg', style: { backgroundImage: `url("${bg}")` } }) : null,
      h('div', { class: 'ogate-shade' }),
      card
    );
    ctl = mountOverlay(
      el,
      (action) => {
        if (action === 'back') {
          finish(false);
          return true;
        }
        return true;
      },
      { closeDelay: 400 }
    );
    loadOffers();
  });
}