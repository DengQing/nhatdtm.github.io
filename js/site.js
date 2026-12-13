/* site.js — Nhat Dang portfolio v2 (vanilla, no dependencies)
   Theme toggle · header scrolled state · mobile menu · active nav link
   · scroll reveal · count-up stats · footer year */
(() => {
  const root = document.documentElement;
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const hasIO = 'IntersectionObserver' in window;

  /* ---------- Theme ---------- */
  /* <html data-theme="dark"> is the default in the markup; the head script swaps in a saved choice. */
  const themeBtn = document.querySelector('[data-theme-toggle]');
  const currentTheme = () => (root.dataset.theme === 'light' ? 'light' : 'dark');
  const syncThemeLabel = () => {
    if (!themeBtn) return;
    themeBtn.setAttribute('aria-label', currentTheme() === 'dark' ? 'Switch to light theme' : 'Switch to dark theme');
  };
  if (themeBtn) {
    themeBtn.addEventListener('click', () => {
      const next = currentTheme() === 'dark' ? 'light' : 'dark';
      root.dataset.theme = next;
      try { localStorage.setItem('theme', next); } catch (e) { /* storage blocked: theme lasts this visit */ }
      syncThemeLabel();
    });
    syncThemeLabel();
  }

  /* ---------- Header scrolled state ---------- */
  const header = document.querySelector('[data-header]');
  let ticking = false;
  const onScroll = () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      header.classList.toggle('is-scrolled', window.scrollY > 8);
      ticking = false;
    });
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---------- Mobile menu ---------- */
  const toggle = document.querySelector('[data-nav-toggle]');
  const menu = document.getElementById('nav-menu');
  const setMenu = (open) => {
    toggle.setAttribute('aria-expanded', String(open));
    header.classList.toggle('is-open', open);
  };
  toggle.addEventListener('click', () => setMenu(toggle.getAttribute('aria-expanded') !== 'true'));
  menu.addEventListener('click', (e) => { if (e.target.closest('a')) setMenu(false); });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') {
      setMenu(false);
      toggle.focus();
    }
  });
  document.addEventListener('click', (e) => {
    if (header.classList.contains('is-open') && !header.contains(e.target)) setMenu(false);
  });
  window.matchMedia('(min-width: 768px)').addEventListener('change', (mq) => { if (mq.matches) setMenu(false); });

  /* ---------- Active nav link ---------- */
  const links = [...document.querySelectorAll('.nav-link')];
  const sections = links.map((a) => document.querySelector(a.getAttribute('href'))).filter(Boolean);
  if (hasIO && sections.length) {
    const spy = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        links.forEach((a) => {
          if (a.getAttribute('href') === '#' + entry.target.id) a.setAttribute('aria-current', 'true');
          else a.removeAttribute('aria-current');
        });
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    sections.forEach((s) => spy.observe(s));
  }

  /* ---------- Count-up ---------- */
  const countUp = (el) => {
    const target = Number(el.dataset.count);
    if (!target || reduceMotion.matches) return;
    const decimals = (el.dataset.count.split('.')[1] || '').length; /* "3.5" counts in tenths */
    const prefix = el.dataset.prefix || '';
    const suffix = el.dataset.suffix || '';
    const fmt = (v) => prefix + v.toFixed(decimals) + suffix;
    const duration = 1200;
    const start = performance.now();
    const step = (now) => {
      const t = Math.min((now - start) / duration, 1);
      el.textContent = fmt(target * (1 - Math.pow(1 - t, 3)));
      if (t < 1) requestAnimationFrame(step);
    };
    el.textContent = fmt(0);
    requestAnimationFrame(step);
  };

  /* ---------- Scroll reveal ---------- */
  const revealEls = document.querySelectorAll('.reveal');
  const reveal = (el) => {
    el.classList.add('is-in');
    if (el.matches('[data-stats]')) el.querySelectorAll('[data-count]').forEach(countUp);
  };
  if (hasIO) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        reveal(entry.target);
        io.unobserve(entry.target);
      });
    }, { threshold: 0, rootMargin: '0px 0px -10% 0px' });
    revealEls.forEach((el) => io.observe(el));
  } else {
    revealEls.forEach((el) => el.classList.add('is-in'));
  }

  /* ---------- Timeline: staggered two-column layout (desktop) ----------
     Each card starts at least STEP px below the previous one (keeps chronology readable)
     and never overlaps the previous card on its own side. CSS flex layout is the fallback. */
  const timeline = document.querySelector('.timeline');
  const wide = window.matchMedia('(min-width: 900px)');
  const STEP = 96;
  const GAP = 24;
  const layoutTimeline = () => {
    const items = [...timeline.children];
    if (!wide.matches) {
      timeline.classList.remove('is-staggered');
      timeline.style.height = '';
      items.forEach((el) => { el.style.top = ''; });
      return;
    }
    timeline.classList.add('is-staggered');
    const tops = [];
    let height = 0;
    items.forEach((el, i) => {
      let top = i === 0 ? 0 : tops[i - 1] + STEP;
      if (i >= 2) top = Math.max(top, tops[i - 2] + items[i - 2].offsetHeight + GAP);
      tops[i] = top;
      el.style.top = top + 'px';
      height = Math.max(height, top + el.offsetHeight);
    });
    timeline.style.height = height + 'px';
  };
  if (timeline) {
    layoutTimeline();
    wide.addEventListener('change', layoutTimeline);
    if ('ResizeObserver' in window) new ResizeObserver(() => requestAnimationFrame(layoutTimeline)).observe(timeline);
    document.fonts && document.fonts.ready.then(layoutTimeline);
  }

  /* ---------- Sky: pointer glow + subtle star parallax (mouse/trackpad only) ---------- */
  const glow = document.querySelector('.sky-glow');
  const field = document.querySelector('.sky-field');
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
  if (glow && field && finePointer.matches && !reduceMotion.matches) {
    let x = 0, y = 0, queued = false;
    const paint = () => {
      queued = false;
      glow.style.transform = `translate3d(${x}px, ${y}px, 0)`;
      const dx = (x / window.innerWidth - 0.5) * -14;
      const dy = (y / window.innerHeight - 0.5) * -14;
      field.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0)`;
    };
    window.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse' && e.pointerType !== 'pen') return;
      x = e.clientX; y = e.clientY;
      glow.classList.add('is-live');
      if (!queued) { queued = true; requestAnimationFrame(paint); }
    }, { passive: true });
    document.documentElement.addEventListener('pointerleave', () => glow.classList.remove('is-live'));
    window.addEventListener('blur', () => glow.classList.remove('is-live'));
  }

  /* ---------- Hero roles typewriter ----------
     Types each role, holds, deletes, moves on. Screen readers keep the static list
     (the animated copy is aria-hidden). Pause button satisfies WCAG 2.2.2. */
  const rolesEl = document.querySelector('[data-roles]');
  if (rolesEl && !reduceMotion.matches) {
    const roles = rolesEl.dataset.roles.split('|');
    const word = rolesEl.querySelector('.roles-word');
    const staticText = rolesEl.querySelector('.roles-static');
    const btn = rolesEl.querySelector('[data-roles-toggle]');
    const TYPE = 75, DELETE = 40, HOLD = 1700, GAP = 350;
    let i = 0, len = 0, deleting = false, paused = false, timer = 0;

    staticText.classList.add('sr-only');
    rolesEl.classList.add('is-typing');

    const tick = () => {
      const target = roles[i];
      if (!deleting) {
        len += 1;
        word.textContent = target.slice(0, len);
        if (len === target.length) { deleting = true; return schedule(HOLD); }
        return schedule(TYPE);
      }
      len -= 1;
      word.textContent = target.slice(0, len);
      if (len === 0) { deleting = false; i = (i + 1) % roles.length; return schedule(GAP); }
      schedule(DELETE);
    };
    const schedule = (ms) => { timer = window.setTimeout(tick, ms); };
    const setPaused = (p) => {
      paused = p;
      rolesEl.classList.toggle('is-paused', p);
      btn.setAttribute('aria-label', p ? 'Play role animation' : 'Pause role animation');
      window.clearTimeout(timer);
      if (!p) schedule(TYPE);
    };
    btn.addEventListener('click', () => setPaused(!paused));
    document.addEventListener('visibilitychange', () => {
      if (paused) return;
      window.clearTimeout(timer);
      if (!document.hidden) schedule(TYPE);
    });
    schedule(600);
  }

  /* ---------- Skills art: run the SVG loops only while the grid is on screen ---------- */
  const xpGrid = document.querySelector('[data-xp]');
  if (xpGrid) {
    if (hasIO) {
      new IntersectionObserver(([entry]) => xpGrid.classList.toggle('is-playing', entry.isIntersecting))
        .observe(xpGrid);
    } else {
      xpGrid.classList.add('is-playing');
    }
  }

  /* ---------- Tabs (ARIA tabs pattern: click, Arrow keys, Home/End) ---------- */
  document.querySelectorAll('[data-tabs]').forEach((box) => {
    const tabs = [...box.querySelectorAll('[role="tab"]')];
    const select = (tab, focus) => {
      tabs.forEach((t) => {
        const on = t === tab;
        t.setAttribute('aria-selected', String(on));
        t.tabIndex = on ? 0 : -1;
        document.getElementById(t.getAttribute('aria-controls')).hidden = !on;
      });
      if (focus) tab.focus();
    };
    tabs.forEach((tab, i) => {
      tab.addEventListener('click', () => select(tab, false));
      tab.addEventListener('keydown', (e) => {
        const n = tabs.length;
        const next = { ArrowRight: (i + 1) % n, ArrowLeft: (i - 1 + n) % n, Home: 0, End: n - 1 }[e.key];
        if (next === undefined) return;
        e.preventDefault();
        select(tabs[next], true);
      });
    });
  });

  /* ---------- Footer year ---------- */
  const year = document.querySelector('[data-year]');
  if (year) year.textContent = new Date().getFullYear();
})();
