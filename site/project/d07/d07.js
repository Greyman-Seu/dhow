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
