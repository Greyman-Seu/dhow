const caseGallery = (() => {
  const en = document.documentElement.lang === "en";
  const label = (zh, english) => en ? english : zh;
  const pageSize = 24;

  function element(tag, text, className) {
    const node = document.createElement(tag);
    if (text) node.textContent = text;
    if (className) node.className = className;
    return node;
  }

  function link(text, href, className) {
    const node = element("a", text, className);
    node.href = href;
    node.target = "_blank";
    node.rel = "noopener";
    return node;
  }

  function chips(root, options) {
    root.append(...[["", label("全部", "All")], ...options].map(([key, text]) => {
      const button = element("button", text);
      button.type = "button";
      button.dataset.value = key;
      button.setAttribute("aria-pressed", String(!key));
      return button;
    }));
  }

  function selectChip(root, key) {
    for (const button of root.querySelectorAll("button")) {
      button.setAttribute("aria-pressed", String(button.dataset.value === key));
    }
  }

  function initFilters(main, change) {
    const bar = main.querySelector(".case-filter-bar");
    const toggle = bar.querySelector(".case-filter-toggle");
    const panel = main.querySelector(".case-filters");
    toggle.addEventListener("click", () => {
      panel.hidden = !panel.hidden;
      toggle.setAttribute("aria-expanded", String(!panel.hidden));
    });
    for (const facet of main.querySelectorAll("[data-facet]")) {
      facet.addEventListener("click", event => {
        const selected = event.target.closest("button[data-value]");
        if (selected) change(facet.dataset.facet, selected.dataset.value);
      });
    }
    bar.hidden = false;
    return toggle;
  }

  function setupSearch(form, change) {
    const input = form.querySelector("input");
    input.addEventListener("input", event => {
      if (!event.isComposing) change();
    });
    input.addEventListener("compositionend", change);
    form.addEventListener("submit", event => {
      event.preventDefault();
      change();
    });
    form.hidden = false;
  }

  const observer = new IntersectionObserver((entries, listener) => {
    for (const { target, isIntersecting } of entries) {
      if (!isIntersecting) continue;
      target.src = target.dataset.src;
      listener.unobserve(target);
    }
  }, { rootMargin: "160px 0px" });

  function image(url, className) {
    const cover = element("img", "", className);
    cover.alt = "";
    cover.src = url;
    cover.loading = "lazy";
    cover.decoding = "async";
    cover.addEventListener("error", () => cover.remove(), { once: true });
    return cover;
  }

  function source(text, url, poster) {
    const area = element("div", "", "demo-player demo-protocol");
    if (poster) area.append(image(poster, "demo-source-image"));
    area.append(link(text, url));
    return area;
  }

  function video({ title, original, file, embed, poster }) {
    const area = element("div", "", "demo-player");
    const launch = link("", original, "demo-launch");
    launch.setAttribute("aria-label", `${label("播放", "Play")} ${title}`);
    let playing;

    function showPreview() {
      const preview = element("video");
      const url = new URL(file, location.href);
      if (!url.hash) url.hash = "t=0.1";
      preview.preload = "metadata";
      preview.muted = true;
      preview.playsInline = true;
      preview.setAttribute("aria-hidden", "true");
      preview.dataset.src = url.href;
      launch.append(preview);
      observer.observe(preview);
    }

    if (poster) {
      const cover = image(poster);
      if (file) cover.addEventListener("error", showPreview, { once: true });
      launch.append(cover);
    } else if (file) {
      showPreview();
    }
    area.append(launch);

    launch.addEventListener("click", event => {
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      if (!file && !embed) return;
      event.preventDefault();

      const player = element(file ? "video" : "iframe");
      playing = player;
      player.tabIndex = 0;
      if (file) {
        player.controls = true;
        player.playsInline = true;
        player.setAttribute("aria-label", title);
        player.addEventListener("error", () => {
          if (playing !== player) return;
          const fallback = link(label("打开原视频", "Open original video"), original, "demo-error");
          player.replaceWith(fallback);
          playing = fallback;
          fallback.focus();
        }, { once: true });
        player.src = file;
      } else {
        player.title = title;
        player.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen";
        player.allowFullscreen = true;
        player.referrerPolicy = "strict-origin-when-cross-origin";
        player.src = embed;
      }
      launch.hidden = true;
      area.append(player);
      player.focus();
      if (file) player.play().catch(() => {});
    });

    return {
      area,
      stop() {
        if (playing?.tagName === "VIDEO") playing.pause();
        playing?.remove();
        playing = undefined;
        launch.hidden = false;
      },
    };
  }

  function mount(root, nodes) {
    const wanted = new Set(nodes);
    for (const child of [...root.children]) {
      if (!wanted.has(child)) child.remove();
    }
    let cursor = root.firstElementChild;
    for (const node of nodes) {
      if (node === cursor) cursor = cursor.nextElementSibling;
      else root.insertBefore(node, cursor);
    }
  }

  return { pageSize, element, link, chips, selectChip, initFilters, setupSearch, source, video, mount };
})();
