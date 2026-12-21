(() => {
  const links = Array.from(document.querySelectorAll('.side a.sub'));
  const blocks = links.map(link => document.getElementById(link.hash.slice(1)));
  function markChapter() {
    const active = blocks.filter(el => el && el.getBoundingClientRect().top < 115).pop();
    links.forEach((a, i) => a.classList.toggle('active', blocks[i] === active));
  }
  window.addEventListener('scroll', markChapter, { passive: true });
  window.addEventListener('resize', markChapter);
  markChapter();
})();

/* Make linked task instructions visible even when the card is collapsed. */
(() => {
  function openTask() {
    const target = document.getElementById(location.hash.slice(1));
    if (target && target.matches('details.taskentry')) {
      target.open = true;
      target.scrollIntoView({block:'start'});
    }
  }
  window.addEventListener('hashchange', openTask);
  document.querySelectorAll('.d07num a[href^="#T"]').forEach(link => {
    link.addEventListener('click', () => {
      const card = document.getElementById(link.hash.slice(1));
      if (card) card.open = true;
    });
  });
  openTask();
})();

/* The previous landing page became the motivation chapter. Preserve deep links. */
(() => {
  const aliases = document.querySelector('.legacy07');
  function followLegacyAnchor() {
    const key = location.hash.slice(1);
    if (aliases && key && aliases.contains(document.getElementById(key))) {
      location.replace('intro.html#' + key);
    }
  }
  followLegacyAnchor();
  window.addEventListener('hashchange', followLegacyAnchor);
  const match = /^#r[012]$/.test(location.hash) && !aliases;
  if (match) {
    const input = document.getElementById(location.hash.slice(1));
    if (input && input.type === 'radio') input.checked = true;
  }
})();
