document.querySelectorAll('a[href^="#"]').forEach(a=>a.addEventListener('click',e=>{const el=document.querySelector(a.getAttribute('href'));if(el){e.preventDefault();el.scrollIntoView({behavior:'smooth'});}}));

/* v40: the video controller lives in the main script. */
(() => {
  const video = document.getElementById('acaso-intro-video');
  const frame = document.querySelector('.acaso-video-frame');
  const toggle = document.querySelector('.acaso-video-toggle');
  if (!video || !frame || !toggle) return;
  video.muted = true;
  video.defaultMuted = true;
  video.loop = true;
  video.playsInline = true;
  let manuallyPaused = false;
  let playPending = false;
  const isVisible = () => {
    const box = frame.getBoundingClientRect();
    return box.top < window.innerHeight - 1 && box.bottom > 1;
  };
  const play = () => {
    if (playPending || !video.paused) return;
    video.muted = true;
    const attempt = video.play();
    if (attempt && typeof attempt.then === 'function') {
      playPending = true;
      attempt.catch(() => {
        toggle.setAttribute('aria-label', 'Play video');
        toggle.setAttribute('aria-pressed', 'false');
      }).finally(() => { playPending = false; });
    }
  };
  const sync = () => {
    if (document.hidden || !isVisible() || manuallyPaused) video.pause();
    else play();
  };
  video.addEventListener('playing', () => {
    toggle.setAttribute('aria-label', 'Pause video');
    toggle.setAttribute('aria-pressed', 'true');
    if (document.hidden || !isVisible()) video.pause();
  });
  video.addEventListener('pause', () => {
    toggle.setAttribute('aria-label', 'Play video');
    toggle.setAttribute('aria-pressed', 'false');
  });
  toggle.addEventListener('click', () => {
    manuallyPaused = !video.paused;
    if (manuallyPaused) video.pause();
    else play();
  });
  if ('IntersectionObserver' in window) {
    const prepare = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) {
        video.preload = 'auto';
        prepare.disconnect();
      }
    }, { rootMargin: '450px 0px' });
    prepare.observe(frame);
    new IntersectionObserver(sync, { threshold: [0, .01, .1] }).observe(frame);
  }
  // Scroll/resize checks also cover browsers without IntersectionObserver.
  window.addEventListener('scroll', sync, { passive: true });
  window.addEventListener('resize', sync);
  document.addEventListener('visibilitychange', sync);
  video.addEventListener('canplay', sync);
  sync();
})();
