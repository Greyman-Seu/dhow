(() => {
  const english = document.documentElement.lang === "en";
  const local = (zh, en) => english ? en : zh;
  const field = (item, name) => local(item[name], item[name + "En"]) || item[name] || "";
  const industries = {
    manufacturing: ["制造与装配", "Manufacturing & assembly"],
    warehouse: ["仓储与物流", "Warehousing & logistics"],
    retail: ["零售门店", "Retail"],
    hospitality: ["餐饮与酒店", "Food service & hospitality"],
    health: ["医疗与养老", "Healthcare & elder care"],
    inspection: ["巡检与运维", "Inspection & maintenance"],
    agriculture: ["农业", "Agriculture"],
    services: ["公共与商业服务", "Public & commercial services"],
    home: ["家庭使用", "Home use"],
    events: ["公开赛事", "Live events"],
  };
  const stages = {
    operating: ["有运营记录", "Documented operation"],
    pilot: ["现场试点", "On-site pilot"],
    completed: ["已完成现场验证", "Completed on-site validation"],
    consumer: ["用户实拍", "Owner footage"],
    event: ["公开活动", "Public event"],
  };
  const gallery = document.querySelector(".application-gallery");
  const views = gallery.querySelector(".application-view");
  const filters = gallery.querySelector(".application-filters");
  const search = filters.querySelector("input");
  const scope = filters.querySelector(".application-scope");
  const stage = filters.querySelector(".application-stage");
  const groups = gallery.querySelector(".application-groups");
  const count = gallery.querySelector(".demo-count");
  const empty = gallery.querySelector(".demo-empty");
  const reset = gallery.querySelector(".demo-reset");
  const dialog = document.querySelector(".demo-dialog");
  const dialogTitle = dialog.querySelector("h2");
  const dialogBody = dialog.querySelector(".demo-dialog-body");
  const languageLinks = document.querySelectorAll(".language-nav a");
  const params = new URLSearchParams(location.search);
  const previewObserver = new IntersectionObserver((entries, observer) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      const preview = entry.target;
      preview.src = preview.dataset.src;
      observer.unobserve(preview);
    }
  });

  function create(tag, className, label) {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (label) element.textContent = label;
    return element;
  }

  function externalLink(url, label, className) {
    const link = create("a", className, label);
    link.href = url;
    link.target = "_blank";
    link.rel = "noopener";
    return link;
  }

  function poster(url) {
    const image = create("img");
    image.src = url;
    image.alt = "";
    image.loading = "lazy";
    image.decoding = "async";
    image.addEventListener("error", () => image.remove(), { once: true });
    return image;
  }

  const companies = new Map();
  const records = applicationCases.map(item => {
    companies.set(item.companyId, local(item.company, item.companyEn));
    const videoUrl = item.video || (item.youtube && `https://www.youtube.com/watch?v=${item.youtube}`);
    const posterUrl = item.poster || (item.youtube && `https://i.ytimg.com/vi/${item.youtube}/mqdefault.jpg`);
    const searchText = [
      item.title, item.titleEn, item.company, item.companyEn, item.customer, item.customerEn,
      item.location, item.locationEn, item.description, item.descriptionEn, item.date,
      item.context, item.contextEn, item.aliases, item.links.flatMap(([, zh, en]) => [zh, en]),
      industries[item.sector], stages[item.stage],
    ].flat().filter(Boolean).join(" ").normalize("NFKC").toLowerCase();
    return { ...item, videoUrl, posterUrl, searchText };
  });

  const companyChoices = [...companies].sort((a, b) => a[1].localeCompare(b[1], english ? "en" : "zh-CN"));
  let view = params.get("view") === "company" || companies.has(params.get("company")) ? "company" : "industry";

  function fillChoices(select, options, firstLabel) {
    select.replaceChildren(new Option(firstLabel, ""), ...options.map(([value, label]) => new Option(label, value)));
  }

  function setScopeOptions() {
    const industryChoices = Object.entries(industries).map(([key, label]) => [key, local(...label)]);
    const byCompany = view === "company";
    fillChoices(scope, byCompany ? companyChoices : industryChoices,
      byCompany ? local("所有公司", "All companies") : local("所有行业", "All industries"));
    scope.setAttribute("aria-label", byCompany ? local("筛选公司", "Filter companies") : local("筛选行业", "Filter industries"));
  }

  function play(event, launch, record) {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();

    const label = launch.getAttribute("aria-label");
    const player = create(record.video ? "video" : "iframe");
    player.tabIndex = 0;
    if (record.video) {
      player.controls = true;
      player.playsInline = true;
      if (record.posterUrl) player.poster = record.posterUrl;
      player.setAttribute("aria-label", label);
      player.addEventListener("error", () => {
        const fallback = externalLink(record.videoUrl, local("打开原视频", "Open original video"), "application-video-error");
        player.replaceWith(fallback);
        fallback.focus();
      }, { once: true });
      player.src = record.video;
    } else {
      player.title = label;
      player.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen";
      player.allowFullscreen = true;
      player.referrerPolicy = "strict-origin-when-cross-origin";
      player.src = `https://www.youtube-nocookie.com/embed/${record.youtube}?autoplay=1`;
    }
    launch.replaceWith(player);
    player.focus();
    if (record.video) player.play().catch(() => {});
  }

  function displayDate(date) {
    if (!date || date.length === 4) return date;
    const parts = date.split("-").map(Number);
    const [year, month, day = 1] = parts;
    const options = { year: "numeric", month: "long", timeZone: "UTC" };
    if (parts.length === 3) options.day = "numeric";
    return new Intl.DateTimeFormat(document.documentElement.lang, options).format(Date.UTC(year, month - 1, day));
  }

  function showDetails(record) {
    dialogTitle.textContent = field(record, "title");
    const meta = create("div", "application-dialog-meta");
    const status = [local(...stages[record.stage]), displayDate(record.date)].filter(Boolean).join(" · ");
    for (const line of [field(record, "company"), field(record, "customer"), field(record, "location"), status]) {
      if (line) meta.append(create("p", "demo-hardware", line));
    }
    const context = field(record, "context");
    if (Array.isArray(context)) {
      for (const line of context) meta.append(create("p", "demo-hardware", line));
    }
    const description = create("p", "demo-scene-description", field(record, "description"));
    const links = create("div", "demo-links");
    for (const [url, zh, en] of record.links) links.append(externalLink(url, local(zh, en)));
    const original = record.videoUrl || record.videoPage;
    if (original && !record.links.some(([url]) => url === original)) {
      links.append(externalLink(original, local("原视频", "Original video")));
    }
    dialogBody.replaceChildren(description, meta, links);
    dialog.showModal();
  }

  function createCard(record) {
    const title = field(record, "title");
    const card = create("article", "demo-card deployment-card");
    card.id = `case-${record.id}`;
    const media = create("div", "demo-player");
    if (record.videoUrl) {
      const launch = externalLink(record.videoUrl, "", "demo-launch");
      launch.setAttribute("aria-label", local(`播放 ${title}`, `Play ${title}`));
      if (record.posterUrl) {
        launch.append(poster(record.posterUrl));
      } else if (record.video) {
        const preview = create("video", "application-preview");
        preview.preload = "metadata";
        preview.muted = true;
        preview.playsInline = true;
        preview.setAttribute("aria-hidden", "true");
        preview.dataset.src = `${record.video}#t=0.1`;
        launch.append(preview);
        previewObserver.observe(preview);
      }
      launch.addEventListener("click", event => play(event, launch, record));
      media.append(launch);
    } else {
      media.classList.add("demo-protocol", "application-source");
      if (record.posterUrl) media.append(poster(record.posterUrl));
      if (record.videoPage) {
        media.append(externalLink(record.videoPage, local("原站看视频", "Watch on source site")));
      } else {
        media.append(externalLink(record.links[0][0], local("查看现场来源", "View case source")));
      }
    }

    const metadata = create("div", "demo-card-meta");
    const caption = view === "company" ? field(record, "customer") || field(record, "location") : field(record, "company");
    const status = create("span", "application-stage-label", local(...stages[record.stage]));
    status.dataset.stage = record.stage;
    const summary = create("p", "demo-card-source", caption);
    summary.append(status);
    const detail = create("button", "demo-details", local("详情", "Details"));
    detail.type = "button";
    detail.setAttribute("aria-label", local(`${title} · 详情`, `${title} · Details`));
    detail.setAttribute("aria-haspopup", "dialog");
    detail.addEventListener("click", () => showDetails(record));
    metadata.append(summary, detail);
    card.append(media, create("h3", "", title), metadata);
    return card;
  }

  function createGroup(label, items) {
    const section = create("section", "demo-section");
    if (view === "company" && items.length < 3) section.classList.add(items.length === 1 ? "company-single" : "company-pair");
    const grid = create("div", "demo-grid");
    grid.append(...items.map(createCard));
    section.append(create("h2", "", label), grid);
    return section;
  }

  function syncUrl() {
    for (const key of ["view", "company", "industry", "stage", "q"]) params.delete(key);
    if (view === "company") params.set("view", view);
    if (scope.value) params.set(view, scope.value);
    if (stage.value) params.set("stage", stage.value);
    if (search.value.trim()) params.set("q", search.value.trim());

    const query = params.toString();
    const url = new URL(location.href);
    url.search = query;
    if (url.href !== location.href) {
      try {
        history.replaceState(null, "", url);
      } catch {
        // A local file can still be browsed if its browser blocks URL updates.
      }
    }
    for (const link of languageLinks) {
      const translated = new URL(link.href);
      translated.search = query;
      link.href = translated;
    }
  }

  function render() {
    const terms = search.value.trim().normalize("NFKC").toLowerCase().split(/\s+/u).filter(Boolean);
    const byCompany = view === "company";
    const groupingKey = byCompany ? "companyId" : "sector";
    const filtered = records.filter(record =>
      (!scope.value || record[groupingKey] === scope.value)
      && (!stage.value || record.stage === stage.value)
      && terms.every(term => record.searchText.includes(term))
    );

    const grouped = new Map();
    for (const item of filtered) {
      const key = item[groupingKey];
      if (!grouped.has(key)) grouped.set(key, []);
      grouped.get(key).push(item);
    }
    const ordered = byCompany ? companyChoices.map(([key]) => key) : Object.keys(industries);
    if (byCompany) ordered.sort((a, b) => (grouped.get(b)?.length || 0) - (grouped.get(a)?.length || 0));

    groups.dataset.view = view;
    previewObserver.disconnect();
    groups.replaceChildren(...ordered.filter(key => grouped.has(key)).map(key => {
      const label = byCompany ? companies.get(key) : local(...industries[key]);
      return createGroup(label, grouped.get(key));
    }));

    const companyCount = new Set(filtered.map(item => item.companyId)).size;
    count.textContent = local(
      `${filtered.length} 个案例 · ${companyCount} 家公司与机构`,
      `${filtered.length} ${filtered.length === 1 ? "case" : "cases"} · ${companyCount} ${companyCount === 1 ? "organization" : "organizations"}`,
    );
    reset.hidden = !scope.value && !stage.value && !search.value.trim();
    empty.hidden = filtered.length > 0;
    for (const button of views.querySelectorAll("button")) button.setAttribute("aria-pressed", String(button.dataset.view === view));
    syncUrl();
  }

  fillChoices(stage, Object.entries(stages).map(([key, label]) => [key, local(...label)]), local("所有部署状态", "All deployment statuses"));
  setScopeOptions();
  scope.value = params.get(view) || "";
  stage.value = params.get("stage") || "";
  if (scope.selectedIndex < 0) scope.selectedIndex = 0;
  if (stage.selectedIndex < 0) stage.selectedIndex = 0;
  search.value = (params.get("q") || "").slice(0, 120);
  views.hidden = false;
  filters.hidden = false;

  views.addEventListener("click", event => {
    const button = event.target.closest("button[data-view]");
    if (!button || view === button.dataset.view) return;
    view = button.dataset.view;
    setScopeOptions();
    render();
  });
  filters.addEventListener("submit", event => event.preventDefault());
  search.addEventListener("input", render);
  scope.addEventListener("change", render);
  stage.addEventListener("change", render);
  reset.addEventListener("click", () => {
    filters.reset();
    scope.value = "";
    stage.value = "";
    search.value = "";
    render();
    search.focus();
  });
  render();
})();
