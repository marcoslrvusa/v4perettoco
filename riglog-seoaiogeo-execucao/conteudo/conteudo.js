/* Biblioteca editorial RigLog × V4 — filtros, dossiê, aprovação por pauta e em lote.
   Decisões ficam no navegador (localStorage) e são enviadas por e-mail via FormSubmit. */
(function () {
  'use strict';
  var DATA;
  try { DATA = JSON.parse(document.getElementById('pautas-data').textContent); } catch (e) { return; }

  var KEY = 'riglog-conteudo-v1';
  var ENDPOINT = 'https://formsubmit.co/ajax/marcosluciano.rodrigues@v4company.com';
  var PRE = 'RigLog · Plano editorial · ';
  var MAIL = 'marcosluciano.rodrigues@v4company.com';
  var LAB = { aprovado: 'APROVADO', ajustar: 'APROVADO COM AJUSTE', rejeitado: 'REJEITADO' };
  var LBL = { aprovado: 'Aprovado', ajustar: 'Aprovado c/ ajuste', rejeitado: 'Rejeitado' };
  var FN = { BOFU: 'Fundo de funil', MOFU: 'Meio de funil', TOFU: 'Topo de funil' };
  var MS = { 1: 'Mês 1', 2: 'Mês 2', 3: 'Mês 3' };
  var ORD = { BOFU: 0, MOFU: 1, TOFU: 2 };

  var st = {};
  try { st = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { st = {}; }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) {} }

  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function norm(s) {
    return String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  }
  function $(s, c) { return (c || document).querySelector(s); }
  function $$(s, c) { return [].slice.call((c || document).querySelectorAll(s)); }

  var byId = {};
  DATA.forEach(function (d) { byId[d.id] = d; });

  var F = { q: '', mes: 'all', funil: 'all', vertical: 'all', status: 'all', sort: 'prio' };
  var limit = 60;
  var grid = $('#grid');
  var more = $('#more');
  var cnt = $('#cnt');
  var decEl = $('#dec');

  /* ------------------------------------------------------------ filtros */
  function filtered() {
    var q = norm(F.q.trim());
    var list = DATA.filter(function (d) {
      if (F.mes !== 'all' && String(d.mes) !== F.mes) return false;
      if (F.funil !== 'all' && d.funil !== F.funil) return false;
      if (F.vertical !== 'all' && d.vid !== F.vertical) return false;
      if (q) {
        var hay = norm(d.id + ' ' + d.titulo + ' ' + d.vertical + ' ' + d.code + ' ' + d.consulta);
        if (hay.indexOf(q) < 0) return false;
      }
      var v = (st[d.id] || {}).v || '';
      if (F.status === 'pendente' && v) return false;
      if (F.status === 'decidido' && !v) return false;
      if (F.status !== 'all' && F.status !== 'pendente' && F.status !== 'decidido' && v !== F.status) return false;
      return true;
    });
    list.sort(function (a, b) {
      if (F.sort === 'az') return a.titulo.localeCompare(b.titulo, 'pt-BR');
      if (F.sort === 'id') return a.id < b.id ? -1 : 1;
      if (a.mes !== b.mes) return a.mes - b.mes;
      if (ORD[a.funil] !== ORD[b.funil]) return ORD[a.funil] - ORD[b.funil];
      return a.id < b.id ? -1 : 1;
    });
    return list;
  }

  function cardHTML(d) {
    var v = (st[d.id] || {}).v || '';
    return '<article class="sp ac" data-id="' + d.id + '" tabindex="0" role="button" aria-label="Abrir a pauta ' + d.id + '">' +
      '<div class="t"><span class="id">' + d.id + '</span><span class="pill F-' + d.funil + '">' + d.funil + '</span></div>' +
      '<h3>' + esc(d.titulo) + '</h3>' +
      '<div class="kw">Consulta-alvo: <b>' + esc(d.consulta) + '</b></div>' +
      '<div class="ft"><span>' + MS[d.mes] + '</span><span>' + esc(d.code) + '</span>' +
      '<span class="' + (d.funil === 'BOFU' ? 'p1' : '') + '">' + esc(d.prioridade) + '</span>' +
      '<span class="dec ' + (v || '') + '">' + (v ? LBL[v] : 'Pendente') + '</span></div>' +
      '</article>';
  }

  function render() {
    var list = filtered();
    grid.innerHTML = list.slice(0, limit).map(cardHTML).join('') ||
      '<div class="empty">Nenhuma pauta com esses filtros.<br><button class="btn" type="button" id="empty-reset" style="margin-top:16px">Limpar filtros</button></div>';
    if (more) more.style.display = list.length > limit ? 'flex' : 'none';
    if (cnt) {
      cnt.innerHTML = 'Mostrando <b>' + Math.min(limit, list.length) + '</b> de ' + list.length +
        ' pautas' + (list.length !== DATA.length ? ' filtradas' : ' no plano');
    }
    var er = $('#empty-reset');
    if (er) er.onclick = reset;
    updateCounts();
  }

  function counts() {
    var a = 0, d = 0, j = 0, r = 0;
    DATA.forEach(function (x) {
      var v = (st[x.id] || {}).v;
      if (!v) return;
      d++;
      if (v === 'aprovado') a++;
      else if (v === 'ajustar') j++;
      else if (v === 'rejeitado') r++;
    });
    return { a: a, d: d, j: j, r: r };
  }

  function updateCounts() {
    var c = counts();
    if (decEl) decEl.innerHTML = '<b>' + c.d + '</b> decididas · <b>' + c.a + '</b> aprovadas';
    var ap = $('#stg-ap'), bar = $('#stg-ap-bar');
    if (ap) ap.textContent = c.a;
    if (bar) bar.style.width = (c.a / DATA.length * 100) + '%';
    var sum = $('#sum');
    if (sum) {
      sum.innerHTML = '<b>' + c.d + '</b> de ' + DATA.length + ' com decisão · ' +
        '<b>' + c.a + '</b> aprovadas · <b>' + c.j + '</b> com ajuste · <b>' + c.r + '</b> rejeitadas';
    }
  }

  function syncFilters() {
    var q = $('#q'), fm = $('#fm'), ff = $('#ff'), fv = $('#fv'), fs = $('#fs'), so = $('#so');
    if (q) q.value = F.q;
    if (fm) fm.value = F.mes;
    if (ff) ff.value = F.funil;
    if (fv) fv.value = F.vertical;
    if (fs) fs.value = F.status;
    if (so) so.value = F.sort;
  }

  function reset() {
    F = { q: '', mes: 'all', funil: 'all', vertical: 'all', status: 'all', sort: 'prio' };
    limit = 60;
    syncFilters();
    render();
  }

  function scrollToLib() {
    var el = document.getElementById('biblioteca');
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  /* ------------------------------------------------------------ drawer */
  var ov = $('#ov'), dw = $('#dw'), dwc = $('#dwc');
  var cur = null;

  function drawerHTML(d) {
    var estrutura = (d.estrutura || []).map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('');
    return '<div class="meta"><span>' + d.id + '</span><span>' + MS[d.mes] + '</span><span>' + esc(d.vertical) + '</span>' +
      '<span>' + FN[d.funil] + '</span><span>Intenção ' + esc(d.intencao) + '</span><span>' + esc(d.formato) + '</span></div>' +
      '<h2>' + esc(d.titulo) + '</h2>' +
      '<div class="kwl"><span class="chip">' + esc(d.prioridade) + '</span><span class="chip">' + esc(d.code) + '</span><span class="chip">' + esc(d.palavras) + ' palavras</span></div>' +
      '<h4>Resposta rápida (briefing)</h4><p>' + esc(d.quick) + '</p>' +
      '<h4>Estrutura do artigo</h4><ol>' + estrutura + '</ol>' +
      '<h4>Prova necessária · validar com o cliente</h4><div class="box warn"><p>' + esc(d.prova) + '</p></div>' +
      '<h4>Risco editorial</h4><p>' + esc(d.risco) + '</p>' +
      '<h4>Destino</h4><div class="box"><p><b>Página-alvo:</b> <a href="' + esc(d.pagina_alvo) + '" target="_blank" rel="noopener">' + esc(d.pagina_alvo.replace('https://riglog.com.br', '')) + '</a><br>' +
      '<b>URL do artigo:</b> ' + esc(d.url_artigo) + '<br><b>CTA:</b> ' + esc(d.cta) + '</p>' +
      '<p style="margin-top:10px"><b>Relacionado:</b> <a href="#' + d.rel + '" data-open="' + d.rel + '">' + d.rel + ' · ' + esc(d.rel_titulo) + '</a></p></div>' +
      '<div class="apvw" id="apv-' + d.id + '"><h5>Aprovação desta pauta</h5>' +
      '<p class="s">A decisão fica salva neste navegador e o envio chega por e-mail ao time da V4.</p>' +
      '<div class="o3"><button type="button" data-v="aprovado">Aprovar</button><button type="button" data-v="ajustar">Aprovar com ajuste</button><button type="button" data-v="rejeitado">Rejeitar</button></div>' +
      '<textarea aria-label="Comentário da pauta" placeholder="Comentário (obrigatório para Aprovar com ajuste ou Rejeitar)"></textarea>' +
      '<div class="row"><input type="text" placeholder="Seu nome" aria-label="Seu nome" autocomplete="name"><button type="button" class="send">Enviar</button></div>' +
      '<div class="msg" role="status"></div></div>';
  }

  function openDrawer(id) {
    var d = byId[id];
    if (!d) return;
    cur = id;
    dwc.innerHTML = drawerHTML(d);
    paintBox();
    dw.classList.add('on');
    if (ov) ov.classList.add('on');
    dw.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    var x = $('#x');
    if (x) x.focus();
    if (history.replaceState) history.replaceState(null, '', '#' + id);
  }

  function closeDrawer() {
    cur = null;
    dw.classList.remove('on');
    if (ov) ov.classList.remove('on');
    dw.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
    if (location.hash && history.replaceState) history.replaceState(null, '', location.pathname + location.search);
  }

  function paintBox() {
    if (!cur) return;
    var box = $('#apv-' + cur);
    if (!box) return;
    var s = st[cur] || {};
    $$('.o3 button', box).forEach(function (b) {
      b.classList.toggle('on', b.getAttribute('data-v') === s.v);
    });
    var ta = $('textarea', box);
    if (ta && document.activeElement !== ta) ta.value = s.c || '';
    var nm = $('input[type=text]', box);
    if (nm) nm.value = st._name || '';
  }

  function show(el, text, cls) {
    if (!el) return;
    el.className = 'msg show' + (cls ? ' ' + cls : '');
    el.innerHTML = text;
  }

  function mailto(subject, txt) {
    return '<a href="mailto:' + MAIL + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(txt) + '">Enviar pelo seu e-mail</a>';
  }

  function post(subject, resumo, txt, nome, ok, bad) {
    fetch(ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({
        _subject: subject, _template: 'box', _captcha: 'false',
        Revisor: nome, Resumo: resumo, Enviado_em: new Date().toLocaleString('pt-BR'), Decisoes: txt
      })
    }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (j) {
        if (!r.ok || j.success === 'false') throw new Error(j.message || r.status);
      });
    }).then(ok).catch(bad);
  }

  function sendItem(btn) {
    if (!cur) return;
    var d = byId[cur];
    var box = btn.closest ? btn.closest('.apvw') : null;
    if (!box) return;
    var ta = $('textarea', box), nm = $('input[type=text]', box), msg = $('.msg', box);
    var s = st[cur] || {};
    var name = (nm.value || '').trim();
    var c = (ta.value || '').trim();
    if (!s.v) { show(msg, 'Escolha Aprovar, Aprovar com ajuste ou Rejeitar.', 'bad'); return; }
    if (s.v !== 'aprovado' && !c) { show(msg, 'Escreva um comentário para Aprovar com ajuste ou Rejeitar.', 'bad'); ta.focus(); return; }
    if (!name) { show(msg, 'Informe seu nome para enviar.', 'bad'); nm.focus(); return; }
    s.c = c;
    st[cur] = s;
    st._name = name;
    save();
    var url = location.href.split('#')[0] + '#' + cur;
    var txt = '[' + LAB[s.v] + '] ' + cur + ' · ' + d.titulo + '\n  ' + MS[d.mes] + ' · ' + d.vertical + ' · ' + d.funil +
      '\n  ' + url + (c ? '\n  Comentário: ' + c : '');
    var sub = PRE + LAB[s.v] + ' · ' + cur + ' · ' + name;
    btn.disabled = true;
    show(msg, 'Enviando…', '');
    post(sub, LAB[s.v] + ' · 1 pauta', txt, name, function () {
      btn.disabled = false;
      show(msg, 'Decisão enviada. Obrigado!', 'ok');
      toast('Decisão enviada · ' + cur);
      updateCounts();
    }, function () {
      btn.disabled = false;
      show(msg, 'Não foi possível enviar agora. ' + mailto(sub, txt) + '.', 'bad');
    });
  }

  if (dwc) {
    dwc.addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('.o3 button[data-v]') : null;
      if (b && cur) {
        var v = b.getAttribute('data-v');
        var s = st[cur] || {};
        if (s.v === v) delete s.v; else s.v = v;
        if (!s.v && !(s.c || '').trim()) delete st[cur]; else st[cur] = s;
        save();
        paintBox();
        render();
        return;
      }
      var rel = e.target.closest ? e.target.closest('[data-open]') : null;
      if (rel) {
        e.preventDefault();
        openDrawer(rel.getAttribute('data-open'));
        return;
      }
      var send = e.target.closest ? e.target.closest('.apvw .send') : null;
      if (send) { sendItem(send); }
    });

    dwc.addEventListener('input', function (e) {
      if (!cur) return;
      var box = e.target.closest ? e.target.closest('.apvw') : null;
      if (!box) return;
      if (e.target.tagName === 'TEXTAREA') {
        var s = st[cur] || {};
        s.c = e.target.value;
        st[cur] = s;
        save();
      } else if (e.target.tagName === 'INPUT') {
        st._name = e.target.value;
        save();
      }
    });
  }

  if (grid) {
    grid.addEventListener('click', function (e) {
      var c = e.target.closest ? e.target.closest('.ac') : null;
      if (c) openDrawer(c.getAttribute('data-id'));
    });
    grid.addEventListener('keydown', function (e) {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      var c = e.target.closest ? e.target.closest('.ac') : null;
      if (c) { e.preventDefault(); openDrawer(c.getAttribute('data-id')); }
    });
  }

  if (ov) ov.addEventListener('click', closeDrawer);
  var xBtn = $('#x');
  if (xBtn) xBtn.addEventListener('click', closeDrawer);
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && cur) closeDrawer();
  });

  /* ------------------------------------------------------------ lote */
  function initBulk() {
    var box = $('#aprovacao');
    if (!box) return;
    var radios = $$('input[name=geral]', box);
    var gc = $('#gc'), gn = $('#gn'), send = $('#send'), msg = $('#msg');
    var G = st._geral || {};
    radios.forEach(function (r) {
      r.checked = G.v === r.value;
      r.onchange = function () {
        st._geral = { v: r.value, c: gc ? gc.value : '' };
        save();
      };
    });
    if (gc) {
      gc.value = G.c || '';
      gc.oninput = function () {
        var on = radios.filter(function (r) { return r.checked; })[0];
        st._geral = { v: on ? on.value : '', c: gc.value };
        save();
      };
    }
    if (gn) {
      gn.value = st._name || '';
      gn.oninput = function () { st._name = gn.value; save(); };
    }

    $$('[data-quick]', box).forEach(function (b) {
      b.onclick = function () { quick(b.getAttribute('data-quick')); };
    });

    if (send) send.onclick = function () {
      var who = (gn ? gn.value : '').trim();
      var on = radios.filter(function (r) { return r.checked; })[0];
      var gv = on ? on.value : '';
      var gcv = (gc ? gc.value : '').trim();
      var lines = [], c = { aprovado: 0, ajustar: 0, rejeitado: 0 };
      DATA.forEach(function (d) {
        var s = st[d.id] || {};
        if (!s.v) return;
        c[s.v]++;
        lines.push('[' + LAB[s.v] + '] ' + d.id + ' · ' + d.titulo + '\n  ' + MS[d.mes] + ' · ' + d.vertical + ' · ' + d.funil +
          '\n  ' + location.href.split('#')[0] + '#' + d.id + ((s.c || '').trim() ? '\n  Comentário: ' + s.c.trim() : ''));
      });
      if (!lines.length && !gv) { show(msg, 'Escolha a decisão geral ou marque ao menos uma pauta.', 'bad'); return; }
      if (gv && gv !== 'aprovado' && !gcv) { show(msg, 'Escreva um comentário para Aprovar com ajuste ou Rejeitar.', 'bad'); gc.focus(); return; }
      if (!who) { show(msg, 'Informe seu nome para enviar.', 'bad'); gn.focus(); return; }
      var head = gv ? 'DECISÃO GERAL: ' + LAB[gv] + (gcv ? '\n  Comentário: ' + gcv : '') + '\n\n' : '';
      var txt = head + (lines.length ? 'PAUTAS DECIDIDAS (' + lines.length + '):\n' + lines.join('\n\n') : '(sem decisões por pauta)');
      var res = (gv ? LAB[gv] + ' · ' : '') + c.aprovado + ' aprovadas · ' + c.ajustar + ' c/ ajuste · ' + c.rejeitado + ' rejeitadas';
      var sub = PRE + (gv ? LAB[gv] + ' · ' : 'decisões em lote · ') + who;
      send.disabled = true;
      show(msg, 'Enviando…', '');
      post(sub, res, txt, who, function () {
        send.disabled = false;
        show(msg, 'Decisões enviadas (' + res + '). Obrigado!', 'ok');
        toast('Decisões enviadas');
      }, function () {
        send.disabled = false;
        show(msg, 'Não foi possível enviar agora. ' + mailto(sub, txt) + '.', 'bad');
      });
    };

    function quick(kind) {
      if (kind === 'clear') {
        if (!window.confirm('Limpar todas as decisões deste navegador?')) return;
        st = { _name: st._name || '' };
        save();
        radios.forEach(function (r) { r.checked = false; });
        if (gc) gc.value = '';
        render();
        toast('Decisões limpas');
        return;
      }
      if (kind === 'csv') { exportCSV(); return; }
      var list, label;
      if (kind === 'm1') { list = DATA.filter(function (d) { return d.mes === 1; }); label = '100 pautas do mês 1'; }
      else if (kind === 'bofu') { list = DATA.filter(function (d) { return d.funil === 'BOFU'; }); label = '100 pautas de fundo de funil'; }
      else { list = filtered().slice(0, limit); label = 'pautas visíveis no filtro atual'; }
      if (!list.length) { toast('Nenhuma pauta nesse filtro'); return; }
      if (!window.confirm('Aprovar ' + list.length + ' pauta(s) — ' + label + '?')) return;
      list.forEach(function (d) {
        var s = st[d.id] || {};
        s.v = 'aprovado';
        st[d.id] = s;
      });
      save();
      render();
      toast(list.length + ' pautas aprovadas · ' + label);
    }

    function exportCSV() {
      var rows = [['id', 'mes', 'funil', 'vertical', 'titulo', 'decisao', 'comentario']];
      DATA.forEach(function (d) {
        var s = st[d.id] || {};
        if (s.v) rows.push([d.id, d.mes, d.funil, d.vertical, d.titulo, LBL[s.v], (s.c || '').replace(/\n/g, ' ')]);
      });
      if (rows.length === 1) { toast('Nenhuma decisão para exportar'); return; }
      var csv = rows.map(function (r) {
        return r.map(function (x) { return '"' + String(x).replace(/"/g, '""') + '"'; }).join(';');
      }).join('\r\n');
      var blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8' });
      var a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'riglog-decisoes-editorial.csv';
      document.body.appendChild(a);
      a.click();
      setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
      toast('CSV das decisões baixado');
    }
  }

  /* ------------------------------------------------------------ toast */
  var toastEl = $('#toast'), toastTimer = null;
  function toast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add('on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove('on'); }, 2800);
  }

  /* ------------------------------------------------------------ controles */
  var q = $('#q'), fm = $('#fm'), ff = $('#ff'), fv = $('#fv'), fs = $('#fs'), so = $('#so'), rs = $('#reset');
  if (q) q.addEventListener('input', function () { F.q = q.value; limit = 60; render(); });
  if (fm) fm.addEventListener('change', function () { F.mes = fm.value; limit = 60; render(); });
  if (ff) ff.addEventListener('change', function () { F.funil = ff.value; limit = 60; render(); });
  if (fv) fv.addEventListener('change', function () { F.vertical = fv.value; limit = 60; render(); });
  if (fs) fs.addEventListener('change', function () { F.status = fs.value; limit = 60; render(); });
  if (so) so.addEventListener('change', function () { F.sort = so.value; render(); });
  if (rs) rs.addEventListener('click', reset);
  if (more) more.addEventListener('click', function () { limit += 60; render(); });

  $$('[data-m1]').forEach(function (a) {
    a.addEventListener('click', function (e) {
      e.preventDefault();
      F = { q: '', mes: '1', funil: 'all', vertical: 'all', status: 'all', sort: 'prio' };
      limit = 60;
      syncFilters();
      render();
      scrollToLib();
    });
  });

  $$('.hm td.c').forEach(function (td) {
    td.addEventListener('click', function () {
      F.mes = td.getAttribute('data-m');
      F.vertical = td.getAttribute('data-v');
      F.funil = 'all'; F.status = 'all'; F.q = '';
      limit = 60;
      syncFilters();
      render();
      scrollToLib();
    });
  });

  $$('[data-goto-v]').forEach(function (b) {
    b.addEventListener('click', function () {
      F.mes = 'all'; F.funil = 'all'; F.status = 'all'; F.q = '';
      F.vertical = b.getAttribute('data-goto-v');
      limit = 60;
      syncFilters();
      render();
      scrollToLib();
    });
  });

  /* ------------------------------------------------------------ progresso, reveal, contadores */
  var prog = $('#prog');
  function onScroll() {
    if (!prog) return;
    var h = document.documentElement;
    var y = h.scrollTop || document.body.scrollTop;
    var max = h.scrollHeight - h.clientHeight;
    prog.style.width = (max > 0 ? (y / max) * 100 : 0) + '%';
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
    $$('.rv').forEach(function (el) { io.observe(el); });

    var io2 = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        $$('.fb i', e.target).forEach(function (el) { el.style.width = el.getAttribute('data-w') || '0'; });
        io2.unobserve(e.target);
      });
    }, { threshold: 0.3 });
    $$('.v').forEach(function (el) {
      $$('.fb i', el).forEach(function (b) { b.setAttribute('data-w', b.style.width); b.style.width = '0'; });
      io2.observe(el);
    });
  } else {
    $$('.rv').forEach(function (el) { el.classList.add('in'); });
  }

  $$('[data-count]').forEach(function (el) {
    var target = parseInt(el.getAttribute('data-count'), 10) || 0;
    if (!target) { el.textContent = '0'; return; }
    var t0 = null;
    function tick(t) {
      if (!t0) t0 = t;
      var p = Math.min(1, (t - t0) / 1200);
      el.textContent = Math.round(target * (1 - Math.pow(1 - p, 3)));
      if (p < 1) requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  });

  /* ------------------------------------------------------------ boot */
  initBulk();
  render();
  var h = location.hash.match(/^#(RG-\d{3})$/);
  if (h && byId[h[1]]) openDrawer(h[1]);
})();
