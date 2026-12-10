/* Content is public JSON. Authentication and writes happen exclusively in Pages CMS. */
(() => {
  'use strict';
  const grid = document.querySelector('.project-grid');
  if (!grid) return;
  // CMS paths begin with /, but GitHub project sites live below /repository/.
  const base = new URL('./', document.baseURI);
  function asset(value) {
    if (typeof value !== 'string' || !value.trim()) return '';
    const path = value.trim().replace(/^\/+/, '').replace(/^\.\//, '');
    if (/[:\\?#]/.test(path) || path.split('/').some(s => s === '..' || s === '.')) return '';
    try {
      const url = new URL(path, base);
      if (url.origin !== base.origin || !url.pathname.startsWith(base.pathname) || !/\.(jpe?g|png|webp)$/i.test(url.pathname)) return '';
      return url.href;
    } catch { return ''; }
  }
  const el = (tag, cls, text) => {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text != null) node.textContent = text;
    return node;
  };
  const dialog = document.querySelector('#project-dialog');
  const title = dialog.querySelector('#gallery-title');
  const category = dialog.querySelector('.gallery-category');
  const description = dialog.querySelector('.gallery-description');
  const gallery = dialog.querySelector('.gallery-images');
  let previousFocus;
  function openProject(project, trigger) {
    previousFocus = trigger;
    title.textContent = project.title;
    category.textContent = project.category || '';
    category.hidden = !project.category;
    description.textContent = project.description || '';
    gallery.replaceChildren();
    const images = [...new Set([project.cover, ...(Array.isArray(project.gallery) ? project.gallery : [])].map(asset).filter(Boolean))];
    images.forEach((url, i) => {
      const img = el('img');
      img.src = url;
      img.alt = `${project.title} — изображение ${i + 1}`;
      img.loading = i ? 'lazy' : 'eager';
      gallery.append(img);
    });
    dialog.showModal();
  }
  dialog.querySelector('.gallery-close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', e => { if (e.target === dialog) dialog.close(); });
  dialog.addEventListener('close', () => previousFocus?.focus());
  function render(data) {
    if (!data || !Array.isArray(data.projects)) throw new Error('Invalid projects.json');
    const projects = data.projects.filter(p => p && p.visible !== false && typeof p.title === 'string' && asset(p.cover));
    projects.sort((a, b) => (Number(a.order ?? 100) || 0) - (Number(b.order ?? 100) || 0));
    const fragment = document.createDocumentFragment();
    for (const p of projects) {
      const article = el('article', 'panel project');
      const img = el('img', 'project-image');
      img.src = asset(p.cover);
      img.alt = `Фирменный проект ${p.title}`;
      img.loading = 'lazy';
      const text = el('div', 'project-text');
      text.append(el('h3', '', p.title), el('p', '', p.description || ''));
      const button = el('button', 'project-open');
      button.type = 'button';
      button.setAttribute('aria-label', `Открыть проект ${p.title}`);
      button.addEventListener('click', () => openProject(p, button));
      article.append(img, text, button);
      fragment.append(article);
    }
    if (!projects.length) fragment.append(el('p', 'projects-empty', 'Новые работы скоро появятся.'));
    grid.replaceChildren(fragment);
    document.dispatchEvent(new Event('projects:updated'));
  }
  // Existing HTML cards remain as a fallback if fetch is blocked (e.g. file://).
  fetch(new URL('projects.json', base), {cache: 'no-cache'})
    .then(response => { if (!response.ok) throw new Error(`HTTP ${response.status}`); return response.json(); })
    .then(render).catch(error => console.warn('Не удалось обновить портфолио:', error));
})();
