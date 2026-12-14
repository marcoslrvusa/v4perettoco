/* Biblioteca de aprovacao. Estado fica no navegador de quem aprova (localStorage); a lista sai pelo botao "Copiar lista". */
(function () {
  var KEY = 'cc-lib-v1', LIB = window.LIB || [], page = document.body.dataset.page;
  var bySlug = {}; LIB.forEach(function (i) { bySlug[i.slug] = i; });
  function load() { try { return JSON.parse(localStorage.getItem(KEY) || '{}'); } catch (e) { return {}; } }
  function save(s) { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) {} }
  var S = load();
  function st(slug) { return (S[slug] && S[slug].s) || ''; }
  function toast(t) { var el = document.querySelector('.toast'); if (!el) return; el.textContent = t; el.classList.add('on'); setTimeout(function () { el.classList.remove('on'); }, 1800); }
  function counts() {
    var c = { approved: 0, adjust: 0, refused: 0, pending: 0, total: 0 };
    LIB.forEach(function (i) { if (i.status !== 'ready') return; c.total++; var s = st(i.slug); if (s) c[s]++; else c.pending++; });
    return c;
  }
  function paint() {
    document.querySelectorAll('[data-slug]').forEach(function (el) {
      var i = bySlug[el.dataset.slug]; if (!i || i.status !== 'ready') return;
      var s = st(i.slug);
      if (el.classList.contains('card')) el.dataset.s = s;
      if (el.classList.contains('cell')) { el.classList.remove('approved', 'adjust', 'refused', 'ready'); el.classList.add(s || 'ready'); }
      el.querySelectorAll('.btn[data-a]').forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.a === s ? 'true' : 'false'); });
    });
    var c = counts(), d = document.querySelector('.dock');
    if (d) { d.querySelector('[data-c=approved]').textContent = c.approved; d.querySelector('[data-c=adjust]').textContent = c.adjust; d.querySelector('[data-c=refused]').textContent = c.refused; d.querySelector('[data-c=pending]').textContent = c.pending; }
  }
  function set(slug, a) {
    S[slug] = S[slug] || {}; S[slug].s = (S[slug].s === a) ? '' : a; save(S); paint();
    var n = document.querySelector('.note'); if (n && page === 'art') n.style.display = (S[slug].s === 'adjust' || S[slug].s === 'refused') ? 'block' : 'none';
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest('.btn[data-a]'); if (b) { var host = b.closest('[data-slug]'); set(host.dataset.slug, b.dataset.a); }
  });
  function report() {
    var out = ['Biblioteca de aprovação · Clear Choice Shower Door', ''], g = { approved: [], adjust: [], refused: [] };
    LIB.forEach(function (i) { var s = st(i.slug); if (g[s]) g[s].push(i); });
    var names = { approved: 'APROVADOS', adjust: 'AJUSTAR', refused: 'RECUSADOS' };
    ['approved', 'adjust', 'refused'].forEach(function (k) {
      out.push(names[k] + ' (' + g[k].length + ')');
      g[k].forEach(function (i) { var n = (S[i.slug] && S[i.slug].note) ? ': ' + S[i.slug].note.replace(/\s+/g, ' ') : ''; out.push('- [' + i.v + '] ' + i.title + ' (' + i.slug + ')' + n); });
      out.push('');
    });
    out.push('PENDENTES: ' + counts().pending);
    return out.join('\n');
  }
  function csv() {
    var rows = [['vertical', 'slug', 'titulo', 'status', 'comentario']];
    LIB.forEach(function (i) { if (i.status !== 'ready') return; rows.push([i.v, i.slug, i.title, st(i.slug) || 'pendente', (S[i.slug] && S[i.slug].note) || '']); });
    return rows.map(function (r) { return r.map(function (x) { return '"' + String(x).replace(/"/g, '""') + '"'; }).join(','); }).join('\n');
  }
  var copy = document.getElementById('copy'), dl = document.getElementById('dl'), clr = document.getElementById('clr');
  if (copy) copy.onclick = function () { var t = report(); (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(function () { toast('Lista copiada. Cole no WhatsApp ou e-mail.'); }, function () { window.prompt('Copie a lista:', t); }); };
  if (dl) dl.onclick = function () { var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['﻿' + csv()], { type: 'text/csv' })); a.download = 'aprovacao-clear-choice.csv'; a.click(); };
  if (clr) clr.onclick = function () { if (confirm('Limpar todas as marcações deste navegador?')) { S = {}; save(S); paint(); toast('Marcações limpas'); } };

  if (page === 'index') {
    var tip = document.createElement('div'); tip.className = 'tip'; document.body.appendChild(tip);
    document.querySelectorAll('.cell').forEach(function (c) {
      c.addEventListener('mouseenter', function () { tip.innerHTML = c.dataset.t; tip.classList.add('on'); });
      c.addEventListener('mousemove', function (e) { tip.style.left = Math.min(e.clientX + 14, innerWidth - 320) + 'px'; tip.style.top = (e.clientY + 16) + 'px'; });
      c.addEventListener('mouseleave', function () { tip.classList.remove('on'); });
    });
    var fv = 'all', fs = 'all', q = '';
    function apply() {
      document.querySelectorAll('.vsec').forEach(function (v) {
        var any = false;
        v.querySelectorAll('.card').forEach(function (c) {
          var i = bySlug[c.dataset.slug], s = st(c.dataset.slug), ok = true;
          if (fs === 'ready') ok = i.status === 'ready' && !s; else if (fs === 'live') ok = i.status === 'live'; else if (fs === 'wip') ok = i.status === 'wip'; else if (fs === 'done') ok = !!s;
          if (q && (i.title + ' ' + i.kw + ' ' + i.slug).toLowerCase().indexOf(q) < 0) ok = false;
          c.style.display = ok ? '' : 'none'; if (ok) any = true;
        });
        v.style.display = ((fv === 'all' || fv === v.dataset.v) && any) ? '' : 'none';
      });
    }
    document.querySelectorAll('.chip[data-fv]').forEach(function (b) { b.onclick = function () { fv = b.dataset.fv; document.querySelectorAll('.chip[data-fv]').forEach(function (x) { x.setAttribute('aria-pressed', x === b); }); apply(); }; });
    document.querySelectorAll('.chip[data-fs]').forEach(function (b) { b.onclick = function () { fs = b.dataset.fs; document.querySelectorAll('.chip[data-fs]').forEach(function (x) { x.setAttribute('aria-pressed', x === b); }); apply(); }; });
    var si = document.querySelector('.search'); if (si) si.oninput = function () { q = si.value.trim().toLowerCase(); apply(); };
    document.querySelectorAll('[data-count]').forEach(function (el) {
      var to = +el.dataset.count, t0 = performance.now();
      (function tick(t) { var p = Math.min(1, (t - t0) / 1400); el.textContent = Math.round(to * (1 - Math.pow(1 - p, 3))); if (p < 1) requestAnimationFrame(tick); })(t0);
    });
  }
  if (page === 'art') {
    var slug = document.body.dataset.slug, ta = document.querySelector('.note textarea');
    if (ta) { ta.value = (S[slug] && S[slug].note) || ''; ta.oninput = function () { S[slug] = S[slug] || {}; S[slug].note = ta.value; save(S); }; }
    var n = document.querySelector('.note'); if (n) n.style.display = (st(slug) === 'adjust' || st(slug) === 'refused') ? 'block' : 'none';
  }
  paint();
})();
