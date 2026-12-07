(() => {
  const current = SITES.find((site) => site.host === location.host);
  if (!current || !current.isProductPage(new URL(location.href))) return;

  const product = current.getProduct(document);
  if (!product) return;

  const MAX_RESULTS = 3;
  const query = toSearchQuery(product.title);
  const others = SITES.filter((site) => site !== current);

  const host = document.createElement("div");
  host.style.cssText = "all:initial;position:fixed;right:16px;bottom:16px;z-index:2147483647;";
  const root = host.attachShadow({ mode: "open" });
  root.innerHTML = `
    <style>
      :host { font: 13px/1.5 system-ui, sans-serif; color: #222; }
      button, a { font: inherit; }
      .toggle { padding: 8px 14px; border: 0; border-radius: 20px; background: #1a73e8; color: #fff; cursor: pointer; box-shadow: 0 2px 8px rgba(0,0,0,.3); }
      .panel { width: 360px; max-height: 70vh; overflow: auto; padding: 12px; border-radius: 8px; background: #fff; box-shadow: 0 2px 12px rgba(0,0,0,.35); }
      .panel[hidden] { display: none; }
      h2 { margin: 12px 0 4px; font-size: 13px; }
      .self { margin: 0; color: #555; }
      ul { margin: 0; padding: 0; list-style: none; }
      li { padding: 4px 0; border-top: 1px solid #eee; }
      li a { color: #1a0dab; text-decoration: none; display: block; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
      .price { font-weight: bold; }
      .cheaper { color: #0a7d2c; }
      .pricier { color: #c5221f; }
      .note { color: #777; }
    </style>
    <button class="toggle" type="button">価格比較</button>
    <div class="panel" hidden></div>`;
  document.body.append(host);

  const toggle = root.querySelector(".toggle");
  const panel = root.querySelector(".panel");
  let loaded = false;

  toggle.addEventListener("click", () => {
    panel.hidden = !panel.hidden;
    if (!panel.hidden && !loaded) {
      loaded = true;
      render();
    }
  });

  function render() {
    const self = el("p", "self", `${current.name}: ${formatPrice(product.price)}`);
    panel.replaceChildren(self);
    for (const site of others) {
      const section = el("section");
      section.append(el("h2", "", site.name));
      const body = el("div", "note", "検索中…");
      section.append(body);
      panel.append(section);
      compare(site, body);
    }
  }

  async function compare(site, body) {
    const searchUrl = site.searchUrl(query);
    try {
      const response = await chrome.runtime.sendMessage({ type: "fetchHtml", url: searchUrl });
      if (!response?.ok) throw new Error(response?.error || "no response");

      const doc = new DOMParser().parseFromString(response.html, "text/html");
      const results = site
        .parseResults(doc, searchUrl)
        .filter((r) => r.title && r.url)
        .slice(0, MAX_RESULTS);

      body.className = "";
      body.replaceChildren(results.length ? list(results) : el("p", "note", "見つかりませんでした"), link(searchUrl, "検索ページを開く"));
    } catch (error) {
      body.className = "note";
      body.replaceChildren(el("p", "note", `取得できませんでした (${error.message})`), link(searchUrl, "検索ページを開く"));
    }
  }

  function list(results) {
    const ul = el("ul");
    for (const result of results) {
      const li = el("li");
      const price = el("span", "price", formatPrice(result.price));
      const diff = diffLabel(result.price);
      li.append(price);
      if (diff) li.append(" ", el("span", diff.className, diff.text));
      li.append(link(result.url, result.title));
      ul.append(li);
    }
    return ul;
  }

  function diffLabel(price) {
    if (price == null || product.price == null) return null;
    const diff = price - product.price;
    if (diff === 0) return { className: "", text: "同額" };
    const text = `${diff < 0 ? "-" : "+"}¥${Math.abs(diff).toLocaleString()}`;
    return { className: diff < 0 ? "cheaper" : "pricier", text };
  }

  function formatPrice(price) {
    return price == null ? "価格不明" : `¥${price.toLocaleString()}`;
  }

  function link(href, text) {
    const a = el("a", "", text);
    a.href = href;
    a.target = "_blank";
    a.rel = "noopener";
    a.title = text;
    return a;
  }

  function el(tag, className = "", text = "") {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text) node.textContent = text;
    return node;
  }

  // 【セール】などの装飾を落として、検索に効く先頭部分だけ使う。
  function toSearchQuery(title) {
    return title.replace(/【[^】]*】|\[[^\]]*\]|［[^］]*］/g, " ").replace(/\s+/g, " ").trim().slice(0, 60);
  }
})();
