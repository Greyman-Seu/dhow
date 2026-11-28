const gallery = document.querySelector(".research-gallery");
const sectionRoot = gallery.querySelector(".demo-sections");
const filters = gallery.querySelector(".filters");
const count = gallery.querySelector(".demo-count");
const searchForm = gallery.querySelector(".demo-search");
const searchInput = searchForm.querySelector("input");
const scenarioSelect = searchForm.querySelector("select");
const activeTagButton = gallery.querySelector(".demo-active-tag");
const reset = gallery.querySelector(".demo-reset");
const empty = gallery.querySelector(".demo-empty");
const dialog = document.querySelector(".demo-dialog");
const dialogTitle = dialog.querySelector("h2");
const dialogBody = dialog.querySelector(".demo-dialog-body");
const categoryButtons = [...filters.querySelectorAll("[data-filter]")];
const languageLinks = [...document.querySelectorAll(".language-nav a")];
const isEnglish = document.documentElement.lang === "en";
const localize = labels => labels[isEnglish ? 1 : 0];
const copy = isEnglish ? {
  paper: "Paper",
  site: "Project",
  code: "Code",
  original: "Original video",
  protocol: "Task protocol",
  sections: "Scenario groups",
  conditions: "Test conditions",
  play: "Play",
  removeTag: "Remove tag",
  test: "Test idea",
  details: "Details",
  representative: "Featured demonstration",
  reference: "Featured source",
  related: "Other work on this scenario",
  relatedCount: total => `+${total} related`,
  error: "Playback unavailable. Open the original video.",
} : {
  paper: "论文",
  site: "项目",
  code: "代码",
  original: "原视频",
  protocol: "任务规范",
  sections: "场景大类",
  conditions: "测试条件",
  play: "播放",
  removeTag: "取消标签",
  test: "可测要点",
  details: "详情",
  representative: "代表视频",
  reference: "任务来源",
  related: "同场景的其他工作",
  relatedCount: total => `另有 ${total} 项`,
  error: "暂时无法播放，请打开原视频。",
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
  dataset: ["数据集示范", "Dataset demonstration"],
  simulation: ["仿真评测", "Simulation evaluation"],
  protocol: ["任务规范", "Task protocol"],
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
let activeSection = Object.hasOwn(researchSections, params.get("section")) ? params.get("section") : "";
let urlUpdate;
searchInput.value = (params.get("q") || "").slice(0, searchInput.maxLength);

function searchTerms(text) {
  return (text.normalize("NFKC").toLowerCase().replace(/π/g, "pi").replace(/[‐‑‒–—−]/g, "-")
    .match(/[\p{Script=Han}]+|[a-z0-9]+(?:[.-][a-z0-9]+)*/gu) || [])
    .map(term => term.replace(/[.-]/g, ""));
}

const tagLabel = tag => localize(researchTags[tag]);

const regionOptions = document.createElement("optgroup");
regionOptions.label = copy.sections;
for (const [key, labels] of Object.entries(researchSections)) {
  regionOptions.append(new Option(localize(labels), `section:${key}`));
}
const conditionOptions = document.createElement("optgroup");
conditionOptions.label = copy.conditions;
for (const tag of testScenarios) conditionOptions.append(new Option(tagLabel(tag), tag));
scenarioSelect.append(regionOptions, conditionOptions);

const mediaObserver = new IntersectionObserver((entries, observer) => {
  for (const { target, isIntersecting } of entries) {
    if (!isIntersecting) continue;
    target.src = target.dataset.src;
    observer.unobserve(target);
  }
}, { rootMargin: "260px 0px" });

function textElement(tag, text, className) {
  const element = document.createElement(tag);
  element.textContent = text;
  if (className) element.className = className;
  return element;
}

function demoLink(label, href) {
  const link = textElement("a", label);
  link.href = href;
  link.target = "_blank";
  link.rel = "noopener";
  return link;
}

function createWork(demo) {
  const project = researchProjects[demo.project];
  const robot = demo.robot || project.robot;
  const mode = demoModes[demo.mode];
  const scene = researchScenes[demo.scene];
  const words = [
    demo.zh, demo.en, ...scene.title, ...(scene.description || []), ...researchSections[scene.section],
    project.name, project.credit, project.paperTitle || "", project.paper || "",
    ...(project.aliases || []), ...(demo.keywords || []),
    ...(robot || []), ...(mode || []), ...(demo.test || []),
    ...demo.categories.flatMap(key => categoryKeywords[key]),
    ...demo.tags.flatMap(key => researchTags[key]),
  ].flatMap(searchTerms);

  const drive = demo.drive && `https://drive.google.com/file/d/${demo.drive}`;
  const mux = demo.mux && `https://player.mux.com/${demo.mux}`;
  const youtube = demo.youtube && `https://www.youtube.com/watch?v=${demo.youtube}`;
  const original = demo.video || mux || youtube || (drive && `${drive}/view`);
  return {
    demo,
    project,
    title: isEnglish ? demo.en : demo.zh,
    attribution: `${project.name} · ${project.credit}`,
    hardware: [robot, mode].filter(Boolean).map(localize).join(" · "),
    original,
    evidence: !original ? (demo.mode === "protocol" ? copy.protocol : copy.reference)
      : (["dataset", "simulation"].includes(demo.mode) ? localize(mode) : ""),
    embed: mux || (youtube && `https://www.youtube-nocookie.com/embed/${demo.youtube}?autoplay=1`)
      || (drive && `${drive}/preview`),
    matches(terms) {
      return (category === "all" || demo.categories.includes(category))
        && (!activeTag || demo.tags.includes(activeTag))
        && terms.every(term => {
          const shortIdentifier = /^[a-z0-9]{1,2}$/.test(term);
          return words.some(word => shortIdentifier ? word === term : word.includes(term));
        });
    },
  };
}

function createPlayer(work) {
  const { demo, title, original } = work;
  const player = document.createElement("div");
  player.className = "demo-player";

  if (!original) {
    player.classList.add("demo-protocol");
    player.append(demoLink(work.evidence, demo.site || work.project.site));
    return { player, remove: () => player.remove() };
  }

  if (demo.video) {
    const video = document.createElement("video");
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
    return {
      player,
      stop: () => video.pause(),
      remove() {
        video.pause();
        mediaObserver.unobserve(video);
        player.remove();
      },
    };
  }

  const launch = document.createElement("button");
  launch.className = "demo-launch";
  launch.type = "button";
  launch.setAttribute("aria-label", `${copy.play} ${title}`);
  const poster = document.createElement("img");
  poster.alt = "";
  poster.loading = "lazy";
  poster.src = demo.poster || (demo.youtube
    ? `https://i.ytimg.com/vi/${demo.youtube}/hqdefault.jpg`
    : `https://drive.google.com/thumbnail?id=${demo.drive}&sz=w640`);
  launch.append(poster);
  player.append(launch);

  let iframe;
  launch.addEventListener("click", () => {
    iframe = document.createElement("iframe");
    iframe.title = title;
    iframe.src = work.embed;
    iframe.allow = "autoplay; fullscreen; picture-in-picture";
    iframe.allowFullscreen = true;
    launch.hidden = true;
    player.append(iframe);
    iframe.focus();
  });

  return {
    player,
    stop() {
      iframe?.remove();
      iframe = null;
      launch.hidden = false;
    },
    remove: () => player.remove(),
  };
}

function detailWork(work, representative, description) {
  const item = document.createElement("div");
  item.className = "demo-detail-work";
  item.append(textElement("h4", work.title), textElement("p", work.attribution, "demo-credit"));
  if (work.hardware) item.append(textElement("p", work.hardware, "demo-hardware"));
  const testText = work.demo.test && localize(work.demo.test);
  if (testText && testText !== description) {
    const test = textElement("p", "", "demo-test");
    test.append(textElement("strong", copy.test), testText);
    item.append(test);
  }

  if (representative) {
    const tags = document.createElement("div");
    tags.className = "demo-tags";
    for (const tag of work.demo.tags) {
      const button = textElement("button", tagLabel(tag));
      button.type = "button";
      button.dataset.tag = tag;
      button.setAttribute("aria-pressed", String(tag === activeTag));
      tags.append(button);
    }
    item.append(tags);
  }

  const links = document.createElement("div");
  links.className = "demo-links";
  if (work.project.paper) links.append(demoLink(copy.paper, work.project.paper));
  links.append(demoLink(copy.site, work.demo.site || work.project.site));
  if (work.project.code) links.append(demoLink(copy.code, work.project.code));
  if (representative && work.original) links.append(demoLink(copy.original, work.original));
  item.append(links);
  return item;
}

function openDetails(scene, featured, works) {
  dialogTitle.textContent = localize(scene.title);
  dialogBody.replaceChildren();
  const description = scene.description && localize(scene.description);
  if (description) {
    dialogBody.append(textElement("p", description, "demo-scene-description"));
  }
  dialogBody.append(
    textElement("h3", featured.original ? copy.representative : copy.reference),
    detailWork(featured, true, description),
  );
  if (works.length > 1) {
    const related = document.createElement("div");
    related.className = "demo-related";
    related.append(textElement("h3", copy.related));
    for (const work of works) {
      if (work !== featured) related.append(detailWork(work, false, description));
    }
    dialogBody.append(related);
  }
  dialog.showModal();
}

function sceneCard(scene, works) {
  const title = localize(scene.title);
  const card = document.createElement("article");
  card.className = "demo-card";
  const heading = textElement("h3", title);
  const meta = document.createElement("div");
  meta.className = "demo-card-meta";
  const source = textElement("p", "", "demo-card-source");
  const details = textElement("button", copy.details, "demo-details");
  details.type = "button";
  details.setAttribute("aria-label", `${title} · ${copy.details}`);
  meta.append(source, details);
  card.append(heading, meta);

  let featured;
  let media;
  details.addEventListener("click", () => openDetails(scene, featured, works));

  return {
    card,
    update(terms, excluded) {
      const matching = excluded ? [] : works.filter(work => work.matches(terms));
      const match = matching.find(work => work.demo.video && work.demo.mode === "evaluation")
        || matching.find(work => work.demo.video && !["dataset", "simulation"].includes(work.demo.mode))
        || matching.find(work => work.original && work.demo.mode === "evaluation")
        || matching.find(work => work.original && work.demo.mode !== "simulation")
        || matching.find(work => work.original) || matching[0];
      if (!match) {
        if (!card.hidden) media?.stop?.();
        card.hidden = true;
        return false;
      }

      if (match !== featured) {
        media?.remove();
        featured = match;
        media = createPlayer(featured);
        card.prepend(media.player);
        source.textContent = [featured.project.name, featured.evidence, works.length > 1 ? copy.relatedCount(works.length - 1) : ""]
          .filter(Boolean).join(" · ");
      }
      card.hidden = false;
      return true;
    },
  };
}

const worksByScene = new Map();
for (const demo of researchDemos) {
  if (!worksByScene.has(demo.scene)) worksByScene.set(demo.scene, []);
  worksByScene.get(demo.scene).push(createWork(demo));
}

const sections = Object.entries(researchSections).map(([key, label]) => {
  const section = document.createElement("section");
  section.className = "demo-section";
  section.append(textElement("h2", localize(label)));
  const grid = document.createElement("div");
  grid.className = "demo-grid";
  const cards = Object.entries(researchScenes)
    .filter(([, scene]) => scene.section === key)
    .map(([sceneKey, scene]) => sceneCard(scene, worksByScene.get(sceneKey)));
  grid.append(...cards.map(({ card }) => card));
  section.append(grid);
  sectionRoot.append(section);
  return { key, section, cards };
});

function filterUrl(url) {
  const fields = { q: searchInput.value.trim(), category: category === "all" ? "" : category, tag: activeTag, section: activeSection };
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
  scenarioSelect.value = activeSection ? `section:${activeSection}` : (testScenarios.includes(activeTag) ? activeTag : "");
  if (activeTag) {
    activeTagButton.textContent = `${tagLabel(activeTag)} ×`;
    activeTagButton.setAttribute("aria-label", `${copy.removeTag} ${tagLabel(activeTag)}`);
  }
  reset.hidden = category === "all" && !activeTag && !activeSection && !searchInput.value;

  let visible = 0;
  for (const { key, section, cards } of sections) {
    const excluded = activeSection && activeSection !== key;
    const sectionCount = cards.filter(card => card.update(terms, excluded)).length;
    section.hidden = sectionCount === 0;
    visible += sectionCount;
  }
  count.textContent = isEnglish ? `${visible} ${visible === 1 ? "scenario" : "scenarios"}` : `${visible} 个场景`;
  empty.hidden = visible > 0;

  for (const link of languageLinks) link.href = filterUrl(new URL(link.href));
  clearTimeout(urlUpdate);
  if (location.protocol === "file:") return;
  urlUpdate = setTimeout(() => {
    const url = filterUrl(new URL(location.href));
    if (url.href !== location.href) history.replaceState(history.state, "", url);
  }, 200);
}

filters.addEventListener("click", event => {
  const selected = event.target.closest("button[data-filter]");
  if (!selected) return;
  category = selected.dataset.filter;
  filterDemos();
});

dialogBody.addEventListener("click", event => {
  const selected = event.target.closest("button[data-tag]");
  if (!selected) return;
  activeTag = activeTag === selected.dataset.tag ? "" : selected.dataset.tag;
  dialog.close();
  filterDemos();
  searchInput.focus();
});

searchInput.addEventListener("input", event => {
  if (!event.isComposing) filterDemos();
});
searchInput.addEventListener("compositionend", filterDemos);
scenarioSelect.addEventListener("change", () => {
  const value = scenarioSelect.value;
  activeSection = value.startsWith("section:") ? value.slice("section:".length) : "";
  activeTag = activeSection ? "" : value;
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
  activeSection = "";
  searchInput.value = "";
  filterDemos();
  searchInput.focus();
});

filters.hidden = false;
searchForm.hidden = false;
filterDemos();
