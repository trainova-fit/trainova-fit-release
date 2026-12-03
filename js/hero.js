/* Scene 1: splash, then the phone settles in and plays the sample session on a loop.
   Starts when the photo and fonts are ready, or after 3 s regardless, so the hero is never blank. */
(function () {
'use strict';
var TF = (globalThis.TF = globalThis.TF || {});
var mountLive = TF.live.mountLive, END = TF.live.END;

const hero = document.getElementById('hero');
const screen = document.getElementById('hero-screen');
if (hero && screen) {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const live = mountLive(screen);
  live.render(-1);

  const foot = screen.querySelector('.foot');
  const ready = { img: false, fonts: false, splash: reduce };
  let started = false;
  const go = () => {
    if (started || !(ready.img && ready.fonts && ready.splash)) return;
    started = true;
    hero.classList.add('go');
    if (reduce) { live.render(END); return; }
    const T0 = performance.now() + 1500; /* the phone arrives first */
    /* loops: the set plays, the result holds, then the camera view starts again */
    const HOLD = 2.5, CYCLE = END + HOLD + 0.8;
    requestAnimationFrame(function tick(now) {
      if (scrollY < innerHeight * 1.5 && !document.hidden) {
        const c = Math.max(0, now - T0) / 1000 % CYCLE;
        live.render(c < END + HOLD ? c : -1);
      }
      requestAnimationFrame(tick);
    });
  };
  const set = (k) => { ready[k] = true; go(); };
  foot.complete ? set('img') : foot.addEventListener('load', () => set('img'), { once: true });
  (document.fonts ? document.fonts.ready : Promise.resolve()).then(() => set('fonts'));
  setTimeout(() => set('splash'), 1200);
  setTimeout(() => { ready.img = ready.fonts = ready.splash = true; go(); }, 3000);

  /* Mouse tilt (fine pointers) and the hero dimming as scene 2 slides over it */
  if (!reduce) {
    const tilt = hero.querySelector('.tilt'), inner = hero.querySelector('.hero-in');
    let tx = 0, ty = 0, cx = 0, cy = 0, on = true;
    if (matchMedia('(pointer: fine)').matches) {
      addEventListener('pointermove', (e) => { tx = (e.clientX / innerWidth - 0.5) * 2; ty = (e.clientY / innerHeight - 0.5) * 2; }, { passive: true });
    }
    new IntersectionObserver((es) => { on = es[0].intersectionRatio > 0 && scrollY < innerHeight * 1.2; if (on) requestAnimationFrame(loop); }, { threshold: [0, 0.01] }).observe(hero);
    addEventListener('scroll', () => { const was = on; on = scrollY < innerHeight * 1.2; if (on && !was) requestAnimationFrame(loop); }, { passive: true });
    function loop() {
      cx += (tx - cx) * 0.06; cy += (ty - cy) * 0.06;
      const p = innerWidth > 860 ? Math.min(1, scrollY / (innerHeight * 0.9)) : 0; /* the hero only stays pinned on desktop */
      tilt.style.transform = `rotateY(${-10 + cx * 9}deg) rotateX(${3 - cy * 5}deg) translateY(${p * -60}px)`;
      inner.style.opacity = 1 - p * 0.85;
      inner.style.transform = `scale(${1 - p * 0.05})`;
      if (on) requestAnimationFrame(loop);
    }
  }
}
/* Download phone: the app tabs Home to Ranks play in turn, in a loop, while the phone is in view.
   Follows the mouse like the hero phones (fine pointers, not with reduced motion). */
(function () {
  const box = document.querySelector('.dl-phone'), scr = document.getElementById('dl-screen');
  if (!box || !scr) return;
  const vid = scr.querySelector('video'), phone = box.querySelector('.phone');
  const TABS = ['home', 'practice', 'plan', 'library', 'stats', 'ranks'];
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return; /* stays on the Home poster */
  let vis = false, i = 0, mx = 0, my = 0, cx = 0, cy = 0;
  const load = () => { vid.src = `assets/video/screens/screen-${TABS[i]}.mp4`; vid.play().catch(() => {}); };
  vid.addEventListener('ended', () => { i = (i + 1) % TABS.length; load(); });
  new IntersectionObserver(([e]) => {
    vis = e.isIntersecting;
    if (!vis) vid.pause(); else if (vid.src) vid.play().catch(() => {}); else load();
  }, { threshold: 0.3 }).observe(box);
  if (matchMedia('(pointer: fine)').matches) {
    addEventListener('pointermove', (e) => { mx = (e.clientX / innerWidth - 0.5) * 2; my = (e.clientY / innerHeight - 0.5) * 2; }, { passive: true });
    requestAnimationFrame(function tilt() {
      if (vis) { cx += (mx - cx) * 0.06; cy += (my - cy) * 0.06; phone.style.transform = `rotateY(${-14 + cx * 9}deg) rotateX(${4 - cy * 5}deg)`; }
      requestAnimationFrame(tilt);
    });
  }
})();
})();
