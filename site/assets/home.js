(() => {
  const track = document.querySelector(".poster-track");
  const slides = track.querySelectorAll(".poster-slide");
  if (slides.length < 2) return;

  const controls = document.querySelector(".poster-controls");
  controls.hidden = false;
  track.tabIndex = 0;

  for (const button of controls.querySelectorAll("button")) {
    button.addEventListener("click", () => {
      const current = Math.round(track.scrollLeft / track.clientWidth);
      const next = (current + Number(button.value) + slides.length) % slides.length;
      track.scrollTo({ left: slides[next].offsetLeft });
    });
  }
})();
