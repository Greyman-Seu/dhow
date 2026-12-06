const menu = document.querySelector('.side');
const mobile = matchMedia('(max-width: 760px)');
function adapt() { menu.open = !mobile.matches; }
adapt();
mobile.addEventListener('change', adapt);
menu.addEventListener('click', (event) => {
  if (mobile.matches && event.target.closest('a[href^="#"]')) menu.open = false;
});
