const D = window.SITE_DATA;
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const esc = s => String(s).replace(/[&<>"]/g, c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;"}[c]));
const smooth = () => matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";

/* ---------- menu ---------- */
const nav = $("#nav"), burger = $("#burger");
burger.addEventListener("click", () => { const o = nav.classList.toggle("open"); burger.setAttribute("aria-expanded", o); });
nav.addEventListener("click", e => { if (e.target.tagName === "A") { nav.classList.remove("open"); burger.setAttribute("aria-expanded", false); } });

/* ---------- order helpers ---------- */
const form = $("#form");
function toOrder(what, comment, fill) {
  const f = form.elements;
  if (what) f.what.value = what;
  if (fill) f.fill.value = fill;
  if (comment) f.comment.value = comment;
  $("#order").scrollIntoView({behavior: smooth()});
  setTimeout(() => f.name.focus({preventScroll: true}), 600);
}
$$("[data-order]").forEach(b => b.addEventListener("click", () => toOrder(b.dataset.order, "")));

/* ---------- dialog ---------- */
const dlg = $("#dlg");
let dlgOrder = {};
function openDlg(img, title, text, price, order) {
  $("#dImg").src = img; $("#dImg").alt = title;
  $("#dTitle").textContent = title; $("#dText").textContent = text || "";
  $("#dPrice").textContent = price || ""; $("#dPrice").hidden = !price; $("#dPrice").classList.toggle("soft", /^Цена зависит/.test(price || ""));
  dlgOrder = order; dlg.showModal();
}
$(".dlg__x").addEventListener("click", () => dlg.close());
dlg.addEventListener("click", e => { if (e.target === dlg) dlg.close(); });
$("#dOrder").addEventListener("click", () => { dlg.close(); toOrder(dlgOrder.what, dlgOrder.comment, dlgOrder.fill); });

/* ---------- catalog ---------- */
let cT = "cake";
function drawCat() {
  const list = D.cat.filter(c => c.tab === cT);
  $("#cat").innerHTML = list.map(c => `<li><button type="button" data-i="${D.cat.indexOf(c)}"><img src="${esc(c.img)}" alt="${esc(c.t)}" loading="lazy" width="467" height="700"><div class="cat__b"><h3>${esc(c.t)}</h3><p>${esc(c.d)}</p><div class="cat__f"><span class="cat__w">${esc(c.w)}</span>${c.p ? `<span class="cat__p">${esc(c.p)}</span>` : `<span class="cat__p cat__p--ask">цена по весу</span>`}</div></div></button></li>`).join("");
}
function openCat(e) {
  const b = e.target.closest("button[data-i]"); if (!b) return;
  const c = D.cat[b.dataset.i];
  const price = c.p ? c.p + (c.w && !c.w.startsWith("на фото") ? ", " + c.w : "") : "Цена зависит от веса и декора";
  openDlg(c.img, c.t, c.d, price, {what: c.what, comment: "Хочу заказать: " + c.t, fill: c.fill});
}
$("#cat").addEventListener("click", openCat);
$("#nyMore").addEventListener("click", openCat);
/* новогодние позиции: в блоке «Новый год», кроме самой «СуперЧетверки» */
const nyList = D.cat.filter(c => c.tab === "ny" && !/СуперЧетверк/.test(c.t));
$("#nyMore").innerHTML = nyList.map(c => `<li><button type="button" data-i="${D.cat.indexOf(c)}"><img src="${esc(c.img)}" alt="${esc(c.t)}" loading="lazy" width="300" height="300"><span><b>${esc(c.t)}</b>${c.p ? esc(c.p) : "Подробнее"}</span></button></li>`).join("");
$("#nyMore").closest(".wrap").hidden = !nyList.length;
$$("#cTabs button").forEach(b => b.addEventListener("click", () => { cT = b.dataset.t; $$("#cTabs button").forEach(x => x.setAttribute("aria-selected", x === b)); drawCat(); }));
drawCat();

/* ---------- fillings ---------- */
const COL = {malina: "#c2334a", klubnika: "#e4576b", vishnya: "#7d1f2c", tropic: "#f0a630", citrus: "#e2c440"};
const colorOf = f => { const fr = f.fruit.split(" ").find(x => COL[x]); return fr ? COL[fr] : f.base === "choco" ? "#6b3d2a" : "#d9ad6c"; };
$("#fills").innerHTML = D.fills.map(f => `<li style="--c:${colorOf(f)}"><button type="button" data-f="${esc(f.n)}"><h3>${esc(f.n)}</h3><p>${esc(f.d)}</p><span class="fills__add">В заявку</span></button></li>`).join("");
$("#fills").addEventListener("click", e => {
  const b = e.target.closest("button[data-f]"); if (!b) return;
  toOrder("Торт на праздник", "", b.dataset.f);
});
const sel = form.elements.fill;
D.fills.forEach(f => sel.add(new Option(f.n)));
form.elements.what.replaceChildren(...D.what.map(w => new Option(w.n)));

/* ---------- picker (signature) ---------- */
const pick = $("#pick");
const FRUIT = {malina: "малиной", klubnika: "клубникой", vishnya: "вишней", tropic: "манго и маракуйей", citrus: "лимоном или лаймом", none: "без ягод"};
function drawPick() {
  const v = Object.fromEntries(new FormData(pick));
  const scored = D.fills.map((f, i) => {
    let s = 0;
    if (v.base === "any" || f.base === v.base) s += 2;
    if (f.fruit.split(" ").includes(v.fruit)) s += 3;
    if (f.feel === v.feel) s += 2;
    return [s, i, f];
  }).sort((a, b) => b[0] - a[0] || a[1] - b[1]);
  const good = scored.filter(x => x[0] >= 5).length;
  const top = scored.slice(0, 3);
  $("#pSum").textContent = good ? `Под ваш вкус подходит ${good} ${good === 1 ? "начинка" : good < 5 ? "начинки" : "начинок"}. Вот лучшие:` : "Точного совпадения нет, но эти начинки ближе всего:";
  $("#match").innerHTML = top.map(([s, , f], k) => {
    const pic = f.img ? `<img src="${esc(f.img)}" alt="" loading="lazy" width="92" height="92">` : `<span class="ph" style="--c1:${colorOf(f)};--c2:${f.base === "choco" ? "#4a2a1e" : "#f6e3c6"}" aria-hidden="true"></span>`;
    return `<li class="${k === 0 && s >= 5 ? "top1" : ""}">${pic}<div><h3>${esc(f.n)}</h3><p>${esc(f.d)}</p><button type="button" data-f="${esc(f.n)}">Хочу с этой начинкой</button></div></li>`;
  }).join("");
}
pick.addEventListener("change", drawPick);
drawPick();
$("#match").addEventListener("click", e => {
  const b = e.target.closest("button[data-f]"); if (!b) return;
  const v = Object.fromEntries(new FormData(pick));
  toOrder("Торт на праздник", `Подбор на сайте: ${v.base === "choco" ? "шоколадный" : v.base === "light" ? "светлый" : "любой"} бисквит, ${v.fruit === "none" ? "без ягод" : "с " + FRUIT[v.fruit]}`, b.dataset.f);
});

/* ---------- works ---------- */
const wGrid = $("#works"), wMore = $("#wMore");
let wG = "all", wN = 12;
function drawWorks() {
  const list = D.works.filter(w => wG === "all" || w.g.split(" ").includes(wG));
  wGrid.innerHTML = list.slice(0, wN).map(w => `<li><button type="button" data-i="${D.works.indexOf(w)}"><img src="${esc(w.img)}" alt="${esc(w.n)}" loading="lazy" width="525" height="700"><span>${esc(w.n)}</span></button></li>`).join("");
  wMore.parentElement.hidden = list.length <= wN;
}
wGrid.addEventListener("click", e => {
  const b = e.target.closest("button"); if (!b) return;
  const w = D.works[b.dataset.i];
  openDlg(w.img, w.n, "Похожий торт сделаю под ваш праздник: подберём начинку, вес, цвета и надпись.", "", {what: w.g.includes("corp") ? "Подарки для компании" : "Торт на праздник", comment: "Хочу похожий торт: " + w.n});
});
$$("#wTabs button").forEach(b => b.addEventListener("click", () => { wG = b.dataset.g; wN = 12; $$("#wTabs button").forEach(x => x.setAttribute("aria-selected", x === b)); drawWorks(); }));
wMore.addEventListener("click", () => { wN += 12; drawWorks(); });
drawWorks();

/* ---------- reviews ---------- */
$("#revs").innerHTML = D.reviews.map(r => `<blockquote class="rv"><span class="stars" aria-label="5 из 5">★★★★★</span><p>${esc(r.quote)}</p><footer><b>${esc(r.n)}</b>${esc(r.from)}</footer></blockquote>`).join("");

/* ---------- date min: tomorrow ---------- */
const d1 = new Date(); d1.setDate(d1.getDate() + 1);
$("#fWhen").min = d1.toISOString().slice(0, 10);

/* ---------- lead form ---------- */
const LEAD_URL = "https://script.google.com/macros/s/AKfycby3_mdaCfx-Kv0MWD1RiwXnmTO47GtAS9zrH0WZsPcyeEGYHIRrXQjAU_EtMCfIypOW/exec";
const sent = $("#sent"), failed = $("#failed"), sendBtn = form.querySelector('[type="submit"]');
form.addEventListener("input", e => { if (e.target.setCustomValidity) e.target.setCustomValidity(""); sent.hidden = failed.hidden = true; });
form.addEventListener("submit", async e => {
  e.preventDefault(); if (sendBtn.disabled) return;
  const f = form.elements;
  if (f.name.value.trim().length < 2) f.name.setCustomValidity("Укажите имя.");
  if (!/^(?:[78]\d{10}|\d{10})$/.test(f.phone.value.replace(/\D/g, ""))) f.phone.setCustomValidity("Проверьте номер телефона.");
  if (!form.reportValidity()) return;
  const comment = f.comment.value.trim().replace(/\s*\n\s*/g, "; ");
  const details = ["Макет hochu-tortik", "что: " + f.what.value, "начинка: " + f.fill.value, f.when.value && "дата: " + f.when.value.split("-").reverse().join("."), f.guests.value && "гостей: " + f.guests.value, "получение: " + f.get.value, "связь: " + f.contact.value, comment].filter(Boolean).join(", ");
  const payload = {site: location.hostname, name: f.name.value.trim(), phone: f.phone.value.trim(), details, comment, website: f.website.value};
  sendBtn.disabled = true; sendBtn.textContent = "Отправляем…"; sent.hidden = failed.hidden = true;
  try {
    const r = await fetch(LEAD_URL, {method: "POST", headers: {"Content-Type": "text/plain;charset=utf-8"}, body: JSON.stringify(payload), signal: AbortSignal.timeout(20000)});
    if (!r.ok || (await r.json()).ok !== true) throw new Error("lead");
    form.reset(); sent.hidden = false;
  } catch { failed.hidden = false; }
  finally { sendBtn.textContent = "Отправить заявку"; sendBtn.disabled = false; }
});

/* ---------- floating button ---------- */
const fab = $(".fab");
const fabTick = () => { const o = $("#order").getBoundingClientRect(); fab.classList.toggle("show", scrollY > 900 && o.top > innerHeight * .6); };
addEventListener("scroll", fabTick, {passive: true}); fabTick();


/* ---------- colour variants (mockup) ---------- */
const themeColor = {1: "#8e1145", 2: "#0f6b5c", 3: "#4b1f8f"};
const setC = c => {
  document.documentElement.dataset.c = c;
  document.querySelector('meta[name="theme-color"]').content = themeColor[c];
  $$(".cpick button").forEach(b => b.setAttribute("aria-pressed", b.dataset.c === c));
};
$$(".cpick button").forEach(b => b.addEventListener("click", () => { setC(b.dataset.c); try { localStorage.setItem("ht-c2", b.dataset.c); } catch (e) {} }));
setC(document.documentElement.dataset.c || "1");
