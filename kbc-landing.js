/*!
 * kbc-landing.js — shared by every Kent Business College landing page.
 *
 * What it does
 *  1. Counts visits and what visitors do (sections seen, clicks, scroll depth, time on page)
 *     and sends them to the Events dashboard → Landing pages tab. No cookies, nothing stored on the
 *     visitor's device, no IP address kept: a random id lives only as long as the page is open.
 *  2. Optionally loads Google Analytics 4 and Microsoft Clarity, only after the visitor accepts cookies.
 *
 * Settings: put this in the page's <head>, before this script (the Landing pages tab shows it for each page):
 *   <script>window.KBC_LANDING = { page: "page-id", api: "https://events.kentbusinesscollege.net/api/v1/public/",
 *     ga4: "G-XXXXXXXXXX", clarity: "xxxxxxxxxx", privacyUrl: "https://…" };</script>
 * The page id must match a live landing page on the Landing pages tab, and the page must be served from
 * the web address saved there.
 */
(() => {
  'use strict';
  const C = Object.assign({ page: '', api: '', ga4: '', clarity: '', privacyUrl: '' }, window.KBC_LANDING || {});
  const isSet = (v) => !!v && !/^(G-)?x+$/i.test(v);
  const api = C.api && C.api.replace(/\/?$/, '/');
  const firstParty = !!(api && C.page);
  const thirdParty = isSet(C.ga4) || isSet(C.clarity);

  document.querySelectorAll('.privacy-link').forEach((a) => {
    if (C.privacyUrl) { a.href = C.privacyUrl; a.target = '_blank'; a.rel = 'noopener'; }
  });

  /* ---------------- where this visit came from (kept in memory only) ---------------- */
  const q = new URLSearchParams(location.search);
  const src = { landing: location.pathname + location.search, referrer: document.referrer || '' };
  ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term'].forEach((k) => { if (q.get(k)) src[k] = q.get(k); });
  const session = (window.crypto && crypto.randomUUID) ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2);
  const device = innerWidth < 768 ? 'mobile' : innerWidth < 1100 ? 'tablet' : 'desktop';

  /* ---------------- first-party tracker → Events dashboard ---------------- */
  const buffer = [];
  function flush(leaving) {
    if (!firstParty) { buffer.length = 0; return; }
    while (buffer.length) {
      const body = JSON.stringify({
        page: C.page, session,
        ctx: { path: location.pathname, referrer: document.referrer, utm_source: src.utm_source || '', utm_medium: src.utm_medium || '', utm_campaign: src.utm_campaign || '', device },
        events: buffer.splice(0, 40),
      });
      // text/plain keeps this a "simple" request: no CORS preflight.
      if (leaving && navigator.sendBeacon) navigator.sendBeacon(api + 'track/', new Blob([body], { type: 'text/plain' }));
      else fetch(api + 'track/', { method: 'POST', body, keepalive: true, headers: { 'Content-Type': 'text/plain' } }).catch(() => {});
    }
  }
  setInterval(() => flush(false), 5000);

  /* ---------------- optional GA4 + Clarity, after consent (UK GDPR / PECR) ---------------- */
  let analyticsOn = false;
  const pending = [];
  function sendThirdParty(name, props) {
    if (window.gtag) gtag('event', name, props);
    if (window.clarity) clarity('event', name);
  }
  function loadAnalytics() {
    if (analyticsOn) return;
    analyticsOn = true;
    if (isSet(C.ga4)) {
      const s = document.createElement('script');
      s.async = true; s.src = 'https://www.googletagmanager.com/gtag/js?id=' + C.ga4;
      document.head.appendChild(s);
      window.dataLayer = window.dataLayer || [];
      window.gtag = function () { dataLayer.push(arguments); };
      gtag('js', new Date());
      gtag('consent', 'default', { ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied', analytics_storage: 'granted' });
      gtag('config', C.ga4);
    }
    if (isSet(C.clarity)) {
      (function (c, l, a, r, i, t, y) { c[a] = c[a] || function () { (c[a].q = c[a].q || []).push(arguments); }; t = l.createElement(r); t.async = 1; t.src = 'https://www.clarity.ms/tag/' + i; y = l.getElementsByTagName(r)[0]; y.parentNode.insertBefore(t, y); })(window, document, 'clarity', 'script', C.clarity);
      clarity('consentv2', { ad_Storage: 'denied', analytics_Storage: 'granted' });
      clarity('consent');
      if (src.utm_source) clarity('set', 'utm_source', src.utm_source);
      if (src.utm_campaign) clarity('set', 'utm_campaign', src.utm_campaign);
    }
    pending.splice(0).forEach(([n, p]) => sendThirdParty(n, p));
  }

  function track(name, props = {}) {
    buffer.push({ name, props });
    if (thirdParty) { if (analyticsOn) sendThirdParty(name, props); else pending.push([name, props]); }
    if (!firstParty && !thirdParty) console.debug('[KBC event]', name, props);
  }
  window.kbcTrack = track;

  if (thirdParty) {
    const KEY = 'kbc_consent';
    const banner = document.createElement('div');
    banner.className = 'kbc-cookie'; banner.setAttribute('role', 'region'); banner.setAttribute('aria-label', 'Cookie consent'); banner.hidden = true;
    banner.innerHTML = '<p>We count visits to this page anonymously, without cookies. With your permission we’d also use Google Analytics and Microsoft Clarity cookies to understand how the page is used and improve it. <a class="privacy-link" href="#">Privacy notice</a></p><div class="kbc-cookie-btns"><button type="button" data-consent="granted">Accept analytics</button><button type="button" data-consent="denied">Reject</button></div>';
    document.body.appendChild(banner);
    const link = banner.querySelector('.privacy-link');
    if (C.privacyUrl) { link.href = C.privacyUrl; link.target = '_blank'; link.rel = 'noopener'; } else link.remove();
    let saved = null;
    try { saved = localStorage.getItem(KEY); } catch (e) { /* storage blocked */ }
    if (saved === 'granted') loadAnalytics(); else if (saved !== 'denied') banner.hidden = false;
    banner.addEventListener('click', (e) => {
      const v = e.target.dataset && e.target.dataset.consent;
      if (!v) return;
      try { localStorage.setItem(KEY, v); } catch (err) { /* storage blocked */ }
      banner.hidden = true;
      if (v === 'granted') loadAnalytics(); else if (analyticsOn) location.reload();
    });
    document.querySelectorAll('[data-cookie-settings]').forEach((b) => b.addEventListener('click', () => { banner.hidden = false; banner.querySelector('button').focus(); }));
  } else {
    document.querySelectorAll('[data-cookie-settings]').forEach((b) => { b.hidden = true; });
  }

  /* ---------------- the visitor journey ---------------- */
  track('page_view', { title: document.title.slice(0, 120) });

  document.addEventListener('click', (e) => {
    const a = e.target.closest && e.target.closest('a');
    if (!a) return;
    const h = a.getAttribute('href') || '';
    const label = a.textContent.trim().replace(/\s+/g, ' ').slice(0, 60);
    const box = a.closest('section[id], header, footer');
    const where = box ? (box.id || box.tagName.toLowerCase()) : 'page';
    if (h.includes('outlook.office.com/book')) track('book_information_session_click', { location: where, link_text: label });
    else if (h.endsWith('.ics') || a.hasAttribute('download') && /\.ics/.test(h)) track('add_to_calendar', { location: where });
    else if (h.includes('google.com/maps')) track('get_directions', { location: where });
    else if (h.startsWith('tel:')) track('phone_click', { number: h.slice(4) });
    else if (h.startsWith('mailto:')) track('email_click', { location: where });
    else if (h.startsWith('#')) track('nav_click', { target: h.slice(1) || 'top', location: where });
    else if (/^https?:/.test(h) && !h.includes(location.host)) track('outbound_click', { url: h.split('?')[0].slice(0, 200), link_text: label, location: where });
  });

  document.querySelectorAll('.tabs button').forEach((b) => b.addEventListener('click', () => track('tab_view', { tab: b.textContent.trim() })));
  document.querySelectorAll('details > summary').forEach((s) => s.addEventListener('click', () => {
    if (!s.parentElement.open) track('faq_open', { question: s.textContent.trim().slice(0, 150) });
  }));

  if ('IntersectionObserver' in window) {
    const seen = new Set();
    const io = new IntersectionObserver((entries) => entries.forEach((en) => {
      const id = en.target.id;
      if (en.isIntersecting && !seen.has(id)) { seen.add(id); track('section_view', { section: id }); io.unobserve(en.target); }
    }), { threshold: 0.35 });
    document.querySelectorAll('main section[id], footer[id]').forEach((s) => io.observe(s));
  }

  const marks = [25, 50, 75, 100], hit = new Set();
  addEventListener('scroll', () => {
    const d = document.documentElement;
    const pct = Math.round((scrollY + innerHeight) / d.scrollHeight * 100);
    marks.forEach((m) => { if (pct >= m && !hit.has(m)) { hit.add(m); track('scroll_depth', { percent: m }); } });
  }, { passive: true });

  // Time the page was actually visible; reported (as a running total) whenever it is hidden.
  let visibleSince = document.visibilityState === 'visible' ? Date.now() : 0, visibleMs = 0;
  function leave() {
    if (visibleSince) { visibleMs += Date.now() - visibleSince; visibleSince = 0; }
    track('page_leave', { seconds: Math.round(visibleMs / 1000) });
    flush(true);
  }
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') leave(); else visibleSince = Date.now();
  });
  addEventListener('pagehide', () => { if (visibleSince) leave(); });
})();
