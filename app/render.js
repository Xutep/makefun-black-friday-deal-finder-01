// Rendering, search, filters, sorting and the per-deal page for DealHound.
//
// The page is one static file: the list view and the deal view are both
// rendered here from the same data, switched by the URL hash
// (#/deal/<id>), so a deal link can be shared and reloaded.

import { DEALS, CATEGORIES, STORES, CHECKED_NOTE } from "./deals.js";
import { discountOf, savingsOf, pctOf, money, verdictOf, pageStats } from "./verdict.js";

// Small inline icons, one per category, drawn as SVG (no image files).
const ICONS = {
  "TVs & Home Theater":
    '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="2" y="4" width="20" height="13" rx="2"/><path d="M8 21h8M12 17v4"/></svg>',
  Audio:
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 14v-2a8 8 0 0 1 16 0v2"/><rect x="2" y="13" width="5" height="7" rx="2"/><rect x="17" y="13" width="5" height="7" rx="2"/></svg>',
  Computing:
    '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4" width="18" height="12" rx="2"/><path d="M2 20h20"/></svg>',
  Gaming:
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 8h10a5 5 0 0 1 5 5v1a3 3 0 0 1-5.4 1.8L15 14H9l-1.6 1.8A3 3 0 0 1 2 14v-1a5 5 0 0 1 5-5Z"/><path d="M7 11v3M5.5 12.5h3M16 11.5h.01M18 13.5h.01"/></svg>',
  "Home & Kitchen":
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 11 12 3l9 8"/><path d="M5 10v10h14V10"/><path d="M10 20v-6h4v6"/></svg>',
};

const state = {
  query: "",
  category: "All",
  store: "All",
  minDiscount: 0,
  sort: "discount",
};

const $ = (sel) => document.querySelector(sel);

function esc(text) {
  return String(text)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function sortDeals(list) {
  const sorted = [...list];
  if (state.sort === "discount") sorted.sort((a, b) => discountOf(b) - discountOf(a));
  else if (state.sort === "savings") sorted.sort((a, b) => savingsOf(b) - savingsOf(a));
  else if (state.sort === "price-asc") sorted.sort((a, b) => a.sale - b.sale);
  else if (state.sort === "price-desc") sorted.sort((a, b) => b.sale - a.sale);
  else if (state.sort === "name") sorted.sort((a, b) => a.name.localeCompare(b.name));
  return sorted;
}

function filteredDeals() {
  const q = state.query.trim().toLowerCase();
  return DEALS.filter((d) => {
    if (state.category !== "All" && d.category !== state.category) return false;
    if (state.store !== "All" && d.store !== state.store) return false;
    if (pctOf(d) < state.minDiscount) return false;
    if (q) {
      const hay = (d.name + " " + d.brand + " " + d.store + " " + d.category).toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}

function dealCard(d) {
  const v = verdictOf(d);
  return (
    '<article class="card" data-id="' +
    esc(d.id) +
    '">' +
    '<div class="card-top"><span class="icon">' +
    (ICONS[d.category] || "") +
    "</span>" +
    '<span class="verdict verdict-' +
    v.tone +
    '">' +
    esc(v.label) +
    "</span></div>" +
    '<h3><a href="#/deal/' +
    esc(d.id) +
    '">' +
    esc(d.name) +
    "</a></h3>" +
    '<p class="meta">' +
    esc(d.brand) +
    " &middot; " +
    esc(d.category) +
    " &middot; " +
    esc(d.store) +
    "</p>" +
    '<p class="prices"><span class="sale">' +
    money(d.sale) +
    '</span> <span class="usual">' +
    money(d.usual) +
    '</span> <span class="off">-' +
    pctOf(d) +
    "%</span></p>" +
    '<p class="save">You save ' +
    money(savingsOf(d)) +
    "</p>" +
    '<p class="note">' +
    esc(d.note) +
    "</p>" +
    '<p class="checked">Checked ' +
    esc(d.checked) +
    " &middot; " +
    esc(d.source) +
    "</p>" +
    '<a class="cta" href="' +
    esc(d.url) +
    '" target="_blank" rel="noopener">View at ' +
    esc(d.store) +
    " &rarr;</a>" +
    "</article>"
  );
}

function renderList() {
  const list = sortDeals(filteredDeals());
  $("#count").textContent =
    list.length + (list.length === 1 ? " deal" : " deals") +
    (list.length !== DEALS.length ? " of " + DEALS.length : "");
  $("#deals").innerHTML = list.length
    ? list.map(dealCard).join("")
    : '<p class="empty">No deals match those filters. Clear the search or lower the discount filter.</p>';
  $("#list-view").hidden = false;
  $("#detail-view").hidden = true;
  document.title = "DealHound - Black Friday Deal Finder 2026";
}

function renderDetail(id) {
  const d = DEALS.find((x) => x.id === id);
  const box = $("#detail-view");
  if (!d) {
    box.innerHTML =
      '<p class="empty">That deal is not on this page. <a href="#/">Back to all deals</a>.</p>';
    $("#list-view").hidden = true;
    box.hidden = false;
    return;
  }
  const v = verdictOf(d);
  const same = DEALS.filter((x) => x.category === d.category && x.id !== d.id).slice(0, 3);
  box.innerHTML =
    '<p class="back"><a href="#/">&larr; All deals</a></p>' +
    '<article class="detail">' +
    '<div class="card-top"><span class="icon">' +
    (ICONS[d.category] || "") +
    "</span>" +
    '<span class="verdict verdict-' +
    v.tone +
    '">' +
    esc(v.label) +
    " &middot; " +
    esc(v.blurb) +
    "</span></div>" +
    "<h2>" +
    esc(d.name) +
    "</h2>" +
    '<p class="meta">' +
    esc(d.brand) +
    " &middot; " +
    esc(d.category) +
    " &middot; " +
    esc(d.store) +
    "</p>" +
    '<p class="prices big"><span class="sale">' +
    money(d.sale) +
    '</span> <span class="usual">' +
    money(d.usual) +
    '</span> <span class="off">-' +
    pctOf(d) +
    "%</span></p>" +
    '<table class="math"><tbody>' +
    "<tr><th>Usual price</th><td>" +
    money(d.usual) +
    "</td></tr>" +
    "<tr><th>Sale price</th><td>" +
    money(d.sale) +
    "</td></tr>" +
    "<tr><th>You save</th><td>" +
    money(savingsOf(d)) +
    " (" +
    pctOf(d) +
    "%)</td></tr>" +
    "</tbody></table>" +
    '<p class="note">' +
    esc(d.note) +
    "</p>" +
    '<p class="checked">Price checked ' +
    esc(d.checked) +
    " &middot; read at " +
    esc(d.source) +
    ". Prices change fast - confirm at the store before you buy.</p>" +
    '<a class="cta" href="' +
    esc(d.url) +
    '" target="_blank" rel="noopener">View at ' +
    esc(d.store) +
    " &rarr;</a>" +
    "</article>" +
    (same.length
      ? '<h3 class="more-title">More in ' +
        esc(d.category) +
        "</h3>" +
        '<div class="grid">' +
        same.map(dealCard).join("") +
        "</div>"
      : "");
  $("#list-view").hidden = true;
  box.hidden = false;
  document.title = d.name + " - DealHound";
  window.scrollTo(0, 0);
}

function route() {
  const match = location.hash.match(/^#\/deal\/([a-z0-9-]+)$/);
  if (match) renderDetail(match[1]);
  else renderList();
}

function buildControls() {
  const catRow = $("#category-chips");
  ["All", ...CATEGORIES].forEach((c) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "chip" + (c === state.category ? " active" : "");
    b.textContent = c === "All" ? "All categories" : c;
    b.setAttribute("aria-pressed", c === state.category ? "true" : "false");
    b.addEventListener("click", () => {
      state.category = c;
      catRow.querySelectorAll(".chip").forEach((x) => {
        x.classList.toggle("active", x === b);
        x.setAttribute("aria-pressed", x === b ? "true" : "false");
      });
      renderList();
    });
    catRow.appendChild(b);
  });

  const storeSel = $("#store-filter");
  ["All", ...STORES].forEach((s) => {
    const o = document.createElement("option");
    o.value = s;
    o.textContent = s === "All" ? "All stores" : s;
    storeSel.appendChild(o);
  });
  storeSel.value = state.store;
  storeSel.addEventListener("change", () => {
    state.store = storeSel.value;
    renderList();
  });

  $("#discount-filter").value = String(state.minDiscount);
  $("#discount-filter").addEventListener("change", (e) => {
    state.minDiscount = Number(e.target.value);
    renderList();
  });
  $("#sort").value = state.sort;
  $("#sort").addEventListener("change", (e) => {
    state.sort = e.target.value;
    renderList();
  });
  $("#search").value = state.query;
  $("#search").addEventListener("input", (e) => {
    state.query = e.target.value;
    renderList();
  });
}

function renderStats() {
  const s = pageStats(DEALS);
  $("#stat-deals").textContent = s.count;
  $("#stat-savings").textContent = money(s.totalSavings);
  $("#stat-avg").textContent = s.avgPct + "%";
  $("#stat-lows").textContent = s.newLows;
}

export function start() {
  // Shareable filtered views: ?q=..&cat=..&store=..&min=..&sort=..
  const params = new URLSearchParams(location.search);
  const q = params.get("q");
  if (q) state.query = q;
  const cat = params.get("cat");
  if (cat && (cat === "All" || CATEGORIES.includes(cat))) state.category = cat;
  const store = params.get("store");
  if (store && (store === "All" || STORES.includes(store))) state.store = store;
  const min = Number(params.get("min"));
  if ([0, 25, 40, 50].includes(min)) state.minDiscount = min;
  const sort = params.get("sort");
  if (["discount", "savings", "price-asc", "price-desc", "name"].includes(sort)) {
    state.sort = sort;
  }
  renderStats();
  $("#method").textContent = CHECKED_NOTE;
  buildControls();
  window.addEventListener("hashchange", route);
  route();
}
