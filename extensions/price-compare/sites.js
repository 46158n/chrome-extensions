// 比較対象サイトのレジストリ。サイトを増やすときはここにアダプタを追加し、
// manifest.json の host_permissions と content_scripts.matches に同じホストを足す。
//
// アダプタの形:
//   id, name, host
//   isProductPage(url: URL): boolean
//   getProduct(doc: Document): { title, price } | null   price は数値(円)か null
//   searchUrl(query: string): string
//   parseResults(doc: Document, base: string): { title, price, url }[]

const SITES = [
  {
    id: "amazon",
    name: "Amazon",
    host: "www.amazon.co.jp",
    isProductPage: (url) => /\/(dp|gp\/product)\/[A-Z0-9]{10}/.test(url.pathname),
    getProduct(doc) {
      const title = textOf(doc, "#productTitle");
      if (!title) return null;
      const price = parsePrice(
        textOf(
          doc,
          "#corePrice_feature_div .priceToPay .a-offscreen",
          "#corePrice_feature_div .a-offscreen",
          ".priceToPay .a-offscreen",
          "#priceblock_ourprice",
        ),
      );
      return { title, price };
    },
    searchUrl: (query) => `https://www.amazon.co.jp/s?k=${encodeURIComponent(query)}`,
    parseResults(doc, base) {
      return [...doc.querySelectorAll('[data-component-type="s-search-result"]')]
        .filter((el) => !el.querySelector(".puis-sponsored-label-text, .s-sponsored-label-text"))
        .map((el) => ({
          title: textOf(el, "h2"),
          price: parsePrice(textOf(el, ".a-price .a-offscreen")),
          url: hrefOf(el, "a.a-link-normal[href*='/dp/'], h2 a", base),
        }));
    },
  },
  {
    id: "yodobashi",
    name: "ヨドバシ.com",
    host: "www.yodobashi.com",
    isProductPage: (url) => /^\/product(-detail)?\/\d+/.test(url.pathname),
    getProduct(doc) {
      const title = textOf(doc, "#products_maintitle", "h1");
      if (!title) return null;
      const price = parsePrice(textOf(doc, "#js_scl_unitPrice", ".productPrice", "#js_scl_price"));
      return { title, price };
    },
    searchUrl: (query) => `https://www.yodobashi.com/?word=${encodeURIComponent(query)}`,
    parseResults(doc, base) {
      return [...doc.querySelectorAll(".srcResultItem_block, .js_productBox")].map((el) => ({
        title: textOf(el, ".pName", ".productName"),
        price: parsePrice(textOf(el, ".productPrice", ".js_productPrice", ".price")),
        url: hrefOf(el, "a[href*='/product/']", base),
      }));
    },
  },
];

function textOf(root, ...selectors) {
  for (const selector of selectors) {
    const text = root.querySelector(selector)?.textContent?.replace(/\s+/g, " ").trim();
    if (text) return text;
  }
  return "";
}

function hrefOf(root, selector, base) {
  const href = root.querySelector(selector)?.getAttribute("href");
  return href ? new URL(href, base).href : "";
}

// "￥12,800" / "¥12,800 税込" -> 12800。数字が無ければ null。
function parsePrice(text) {
  const match = /[\d,]{2,}/.exec(text || "");
  return match ? Number(match[0].replace(/,/g, "")) : null;
}
