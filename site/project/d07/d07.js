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
