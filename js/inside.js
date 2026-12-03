/* Scene 2: the promo video with chapter chips. Opens on Home (the logo splash is cut from the file),
   plays when half in view, loops by itself, pauses off screen. Chips seek to a chapter.
   Two extra chips (Live session, Results) swap the video for a phone using the same live screen and
   result screenshot as the hero. Reduced motion: no autoplay, poster and chips only (so no loop).
   Times match assets/video after the 6.3 s cut (inlined: a fetch can fail in sandboxed previews). */
(function () {
'use strict';
var TF = (globalThis.TF = globalThis.TF || {});
const CHAPTERS = [
  { name: 'Home', start: 0, end: 3.0 },
  { name: 'Practice', start: 3.0, end: 7.53 },
  { name: 'Plan', start: 7.53, end: 11.23 },
  { name: 'Library', start: 11.23, end: 14.17 },
  { name: 'Stats', start: 14.17, end: 17.17 },
  { name: 'Ranks', start: 17.17, end: 21.37 }
];

/* The outro after Ranks stays on Ranks */
function chapterAt(t) {
  let i = 0;
  CHAPTERS.forEach((c, k) => { if (t >= c.start) i = k; });
  return i;
}

const sec = typeof document !== 'undefined' && document.getElementById('inside');
if (sec) {
  const box = sec.querySelector('.in-video'), video = box.querySelector('video');
  const chips = [...sec.querySelectorAll('[data-ch], [data-view]')];
  const caps = [...sec.querySelectorAll('.in-cap')], views = [...box.querySelectorAll('.in-view')];
  const live = sec.querySelector('.in-live');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const small = innerWidth < 900 || (navigator.connection && navigator.connection.saveData);
  video.src = `assets/video/inside-the-app-${small ? 720 : 1080}.mp4`;

  let cur = null, played = false, resume = false, liveMounted = null, raf = 0;
  const key = (b) => b.dataset.ch !== undefined ? b.dataset.ch : b.dataset.view;
  const show = (k) => {
    if (k === cur) return;
    cur = k;
    chips.forEach((b) => b.setAttribute('aria-current', String(key(b) === k)));
    caps.forEach((c) => { c.hidden = c.dataset.for !== k; });
    const b = chips.find((x) => key(x) === k);
    live.textContent = b ? `Now showing: ${b.textContent.replace(/^\d+/, '')}` : '';
  };
  video.loop = true; /* restarts by itself when it ends; still pauses off screen */
  const play = () => { video.play().catch(() => {}); };

  /* Live session view: the hero's live screen, played once up to the end of the set, then held */
  function playLive() {
    const s = views.find((v) => v.dataset.view === 'live').querySelector('.screen');
    if (!liveMounted) { liveMounted = TF.live.mountLive(s); liveMounted.render(-1); }
    cancelAnimationFrame(raf);
    if (reduce) { liveMounted.render(TF.live.END - 1); return; }
    const t0 = performance.now(), STOP = 7.5;
    raf = requestAnimationFrame(function f(now) {
      const t = (now - t0) / 1000;
      liveMounted.render(Math.min(t, STOP));
      if (t < STOP) raf = requestAnimationFrame(f);
    });
  }
  function showView(name) {
    video.pause(); resume = false;
    box.classList.add('view-on');
    views.forEach((v) => { v.hidden = v.dataset.view !== name; });
    if (name === 'live') playLive(); else cancelAnimationFrame(raf);
    show(name);
  }
  function showVideo() { box.classList.remove('view-on'); views.forEach((v) => { v.hidden = true; }); cancelAnimationFrame(raf); }

  video.addEventListener('timeupdate', () => { if (!box.classList.contains('view-on')) show(String(chapterAt(video.currentTime))); });
  chips.forEach((b) => b.addEventListener('click', () => {
    if (b.dataset.view) { showView(b.dataset.view); return; }
    showVideo(); played = true;
    video.currentTime = CHAPTERS[+b.dataset.ch].start; show(b.dataset.ch); play();
  }));

  new IntersectionObserver(([e]) => {
    if (box.classList.contains('view-on')) return;
    if (!e.isIntersecting) { resume = !video.paused; video.pause(); return; }
    if (resume || (!played && !reduce)) { played = true; resume = false; play(); }
  }, { threshold: 0.5 }).observe(box);
  show('0');
}
TF.inside = { CHAPTERS: CHAPTERS, chapterAt: chapterAt };
})();
