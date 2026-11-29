(() => {
  // Each entry has a bilingual title and an external videoUrl or a YouTube ID.
  // Optional fields: poster, location, and sources as [URL, Chinese label, English label].
  // Use [Chinese, English] pairs for title and location.
  const needs = [];

  if (!needs.length) return;

  const main = document.querySelector(".needs-gallery");
  const grid = main.querySelector(".demo-grid");
  const dialog = main.querySelector(".demo-dialog");
  const en = document.documentElement.lang === "en";
  const local = pair => pair[en ? 1 : 0];
  const { element, link, video } = caseGallery;

  for (const entry of needs) {
    const title = local(entry.title);
    const original = entry.videoUrl || `https://www.youtube.com/watch?v=${entry.youtube}`;
    const embed = entry.youtube && `https://www.youtube-nocookie.com/embed/${entry.youtube}?autoplay=1`;
    const poster = entry.poster || (entry.youtube && `https://i.ytimg.com/vi/${entry.youtube}/hqdefault.jpg`);
    const card = element("article", "", "demo-card");
    const metadata = element("div", "", "demo-card-meta");
    const caption = element("div");
    caption.append(element("h2", title));
    if (entry.location) caption.append(element("p", local(entry.location), "demo-card-source"));
    metadata.append(caption);

    const details = element("button", en ? "Details" : "详情", "demo-details");
    details.type = "button";
    details.setAttribute("aria-haspopup", "dialog");
    details.setAttribute("aria-label", `${title} · ${details.textContent}`);
    details.addEventListener("click", () => {
      const sources = new Map((entry.sources || []).map(([url, zh, english]) => [url, local([zh, english])]));
      if (!sources.has(original)) sources.set(original, en ? "Original video" : "原视频");
      dialog.querySelector("h2").textContent = title;
      dialog.querySelector(".demo-links").replaceChildren(
        ...[...sources].map(([url, label]) => link(label, url)),
      );
      dialog.showModal();
    });
    metadata.append(details);
    card.append(video({ title, original, file: entry.videoUrl, embed, poster }).area, metadata);
    grid.append(card);
  }

  grid.hidden = false;
  main.querySelector(".demo-empty").hidden = true;
})();
