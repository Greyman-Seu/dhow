const gallery = document.querySelector(".research-gallery");
const grid = gallery.querySelector(".demo-grid");
const filters = gallery.querySelector(".filters");
const count = gallery.querySelector(".demo-count");
const isEnglish = document.documentElement.lang === "en";
const copy = isEnglish ? {
  paper: "Paper",
  site: "Project",
  code: "Code",
  original: "Original video",
  play: "Play",
  error: "Playback unavailable. Try the original video.",
} : {
  paper: "论文",
  site: "项目",
  code: "代码",
  original: "原视频",
  play: "播放",
  error: "暂时无法播放，请尝试打开原视频。",
};

const mediaObserver = new IntersectionObserver((entries, observer) => {
  for (const { target, isIntersecting } of entries) {
    if (!isIntersecting) continue;
    target.src = target.dataset.src;
    observer.unobserve(target);
  }
}, { rootMargin: "260px 0px" });

function demoLink(label, href) {
  const link = document.createElement("a");
  link.textContent = label;
  link.href = href;
  link.target = "_blank";
  link.rel = "noopener";
  return link;
}

function demoCard(demo) {
  const project = researchProjects[demo.project];
  const title = isEnglish ? demo.en : demo.zh;
  const original = demo.video || `https://drive.google.com/file/d/${demo.drive}/view`;
  const card = document.createElement("article");
  card.className = "demo-card";

  const player = document.createElement("div");
  player.className = "demo-player";
  let video;
  let embed;
  let launch;

  if (demo.video) {
    video = document.createElement("video");
    video.controls = true;
    video.playsInline = true;
    video.preload = demo.poster ? "none" : "metadata";
    video.dataset.src = demo.video;
    video.setAttribute("aria-label", title);
    if (demo.poster) video.poster = demo.poster;
    video.addEventListener("error", () => {
      const message = demoLink(copy.error, original);
      message.className = "demo-error";
      video.replaceWith(message);
    }, { once: true });
    player.append(video);
    mediaObserver.observe(video);
  } else {
    launch = document.createElement("button");
    launch.className = "demo-launch";
    launch.type = "button";
    launch.setAttribute("aria-label", `${copy.play} ${title}`);

    const poster = document.createElement("img");
    poster.alt = "";
    poster.loading = "lazy";
    poster.src = `https://drive.google.com/thumbnail?id=${demo.drive}&sz=w640`;
    launch.append(poster);
    launch.addEventListener("click", () => {
      embed = document.createElement("iframe");
      embed.title = title;
      embed.src = `https://drive.google.com/file/d/${demo.drive}/preview`;
      embed.allow = "autoplay; fullscreen";
      embed.allowFullscreen = true;
      launch.hidden = true;
      player.append(embed);
      embed.focus();
    });
    player.append(launch);
  }

  const heading = document.createElement("h2");
  heading.textContent = title;

  const attribution = document.createElement("p");
  attribution.className = "demo-credit";
  attribution.textContent = `${project.name} · ${project.credit}`;

  const links = document.createElement("div");
  links.className = "demo-links";
  links.append(demoLink(copy.paper, project.paper), demoLink(copy.site, project.site));
  if (project.code) links.append(demoLink(copy.code, project.code));
  links.append(demoLink(copy.original, original));

  card.append(player, heading, attribution, links);

  return {
    card,
    categories: demo.categories,
    pause() {
      video?.pause();
      if (embed) {
        embed.remove();
        embed = null;
        launch.hidden = false;
      }
    },
  };
}

const cards = researchDemos.map(demoCard);
grid.append(...cards.map(({ card }) => card));

function filterDemos(category) {
  let visible = 0;
  for (const item of cards) {
    const matches = category === "all" || item.categories.includes(category);
    if (!matches && !item.card.hidden) item.pause();
    item.card.hidden = !matches;
    if (matches) visible++;
  }
  count.textContent = isEnglish ? `${visible} ${visible === 1 ? "video" : "videos"}` : `${visible} 个视频`;
}

filters.addEventListener("click", (event) => {
  const selected = event.target.closest("button[data-filter]");
  if (!selected) return;
  for (const button of filters.querySelectorAll("button")) {
    button.setAttribute("aria-pressed", String(button === selected));
  }
  filterDemos(selected.dataset.filter);
});

filters.hidden = false;
filterDemos("all");
