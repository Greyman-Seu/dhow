(() => {
  const gallery = document.querySelector(".research-gallery");
  const sectionRoot = gallery.querySelector(".demo-sections");
  const heading = gallery.querySelector(".case-summary h1");
  const count = gallery.querySelector(".demo-count");
  const searchForm = gallery.querySelector(".case-search");
  const searchInput = searchForm.querySelector("input");
  const reset = gallery.querySelector(".demo-reset");
  const empty = gallery.querySelector(".demo-empty");
  const load = gallery.querySelector(".case-load");
  const dialog = gallery.querySelector(".demo-dialog");
  const dialogTitle = dialog.querySelector("h2");
  const dialogBody = dialog.querySelector(".demo-dialog-body");
  const languageLinks = [...document.querySelectorAll(".language-nav a")];
  const { element, link, pageSize } = caseGallery;
  const en = document.documentElement.lang === "en";
  const localize = labels => labels[en ? 1 : 0];
  const copy = en ? {
    paper: "Paper", site: "Project", code: "Code", original: "Original video",
    protocol: "Task protocol", source: "Task source", related: "Related work",
    details: "Details", relatedCount: total => `+${total} related`,
    count: total => `${total} ${total === 1 ? "scenario" : "scenarios"}`,
  } : {
    paper: "论文", site: "项目", code: "代码", original: "原视频",
    protocol: "任务规范", source: "任务来源", related: "同场景的其他工作",
    details: "详情", relatedCount: total => `另有 ${total} 项`,
    count: total => `${total} 个场景`,
  };

  const demoModes = {
    autonomous: ["自主运行（来源标注）", "Autonomous per source"],
    evaluation: ["实机评测", "Real-robot evaluation"],
    demo: ["团队实机演示", "Team real-robot demo"],
    dataset: ["数据集示范", "Dataset demonstration"],
    simulation: ["仿真评测", "Simulation evaluation"],
    protocol: ["任务规范", "Task protocol"],
  };

  const categories = {
    gripper: ["夹爪", "Gripper", "夹爪任务", "平行夹爪", "grippers", "parallel gripper"],
    dexterous: ["灵巧手", "Dexterous hand", "灵巧手任务", "多指手", "dexterous hands", "multifingered hand"],
    tactile: ["触觉", "Tactile sensing", "触觉任务", "触感", "touch sensing"],
    force: ["力觉", "Force sensing", "力觉任务", "力感知"],
    humanoid: ["人形", "Humanoid", "人形机器人", "humanoids", "humanoid robot"],
  };

  const params = new URLSearchParams(location.search);
  const options = { section: researchSections, category: categories, tag: researchTags };
  const facets = [...gallery.querySelectorAll("[data-facet]")];
  const active = {};
  for (const facet of facets) {
    const key = facet.dataset.facet;
    const value = params.get(key);
    active[key] = Object.hasOwn(options[key], value) ? value : "";
    caseGallery.chips(facet, Object.entries(options[key]).map(([name, labels]) => [name, localize(labels)]));
  }
  searchInput.value = (params.get("q") || "").slice(0, searchInput.maxLength);
  const baseTitle = heading.textContent;
  let limit = pageSize;
  let visible = [];
  let urlUpdate;

  function searchTerms(text) {
    return (text.normalize("NFKC").toLowerCase().replace(/π/g, "pi").replace(/[‐‑‒–—−]/g, "-")
      .match(/[\p{Script=Han}]+|[a-z0-9]+(?:[.-][a-z0-9]+)*/gu) || [])
      .map(term => term.replace(/[.-]/g, ""));
  }

  function createWork(demo) {
    const project = researchProjects[demo.project];
    const scene = researchScenes[demo.scene];
    const mode = demoModes[demo.mode];
    const robot = demo.robot || project.robot;
    const words = [
      demo.zh, demo.en, ...scene.title, ...(scene.description || []), ...researchSections[scene.section],
      project.name, project.credit, project.paperTitle || "", project.paper || "",
      ...(project.aliases || []), ...(demo.keywords || []), ...(robot || []), ...(mode || []),
      ...(demo.test || []), ...demo.categories.flatMap(key => categories[key]),
      ...demo.tags.flatMap(key => researchTags[key]),
    ].flatMap(searchTerms);
    const drive = demo.drive && `https://drive.google.com/file/d/${demo.drive}`;
    const mux = demo.mux && `https://player.mux.com/${demo.mux}`;
    const youtube = demo.youtube && `https://www.youtube.com/watch?v=${demo.youtube}`;
    const original = demo.video || mux || youtube || (drive && `${drive}/view`);
    const embed = mux || (youtube && `https://www.youtube-nocookie.com/embed/${demo.youtube}?autoplay=1`) || (drive && `${drive}/preview`);
    const evidence = original ? mode && localize(mode) : demo.mode === "protocol" ? copy.protocol : copy.source;
    return {
      demo, project, original, embed, evidence,
      matches(terms) {
        return (!active.category || demo.categories.includes(active.category))
          && (!active.tag || demo.tags.includes(active.tag))
          && terms.every(term => {
            const shortIdentifier = /^[a-z0-9]{1,2}$/.test(term);
            return words.some(word => shortIdentifier ? word === term : word.includes(term));
          });
      },
    };
  }

  function matchingWork(works, terms) {
    const matches = works.filter(work => work.matches(terms));
    return matches.find(work => work.demo.video && work.demo.mode === "evaluation")
      || matches.find(work => work.demo.video && !["dataset", "simulation"].includes(work.demo.mode))
      || matches.find(work => work.original && work.demo.mode === "evaluation")
      || matches.find(work => work.original && work.demo.mode !== "simulation")
      || matches.find(work => work.original) || matches[0];
  }

  function linkRow(works) {
    const { project } = works[0];
    const row = element("div", "", "demo-detail-work");
    row.append(element("h3", project.name));
    const links = element("div", "", "demo-links");
    const resources = new Map();
    if (project.paper) resources.set(project.paper, copy.paper);
    for (const work of works) resources.set(work.demo.site || project.site, copy.site);
    if (project.code) resources.set(project.code, copy.code);
    for (const work of works) if (work.original) resources.set(work.original, copy.original);
    const totals = new Map();
    for (const title of resources.values()) totals.set(title, (totals.get(title) || 0) + 1);
    const seen = new Map();
    for (const [url, title] of resources) {
      const number = (seen.get(title) || 0) + 1;
      seen.set(title, number);
      links.append(link(totals.get(title) > 1 ? `${title} ${number}` : title, url));
    }
    row.append(links);
    return row;
  }

  function showDetails(entry) {
    const { featured, scene, works } = entry;
    dialogTitle.textContent = localize(scene.title);
    const byProject = new Map();
    for (const work of [featured, ...works.filter(work => work !== featured)]) {
      const key = work.demo.project;
      if (!byProject.has(key)) byProject.set(key, []);
      byProject.get(key).push(work);
    }
    const [primary, ...related] = [...byProject.values()];
    dialogBody.replaceChildren(linkRow(primary));
    if (related.length) dialogBody.append(element("h3", copy.related), ...related.map(linkRow));
    dialog.showModal();
  }

  function prepareCard(entry, work) {
    const title = localize(entry.scene.title);
    if (!entry.card) {
      entry.card = element("article", "", "demo-card");
      const text = element("div");
      entry.caption = element("p", "", "demo-card-source");
      text.append(element("h2", title), entry.caption);
      const details = element("button", copy.details, "demo-details");
      details.type = "button";
      details.setAttribute("aria-label", `${title} · ${copy.details}`);
      details.setAttribute("aria-haspopup", "dialog");
      details.addEventListener("click", () => showDetails(entry));
      const metadata = element("div", "", "demo-card-meta");
      metadata.append(text, details);
      entry.card.append(metadata);
    }
    if (entry.featured === work) return entry.card;
    entry.featured = work;
    entry.media?.stop?.();
    entry.media?.area.remove();
    const { demo } = work;
    const poster = demo.poster || (demo.youtube && `https://i.ytimg.com/vi/${demo.youtube}/hqdefault.jpg`)
      || (demo.drive && `https://drive.google.com/thumbnail?id=${demo.drive}&sz=w640`);
    entry.media = work.original
      ? caseGallery.video({ title, original: work.original, file: demo.video, embed: work.embed, poster })
      : { area: caseGallery.source(work.evidence, demo.site || work.project.site) };
    entry.card.prepend(entry.media.area);
    const related = entry.projectCount - 1;
    const summary = [work.project.name, work.evidence, related ? copy.relatedCount(related) : ""]
      .filter(Boolean).join(" · ");
    entry.caption.textContent = summary;
    entry.caption.title = summary;
    return entry.card;
  }

  const byScene = new Map();
  for (const demo of researchDemos) {
    if (!byScene.has(demo.scene)) byScene.set(demo.scene, []);
    byScene.get(demo.scene).push(createWork(demo));
  }
  const openingScenes = ["keyLock", "fabricFold", "sealBag", "vase", "sdCard", "airFryer", "wineGlass", "fridge", "tableware"];
  const entries = [...new Set([...openingScenes, ...Object.keys(researchScenes)])]
    .map(key => {
      const works = byScene.get(key);
      return { scene: researchScenes[key], works, projectCount: new Set(works.map(work => work.demo.project)).size };
    });

  function filterUrl(url) {
    const fields = { q: searchInput.value.trim(), ...active };
    for (const [key, value] of Object.entries(fields)) {
      if (value) url.searchParams.set(key, value);
      else url.searchParams.delete(key);
    }
    return url;
  }

  function render() {
    const terms = searchTerms(searchInput.value);
    const matches = [];
    for (const entry of entries) {
      if (active.section && active.section !== entry.scene.section) continue;
      const work = matchingWork(entry.works, terms);
      if (work) matches.push({ entry, work });
    }
    matches.sort((a, b) => Number(!a.work.original) - Number(!b.work.original));
    const next = matches.slice(0, limit);
    const displayed = new Set(next.map(({ entry }) => entry));
    for (const entry of visible) {
      if (!displayed.has(entry)) entry.media?.stop?.();
    }
    visible = [...displayed];
    caseGallery.mount(sectionRoot, next.map(({ entry, work }) => prepareCard(entry, work)));
    heading.textContent = active.section ? localize(researchSections[active.section]) : baseTitle;
    count.textContent = copy.count(matches.length);
    load.hidden = matches.length <= limit;
    empty.hidden = matches.length > 0;
    reset.hidden = !searchInput.value.trim() && !Object.values(active).some(Boolean);
    toggle.classList.toggle("has-active-filters", Boolean(active.category || active.tag));
    for (const facet of facets) caseGallery.selectChip(facet, active[facet.dataset.facet]);
    for (const link of languageLinks) link.href = filterUrl(new URL(link.href));
    clearTimeout(urlUpdate);
    if (location.protocol === "file:") return;
    urlUpdate = setTimeout(() => {
      const url = filterUrl(new URL(location.href));
      if (url.href !== location.href) history.replaceState(history.state, "", url);
    }, 120);
  }

  function filter() {
    limit = pageSize;
    render();
  }

  const toggle = caseGallery.initFilters(gallery, (facet, value) => {
    active[facet] = value;
    filter();
  });
  caseGallery.setupSearch(searchForm, filter);
  reset.addEventListener("click", () => {
    for (const key of Object.keys(active)) active[key] = "";
    searchInput.value = "";
    filter();
    searchInput.focus();
  });
  load.addEventListener("click", () => {
    limit += pageSize;
    render();
  });
  render();
})();
