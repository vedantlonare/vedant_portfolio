(() => {
'use strict';
const C = window.CONFIG;
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
const sm = x => { x = clamp(x); return x * x * (3 - 2 * x); };
const lerp = (a, b, t) => a + (b - a) * t;
const outCubic = x => 1 - Math.pow(1 - clamp(x), 3);
const outBack = x => { x = clamp(x); const c = 1.5; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };
if ('scrollRestoration' in history) history.scrollRestoration = 'manual';

/* piecewise keyframes: [[time, value], ...] */
function kf(k, t, ease = true) {
  if (t <= k[0][0]) return k[0][1];
  for (let i = 1; i < k.length; i++) {
    if (t <= k[i][0]) {
      const [t0, v0] = k[i - 1], [t1, v1] = k[i];
      const u = (t - t0) / (t1 - t0);
      return lerp(v0, v1, ease ? sm(u) : u);
    }
  }
  return k[k.length - 1][1];
}

/* ---------- timeline (film seconds / scroll length in viewport heights) ----------
   Every "hold" sits on a clean, settled pose; its tiny time range [a,b] lets the model stay alive
   (breathing, typing, waving) while the page stays on that section.                              */
const SEG = [
  { id: 'turn',   t: [0, 3.0],       h: 1.2 },
  { id: 'intro',  t: [3.0, 3.4],     h: 1.2, hold: 1 },   /* standing, facing front        */
  { id: 'walk',   t: [3.4, 13.6],    h: 3.2 },
  { id: 'about',  t: [13.6, 14.4],   h: 1.5, hold: 1 },   /* close-up, looking at camera   */
  { id: 'sit',    t: [14.4, 23.0],   h: 2.8 },
  { id: 'exp',    t: [23.0, 23.6],   h: 2.3, hold: 1 },   /* seated, chin on hand          */
  { id: 'desk',   t: [23.6, 29.8],   h: 2.2 },
  { id: 'work',   t: [29.8, 30.8],   h: 2.5, hold: 1 },   /* typing at the laptop          */
  { id: 'stand',  t: [30.8, 40.4],   h: 3.0 },
  { id: 'skills', t: [40.4, 41.2],   h: 2.0, hold: 1 },   /* standing, hands in pockets    */
  { id: 'pull',   t: [41.2, 49.7],   h: 2.7 },
  { id: 'resume', t: [49.7, 50.1],   h: 2.1, hold: 1 },   /* screen pulled down, relaxed   */
  { id: 'wave',   t: [50.1, 51.7],   h: 0.9 },
  { id: 'contact',t: [51.7, 52.1],   h: 1.8, hold: 1 }    /* waving                        */
];

/* camera pan on wide screens (fraction of film width, +right) */
const SHIFT = [[0, .22], [3.6, .22], [11.0, -.2], [24.0, -.2], [27.5, -.12], [34.5, -.12], [38.0, 0], [42.0, 0], [48.0, .3], [52.2, .3]];
/* phones / portrait: where in the film to look (x fraction), zoom and vertical offset */
const FX = [[0, .5], [24.0, .5], [27, .5], [29, .45], [34.6, .45], [36, .4], [38, .3], [44, .3], [52.2, .3]];
const SC = [[0, .94], [11, .94], [12.5, .9], [15.5, .9], [18, .94], [26, .94], [27.5, .8], [34.5, .8], [36.3, .94], [52.2, .94]];
const TY = [[0, .025], [26, .025], [27.5, -.1], [34.5, -.1], [36.3, .025], [52.2, .025]];
const LAPTOP = { x: .36, y: .53 };            /* laptop in the film at the Work hold */
const FRAME_W = [.145, .405], FRAME_WIDE_Y = [.012, .998];
const FRAME_TALL_W = [.165, .385], FRAME_TALL_Y = [.012, .5];   /* phones: tighter, upper body only */

const SECTIONS = [
  { id: 'intro',      seg: 'intro',  lead: 0,   tail: .5 },
  { id: 'about',      seg: 'about',  lead: .5,  tail: .5, step: .1,   span: .3 },
  { id: 'experience', seg: 'exp',    lead: .5,  tail: .5, step: .12,  span: .32 },
  { id: 'work',       seg: 'work',   lead: .6,  tail: .5, step: .1,   span: .3 },
  { id: 'skills',     seg: 'skills', lead: .5,  tail: .5, step: .028, span: .2 },
  { id: 'resume',     seg: 'resume', lead: .8,  tail: .5, step: .07,  span: .3 },
  { id: 'contact',    seg: 'contact',lead: .5,  tail: 0,  step: .09,  span: .3 }
];

/* ---------- icons ---------- */
const IC = {
  linkedin: '<path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z"/><rect x="2" y="9" width="4" height="12"/><circle cx="4" cy="4" r="2"/>',
  instagram: '<rect x="2" y="2" width="20" height="20" rx="5" ry="5"/><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"/><line x1="17.5" y1="6.5" x2="17.51" y2="6.5"/>',
  facebook: '<path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z"/>',
  github: '<path d="M9 19c-5 1.5-5-2.5-7-3m14 6v-3.87a3.37 3.37 0 0 0-.94-2.61c3.14-.35 6.44-1.54 6.44-7A5.44 5.44 0 0 0 20 4.77 5.07 5.07 0 0 0 19.91 1S18.73.65 16 2.48a13.38 13.38 0 0 0-7 0C6.27.65 5.09 1 5.09 1A5.07 5.07 0 0 0 5 4.77a5.44 5.44 0 0 0-1.5 3.78c0 5.42 3.3 6.61 6.44 7A3.37 3.37 0 0 0 9 18.13V22"/>',
  mail: '<path d="M4 4h16a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z"/><polyline points="22,6 12,13 2,6"/>',
  phone: '<path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/>',
  pin: '<path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/>',
  download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/>',
  up: '<line x1="12" y1="19" x2="12" y2="5"/><polyline points="5 12 12 5 19 12"/>'
};
const svg = (n, extra = '') => `<svg viewBox="0 0 24 24" aria-hidden="true" ${extra}>${IC[n] || ''}</svg>`;

/* ---------- build the page from config ---------- */
function build() {
  const ui = $('#ui');
  const rv = (fx, k, cls = '') => `class="rv ${cls}" data-fx="${fx}" data-k="${k}"`;
  const A = C.about, E = C.experience, W = C.work, S = C.skills, R = C.resumeCard, K = C.contact;
  $('#ld-name').innerHTML = `${C.first} <b>${C.last}</b>`;

  let h = '';
  /* intro */
  h += `<section class="panel p-left" id="p-intro"><div class="pin">
    <p class="hi rv" data-fx="intro" style="transition-delay:.15s">Hi, I'm</p>
    <h1 class="nm"><span class="rv" data-fx="intro" style="transition-delay:.3s">${C.first}</span><span class="a rv" data-fx="intro" style="transition-delay:.45s">${C.last}</span></h1>
    <p class="role rv" data-fx="intro" style="transition-delay:.65s">${C.role.split(" · ").map(r => `<span>${r}</span>`).join("")}</p>
    <p class="status rv" data-fx="intro" style="transition-delay:.8s"><i class="dot"></i>${C.status}</p>
  </div></section>`;
  /* about */
  h += `<section class="panel p-right" id="p-about"><div class="pin glass">
    <p ${rv('up', 0, 'eyebrow')}>${A.eyebrow}</p>
    <h2 ${rv('up', 1, 'title')}>${A.title}</h2>
    <p ${rv('up', 2, 'lead')}>${A.text}</p>
    <div class="stats">${A.stats.map((s, i) => `<div ${rv('stat', 3 + i, 'stat')} data-num="${s.num}" data-suf="${s.suffix}"><b>0${s.suffix}</b><span>${s.label}</span></div>`).join('')}</div>
  </div></section>`;
  /* experience */
  h += `<section class="panel p-right" id="p-experience"><div class="pin glass">
    <p class="eyebrow">${E.eyebrow}<span class="count"></span></p>
    <h2 class="title">${E.title}</h2>
    <div class="tl stack">${E.items.map((j, i) => `<div ${rv('up', i, 'sitem job')}>
      <h3>${j.role}</h3><div class="org">${j.org}${j.when ? `<em>${j.when}</em>` : ''}</div>
      <ul>${j.points.map(p => `<li>${p}</li>`).join('')}</ul></div>`).join('')}</div>
  </div></section>`;
  /* work */
  h += `<section class="panel p-right" id="p-work"><div class="pin">
    <div class="glass" style="margin-bottom:calc(var(--u)*.8)"><p class="eyebrow" style="margin:0">${W.eyebrow}<span class="count"></span></p>
    <h2 class="title" style="margin:calc(var(--u)*.3) 0 0">${W.title}</h2></div>
    <div class="cards stack">${W.items.map((p, i) => `<article ${rv('fly', i, 'sitem card')}><span class="n">0${i + 1}</span>
      <h3>${p.name}</h3><p>${p.text}</p><div class="tags">${p.tech.map(t => `<span>${t}</span>`).join('')}</div></article>`).join('')}</div>
  </div></section>`;
  /* skills */
  let k = 0;
  h += `<section class="panel p-topright" id="p-skills"><div class="pin glass">
    <p ${rv('up', k++, 'eyebrow')}>${S.eyebrow}</p><h2 ${rv('up', k++, 'title')}>${S.title}</h2>
    ${S.groups.map(g => `<div class="sg"><h3 ${rv('up', k++)}>${g.name}</h3><div class="chips">${g.chips.map(c => {
      const hl = /Excel|Power BI|SQL|Python|Coordination|CSR/.test(c) ? ' hl' : '';
      return `<span ${rv('chip', k++, 'chip' + hl)}>${c}</span>`;
    }).join('')}</div></div>`).join('')}
  </div></section>`;
  /* resume */
  h += `<section class="panel p-left" id="p-resume"><div class="pin paper">
    <p class="eyebrow">${R.eyebrow}</p><h2 class="title">${R.title}</h2>
    <h4>Education</h4>${R.education.map(e => `<div class="row"><b>${e.name}</b><small>${e.sub} · <em>${e.when}</em></small></div>`).join('')}
    <h4>Certifications</h4><ul>${R.certifications.map(c => `<li>${c}</li>`).join('')}</ul>
    <h4>Leadership</h4><ul>${R.leadership.map(c => `<li>${c}</li>`).join('')}</ul>
    <a class="btn dark" href="${C.resume}" download="Vedant_Lonare_Resume.pdf">${svg('download')}${R.button}</a>
  </div></section>`;
  /* contact */
  h += `<section class="panel p-left" id="p-contact"><div class="pin glass">
    <p ${rv('up', 0, 'eyebrow')}>${K.eyebrow}</p>
    <h2 ${rv('up', 1, 'title')}>${K.title}</h2>
    <p ${rv('up', 2, 'lead')}>${K.text}</p>
    <div ${rv('up', 3, 'clist')}>
      <a href="mailto:${K.email}">${svg('mail')}${K.email}</a>
      <a href="tel:${K.phone.replace(/[^+\d]/g, '')}">${svg('phone')}${K.phone}</a>
      <div>${svg('pin')}${K.location}</div>
    </div>
    <div ${rv('up', 4, 'soc')}>${K.socials.map(s => `<a href="${s.url}" target="_blank" rel="noopener noreferrer" aria-label="${s.name}" title="${s.name}">${svg(s.icon)}</a>`).join('')}</div>
    <div ${rv('up', 5, 'cta')}><a class="btn acc" href="mailto:${K.email}">${svg('mail')}Say hello</a>
      <a class="btn ghost" href="#top" id="to-top">${svg('up')}Back to top</a></div>
    <p ${rv('up', 6, 'copy')}>© ${new Date().getFullYear()} ${C.first} ${C.last}</p>
  </div></section>`;
  ui.innerHTML = h;
  $('#to-top').addEventListener('click', e => { e.preventDefault(); window.scrollTo({ top: 0, behavior: 'smooth' }); });
}

/* ---------- state ---------- */
const video = $('#film'), spacer = $('#spacer'), frame = $('#frame'), frameRect = $('#frame-rect');
let vw = 0, vh = 0, lh = 0, tall = false, S = [], total = 0, dur = 22.75, ready = false;
let ys = 0, ph = 0, curW = 0, curH = 0;
const segBy = {}; const secs = [];

function layout(force) {
  const nw = innerWidth, nh = innerHeight;
  if (!force && nw === vw && Math.abs(nh - vh) < 120) { vh = nh; return; }
  vw = nw; vh = nh; lh = nh;
  tall = vw / vh < 1;
  document.body.classList.toggle('tall', tall);
  let y = 0;
  S = SEG.map(s => { const o = { ...s, y0: y, len: s.h * lh }; y += o.len; segBy[s.id] = o; return o; });
  total = y;
  spacer.style.height = (total + vh) + 'px';
  requestAnimationFrame(computeFly);
}

function tFromY(y) {
  y = clamp(y, 0, total);
  for (const s of S) {
    if (y <= s.y0 + s.len) {
      return lerp(s.t[0], s.t[1], (y - s.y0) / s.len);
    }
  }
  return S[S.length - 1].t[1];
}

function filmBox(t) {
  if (!tall) {
    const W = Math.min(vw, vh * 16 / 9), H = W * 9 / 16;
    return { L: (vw - W) / 2 + kf(SHIFT, t) * W, T: (vh - H) / 2, W, H };
  }
  const H = vh * kf(SC, t), W = H * 16 / 9;
  return { L: vw / 2 - kf(FX, t, false) * W, T: (vh - H) / 2 + kf(TY, t) * vh, W, H };
}
function placeFilm(t) {
  const b = filmBox(t);
  if (Math.abs(b.W - curW) > .5) { video.style.width = b.W + 'px'; video.style.height = b.H + 'px'; curW = b.W; curH = b.H; }
  video.style.transform = `translate3d(${b.L.toFixed(2)}px,${b.T.toFixed(2)}px,0)`;
  return b;
}

/* cards fly out of the laptop on wide screens */
function computeFly() {
  const p = $('#p-work'); if (!p) return;
  const b = filmBox(15.6); const lx = b.L + LAPTOP.x * b.W, ly = b.T + LAPTOP.y * b.H;
  const pr = p.getBoundingClientRect();
  $$('.card', p).forEach(c => {
    const cx = pr.left + c.offsetLeft + c.offsetWidth / 2, cy = pr.top + c.offsetTop + c.offsetHeight / 2;
    c.dataset.dx = (lx - cx).toFixed(1); c.dataset.dy = (ly - cy).toFixed(1);
  });
}

/* ---------- panels ---------- */
function initSections() {
  SECTIONS.forEach(s => {
    const el = $('#p-' + s.id);
    s.el = el; s.pin = $('.pin', el);
    s.rv = $$('.rv', el).filter(e => e.dataset.fx !== 'intro');
    s.stack = $$('.sitem', el);
    s.count = $('.count', el);
    secs.push(s);
  });
}

function updatePanels(y) {
  for (const s of secs) {
    const g = segBy[s.seg], hs = g.y0, he = g.y0 + g.len;
    const inStart = hs - s.lead * lh;
    const inLen = s.lead ? s.lead * lh : 1;   /* fade-in ends exactly when the hold starts */
    let uIn = s.lead ? clamp((y - inStart) / inLen) : 1;
    let oIn = sm(uIn), oOut = s.tail ? 1 - sm((y - he) / (s.tail * lh * .7)) : 1;
    let px = 0, rot = 0;

    if (s.id === 'resume') {                       /* paper card drops while he pulls down */
      const u = clamp((y - inStart) / (hs - inStart));
      oIn = clamp(u * 5);
      if (!tall) { const d = outBack(u); px = (1 - d) * -(vh * 0.9); rot = (1 - d) * -5; }
      else { px = (1 - outCubic(u)) * vh * .35; }
    } else {
      px = (1 - oIn) * 28;
    }
    const exit = (1 - oOut) * -28;
    const o = Math.min(oIn, oOut);
    s.el.style.opacity = o.toFixed(3);
    s.el.classList.toggle('on', o > .004);
    s.el.classList.toggle('live', o > .55);
    s.pin.style.transform = `translate3d(0,${(px + exit).toFixed(1)}px,0) rotate(${rot.toFixed(2)}deg)`;

    if (s.id === 'intro') continue;
    const a = inStart + inLen * .35, b = hs + g.len * .4;
    const r = clamp((y - a) / (b - a));
    const stackMode = tall && s.stack.length > 0;
    const hp = clamp((y - hs) / g.len);
    for (const e of s.rv) {
      if (stackMode && e.classList.contains('sitem')) continue;
      const k = +e.dataset.k, ri = clamp((r - k * (s.step || .09)) / (s.span || .3)), fx = e.dataset.fx;
      const c = outCubic(ri);
      e.style.opacity = fx === 'fly' ? Math.min(1, ri * 2).toFixed(3) : ri.toFixed(3);
      if (fx === 'up') e.style.transform = `translate3d(0,${((1 - c) * 24).toFixed(1)}px,0)`;
      else if (fx === 'chip') { e.style.transform = `scale(${(.6 + .4 * c).toFixed(3)})`; e.style.filter = ri < 1 ? `blur(${((1 - ri) * 8).toFixed(1)}px)` : 'none'; }
      else if (fx === 'fly') {
        const dx = +e.dataset.dx || 0, dy = +e.dataset.dy || 0, q = 1 - c;
        e.style.transform = `translate3d(${(dx * q).toFixed(1)}px,${(dy * q).toFixed(1)}px,0) scale(${(.25 + .75 * c).toFixed(3)}) rotateY(${(q * 70).toFixed(1)}deg)`;
      } else if (fx === 'stat') {
        e.style.transform = `translate3d(0,${((1 - c) * 18).toFixed(1)}px,0)`;
        e.firstElementChild.textContent = Math.round(+e.dataset.num * c) + e.dataset.suf;
      }
    }
    if (stackMode) {
      const n = s.stack.length;
      s.stack.forEach((e, k) => {
        const d = hp * n - (k + .5);
        let w = clamp(1 - Math.max(0, Math.abs(d) - .3) * 2.5);
        if (k === 0 && d < 0) w = 1;
        if (k === n - 1 && d > 0) w = 1;
        e.style.opacity = w.toFixed(3);
        e.style.transform = `translate3d(0,${((1 - w) * 14).toFixed(1)}px,0)`;
        e.style.filter = 'none';
      });
      if (s.count) s.count.textContent = (Math.min(n, Math.floor(hp * n) + 1)) + ' / ' + n;
    } else if (s.count) s.count.textContent = '';
  }
}

function updateFrame(y, box) {
  const g = segBy.contact;
  const p = clamp((y - (g.y0 - .55 * lh)) / (lh * .7));
  frame.style.opacity = clamp(p * 3).toFixed(2);
  frameRect.style.strokeDashoffset = (1 - p).toFixed(3);
  const yy = tall ? FRAME_TALL_Y : FRAME_WIDE_Y;
  const fw = tall ? FRAME_TALL_W : FRAME_W;
  const x = box.L + fw[0] * box.W, w = (fw[1] - fw[0]) * box.W;
  const t = box.T + yy[0] * box.H, h = (yy[1] - yy[0]) * box.H;
  frameRect.setAttribute('x', x.toFixed(1)); frameRect.setAttribute('y', t.toFixed(1));
  frameRect.setAttribute('width', w.toFixed(1)); frameRect.setAttribute('height', Math.min(h, vh - t - 6).toFixed(1));
}

/* ---------- main loop ---------- */
function tick() {
  const target = window.scrollY || 0;
  ys += (target - ys) * .2;
  if (Math.abs(target - ys) < .15) ys = target;
  const t = tFromY(ys);
  ph += (t - ph) * .16;
  if (Math.abs(t - ph) < .0008) ph = t;
  if (ready && !video.seeking && Math.abs(video.currentTime - ph) > .02) {
    try { video.currentTime = clamp(ph, 0, Math.max(0, dur - .04)); } catch (e) { /* ignore */ }
  }
  const box = placeFilm(ph);
  updatePanels(ys);
  updateFrame(ys, box);
  $('#hint').style.opacity = ready ? clamp(1 - ys / (lh * .22)).toFixed(2) : 0;
  requestAnimationFrame(tick);
}

/* ---------- loading: download whole film first, play from a blob ---------- */
const setPct = p => { $('#ld-bar').style.width = p + '%'; $('#ld-pct').textContent = Math.round(p) + '%'; };
async function loadFilm() {
  const src = (tall || vw <= 760) ? 'media/film_mobile.mp4' : 'media/film.mp4';
  let url = src;
  try {
    const res = await fetch(src);
    if (!res.ok) throw new Error('http ' + res.status);
    const len = +res.headers.get('content-length') || 0;
    if (res.body && res.body.getReader) {
      const rd = res.body.getReader(), parts = []; let got = 0;
      for (;;) {
        const { done, value } = await rd.read();
        if (done) break;
        parts.push(value); got += value.length;
        setPct(len ? Math.min(96, got / len * 96) : Math.min(90, got / 80000));
      }
      url = URL.createObjectURL(new Blob(parts, { type: 'video/mp4' }));
    } else {
      url = URL.createObjectURL(await res.blob());
    }
  } catch (e) { url = src; }
  await new Promise(resolve => {
    let fin = false; const done = () => { if (!fin) { fin = true; resolve(); } };
    video.addEventListener('loadeddata', done, { once: true });
    video.addEventListener('error', done, { once: true });
    setTimeout(done, 15000);
    video.src = url; video.load();
  });
  if (video.duration && isFinite(video.duration)) dur = video.duration;
  try { await video.play(); video.pause(); } catch (e) { /* iOS: done on first touch */ }
  try { video.currentTime = 0; } catch (e) { /* ignore */ }
  setPct(100);
}
function unlockOnce() {
  const go = () => { video.play().then(() => video.pause()).catch(() => {}); };
  ['touchstart', 'pointerdown', 'keydown'].forEach(ev => window.addEventListener(ev, go, { once: true, passive: true }));
}

/* ---------- start ---------- */
build();
layout(true);
initSections();
computeFly();
unlockOnce();
window.addEventListener('resize', () => { layout(false); computeFly(); });
window.addEventListener('orientationchange', () => setTimeout(() => { layout(true); computeFly(); }, 250));
requestAnimationFrame(tick);
const fontsReady = document.fonts && document.fonts.ready ? Promise.race([document.fonts.ready, new Promise(r => setTimeout(r, 2500))]) : Promise.resolve();
Promise.all([loadFilm(), fontsReady]).then(() => {
  ready = true; window.scrollTo(0, 0); ys = 0; ph = 0;
  computeFly();
  setTimeout(() => {
    $('#loader').classList.add('done');
    document.body.classList.add('ready');
  }, 350);
});
})();
