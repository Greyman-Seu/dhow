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
  function updateSection() {
    const active = ['#examples', '#link', '#air', '#lan', '#ground', '#bench'].includes(location.hash);
    (active ? overview : streaming).removeAttribute('aria-current');
    (active ? streaming : overview).setAttribute('aria-current', 'page');
  }
  updateSection();
  window.addEventListener('hashchange', updateSection);
}
