/* Live set screen: the model photo, keypoints and HUD from the handoff prototype.
   liveState(t) is pure (t = seconds into the sample session), so the hero can autoplay it
   and the steps scene can scrub it with scroll in both directions. Sample data only. */
(function () {
'use strict';
var TF = (globalThis.TF = globalThis.TF || {});

const MIST = [3, 5, 6, 8, 9]; /* reps that raise a flag: 5 mistakes in 10 reps */
const clamp = (v) => Math.min(1, Math.max(0, v));
const ease = (t) => 1 - Math.pow(1 - t, 3);
const pad = (n) => String(n).padStart(2, '0');
const END = 8.4;

function liveState(t) {
  const k = clamp((t - 2.4) / 4);
  const reps = k >= 1 ? 10 : Math.floor(k * 10);
  const mistakes = MIST.filter((x) => x <= reps).length;
  let toast;
  if (reps === 0) toast = { kind: 'good', title: 'Tracking', msg: 'Whole body in frame' };
  else if (MIST.includes(reps)) toast = { kind: 'bad', title: 'Arm sway', msg: 'Keep your upper arm still' };
  else toast = { kind: 'good', title: 'Good', msg: reps < 10 ? 'Clean rep. Keep going' : '10 reps! Excellent work.' };
  return { reps, mistakes, toast, timer: '00:' + pad(Math.round(52 * ease(k))), result: t > 7.6 };
}

/* Keypoints from assets/model/keypoints.svg, inlined so the hero never waits on a fetch.
   [x1,y1,x2,y2] lines and [x,y,r] joints on the 900 x 1860 footage. Index 0 to 2 of ARM is the curling forearm. */
const LINES = [[548.6,447.7,269.4,448.8],[548.6,447.7,565.9,690.6],[565.9,690.6,629.1,878.8],[269.4,448.8,236.8,699.2],[236.8,699.2,294.9,675.9],[548.6,447.7,507.2,897.6],[269.4,448.8,354.2,902.7],[507.2,897.6,354.2,902.7],[507.2,897.6,488.7,1219.6],[488.7,1219.6,455.3,1454.3],[354.2,902.7,342.9,1231.7],[342.9,1231.7,347.1,1505.1]];
const DOTS = [[548.6,447.7,9],[269.4,448.8,9],[565.9,690.6,9],[236.8,699.2,9],[629.1,878.8,6.5],[294.9,675.9,6.5],[662.9,928.3,6.5],[303.9,703.3,6.5],[653,929.8,6.5],[310.9,649.7,6.5],[636.1,915.5,6.5],[311.3,647.5,6.5],[507.2,897.6,9],[354.2,902.7,9],[488.7,1219.6,9],[342.9,1231.7,9],[455.3,1454.3,9],[347.1,1505.1,9],[429,1489.3,6.5],[335.5,1539,6.5],[546.8,1581.4,6.5],[408.6,1629.2,6.5]];

function skeletonSVG(color, cls, sw = 4.5, rs = 1) {
  const l = LINES.map((a) => `<line x1="${a[0]}" y1="${a[1]}" x2="${a[2]}" y2="${a[3]}"/>`).join('');
  const d = DOTS.map((a) => `<circle cx="${a[0]}" cy="${a[1]}" r="${a[2] * rs}"/>`).join('');
  return `<svg class="${cls || ''}" viewBox="0 0 900 1860" aria-hidden="true"><g stroke="${color}" stroke-width="${sw}" stroke-linecap="round">${l}</g><g fill="${color}">${d}</g></svg>`;
}

const HTML = `<div class="sc">
<img class="foot" src="assets/app/footage.jpg" alt="" decoding="async">
<div class="kp">${skeletonSVG('#1FD66B')}</div>
<div class="bar"></div><div class="t1">Biceps Curl</div><div class="t2">Set 4 of 4 · Target RPE 7.5</div><div class="x" aria-hidden="true">✕</div><div class="rf" aria-hidden="true">↻</div>
<div class="hud live">LIVE</div>
<div class="hud timer"><span data-v="timer">00:00</span><span class="dots"><i></i><i></i><i></i><i></i></span></div>
<div class="hud mist"><b data-v="mistakes">0</b><em>MISTAKES</em></div>
<div class="hud reps"><b data-v="reps">0</b><em>REPS</em><span>Target: 10 / set</span></div>
<div class="hud toast"><div class="ic">✓</div><p><b data-v="title">Tracking</b><span data-v="msg"></span></p></div>
<div class="res"><img src="assets/app/result.jpg" alt="" decoding="async"></div>
<div class="ring"></div>
</div>`;

/* Regions on the 900 x 2050 result screen: [x, y, w, h] */
const FOCUS = { score: [36, 320, 828, 300], chart: [36, 612, 828, 610], rpe: [36, 1480, 828, 200] };

function mountLive(screen) {
  screen.insertAdjacentHTML('afterbegin', HTML);
  const sc = screen.querySelector('.sc');
  const v = {};
  sc.querySelectorAll('[data-v]').forEach((el) => { v[el.dataset.v] = el; });
  const foot = sc.querySelector('.foot'), toast = sc.querySelector('.toast'), ic = toast.querySelector('.ic');
  const res = sc.querySelector('.res'), ring = sc.querySelector('.ring');
  const lines = [...sc.querySelectorAll('.kp line')], dots = [...sc.querySelectorAll('.kp circle')];
  lines.forEach((l) => l.setAttribute('pathLength', '1'));
  let last = '';

  function render(t) {
    foot.style.opacity = t >= 0 ? 1 : 0;
    lines.forEach((l, i) => { l.style.strokeDashoffset = 1 - ease(clamp((t - 0.4 - i * 0.09) / 0.7)); });
    dots.forEach((d, i) => { const k = clamp((t - 0.5 - i * 0.06) / 0.4); d.style.opacity = k; d.style.transform = `scale(${0.4 + 0.6 * ease(k)})`; });
    const s = liveState(t);
    const key = s.reps + '|' + s.timer + '|' + s.result;
    if (key === last) return;
    last = key;
    v.reps.textContent = s.reps; v.mistakes.textContent = s.mistakes; v.timer.textContent = s.timer;
    v.title.textContent = s.toast.title; v.msg.textContent = s.toast.msg;
    toast.classList.toggle('bad', s.toast.kind === 'bad'); ic.textContent = s.toast.kind === 'bad' ? '!' : '✓';
    sc.classList.toggle('done', s.result);
  }

  function focus(name) {
    const r = FOCUS[name];
    sc.dataset.focus = name || '';
    if (!r) { res.style.transform = ''; ring.style.opacity = 0; return; }
    const z = 1.07, cx = r[0] + r[2] / 2, cy = r[1] + r[3] / 2;
    res.style.transformOrigin = `${cx / 9}% ${cy / 20.5}%`;
    res.style.transform = `scale(${z})`;
    /* ring follows the zoomed region, in % of the screen */
    const px = (x) => (cx + (x - cx) * z) / 9, py = (y) => (cy + (y - cy) * z) / 20.5;
    Object.assign(ring.style, { left: px(r[0]) + '%', top: py(r[1]) + '%', width: (r[2] * z) / 9 + '%', height: (r[3] * z) / 20.5 + '%', opacity: 1 });
  }

  return { render, focus };
}
TF.live = { END: END, liveState: liveState, skeletonSVG: skeletonSVG, mountLive: mountLive };
})();
