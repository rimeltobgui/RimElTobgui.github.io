(() => {
  const reel = document.querySelector('.reel');
  const dialog = document.querySelector('.demo-player');
  if (!reel || !dialog || typeof dialog.showModal !== 'function') return;
  const excerpt = reel.querySelector('.excerpt');
  const player = dialog.querySelector('video');
  const watch = reel.querySelector('.watch');
  const motion = reel.querySelector('.motion');
  const links = [...reel.querySelectorAll('[data-film]')];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const films = {
    seaquery: {
      name: 'SeaQuery', duration: '0:47',
      caption: reel.querySelector('.demo-description').textContent,
      detail: 'The survey covers 300 consecutive CoralVOS frames. The questions and model responses come from recorded runs.'
    },
    uncertainty: {
      name: 'Uncertainty-Aware Underwater Visual Question Answering', duration: '1:11',
      caption: 'A blurred reef image changes the model’s answer. An error estimate determines whether to withhold it.',
      detail: 'The model agrees with the measured coral cover in both views. Only the blurred view exceeds the estimated error threshold of 0.69.'
    }
  };
  // In a deployed page full films are fetched only on an explicit play request.
  const asset = path => path;
  let selected = 'seaquery';
  let paused = reduced.matches || Boolean(navigator.connection?.saveData);
  let visible = true;
  let lastFocus;
  const syncButton = () => {
    const label = paused ? 'Play preview' : 'Pause preview';
    motion.toggleAttribute('data-paused', paused);
    motion.setAttribute('aria-label', label);
    motion.title = label;
  };
  function syncPlayback() {
    syncButton();
    if (paused || !visible || document.hidden || dialog.open) {
      excerpt.pause();
      return;
    }
    if (!excerpt.getAttribute('src')) {
      excerpt.src = asset('video/' + selected + '-preview.mp4');
    }
    excerpt.muted = true;
    excerpt.play().catch(error => {
      if (error.name !== 'AbortError' && !dialog.open && visible && !document.hidden) {
        paused = true;
        syncButton();
      }
    });
  }
  function select(key) {
    if (selected === key) return;
    selected = key;
    const film = films[key];
    for (const link of links) {
      if (link.dataset.film === key) link.setAttribute('aria-current','true');
      else link.removeAttribute('aria-current');
    }
    excerpt.pause();
    excerpt.removeAttribute('src');
    excerpt.poster = asset('video/' + key + '-poster.jpg');
    excerpt.load();
    watch.href = 'video/' + key + '.mp4';
    watch.setAttribute('aria-label','Watch the full ' + film.name + ' demonstration, ' + film.duration);
    watch.querySelector('time').textContent = film.duration;
    reel.querySelector('.demo-description').textContent = film.caption;
    syncPlayback();
  }
  for (const link of links) link.addEventListener('click', event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    select(link.dataset.film);
  });
  motion.hidden = false;
  motion.addEventListener('click', () => { paused = !paused; syncPlayback(); });
  watch.addEventListener('click', event => {
    event.preventDefault();
    lastFocus = watch;
    const film = films[selected];
    dialog.querySelector('h2').textContent = film.name;
    dialog.querySelector('.film-summary').textContent = film.detail;
    player.poster = excerpt.poster;
    player.src = asset('video/' + selected + '.mp4');
    dialog.showModal();
    syncPlayback();
    player.play().catch(() => { /* Native controls remain available. */ });
  });
  dialog.querySelector('.close-film').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', e => {
    if (e.target !== dialog) return;
    const r = dialog.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) dialog.close();
  });
  dialog.addEventListener('close', () => {
    player.pause();
    player.removeAttribute('src');
    player.load();
    lastFocus?.focus({preventScroll:true});
    syncPlayback();
  });
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(([item]) => {
      visible = item.isIntersecting;
      syncPlayback();
    }, {threshold: 0});
    observer.observe(excerpt);
  }
  document.addEventListener('visibilitychange', syncPlayback);
  reduced.addEventListener('change', event => { paused = event.matches; syncPlayback(); });
  syncPlayback();
})();
