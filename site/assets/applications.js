(() => {
  const en = document.documentElement.lang === "en";
  const local = (zh, english) => en ? english : zh;
  const field = (item, name) => local(item[name], item[name + "En"]) || item[name] || "";
  const { element, link, pageSize } = caseGallery;
  const industries = {
    manufacturing: ["制造装配", "Manufacturing"],
    warehouse: ["仓储物流", "Warehousing"],
    retail: ["零售", "Retail"],
    hospitality: ["餐饮酒店", "Food & hospitality"],
    health: ["医疗养老", "Healthcare"],
    inspection: ["巡检运维", "Inspection"],
    home: ["家庭", "Home use"],
    agriculture: ["农业", "Agriculture"],
    services: ["公共与商业服务", "Public & commercial services"],
    events: ["公开活动", "Live events"],
  };
  const stages = {
    operating: ["有运营记录", "Documented operation"],
    pilot: ["现场试点", "On-site pilot"],
    completed: ["已完成现场验证", "Completed on-site validation"],
    consumer: ["用户实拍", "Owner footage"],
    event: ["公开活动", "Public event"],
  };
  const gallery = document.querySelector(".application-gallery");
  const views = gallery.querySelector(".case-view");
  const form = gallery.querySelector(".case-search");
  const search = form.querySelector("input");
  const scope = gallery.querySelector("#case-company");
  const groups = gallery.querySelector(".application-groups");
  const heading = gallery.querySelector(".case-summary h1");
  const count = gallery.querySelector(".demo-count");
  const empty = gallery.querySelector(".demo-empty");
  const reset = gallery.querySelector(".demo-reset");
  const load = gallery.querySelector(".case-load");
  const dialog = gallery.querySelector(".demo-dialog");
  const dialogTitle = dialog.querySelector("h2");
  const dialogBody = dialog.querySelector(".demo-dialog-body");
  const languageLinks = document.querySelectorAll(".language-nav a");
  const params = new URLSearchParams(location.search);
  const baseTitle = heading.textContent;
  const facets = { industry: industries, stage: stages };
  const active = { industry: "", stage: "" };
  for (const [key, entries] of Object.entries(facets)) {
    const value = params.get(key);
    if (Object.hasOwn(entries, value)) active[key] = value;
    caseGallery.chips(gallery.querySelector(`[data-facet="${key}"]`),
      Object.entries(entries).map(([id, labels]) => [id, local(...labels)]));
  }

  const companies = new Map();
  const records = applicationCases.map(item => {
    companies.set(item.companyId, local(item.company, item.companyEn));
    const videoUrl = item.video || (item.youtube && `https://www.youtube.com/watch?v=${item.youtube}`);
    const poster = item.poster || (item.youtube && `https://i.ytimg.com/vi/${item.youtube}/hqdefault.jpg`);
    const searchText = [
      item.title, item.titleEn, item.company, item.companyEn, item.customer, item.customerEn,
      item.location, item.locationEn, item.description, item.descriptionEn, item.date,
      item.context, item.contextEn, item.aliases, item.links.flatMap(([, zh, english]) => [zh, english]),
      industries[item.sector], stages[item.stage],
    ].flat().filter(Boolean).join(" ").normalize("NFKC").toLowerCase();
    return { ...item, videoUrl, poster, searchText };
  });

  const sortedCompanies = [...companies].sort((a, b) => a[1].localeCompare(b[1], en ? "en" : "zh-CN"));
  scope.replaceChildren(new Option(local("所有公司", "All organizations"), ""),
    ...sortedCompanies.map(([key, name]) => new Option(name, key)));
  scope.value = companies.has(params.get("company")) ? params.get("company") : "";
  search.value = (params.get("q") || "").slice(0, search.maxLength);
  let view = params.get("view") === "company" || (params.get("view") !== "industry" && scope.value) ? "company" : "industry";
  let limit = pageSize;
  let visible = [];
  const cards = new Map();
  const companySections = new Map();
  const flatGrid = element("div", "", "demo-grid");

  function showDetails(record) {
    dialogTitle.textContent = field(record, "title");
    const resources = new Map(record.links.map(([url, zh, english]) => [url, local(zh, english)]));
    const original = record.videoUrl || record.videoPage;
    if (original && !resources.has(original)) resources.set(original, local("原视频", "Original video"));
    const links = element("div", "", "demo-links");
    for (const [url, title] of resources) links.append(link(title, url));
    dialogBody.replaceChildren(links);
    dialog.showModal();
  }

  function createCard(record) {
    const title = field(record, "title");
    const card = element("article", "", "demo-card deployment-card");
    const media = record.videoUrl
      ? caseGallery.video({
        title, original: record.videoUrl, file: record.video, poster: record.poster,
        embed: record.youtube && `https://www.youtube-nocookie.com/embed/${record.youtube}?autoplay=1`,
      })
      : { area: caseGallery.source(
        record.videoPage ? local("原站看视频", "Watch on source site") : local("查看现场来源", "View case source"),
        record.videoPage || record.links[0][0], record.poster,
      ) };
    card.id = `case-${record.id}`;
    const caption = element("p", "", "demo-card-source");
    const text = element("div");
    const cardTitle = element("h3", title);
    text.append(cardTitle, caption);
    const details = element("button", local("详情", "Details"), "demo-details");
    details.type = "button";
    details.setAttribute("aria-label", `${title} · ${details.textContent}`);
    details.setAttribute("aria-haspopup", "dialog");
    details.addEventListener("click", () => showDetails(record));
    const metadata = element("div", "", "demo-card-meta");
    metadata.append(text, details);
    card.append(media.area, metadata);
    return { card, cardTitle, caption, media };
  }

  function cardFor(record) {
    if (!cards.has(record)) cards.set(record, createCard(record));
    const { card, cardTitle, caption } = cards.get(record);
    cardTitle.setAttribute("aria-level", view === "company" ? "3" : "2");
    const company = view === "company" ? "" : field(record, "company");
    const summary = [company, field(record, "customer") || field(record, "location"), local(...stages[record.stage])]
      .filter(Boolean).join(" · ");
    if (caption.textContent !== summary) {
      caption.textContent = summary;
      caption.title = summary;
    }
    return card;
  }

  function sectionFor(company, items) {
    if (!companySections.has(company)) {
      const section = element("section");
      const grid = element("div", "", "demo-grid");
      section.append(element("h2", companies.get(company)), grid);
      companySections.set(company, { section, grid });
    }
    const { section, grid } = companySections.get(company);
    section.dataset.size = items.length;
    caseGallery.mount(grid, items.map(cardFor));
    return section;
  }

  function syncUrl() {
    const fields = {
      view: view === "company" || scope.value ? view : "", industry: active.industry,
      stage: active.stage, company: scope.value, q: search.value.trim(),
    };
    for (const [key, value] of Object.entries(fields)) {
      if (value) params.set(key, value);
      else params.delete(key);
    }

    const query = params.toString();
    const url = new URL(location.href);
    url.search = query;
    if (url.href !== location.href && location.protocol !== "file:") {
      history.replaceState(history.state, "", url);
    }
    for (const link of languageLinks) {
      const translated = new URL(link.href);
      translated.search = query;
      link.href = translated;
    }
  }

  function render() {
    const terms = search.value.trim().normalize("NFKC").toLowerCase().split(/\s+/u).filter(Boolean);
    const matches = records.filter(record =>
      (!active.industry || record.sector === active.industry)
      && (!scope.value || record.companyId === scope.value)
      && (!active.stage || record.stage === active.stage)
      && terms.every(term => record.searchText.includes(term))
    );
    const byCompany = view === "company";
    const byCompanyId = new Map();
    for (const record of matches) {
      const key = record.companyId;
      if (!byCompanyId.has(key)) byCompanyId.set(key, []);
      byCompanyId.get(key).push(record);
    }
    const ordered = byCompany ? [...byCompanyId].sort((a, b) =>
      b[1].length - a[1].length || companies.get(a[0]).localeCompare(companies.get(b[0]), en ? "en" : "zh-CN")) : [];
    const next = (byCompany ? ordered.flatMap(([, items]) => items) : matches).slice(0, limit);
    const displayed = new Set(next);
    for (const record of visible) {
      if (!displayed.has(record) || groups.dataset.view !== view) cards.get(record)?.media.stop?.();
    }
    visible = next;

    groups.dataset.view = view;
    if (byCompany) {
      const sections = [];
      for (const [key, items] of ordered) {
        const subset = items.filter(item => displayed.has(item));
        if (subset.length) sections.push(sectionFor(key, subset));
      }
      caseGallery.mount(groups, sections);
    } else {
      caseGallery.mount(flatGrid, next.map(cardFor));
      caseGallery.mount(groups, [flatGrid]);
    }

    heading.textContent = active.industry ? local(...industries[active.industry]) : baseTitle;
    count.textContent = local(
      `${matches.length} 个案例 · ${byCompanyId.size} 家公司与机构`,
      `${matches.length} ${matches.length === 1 ? "case" : "cases"} · ${byCompanyId.size} ${byCompanyId.size === 1 ? "organization" : "organizations"}`,
    );
    reset.hidden = !active.industry && !scope.value && !active.stage && !search.value.trim();
    empty.hidden = matches.length > 0;
    load.hidden = matches.length <= limit;
    toggle.classList.toggle("has-active-filters", Boolean(scope.value || active.stage));
    for (const key of Object.keys(facets)) caseGallery.selectChip(gallery.querySelector(`[data-facet="${key}"]`), active[key]);
    for (const button of views.querySelectorAll("button")) button.setAttribute("aria-pressed", String(button.dataset.view === view));
    syncUrl();
  }

  function filter() {
    limit = pageSize;
    render();
  }

  const toggle = caseGallery.initFilters(gallery, (facet, value) => {
    active[facet] = value;
    filter();
  });
  caseGallery.setupSearch(form, filter);
  views.hidden = false;
  views.addEventListener("click", event => {
    const button = event.target.closest("button[data-view]");
    if (!button || view === button.dataset.view) return;
    view = button.dataset.view;
    filter();
  });
  scope.addEventListener("change", filter);
  reset.addEventListener("click", () => {
    scope.value = "";
    active.industry = "";
    active.stage = "";
    search.value = "";
    filter();
    search.focus();
  });
  load.addEventListener("click", () => {
    limit += pageSize;
    render();
  });
  render();
})();
