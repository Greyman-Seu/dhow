const sidebar = document.querySelector('.sidebar');
const sidebarToggle = document.querySelector('.sidebar-toggle');
const contents = document.querySelector('#article-contents');
const topics = [...contents.querySelectorAll('a')].map(link => ({
  link,
  section: document.getElementById(link.hash.slice(1))
}));
function setContentsOpen(open) {
  sidebarToggle.setAttribute('aria-expanded', String(open));
}
sidebarToggle.addEventListener('click', () => {
  setContentsOpen(sidebarToggle.getAttribute('aria-expanded') !== 'true');
});
contents.addEventListener('click', event => {
  if (!event.target.closest('a')) return;
  if (sidebarToggle.getAttribute('aria-expanded') === 'true') sidebarToggle.focus();
  setContentsOpen(false);
});
document.addEventListener('click', event => {
  if (!sidebar.contains(event.target)) setContentsOpen(false);
});
sidebar.addEventListener('keydown', event => {
  if (event.key !== 'Escape' || sidebarToggle.getAttribute('aria-expanded') !== 'true') return;
  setContentsOpen(false);
  sidebarToggle.focus();
});
function syncContents() {
  const threshold = Math.min(150, window.innerHeight / 4);
  const atBottom = window.scrollY > 0 && window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2;
  const activeTopic = atBottom ? topics.at(-1) :
    topics.findLast(({section}) => section.getBoundingClientRect().top <= threshold) ?? topics[0];
  const currentLink = contents.querySelector('[aria-current]');
  if (currentLink !== activeTopic.link) {
    currentLink?.removeAttribute('aria-current');
    activeTopic.link.setAttribute('aria-current', 'location');
  }
}
window.addEventListener('scroll', syncContents, {passive: true});
window.addEventListener('resize', syncContents);
syncContents();

const caseGrid = document.querySelector('#case-grid');
const previousCase = document.querySelector('.case-prev');
const nextCase = document.querySelector('.case-next');
function syncCaseControls() {
  previousCase.disabled = caseGrid.scrollLeft <= 2;
  nextCase.disabled = caseGrid.scrollLeft + caseGrid.clientWidth >= caseGrid.scrollWidth - 2;
}
function scrollCases(direction) {
  const [first, second] = caseGrid.children;
  caseGrid.scrollBy({left: direction * (second.offsetLeft - first.offsetLeft)});
}
previousCase.addEventListener('click', () => scrollCases(-1));
nextCase.addEventListener('click', () => scrollCases(1));
caseGrid.addEventListener('scroll', syncCaseControls, {passive: true});
window.addEventListener('resize', syncCaseControls);
syncCaseControls();

const caseDialog = document.querySelector('#case-dialog');
const caseVideo = document.querySelector('#case-video');
const caseCaption = document.querySelector('#case-caption');
const videoSource = document.querySelector('.video-source');
let caseButton;
let startupTimer;
let usingBackup;
function playBackup() {
  if (!caseDialog.open || usingBackup) return;
  clearTimeout(startupTimer);
  usingBackup = true;
  caseVideo.src = caseButton.dataset.backup;
  caseVideo.play().catch(() => {});
}
caseVideo.addEventListener('loadeddata', () => clearTimeout(startupTimer));
caseVideo.addEventListener('error', playBackup);
for (const button of document.querySelectorAll('.case-card')) {
  button.addEventListener('click', () => {
    caseButton = button;
    usingBackup = false;
    caseCaption.textContent = button.querySelector('.case-name').textContent;
    caseVideo.src = button.dataset.video;
    videoSource.href = button.dataset.video;
    caseDialog.showModal();
    startupTimer = setTimeout(playBackup, 3500);
    caseVideo.play().catch(() => {});
  });
}
caseDialog.addEventListener('click', event => {
  if (event.target === caseDialog) caseDialog.close();
});
caseDialog.addEventListener('close', () => {
  clearTimeout(startupTimer);
  caseVideo.pause();
  caseVideo.removeAttribute('src');
  caseVideo.load();
  caseButton?.focus();
});

const dialog = document.querySelector('#figure-dialog');
const dialogImage = document.querySelector('#dialog-image');
const dialogCaption = document.querySelector('#dialog-caption');
const viewport = document.querySelector('.dialog-viewport');
const zoomButton = document.querySelector('#figure-zoom');
function setZoom(zoomed) {
  viewport.classList.toggle('zoomed', zoomed);
  zoomButton.setAttribute('aria-pressed', String(zoomed));
  zoomButton.textContent = zoomed ? zoomButton.dataset.fit : zoomButton.dataset.zoom;
  if (!zoomed) viewport.scrollTo(0, 0);
}
zoomButton.addEventListener('click', () => setZoom(!viewport.classList.contains('zoomed')));
let openFigure;
for (const button of document.querySelectorAll('.figure-open')) {
  button.addEventListener('click', () => {
    const image = button.querySelector('img');
    dialogCaption.textContent = image.alt;
    dialogImage.src = image.src;
    dialogImage.alt = image.alt;
    setZoom(false);
    openFigure = button;
    dialog.showModal();
  });
}
dialog.addEventListener('click', (event) => {
  if (event.target === dialog) dialog.close();
});
dialog.addEventListener('close', () => {
  dialogImage.removeAttribute('src');
  openFigure?.focus();
});
