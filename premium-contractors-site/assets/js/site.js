/* Premium Contractors · comportamento do site (sem framework, sem backend).
   Formularios: se <meta name="pc-form-endpoint"> tiver URL (ex.: webhook de entrada do GoHighLevel), envia via POST (FormData).
   Vazio = modo de pre-visualizacao: valida, mostra o sucesso e registra o payload no console, sem enviar nada.
   Eventos no dataLayer (GTM): bid_start, form_submit, form_submit_qualificado, click_to_call, view_case, lead_magnet_submit. */
(function () {
  "use strict";
  var doc = document, root = doc.documentElement;
  var $ = function (s, c) { return (c || doc).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || doc).querySelectorAll(s)); };
  var REDUCED = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var ENDPOINT = ($('meta[name="pc-form-endpoint"]') || {}).content || "";
  var PREVIEW = !ENDPOINT;
  var MQL_MIN = 60; // nota minima de ICP para MQL (slide "ICP e qualificacao" do planejamento; validar com o Emerson)
  var DATA = window.PC_DATA || { projects: [], cats: [], locs: {} };

  window.dataLayer = window.dataLayer || [];
  function track(event, params) {
    var o = { event: event };
    for (var k in params) if (Object.prototype.hasOwnProperty.call(params, k)) o[k] = params[k];
    window.dataLayer.push(o);
  }

  /* ---------- atribuicao: UTMs e click IDs (primeiro toque da sessao) ---------- */
  var ATTR_KEYS = ["utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content", "gclid", "fbclid", "msclkid"];
  var attr = {};
  try { attr = JSON.parse(sessionStorage.getItem("pc_attr") || "{}"); } catch (e) { attr = {}; }
  (function () {
    var q = new URLSearchParams(location.search), found = false;
    ATTR_KEYS.forEach(function (k) { if (q.get(k)) found = true; });
    if (found && !attr._set) {
      ATTR_KEYS.forEach(function (k) { if (q.get(k)) attr[k] = q.get(k); });
      attr._set = 1;
    }
    if (!attr.landing_page) attr.landing_page = location.href.split("#")[0];
    if (!attr.referrer && doc.referrer) attr.referrer = doc.referrer;
    try { sessionStorage.setItem("pc_attr", JSON.stringify(attr)); } catch (e) {}
  })();

  /* ---------- header, menu e scrollspy ---------- */
  var hdr = $(".hdr"), burger = $(".burger"), mnav = $("#mnav");
  function onScroll() {
    hdr.classList.toggle("is-scrolled", window.scrollY > 8);
    if (window.scrollY < 400) $$(".nav a.on").forEach(function (a) { a.classList.toggle("on", false); });
    var bar = $(".mbar"), heroEnd = ($(".qb") || $(".hero")).getBoundingClientRect().bottom;
    var bid = $("#bid").getBoundingClientRect();
    var inBid = bid.top < window.innerHeight * 0.85 && bid.bottom > 0;
    if (bar) bar.classList.toggle("show", heroEnd < 0 && !inBid);
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  function setMenu(open) {
    burger.setAttribute("aria-expanded", open ? "true" : "false");
    burger.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    mnav.hidden = !open;
    doc.body.style.overflow = open ? "hidden" : "";
    if (open) { var a = $("a", mnav); if (a) a.focus(); }
  }
  burger.addEventListener("click", function () { setMenu(burger.getAttribute("aria-expanded") !== "true"); });
  mnav.addEventListener("click", function (e) { if (e.target.closest("a")) setMenu(false); });
  doc.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && !mnav.hidden) { setMenu(false); burger.focus(); }
  });
  window.addEventListener("resize", function () { if (window.innerWidth >= 1100 && !mnav.hidden) setMenu(false); });

  var navLinks = $$(".nav a");
  if ("IntersectionObserver" in window) {
    var spy = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        navLinks.forEach(function (a) { a.classList.toggle("on", a.getAttribute("href") === "#" + en.target.id); });
      });
    }, { rootMargin: "-45% 0px -50% 0px" });
    ["services", "projects", "process", "story", "faq"].forEach(function (id) { var el = doc.getElementById(id); if (el) spy.observe(el); });
  }

  /* ---------- revelar ao rolar e contadores ---------- */
  function countUp(el) {
    var end = parseFloat(el.getAttribute("data-count")), t0 = null, dur = 1100;
    if (REDUCED || !end) { el.textContent = el.getAttribute("data-count"); return; }
    function step(ts) {
      if (!t0) t0 = ts;
      var p = Math.min((ts - t0) / dur, 1), v = Math.round(end * (1 - Math.pow(1 - p, 3)));
      el.textContent = v;
      if (p < 1) requestAnimationFrame(step);
    }
    el.textContent = "0";
    requestAnimationFrame(step);
  }
  var revealEls = $$("[data-reveal]");
  if ("IntersectionObserver" in window && !REDUCED) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        var el = en.target;
        var sibs = Array.prototype.filter.call(el.parentNode.children, function (c) { return c.hasAttribute("data-reveal"); });
        var i = sibs.indexOf(el);
        el.style.transitionDelay = Math.min(Math.max(i, 0) * 70, 350) + "ms";
        el.classList.add("is-in");
        $$("[data-count]", el).forEach(countUp);
        io.unobserve(el);
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
    revealEls.forEach(function (el) { io.observe(el); });
  } else {
    revealEls.forEach(function (el) { el.classList.add("is-in"); });
    root.classList.add("no-anim");
  }

  /* ---------- portfolio: filtro, lista, mapa e modal ---------- */
  var CAT_LABEL = {};
  DATA.cats.forEach(function (c) { CAT_LABEL[c.id] = c.label; });
  var TAG = { hospitality: "Hospitality", restaurant: "Restaurant", retail: "Retail", franchise: "Multi-unit", multifamily: "Multi-family", institutional: "Office / institutional" };
  var byId = {};
  DATA.projects.forEach(function (p) { byId[p.id] = p; });
  function locLabel(p) {
    if (p.locs.length > 1) return p.locs.length + " locations · " + p.locs.map(function (l) { return (DATA.locs[l] || {}).label; }).join(" · ");
    return (DATA.locs[p.locs[0]] || {}).label || "";
  }
  function metaLine(p) {
    var bits = [p.locs.length > 1 ? p.locs.length + " locations" : locLabel(p)];
    if (p.rooms) bits.push(p.rooms + " rooms");
    else if (p.work) bits.push(p.work.toLowerCase());
    return bits.join(" · ");
  }
  function initials(name) {
    return name.replace(/[^A-Za-z0-9/ ]/g, "").split(" ").filter(Boolean).slice(0, 2).map(function (w) { return w[0]; }).join("").toUpperCase();
  }
  var esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); };

  var chipsEl = $("#chips"), listEl = $("#plist"), countEl = $("#pcount"), mapEl = $("#map"), tip = $("#map-tip");
  var current = "all";
  if (chipsEl && listEl) {
    DATA.cats.forEach(function (c) {
      var n = c.id === "all" ? DATA.projects.length : DATA.projects.filter(function (p) { return p.cat === c.id; }).length;
      var b = doc.createElement("button");
      b.type = "button"; b.className = "chip-b"; b.setAttribute("data-cat", c.id);
      b.setAttribute("aria-pressed", c.id === "all" ? "true" : "false");
      b.innerHTML = esc(c.label) + "<i>" + n + "</i>";
      b.addEventListener("click", function () { setFilter(c.id); });
      chipsEl.appendChild(b);
    });
    var order = DATA.projects.slice().sort(function (a, b) { return (b.featured ? 1 : 0) - (a.featured ? 1 : 0) || (b.img ? 1 : 0) - (a.img ? 1 : 0); });
    order.forEach(function (p) {
      var li = doc.createElement("li");
      li.setAttribute("data-cat", p.cat); li.setAttribute("data-id", p.id);
      var th = p.img ? '<span class="th"><img src="assets/img/' + esc(p.img) + '" alt="" loading="lazy" width="88" height="66"></span>'
                     : '<span class="th ph"><span>' + esc(initials(p.name)) + "</span></span>";
      li.innerHTML = '<button type="button" class="pc" data-open-project="' + esc(p.id) + '">' + th +
        '<span><b>' + esc(p.name) + '</b><span class="meta">' + esc(metaLine(p)) + "</span></span><em>" + esc(TAG[p.cat] || "") + "</em></button>";
      listEl.appendChild(li);
    });
    var more = doc.createElement("button");
    more.type = "button"; more.className = "btn btn-ghost pmore";
    listEl.parentNode.appendChild(more);
    more.addEventListener("click", function () {
      var clipped = listEl.classList.toggle("is-clipped");
      updateMore();
      if (!clipped) { var li7 = listEl.querySelectorAll("li:not([hidden])")[6]; if (li7) { var b7 = $("button", li7); if (b7) b7.focus(); } }
    });
    listEl.classList.add("is-clipped");
    function updateMore() {
      var vis = $$("li:not([hidden])", listEl), visible = vis.length;
      $$("li", listEl).forEach(function (li) { li.classList.remove("over"); });
      vis.forEach(function (li, i) { if (i >= 6) li.classList.add("over"); });
      more.hidden = visible <= 6;
      more.textContent = listEl.classList.contains("is-clipped") ? "Show all " + visible + " projects" : "Show fewer";
    }
    window.__pcUpdateMore = updateMore;
    setFilter("all", true);
  }
  function setFilter(cat, silent) {
    current = cat;
    $$(".chip-b", chipsEl).forEach(function (b) { b.setAttribute("aria-pressed", b.getAttribute("data-cat") === cat ? "true" : "false"); });
    var shown = 0;
    $$("li", listEl).forEach(function (li) {
      var ok = cat === "all" || li.getAttribute("data-cat") === cat;
      li.hidden = !ok; if (ok) shown++;
    });
    $$(".pin", mapEl).forEach(function (pin) {
      var ids = pin.getAttribute("data-ids").split(" ");
      var ok = cat === "all" || ids.some(function (id) { return byId[id] && byId[id].cat === cat; });
      pin.classList.toggle("dim", !ok);
    });
    countEl.textContent = "Showing " + shown + (cat === "all" ? " projects" : " · " + (CAT_LABEL[cat] || cat));
    listEl.classList.add("is-clipped");
    if (window.__pcUpdateMore) window.__pcUpdateMore();
    if (window.innerWidth >= 1100 && listEl.scrollHeight > listEl.clientHeight + 8) countEl.textContent += " · scroll the list";
    hideTip();
    if (!silent) track("project_filter", { filter: cat });
  }

  function pinsFor(id) { return $$(".pin", mapEl).filter(function (pin) { return pin.getAttribute("data-ids").split(" ").indexOf(id) > -1; }); }
  function hot(id, on) {
    pinsFor(id).forEach(function (pin) { pin.classList.toggle("hot", on); });
    var b = listEl && $('[data-open-project="' + id + '"]', listEl); if (b) b.classList.toggle("hot", on);
  }
  function showTip(pin) {
    var ids = pin.getAttribute("data-ids").split(" ").filter(function (id) { return current === "all" || (byId[id] && byId[id].cat === current); });
    var loc = (DATA.locs[pin.getAttribute("data-loc")] || {}).label || "";
    var names = ids.map(function (id) { return byId[id] ? byId[id].name : id; });
    tip.innerHTML = esc(names.slice(0, 3).join(" · ")) + (names.length > 3 ? " +" + (names.length - 3) : "") + "<small>" + esc(loc) + " · tap to open</small>";
    var mr = mapEl.getBoundingClientRect(), pr = pin.getBoundingClientRect();
    tip.style.left = Math.max(80, Math.min(mr.width - 80, pr.left - mr.left + pr.width / 2)) + "px";
    tip.style.top = (pr.top - mr.top) + "px";
    tip.hidden = false;
  }
  function hideTip() { if (tip) tip.hidden = true; }
  if (mapEl) {
    $$(".pin", mapEl).forEach(function (pin) {
      var ids = pin.getAttribute("data-ids").split(" ");
      pin.addEventListener("mouseenter", function () { showTip(pin); ids.forEach(function (id) { hot(id, true); }); });
      pin.addEventListener("mouseleave", function () { hideTip(); ids.forEach(function (id) { hot(id, false); }); });
      pin.addEventListener("focus", function () { showTip(pin); });
      pin.addEventListener("blur", hideTip);
      function open() {
        var vis = ids.filter(function (id) { return current === "all" || (byId[id] && byId[id].cat === current); });
        if (vis.length === 1) openProject(vis[0]);
        else {
          var first = listEl && $('[data-open-project="' + vis[0] + '"]', listEl);
          vis.forEach(function (id) { hot(id, true); });
          setTimeout(function () { vis.forEach(function (id) { hot(id, false); }); }, 1800);
          if (first) { listEl.classList.remove("is-clipped"); if (window.__pcUpdateMore) window.__pcUpdateMore(); first.scrollIntoView({ behavior: REDUCED ? "auto" : "smooth", block: "nearest" }); first.focus({ preventScroll: true }); }
        }
      }
      pin.addEventListener("click", open);
      pin.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); open(); } });
    });
  }
  if (listEl) {
    listEl.addEventListener("mouseover", function (e) { var b = e.target.closest(".pc"); if (b) pinsFor(b.getAttribute("data-open-project")).forEach(function (p) { p.classList.add("hot"); }); });
    listEl.addEventListener("mouseout", function (e) { var b = e.target.closest(".pc"); if (b) pinsFor(b.getAttribute("data-open-project")).forEach(function (p) { p.classList.remove("hot"); }); });
  }

  var pm = $("#pm"), lastFocus = null, PREFILL_BY_CAT = { hospitality: "hotel-renovation", restaurant: "restaurant", retail: "retail", franchise: "franchise-rollout", multifamily: "multifamily", institutional: "commercial-fit-out" };
  function openProject(id) {
    var p = byId[id]; if (!p || !pm) return;
    lastFocus = doc.activeElement;
    $("#pm-media").innerHTML = p.img
      ? '<img src="assets/img/' + esc(p.img) + '" alt="' + esc(p.name + ", " + locLabel(p)) + '">'
      : '<div class="ph"><b>' + esc(p.name) + "</b><span>Project photo pending</span></div>";
    $("#pm-cat").textContent = (CAT_LABEL[p.cat] || "") + " · " + p.work;
    $("#pm-t").textContent = p.name;
    $("#pm-loc").textContent = locLabel(p);
    var facts = [];
    if (p.rooms) facts.push(["Rooms", p.rooms, ""]);
    if (p.levels) facts.push(["Levels", p.levels, ""]);
    if (p.units) facts.push(["Locations", p.units, ""]);
    if (p.year) facts.push(["Timeline", p.year, "sm"]);
    if (p.client) facts.push(["Client", p.client, "sm"]);
    $("#pm-facts").innerHTML = facts.map(function (f) { return "<div><dt>" + esc(f[0]) + '</dt><dd class="' + f[2] + '">' + esc(f[1]) + "</dd></div>"; }).join("");
    $("#pm-scope").innerHTML = p.scope.map(function (s) { return "<li>" + esc(s) + "</li>"; }).join("");
    $("#pm-src").textContent = "Source: " + p.src + ". Client and brand names pending approval.";
    $("#pm-cta").setAttribute("data-prefill", PREFILL_BY_CAT[p.cat] || "");
    if (typeof pm.showModal === "function") pm.showModal(); else pm.setAttribute("open", "");
    track("view_case", { project_id: p.id, project_category: p.cat });
  }
  function closeProject() {
    if (!pm) return;
    if (typeof pm.close === "function") pm.close(); else pm.removeAttribute("open");
    if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
  }
  if (pm) {
    pm.addEventListener("click", function (e) {
      if (e.target === pm) closeProject();
      var c = e.target.closest("[data-close]");
      if (c) {
        var pre = c.getAttribute("data-prefill");
        closeProject();
        if (c.id === "pm-cta") { e.preventDefault(); goBid(pre); }
      }
    });
    pm.addEventListener("cancel", function (e) { e.preventDefault(); closeProject(); });
  }
  doc.addEventListener("click", function (e) {
    var o = e.target.closest("[data-open-project]");
    if (o) { e.preventDefault(); openProject(o.getAttribute("data-open-project")); return; }
    var f = e.target.closest("[data-filter]");
    if (f) { e.preventDefault(); setFilter(f.getAttribute("data-filter")); scrollToId("projects"); return; }
    var pre = e.target.closest("[data-prefill]");
    if (pre && pre.id !== "pm-cta") { e.preventDefault(); goBid(pre.getAttribute("data-prefill")); return; }
    var fq = e.target.closest("[data-open-faq]");
    if (fq) {
      e.preventDefault();
      var d = doc.getElementById(fq.getAttribute("data-open-faq"));
      if (d) { d.open = true; scrollToId(d.id); d.classList.remove("flash"); void d.offsetWidth; d.classList.add("flash"); }
      return;
    }
    var t = e.target.closest("[data-track]");
    if (t) track(t.getAttribute("data-track"), { link_url: t.getAttribute("href"), location: (t.closest("section,header,footer,nav") || {}).className || "" });
  });
  function scrollToId(id) {
    var el = doc.getElementById(id); if (!el) return;
    el.scrollIntoView({ behavior: REDUCED ? "auto" : "smooth", block: "start" });
  }

  /* ---------- formularios ---------- */
  var MAX_MB = 25, MAX_FILES = 10;
  var OK_EXT = /\.(pdf|dwg|dxf|jpe?g|png|zip)$/i;
  function fmtSize(b) { return b > 1048576 ? (b / 1048576).toFixed(1) + " MB" : Math.max(1, Math.round(b / 1024)) + " KB"; }
  function setErr(field, msg) {
    var id = field.getAttribute("aria-describedby"), box = id && doc.getElementById(id.split(" ")[0]);
    if (msg) field.setAttribute("aria-invalid", "true"); else field.removeAttribute("aria-invalid");
    if (box && box.classList.contains("err")) box.textContent = msg || "";
  }
  function check(field) {
    var v = (field.value || "").trim(), msg = "";
    if (field.required && !v) msg = field.tagName === "SELECT" ? "Please choose an option." : "Please fill this in.";
    else if (field.type === "email" && v && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)) msg = "Enter a valid email, like name@company.com.";
    else if (field.type === "tel" && v && v.replace(/\D/g, "").length < 10) msg = "Enter a phone number with area code.";
    setErr(field, msg);
    return !msg;
  }
  function checkAll(scope) {
    var bad = null;
    $$("input[required],select[required],textarea[required],input[type=email],input[type=tel]", scope).forEach(function (f) {
      if (!check(f) && !bad) bad = f;
    });
    if (bad) bad.focus();
    return !bad;
  }
  $$("#bid-form input, #bid-form select, #bid-form textarea, #quick-bid select, #lm-form input").forEach(function (f) {
    f.addEventListener("blur", function () { if (f.value || f.getAttribute("aria-invalid")) check(f); });
    f.addEventListener("input", function () { if (f.getAttribute("aria-invalid")) check(f); });
    f.addEventListener("change", function () { if (f.getAttribute("aria-invalid")) check(f); });
  });

  // arquivos: lista com remover, arrastar e soltar
  function bindFiles(input, list, errBox) {
    if (!input) return;
    function render() {
      if (!list) return;
      list.innerHTML = "";
      Array.prototype.forEach.call(input.files, function (f, i) {
        var li = doc.createElement("li");
        li.innerHTML = "<span>" + esc(f.name) + "</span><small>" + fmtSize(f.size) + '</small><button type="button" aria-label="Remove ' + esc(f.name) + '">×</button>';
        $("button", li).addEventListener("click", function () { removeAt(i); });
        list.appendChild(li);
      });
    }
    function removeAt(idx) {
      if (typeof DataTransfer === "undefined") { input.value = ""; render(); return; }
      var dt = new DataTransfer();
      Array.prototype.forEach.call(input.files, function (f, i) { if (i !== idx) dt.items.add(f); });
      input.files = dt.files; render();
    }
    function validate() {
      var msg = "";
      if (input.files.length > MAX_FILES) msg = "Up to " + MAX_FILES + " files, please.";
      Array.prototype.forEach.call(input.files, function (f) {
        if (!msg && f.size > MAX_MB * 1048576) msg = f.name + " is larger than " + MAX_MB + " MB. Send a link in the notes instead.";
        if (!msg && !OK_EXT.test(f.name)) msg = f.name + ": use PDF, DWG, DXF, JPG, PNG or ZIP.";
      });
      if (errBox) errBox.textContent = msg;
      return !msg;
    }
    input.addEventListener("change", function () { validate(); render(); });
    input._render = render; input._validate = validate;
    var drop = input.closest(".drop");
    if (drop) {
      ["dragenter", "dragover"].forEach(function (ev) { drop.addEventListener(ev, function (e) { e.preventDefault(); drop.classList.add("over"); }); });
      ["dragleave", "drop"].forEach(function (ev) { drop.addEventListener(ev, function () { drop.classList.remove("over"); }); });
    }
  }
  var qbFiles = $("#qb-files"), fFiles = $("#f-files");
  bindFiles(fFiles, $('[data-files-for="f-files"]'), $("#f-files-err"));
  if (qbFiles) qbFiles.addEventListener("change", function () {
    var n = qbFiles.files.length, lab = $("[data-files-label]");
    lab.textContent = n ? (n === 1 ? qbFiles.files[0].name : n + " files selected") : "Upload files";
  });

  // nota de ICP: soma data-score das opcoes escolhidas (pesos do slide de ICP; total 100)
  function icp(form) {
    var s = 0;
    $$("[data-icp]", form).forEach(function (sel) {
      var o = sel.options[sel.selectedIndex];
      if (o && o.getAttribute("data-score")) s += parseInt(o.getAttribute("data-score"), 10) || 0;
    });
    var type = ($("#f-type") || {}).value;
    var tier = type === "residential" ? "out_of_target" : (s >= MQL_MIN ? "mql" : (s >= 40 ? "nurture" : "out_of_target"));
    return { score: s, tier: tier };
  }

  // passos do formulario principal
  var bidForm = $("#bid-form");
  var steps = bidForm ? $$(".step", bidForm) : [];
  var prog = bidForm ? $$(".prog li", bidForm) : [];
  function goStep(n, focus) {
    steps.forEach(function (s) { s.hidden = s.getAttribute("data-step") !== String(n); });
    prog.forEach(function (li, i) { li.classList.toggle("on", i === n - 1); li.classList.toggle("done", i < n - 1); });
    if (focus) {
      var f = $("input:not([type=hidden]):not(.hp), select, textarea", steps[n - 1]);
      if (f) f.focus({ preventScroll: true });
    }
  }
  if (bidForm) {
    $("[data-next]", bidForm).addEventListener("click", function () {
      var ok = checkAll(steps[0]) && (!fFiles || fFiles._validate());
      if (ok) { goStep(2, true); track("bid_step_2", { project_type: $("#f-type").value }); }
    });
    $("[data-back]", bidForm).addEventListener("click", function () { goStep(1, true); });
  }

  var STATES = { "new jersey": "NJ", "nj": "NJ", "new york": "NY", "ny": "NY", "pennsylvania": "PA", "pa": "PA", "connecticut": "CT", "ct": "CT" };
  function goBid(projectType, extra) {
    if (projectType && $("#f-type")) { $("#f-type").value = projectType; setErr($("#f-type"), ""); }
    if (extra) {
      if (extra.location) {
        var parts = extra.location.split(","), city = parts[0].trim(), st = (parts[1] || "").trim().toLowerCase();
        if (city) $("#f-city").value = city;
        var guess = STATES[st] || STATES[extra.location.trim().toLowerCase()];
        if (guess) $("#f-state").value = guess;
      }
      if (extra.start) $("#f-start").value = extra.start;
      if (extra.files && extra.files.length && fFiles && typeof DataTransfer !== "undefined") {
        var dt = new DataTransfer();
        Array.prototype.forEach.call(extra.files, function (f) { dt.items.add(f); });
        fFiles.files = dt.files; fFiles._validate(); fFiles._render();
      }
    }
    resetSuccess();
    var needStep1 = !$("#f-city").value || !$("#f-state").value || !$("#f-type").value;
    goStep(needStep1 ? 1 : 2, false);
    scrollToId("bid");
    setTimeout(function () {
      var target = needStep1 ? ($("#f-type").value ? ($("#f-city").value ? $("#f-state") : $("#f-city")) : $("#f-type")) : $("#f-name");
      if (target) target.focus({ preventScroll: true });
    }, REDUCED ? 0 : 650);
  }

  var qb = $("#quick-bid");
  if (qb) qb.addEventListener("submit", function (e) {
    e.preventDefault();
    if (!check($("#qb-type"))) { $("#qb-type").focus(); return; }
    track("bid_start", { project_type: $("#qb-type").value, source: "quick_bar" });
    goBid($("#qb-type").value, { location: $("#qb-loc").value, start: $("#qb-start").value, files: qbFiles ? qbFiles.files : null });
  });

  function addHidden(fd, form) {
    var sc = icp(form);
    ATTR_KEYS.concat(["landing_page", "referrer"]).forEach(function (k) { if (attr[k]) fd.append(k, attr[k]); });
    fd.append("icp_score", sc.score); fd.append("icp_tier", sc.tier);
    fd.append("page_url", location.href); fd.append("submitted_at", new Date().toISOString());
    return sc;
  }
  function send(fd) {
    if (PREVIEW) {
      var dump = {};
      fd.forEach(function (v, k) { dump[k] = v instanceof File ? v.name + " (" + fmtSize(v.size) + ")" : v; });
      console.info("[Premium Contractors · preview] payload that would be sent:", dump);
      return new Promise(function (res) { setTimeout(res, 700); });
    }
    return fetch(ENDPOINT, { method: "POST", body: fd }).then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); });
  }

  var bidOk = $("#bid-ok"), bidStatus = $("#bid-status");
  function resetSuccess() {
    if (bidOk && !bidOk.hidden) { bidOk.hidden = true; bidForm.hidden = false; }
  }
  if (bidForm) bidForm.addEventListener("submit", function (e) {
    e.preventDefault();
    if (!checkAll(steps[1])) return;
    if (!checkAll(steps[0]) || (fFiles && !fFiles._validate())) { goStep(1, false); checkAll(steps[0]); return; }
    var btn = $('button[type="submit"]', bidForm), label = btn.innerHTML;
    var fd = new FormData(bidForm);
    if (fd.get("company_website")) { showBidOk(); return; } // honeypot: robo, finge sucesso
    fd.delete("company_website");
    var sc = addHidden(fd, bidForm);
    btn.disabled = true; btn.textContent = "Sending…"; bidStatus.textContent = "";
    send(fd).then(function () {
      track("form_submit", { form: "bid", project_type: fd.get("project_type"), state: fd.get("state"), icp_score: sc.score, icp_tier: sc.tier });
      if (sc.tier === "mql") track("form_submit_qualificado", { form: "bid", project_type: fd.get("project_type"), icp_score: sc.score });
      showBidOk();
    }).catch(function () {
      bidStatus.textContent = "We could not send your project right now. Please call (973) 204-2310 or try again in a minute.";
    }).then(function () { btn.disabled = false; btn.innerHTML = label; });
  });
  function showBidOk() {
    var first = (($("#f-name") || {}).value || "").trim().split(" ")[0];
    $("[data-first-name]", bidOk).textContent = first || "thanks";
    $$(".demo-note", bidOk).forEach(function (n) { n.hidden = !PREVIEW; });
    bidForm.hidden = true; bidOk.hidden = false; bidOk.focus();
  }
  var again = bidOk && $("[data-reset]", bidOk);
  if (again) again.addEventListener("click", function () {
    bidForm.reset();
    if (fFiles && fFiles._render) fFiles._render();
    $$("[aria-invalid]", bidForm).forEach(function (f) { setErr(f, ""); });
    bidOk.hidden = true; bidForm.hidden = false; goStep(1, true);
  });

  // ima de leads (checklist)
  var lm = $("#lm-form"), lmOk = $("#lm-ok");
  if (lm) lm.addEventListener("submit", function (e) {
    e.preventDefault();
    var email = $("#lm-email");
    if (!check(email)) { email.focus(); return; }
    var fd = new FormData(lm);
    if (fd.get("company_website")) { lm.hidden = true; lmOk.hidden = false; return; }
    fd.delete("company_website"); fd.append("form", "bid_ready_checklist");
    ATTR_KEYS.concat(["landing_page", "referrer"]).forEach(function (k) { if (attr[k]) fd.append(k, attr[k]); });
    var btn = $("button", lm), label = btn.innerHTML; btn.disabled = true; btn.textContent = "Sending…";
    send(fd).then(function () {
      track("lead_magnet_submit", { form: "bid_ready_checklist" });
      $$(".demo-note", lmOk).forEach(function (n) { n.hidden = !PREVIEW; });
      lm.hidden = true; lmOk.hidden = false; lmOk.focus();
    }).catch(function () {
      $("#lm-email-err").textContent = "Something went wrong. Open the checklist directly: it is free.";
      lm.insertAdjacentHTML("beforeend", ' <a class="btn btn-b" href="checklist.html" target="_blank" rel="noopener">Open the checklist</a>');
    }).then(function () { btn.disabled = false; btn.innerHTML = label; });
  });

  /* ---------- rodape ---------- */
  $$("[data-year]").forEach(function (el) { el.textContent = new Date().getFullYear(); });
})();
