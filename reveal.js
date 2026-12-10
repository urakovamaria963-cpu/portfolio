/* Progressive enhancement: content stays visible without JS or reduced motion. */
(() => {
  if (!('IntersectionObserver' in window) || !window.matchMedia) return;
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  if (motion.matches) return;

  const selector = 
    'main h2, .project, .about, .skills, .service, .contact, .footer';
  const registered = new WeakSet();
  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      const el = entry.target;
      observer.unobserve(el);
      el.classList.remove('reveal-pending');
      el.classList.add('reveal-visible');
      el.addEventListener('animationend', () => {
        el.classList.remove('reveal-visible');
      }, { once: true });
    }
  }, { threshold: 0, rootMargin: '0px 0px -32px 0px' });

  const revealImmediately = (el) => {
    observer.unobserve(el);
    el.classList.remove('reveal-pending', 'reveal-visible');
  };
  const register = () => document.querySelectorAll(selector).forEach((el) => {
    if (registered.has(el) || motion.matches) return;
    registered.add(el);
    // Never hide content already visible on first paint (including anchor links).
    const rect = el.getBoundingClientRect();
    if (rect.top < window.innerHeight && rect.bottom > 0) return;
    el.classList.add('reveal-pending');
    observer.observe(el);
    el.addEventListener('focusin', () => revealImmediately(el), { once: true });
  });

  register();
  document.addEventListener('projects:updated', () => {
    register();
    window.dispatchEvent(new Event('resize'));
  });

  // Stagger neighbours without delaying an entire section or mobile column.
  document.querySelectorAll('.project-grid, .service-grid, .contact-grid').forEach((grid) => {
    const columns = () => getComputedStyle(grid).gridTemplateColumns.split(' ').length;
    const setDelays = () => {
      const count = columns();
      Array.from(grid.children).forEach((el, i) => {
        el.style.setProperty('--reveal-delay', `${(i % Math.max(count, 1)) * 90}ms`);
      });
    };
    setDelays();
    window.addEventListener('resize', setDelays, { passive: true });
  });

  // Preserve accessibility when the system preference changes mid-session.
  const onMotionChange = (event) => {
    if (!event.matches) return;
    observer.disconnect();
    document.querySelectorAll(selector).forEach(revealImmediately);
  };
  if (motion.addEventListener) motion.addEventListener('change', onMotionChange);
  else if (motion.addListener) motion.addListener(onMotionChange);
})();
