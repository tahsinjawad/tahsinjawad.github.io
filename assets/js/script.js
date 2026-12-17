// Footer year
document.getElementById('year').textContent = new Date().getFullYear();

// Theme toggle (dark default, persisted)
const themeToggle = document.getElementById('themeToggle');
themeToggle.addEventListener('click', () => {
  const isLight = document.documentElement.getAttribute('data-theme') === 'light';
  const next = isLight ? 'dark' : 'light';
  if (next === 'light') document.documentElement.setAttribute('data-theme', 'light');
  else document.documentElement.removeAttribute('data-theme');
  try { localStorage.setItem('theme', next); } catch (e) {}
});

// Nav: scrolled state, progress bar, active link
const nav = document.getElementById('nav');
const progress = document.getElementById('scrollProgress');
const sections = Array.from(document.querySelectorAll('main section[id]'));
const navAnchors = Array.from(document.querySelectorAll('.nav-links a'));

const onScroll = () => {
  const y = window.scrollY;
  nav.classList.toggle('scrolled', y > 24);

  const docH = document.documentElement.scrollHeight - window.innerHeight;
  progress.style.width = (docH > 0 ? (y / docH) * 100 : 0) + '%';

  let current = sections[0] ? sections[0].id : '';
  for (const sec of sections) {
    if (y >= sec.offsetTop - 140) current = sec.id;
  }
  if (docH > 0 && y >= docH - 4 && sections.length) current = sections[sections.length - 1].id;
  navAnchors.forEach(a => a.classList.toggle('active', a.getAttribute('href') === '#' + current));
};
onScroll();
window.addEventListener('scroll', onScroll, { passive: true });
window.addEventListener('resize', onScroll, { passive: true });

// Mobile menu
const navToggle = document.getElementById('navToggle');
const navLinks = document.getElementById('navLinks');
navToggle.addEventListener('click', () => {
  navLinks.classList.toggle('open');
  navToggle.classList.toggle('open');
});
navLinks.querySelectorAll('a').forEach(a => a.addEventListener('click', () => {
  navLinks.classList.remove('open');
  navToggle.classList.remove('open');
}));

// Scroll reveal
const revealEls = document.querySelectorAll('.reveal');
if ('IntersectionObserver' in window) {
  const io = new IntersectionObserver((entries) => {
    entries.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in-view'); io.unobserve(e.target); } });
  }, { threshold: 0.12, rootMargin: '0px 0px -50px 0px' });
  revealEls.forEach(el => io.observe(el));
} else {
  revealEls.forEach(el => el.classList.add('in-view'));
}

// Custom cursor (pointer devices only)
const cursor = document.getElementById('cursor');
if (cursor && window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
  let cx = window.innerWidth / 2, cy = window.innerHeight / 2, tx = cx, ty = cy;
  window.addEventListener('mousemove', (e) => {
    tx = e.clientX; ty = e.clientY;
    cursor.classList.add('on');
  });
  const loop = () => {
    cx += (tx - cx) * 0.2; cy += (ty - cy) * 0.2;
    cursor.style.transform = `translate(${cx}px, ${cy}px) translate(-50%, -50%)`;
    requestAnimationFrame(loop);
  };
  loop();
  document.addEventListener('mouseleave', () => cursor.classList.remove('on'));
  document.querySelectorAll('a, button, [data-cursor]').forEach(el => {
    el.addEventListener('mouseenter', () => cursor.classList.add('hover'));
    el.addEventListener('mouseleave', () => cursor.classList.remove('hover'));
  });
}

/* Resume: one click opens the PDF in a new tab AND saves a copy.
   The link itself opens the tab (works even without JS); this adds the download. */
(function () {
  var FILE = 'Tahsin_Jawad_Senior_Mobile_Engineer_Resume.pdf';
  document.querySelectorAll('.js-resume').forEach(function (link) {
    link.addEventListener('click', function () {
      var a = document.createElement('a');
      a.href = link.getAttribute('href');
      a.download = FILE;
      a.style.display = 'none';
      document.body.appendChild(a);
      a.click();
      setTimeout(function () { a.remove(); }, 0);
    });
  });
})();

/* Background music: off by default, loaded on first click, loops without a gap.
   The MP3 has 1s of margin on each side of the loop (16 bars at 140 BPM = 27.43s), so encoder padding is never heard. */
(function () {
  const btn = document.getElementById('musicToggle');
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!btn) return;
  if (!AudioCtx) { btn.hidden = true; btn.style.display = 'none'; return; }

  const SRC = 'assets/audio/ambient-loop.mp3';
  const LOOP_START = 0.5, LOOP_LENGTH = 192 / 7, VOLUME = 0.35, FADE = 0.8;
  let ctx, gain, loading, pauseTimer, on = false;

  const render = () => {
    btn.setAttribute('aria-pressed', String(on));
    btn.title = on ? 'Pause music' : 'Play music';
  };
  const fadeTo = (value) => {
    const now = ctx.currentTime;
    gain.gain.cancelScheduledValues(now);
    gain.gain.setTargetAtTime(value, now, FADE / 4);
  };
  const load = async () => {
    const res = await fetch(SRC);
    if (!res.ok) throw new Error('Music failed to load: ' + res.status);
    const data = await res.arrayBuffer();
    const buffer = await new Promise((ok, fail) => ctx.decodeAudioData(data, ok, fail));
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    source.loopStart = LOOP_START;
    source.loopEnd = LOOP_START + LOOP_LENGTH;
    source.connect(gain);
    source.start(0, 1);
  };

  btn.addEventListener('click', async () => {
    on = !on;
    render();
    clearTimeout(pauseTimer);
    if (!on) {
      fadeTo(0);
      pauseTimer = setTimeout(() => ctx.suspend(), FADE * 1000 + 200);
      return;
    }
    try {
      if (!ctx) {
        if (navigator.audioSession) navigator.audioSession.type = 'playback'; // audible on iPhone in silent mode
        ctx = new AudioCtx();
        gain = ctx.createGain();
        gain.gain.value = 0;
        gain.connect(ctx.destination);
      }
      ctx.resume(); // must run inside the click for Safari
      if (!loading) { btn.setAttribute('aria-busy', 'true'); loading = load(); }
      await loading;
      if (on) fadeTo(VOLUME);
    } catch (err) {
      console.error(err);
      loading = null;
      on = false;
      render();
    } finally {
      btn.removeAttribute('aria-busy');
    }
  });
})();
