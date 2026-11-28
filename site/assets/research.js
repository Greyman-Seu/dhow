const gallery = document.querySelector(".research-gallery");
const grid = gallery.querySelector(".demo-grid");
const filters = gallery.querySelector(".filters");
const count = gallery.querySelector(".demo-count");
const searchForm = gallery.querySelector(".demo-search");
const searchInput = searchForm.querySelector("input");
const scenarioSelect = searchForm.querySelector("select");
const activeTagButton = gallery.querySelector(".demo-active-tag");
const reset = gallery.querySelector(".demo-reset");
const empty = gallery.querySelector(".demo-empty");
const categoryButtons = [...filters.querySelectorAll("[data-filter]")];
const languageLinks = [...document.querySelectorAll(".language-nav a")];
const isEnglish = document.documentElement.lang === "en";
const copy = isEnglish ? {
  paper: "Paper",
  site: "Project",
  code: "Code",
  original: "Original video",
  play: "Play",
  removeTag: "Remove tag",
  test: "Test idea",
  error: "Playback unavailable. Try the original video.",
} : {
  paper: "论文",
  site: "项目",
  code: "代码",
  original: "原视频",
  play: "播放",
  removeTag: "取消标签",
  test: "可测要点",
  error: "暂时无法播放，请尝试打开原视频。",
};

const testScenarios = [
  "insertion", "assembly", "inHand", "fragile", "fabric", "deformable", "pouring",
  "articulated", "packaging", "sorting", "logistics", "tableware", "toolUse", "surface",
  "longHorizon", "generalization", "recovery", "fewShot", "mobile",
];

const demoModes = {
  autonomous: ["自主运行（来源标注）", "Autonomous per source"],
  evaluation: ["实机评测", "Real-robot evaluation"],
  demo: ["团队实机演示", "Team real-robot demo"],
};

const categoryKeywords = {
  gripper: ["夹爪任务", "平行夹爪", "gripper", "grippers", "parallel gripper"],
  dexterous: ["灵巧手任务", "多指手", "dexterous hands", "multifingered hand"],
  tactile: ["触觉任务", "触感", "tactile sensing", "touch sensing"],
  force: ["力觉任务", "力感知", "force sensing"],
  humanoid: ["人形机器人", "humanoids", "humanoid robot"],
};

const params = new URLSearchParams(location.search);
let category = categoryButtons.find(button => button.dataset.filter === params.get("category"))?.dataset.filter || "all";
let activeTag = Object.hasOwn(researchTags, params.get("tag")) ? params.get("tag") : "";
let urlUpdate;
searchInput.value = (params.get("q") || "").slice(0, searchInput.maxLength);

function searchTerms(text) {
  return (text.normalize("NFKC").toLowerCase().replace(/π/g, "pi").replace(/[‐‑‒–—−]/g, "-")
    .match(/[\p{Script=Han}]+|[a-z0-9]+(?:[.-][a-z0-9]+)*/gu) || [])
    .map(term => term.replace(/[.-]/g, ""));
}

function tagLabel(tag) {
  return researchTags[tag][isEnglish ? 1 : 0];
}

for (const tag of testScenarios) {
  scenarioSelect.add(new Option(tagLabel(tag), tag));
}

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
  const drive = demo.drive && `https://drive.google.com/file/d/${demo.drive}`;
  const mux = demo.mux && `https://player.mux.com/${demo.mux}`;
  const original = demo.video || mux || `${drive}/view`;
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
    poster.src = demo.poster || `https://drive.google.com/thumbnail?id=${demo.drive}&sz=w640`;
    launch.append(poster);
    launch.addEventListener("click", () => {
      embed = document.createElement("iframe");
      embed.title = title;
      embed.src = mux || `${drive}/preview`;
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

  const robot = demo.robot || project.robot;
  const mode = demoModes[demo.mode];
  const details = [robot, mode].filter(Boolean).map(values => values[isEnglish ? 1 : 0]);
  const tags = demo.tags || [];
  const tagRow = document.createElement("div");
  tagRow.className = "demo-tags";
  const tagButtons = tags.map(tag => {
    const button = document.createElement("button");
    button.type = "button";
    button.dataset.tag = tag;
    button.textContent = tagLabel(tag);
    return button;
  });
  tagRow.append(...tagButtons);

  const links = document.createElement("div");
  links.className = "demo-links";
  if (project.paper) links.append(demoLink(copy.paper, project.paper));
  links.append(demoLink(copy.site, demo.site || project.site));
  if (project.code) links.append(demoLink(copy.code, project.code));
  links.append(demoLink(copy.original, original));

  card.append(player, heading, attribution);
  if (details.length) {
    const hardware = document.createElement("p");
    hardware.className = "demo-hardware";
    hardware.textContent = details.join(" · ");
    card.append(hardware);
  }
  if (tags.length) card.append(tagRow);
  if (demo.test) {
    const test = document.createElement("p");
    test.className = "demo-test";
    const label = document.createElement("strong");
    label.textContent = copy.test;
    test.append(label, demo.test[isEnglish ? 1 : 0]);
    card.append(test);
  }
  card.append(links);

  const searchIndex = [
    demo.zh, demo.en, project.name, project.credit, project.paperTitle || "", project.paper || "",
    ...(project.aliases || []),
    ...(demo.keywords || []),
    ...(robot || []), ...(mode || []), ...(demo.test || []),
    ...demo.categories.flatMap(key => categoryKeywords[key] || []),
    ...tags.flatMap(key => researchTags[key]),
  ].flatMap(searchTerms);

  return {
    card,
    categories: demo.categories,
    tags,
    tagButtons,
    matches(terms) {
      return terms.every(term => {
        const shortIdentifier = /^[a-z0-9]{1,2}$/.test(term);
        return searchIndex.some(word => shortIdentifier ? word === term : word.includes(term));
      });
    },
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

function filterUrl(url) {
  const fields = { q: searchInput.value.trim(), category: category === "all" ? "" : category, tag: activeTag };
  for (const [key, value] of Object.entries(fields)) {
    if (value) url.searchParams.set(key, value);
    else url.searchParams.delete(key);
  }
  return url;
}

function filterDemos() {
  const terms = searchTerms(searchInput.value);
  for (const button of categoryButtons) {
    button.setAttribute("aria-pressed", String(button.dataset.filter === category));
  }
  activeTagButton.hidden = !activeTag;
  scenarioSelect.value = testScenarios.includes(activeTag) ? activeTag : "";
  if (activeTag) {
    activeTagButton.textContent = `${tagLabel(activeTag)} ×`;
    activeTagButton.setAttribute("aria-label", `${copy.removeTag} ${tagLabel(activeTag)}`);
  }
  reset.hidden = category === "all" && !activeTag && !searchInput.value;

  let visible = 0;
  for (const item of cards) {
    const matches = (category === "all" || item.categories.includes(category))
      && (!activeTag || item.tags.includes(activeTag))
      && item.matches(terms);
    if (!matches && !item.card.hidden) item.pause();
    item.card.hidden = !matches;
    for (const button of item.tagButtons) {
      button.setAttribute("aria-pressed", String(button.dataset.tag === activeTag));
    }
    if (matches) visible++;
  }
  count.textContent = isEnglish ? `${visible} ${visible === 1 ? "video" : "videos"}` : `${visible} 个视频`;
  empty.hidden = visible > 0;

  for (const link of languageLinks) link.href = filterUrl(new URL(link.href));
  clearTimeout(urlUpdate);
  if (location.protocol === "file:") return;
  urlUpdate = setTimeout(() => {
    const url = filterUrl(new URL(location.href));
    if (url.href !== location.href) history.replaceState(history.state, "", url);
  }, 200);
}

filters.addEventListener("click", (event) => {
  const selected = event.target.closest("button[data-filter]");
  if (!selected) return;
  category = selected.dataset.filter;
  filterDemos();
});

grid.addEventListener("click", (event) => {
  const selected = event.target.closest("button[data-tag]");
  if (!selected) return;
  activeTag = activeTag === selected.dataset.tag ? "" : selected.dataset.tag;
  filterDemos();
});

searchInput.addEventListener("input", event => {
  if (!event.isComposing) filterDemos();
});
searchInput.addEventListener("compositionend", filterDemos);
scenarioSelect.addEventListener("change", () => {
  activeTag = scenarioSelect.value;
  filterDemos();
});
searchForm.addEventListener("submit", event => {
  event.preventDefault();
  filterDemos();
});

activeTagButton.addEventListener("click", () => {
  activeTag = "";
  filterDemos();
  searchInput.focus();
});

reset.addEventListener("click", () => {
  category = "all";
  activeTag = "";
  searchInput.value = "";
  filterDemos();
  searchInput.focus();
});

filters.hidden = false;
searchForm.hidden = false;
filterDemos();
