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

/* v41: Discover Variety expands one field every 3.5 seconds. */
(() => {
  const section = document.querySelector('.variety');
  if (!section) return;
  const gallery = section.querySelector('.variety-gallery');
  const viewport = section.querySelector('.variety-viewport');
  const track = section.querySelector('.variety-track');
  const cards = Array.from(section.querySelectorAll('.variety-card'));
  const previous = section.querySelector('.variety-previous');
  const next = section.querySelector('.variety-next');
  const auto = section.querySelector('.variety-auto');
  const status = section.querySelector('.variety-status');
  if (!gallery || !viewport || !track || !cards.length) return;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const interval = 3500;
  let active = 0, timer = null, visible = false, userPaused = reducedMotion.matches;
  let focusWithin = false, resizing = false;

  const stop = () => { if (timer !== null) { clearTimeout(timer); timer = null; } };
  const schedule = () => {
    stop();
    if (!visible || userPaused || focusWithin || document.hidden) return;
    timer = setTimeout(() => { timer = null; select(active + 1); }, interval);
  };
  const updateToggle = () => {
    auto.setAttribute('aria-pressed', String(userPaused));
    auto.setAttribute('aria-label', userPaused ? 'Start automatic image changes' : 'Pause automatic image changes');
    auto.querySelector('span').textContent = userPaused ? '▶' : 'Ⅱ';
  };
  const layout = (instant = false) => {
    const width = viewport.clientWidth;
    if (!width) return;
    const slots = window.innerWidth <= 700 ? 2 : window.innerWidth <= 1100 ? 3 : 4;
    const gap = parseFloat(getComputedStyle(gallery).getPropertyValue('--variety-gap')) || 16;
    const ratio = slots === 2 ? 4 : 3.4;
    const small = Math.max(1, (width - gap * (slots - 1)) / (ratio + slots - 1));
    const large = small * ratio;
    const start = Math.max(0, active - slots + 1);
    if (instant) track.classList.add('no-motion');
    gallery.style.setProperty('--variety-small', `${small}px`);
    gallery.style.setProperty('--variety-large', `${large}px`);
    cards.forEach((card, i) => {
      card.classList.toggle('is-active', i === active);
      card.setAttribute('aria-pressed', String(i === active));
      // Prepare the visible group and the next image before it is selected.
      if (i >= start && i <= Math.min(cards.length - 1, start + slots)) card.querySelector('img').loading = 'eager';
    });
    track.style.transform = `translate3d(${-start * (small + gap)}px,0,0)`;
    viewport.scrollLeft = 0;
    section.dataset.activeIndex = String(active);
    section.dataset.visibleCount = String(slots);
    if (instant) {
      void track.offsetWidth;
      track.classList.remove('no-motion');
    }
  };
  const select = (index, manual = false) => {
    const wrapped = index < 0 || index >= cards.length;
    active = (index + cards.length) % cards.length;
    layout(wrapped || reducedMotion.matches);
    if (manual) status.textContent = `${cards[active].querySelector('.variety-label').textContent}, ${active + 1} of ${cards.length}`;
    schedule();
  };
  previous.addEventListener('click', () => select(active - 1, true));
  next.addEventListener('click', () => select(active + 1, true));
  cards.forEach((card, i) => card.addEventListener('click', () => select(i, true)));
  auto.addEventListener('click', () => { userPaused = !userPaused; if (!userPaused) focusWithin = false; updateToggle(); schedule(); });
  section.addEventListener('focusin', event => {
    focusWithin = event.target.matches(':focus-visible');
    if (focusWithin) stop();
    const focusedCard = cards.findIndex(card => card === event.target || card.contains(event.target));
    if (focusedCard >= 0) { select(focusedCard); viewport.scrollLeft = 0; }
  });
  section.addEventListener('focusout', event => {
    focusWithin = section.contains(event.relatedTarget);
    schedule();
  });
  track.addEventListener('keydown', event => {
    let index;
    if (event.key === 'ArrowRight') index = active + 1;
    else if (event.key === 'ArrowLeft') index = active - 1;
    else if (event.key === 'Home') index = 0;
    else if (event.key === 'End') index = cards.length - 1;
    else return;
    event.preventDefault();
    select(index, true);
    cards[active].focus({ preventScroll: true });
  });
  let touchStart = null;
  viewport.addEventListener('touchstart', event => {
    const touch = event.touches[0];
    touchStart = touch ? { x: touch.clientX, y: touch.clientY } : null;
  }, { passive: true });
  viewport.addEventListener('touchend', event => {
    if (!touchStart || !event.changedTouches.length) return;
    const touch = event.changedTouches[0];
    const dx = touch.clientX - touchStart.x, dy = touch.clientY - touchStart.y;
    touchStart = null;
    if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.4) select(active + (dx < 0 ? 1 : -1), true);
  }, { passive: true });
  // Keep the site's vertical section swipe handler from treating gallery swipes as a page change.
  viewport.addEventListener('touchstart', event => event.stopPropagation(), { passive: true });
  viewport.addEventListener('touchend', event => event.stopPropagation(), { passive: true });
  const resize = () => {
    if (resizing) return;
    resizing = true;
    requestAnimationFrame(() => { resizing = false; layout(true); });
  };
  if ('ResizeObserver' in window) new ResizeObserver(resize).observe(viewport);
  window.addEventListener('resize', resize);
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(entries => { visible = entries[0].isIntersecting; schedule(); }, { threshold: 0 }).observe(viewport);
  } else {
    const checkVisibility = () => {
      const box = viewport.getBoundingClientRect();
      visible = box.top < window.innerHeight && box.bottom > 0;
      schedule();
    };
    window.addEventListener('scroll', checkVisibility, { passive: true });
    checkVisibility();
  }
  document.addEventListener('visibilitychange', schedule);
  reducedMotion.addEventListener('change', event => { userPaused = event.matches; updateToggle(); layout(true); schedule(); });
  layout(true);
  updateToggle();
})();






/* v43: the current opportunity type exits upward as its replacement enters below. */
(() => {
  const section = document.querySelector('.enrichment');
  if (!section) return;
  const windowElement = section.querySelector('.enrichment-word-window');
  const current = section.querySelector('.enrichment-word-current');
  const next = section.querySelector('.enrichment-word-next');
  const motion = section.querySelector('.enrichment-motion');
  const words = Array.from(section.querySelectorAll('.enrichment-type'), item => item.textContent.trim());
  if (!windowElement || !current || !next || !motion || words.length < 2) return;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const interval = 3000, duration = 650;
  let index = 0, nextIndex = 0, timer = null, finishTimer = null;
  let visible = false, userPaused = reducedMotion.matches, transitioning = false;
  const settle = () => {
    if (!transitioning) return;
    index = nextIndex;
    current.textContent = words[index];
    windowElement.classList.remove('is-cycling');
    next.textContent = '';
    transitioning = false;
    section.dataset.opportunityIndex = String(index);
  };
  const stop = () => {
    if (timer !== null) { clearTimeout(timer); timer = null; }
    if (finishTimer !== null) { clearTimeout(finishTimer); finishTimer = null; }
    settle();
  };
  const canRun = () => visible && !document.hidden && !userPaused;
  const schedule = (delay = interval) => {
    stop();
    if (canRun()) timer = setTimeout(advance, delay);
  };
  const advance = () => {
    timer = null;
    if (!canRun()) return;
    nextIndex = (index + 1) % words.length;
    next.textContent = words[nextIndex];
    // Flush the prepared off-screen state before moving both words upward.
    void windowElement.offsetHeight;
    transitioning = true;
    windowElement.classList.add('is-cycling');
    finishTimer = setTimeout(() => {
      finishTimer = null;
      settle();
      schedule(interval - duration);
    }, duration);
  };
  const updateControl = () => {
    const label = userPaused ? 'Start cycling opportunity types' : 'Pause cycling opportunity types';
    motion.setAttribute('aria-label', label);
    motion.setAttribute('title', label);
    motion.setAttribute('aria-pressed', String(userPaused));
  };
  motion.addEventListener('click', () => { userPaused = !userPaused; updateControl(); schedule(); });
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(entries => {
      visible = entries[0].isIntersecting;
      schedule();
    }, { threshold: 0 }).observe(section);
  } else {
    const check = () => {
      const box = section.getBoundingClientRect();
      const nowVisible = box.top < window.innerHeight && box.bottom > 0;
      if (visible !== nowVisible) { visible = nowVisible; schedule(); }
    };
    window.addEventListener('scroll', check, { passive: true });
    window.addEventListener('resize', check);
    check();
  }
  document.addEventListener('visibilitychange', () => schedule());
  reducedMotion.addEventListener('change', event => { userPaused = event.matches; updateControl(); schedule(); });
  section.dataset.opportunityIndex = '0';
  updateControl();
})();
