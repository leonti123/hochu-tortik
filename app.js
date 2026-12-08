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
  $("#dImg").src = "img/" + img + ".jpg"; $("#dImg").alt = title;
  $("#dTitle").textContent = title; $("#dText").textContent = text || "";
  $("#dPrice").textContent = price || ""; $("#dPrice").hidden = !price; $("#dPrice").classList.toggle("soft", /^Цена зависит/.test(price || ""));
  dlgOrder = order; dlg.showModal();
}
$(".dlg__x").addEventListener("click", () => dlg.close());
dlg.addEventListener("click", e => { if (e.target === dlg) dlg.close(); });
$("#dOrder").addEventListener("click", () => { dlg.close(); toOrder(dlgOrder.what, dlgOrder.comment, dlgOrder.fill); });

/* ---------- catalog ---------- */
const WHAT = {mini: {"bento-spider": "Бенто-торт", "bento-luchshee": "Бенто-торт", cupcakes: "Капкейки", kartoshka: "Пирожные «Картошка»", kartoshka2: "Пирожные «Картошка»"},
  roll: {zefir: "Зефир или букет", "zefir-buket": "Зефир или букет", "klubnika-buket": "Зефир или букет"}, ny: {chetverka: "Торт «СуперЧетверка»"}};
const FILL_OF = {napoleon: "Наполеон", oreo: "Oreo", molochnaya: "Молочная девочка", fistashka: "Фисташка и малина", frambini: "Малина в шоколаде «Фрамбини»",
  "klubnika-chiz": "Крем-чиз и малина", snickers: "Сникерс", vishnya: "Шоколад и вишня", barhat: "Красный бархат", "kl-tiramisu": "Клубничный тирамису", medovik: "Медовик"};
let cT = "cake";
function drawCat() {
  const list = CAT.filter(c => c[0] === cT);
  $("#cat").innerHTML = list.map(c => `<li><button type="button" data-i="${CAT.indexOf(c)}"><img src="img/${c[1]}.jpg" alt="${esc(c[2])}" loading="lazy" width="467" height="700"><div class="cat__b"><h3>${esc(c[2])}</h3><p>${esc(c[3])}</p><div class="cat__f"><span class="cat__w">${esc(c[4])}</span>${c[5] ? `<span class="cat__p">${esc(c[5])}</span>` : `<span class="cat__p cat__p--ask">цена по весу</span>`}</div></div></button></li>`).join("");
  $("#cNote").hidden = cT !== "ny";
}
$("#cat").addEventListener("click", e => {
  const b = e.target.closest("button"); if (!b) return;
  const c = CAT[b.dataset.i];
  const price = c[5] ? c[5] + (c[4] && !c[4].startsWith("на фото") ? ", " + c[4] : "") : "Цена зависит от веса и декора";
  const what = (WHAT[c[0]] || {})[c[1]] || (c[0] === "roll" ? "Меренговый рулет" : c[0] === "cake" ? "Торт на праздник" : "Другое");
  openDlg(c[1], c[2], c[3], price, {what, comment: "Хочу заказать: " + c[2], fill: FILL_OF[c[1]]});
});
$$("#cTabs button").forEach(b => b.addEventListener("click", () => { cT = b.dataset.t; $$("#cTabs button").forEach(x => x.setAttribute("aria-selected", x === b)); drawCat(); }));
drawCat();

/* ---------- fillings ---------- */
const COL = {malina: "#c2334a", klubnika: "#e4576b", vishnya: "#7d1f2c", tropic: "#f0a630", citrus: "#e2c440"};
const colorOf = f => { const fr = f[3].split(" ").find(x => COL[x]); return fr ? COL[fr] : f[2] === "choco" ? "#6b3d2a" : "#d9ad6c"; };
$("#fills").innerHTML = FILL.map(f => `<li style="--c:${colorOf(f)}"><h3>${esc(f[0])}</h3><p>${esc(f[1])}</p></li>`).join("");
const sel = form.elements.fill;
FILL.forEach(f => sel.add(new Option(f[0])));

/* ---------- picker (signature) ---------- */
const pick = $("#pick");
const FRUIT = {malina: "малиной", klubnika: "клубникой", vishnya: "вишней", tropic: "манго и маракуйей", citrus: "лимоном или лаймом", none: "без ягод"};
function drawPick() {
  const v = Object.fromEntries(new FormData(pick));
  const scored = FILL.map((f, i) => {
    let s = 0;
    if (v.base === "any" || f[2] === v.base) s += 2;
    if (f[3].split(" ").includes(v.fruit)) s += 3;
    if (f[4] === v.feel) s += 2;
    return [s, i, f];
  }).sort((a, b) => b[0] - a[0] || a[1] - b[1]);
  const good = scored.filter(x => x[0] >= 5).length;
  const top = scored.slice(0, 3);
  $("#pSum").textContent = good ? `Под ваш вкус подходит ${good} ${good === 1 ? "начинка" : good < 5 ? "начинки" : "начинок"}. Вот лучшие:` : "Точного совпадения нет, но эти начинки ближе всего:";
  $("#match").innerHTML = top.map(([s, , f], k) => {
    const pic = f[5] ? `<img src="img/${f[5]}.jpg" alt="" loading="lazy" width="92" height="92">` : `<span class="ph" style="--c1:${colorOf(f)};--c2:${f[2] === "choco" ? "#4a2a1e" : "#f6e3c6"}" aria-hidden="true"></span>`;
    return `<li class="${k === 0 && s >= 5 ? "top1" : ""}">${pic}<div><h3>${esc(f[0])}</h3><p>${esc(f[1])}</p><button type="button" data-f="${esc(f[0])}">Хочу с этой начинкой</button></div></li>`;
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
  const list = WORKS.filter(w => wG === "all" || w[2].split(" ").includes(wG));
  wGrid.innerHTML = list.slice(0, wN).map(w => `<li><button type="button" data-i="${WORKS.indexOf(w)}"><img src="img/${w[0]}.jpg" alt="${esc(w[1])}" loading="lazy" width="525" height="700"><span>${esc(w[1])}</span></button></li>`).join("");
  wMore.parentElement.hidden = list.length <= wN;
}
wGrid.addEventListener("click", e => {
  const b = e.target.closest("button"); if (!b) return;
  const w = WORKS[b.dataset.i];
  openDlg(w[0], w[1], "Похожий торт сделаю под ваш праздник: подберём начинку, вес, цвета и надпись.", "", {what: w[2].includes("corp") ? "Подарки для компании" : "Торт на праздник", comment: "Хочу похожий торт: " + w[1]});
});
$$("#wTabs button").forEach(b => b.addEventListener("click", () => { wG = b.dataset.g; wN = 12; $$("#wTabs button").forEach(x => x.setAttribute("aria-selected", x === b)); drawWorks(); }));
wMore.addEventListener("click", () => { wN += 12; drawWorks(); });
drawWorks();

/* ---------- reviews ---------- */
$("#revs").innerHTML = REV.map(r => `<blockquote class="rv"><span class="stars" aria-label="5 из 5">★★★★★</span><p>${esc(r[0])}</p><footer><b>${esc(r[1])}</b>${esc(r[2])}</footer></blockquote>`).join("");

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
  try { localStorage.setItem("ht-c", c); } catch (e) {}
  document.querySelector('meta[name="theme-color"]').content = themeColor[c];
  $$(".cpick button").forEach(b => b.setAttribute("aria-pressed", b.dataset.c === c));
};
$$(".cpick button").forEach(b => b.addEventListener("click", () => setC(b.dataset.c)));
setC(document.documentElement.dataset.c || "1");
