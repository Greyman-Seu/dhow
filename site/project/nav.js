const menu = document.querySelector('.side');
const mobile = matchMedia('(max-width: 760px)');
function adapt() { menu.open = !mobile.matches; }
adapt();
mobile.addEventListener('change', adapt);
menu.addEventListener('click', (event) => {
  if (mobile.matches && event.target.closest('a[href*="#"]')) menu.open = false;
});

if (document.getElementById('examples')) {
  const overview = menu.querySelector('a[href="research.html"]');
  const streaming = menu.querySelector('a[href="research.html#examples"]');
  const vr = menu.querySelector('a[href="research.html#vr180"]');
  function updateSection() {
    const active = ['#examples', '#link', '#air', '#lan', '#ground', '#bench'].includes(location.hash);
    const current = active ? streaming : ['#vr180', '#mods', '#native'].includes(location.hash) ? vr : overview;
    for (const item of [overview, vr, streaming]) {
      if (item === current) item.setAttribute('aria-current', 'page');
      else item.removeAttribute('aria-current');
    }
  }
  updateSection();
  window.addEventListener('hashchange', updateSection);
}
