/* Barreira de acesso do portal (dissuasao, nao cofre).
   Entrada escura padrao V4 (mesma da raiz marcoslrvusa.github.io).
   A senha e validada por SHA-256 local. Compare com trim, sensivel a
   maiusculas: Marcos@2028. Troca de senha: gere o hash SHA-256 da senha
   e substitua PORTAL_HASH abaixo. Ver docs/senha-do-portal.md */
(function () {
  'use strict';
  var PORTAL_HASH = '26a09bf1c63ba5c3f31733548e6990cf2aaa34b1b3ae161535124d5e70eeb343';
  var STORE_KEY = 'portal-v4-unlock-v3';
  var PHOTO_SRC = 'assets/images/foto-marcos-perettoco.jpg';
  var LOGO_SRC = 'logo-peretto-red.png';
  try {
    var cs = document.currentScript;
    if (cs && cs.src) {
      var dir = cs.src.replace(/gate\.js(\?.*)?$/, '');
      PHOTO_SRC = dir + 'assets/images/foto-marcos-perettoco.jpg';
      LOGO_SRC = dir + 'logo-peretto-red.png';
    }
  } catch (e) {}

  try { document.documentElement.className += ' gated'; } catch (e) {}

  function sha256(ascii) {
    function rr(v, a) { return (v >>> a) | (v << (32 - a)); }
    var maxWord = Math.pow(2, 32), i, j, result = '';
    var words = [], asciiBitLength = ascii.length * 8;
    var hash = (sha256.h = sha256.h || []), k = (sha256.k = sha256.k || []);
    var primeCounter = k.length, isComposite = {};
    for (var candidate = 2; primeCounter < 64; candidate++) {
      if (!isComposite[candidate]) {
        for (i = 0; i < 313; i += candidate) isComposite[i] = candidate;
        hash[primeCounter] = (Math.pow(candidate, 0.5) * maxWord) | 0;
        k[primeCounter++] = (Math.pow(candidate, 1 / 3) * maxWord) | 0;
      }
    }
    ascii += '\x80';
    while (ascii.length % 64 - 56) ascii += '\x00';
    for (i = 0; i < ascii.length; i++) {
      j = ascii.charCodeAt(i);
      if (j >> 8) return '';
      words[i >> 2] |= j << (((3 - i) % 4) * 8);
    }
    words[words.length] = (asciiBitLength / maxWord) | 0;
    words[words.length] = asciiBitLength;
    for (j = 0; j < words.length;) {
      var w = words.slice(j, (j += 16)), oldHash = hash;
      hash = hash.slice(0, 8);
      for (i = 0; i < 64; i++) {
        var w15 = w[i - 15], w2 = w[i - 2];
        var a = hash[0], e = hash[4];
        var temp1 =
          hash[7] + (rr(e, 6) ^ rr(e, 11) ^ rr(e, 25)) + ((e & hash[5]) ^ (~e & hash[6])) + k[i] +
          (w[i] = i < 16 ? w[i] : w[i - 16] + (rr(w15, 7) ^ rr(w15, 18) ^ (w15 >>> 3)) + w[i - 7] + (rr(w2, 17) ^ rr(w2, 19) ^ (w2 >>> 10)));
        var temp2 = (rr(a, 2) ^ rr(a, 13) ^ rr(a, 22)) + ((a & hash[1]) ^ (a & hash[2]) ^ (hash[1] & hash[2]));
        hash = [(temp1 + temp2) | 0].concat(hash);
        hash[4] = (hash[4] + temp1) | 0;
      }
      for (i = 0; i < 8; i++) hash[i] = (hash[i] + oldHash[i]) | 0;
    }
    for (i = 0; i < 8; i++) {
      for (j = 3; j + 1; j--) {
        var b = (hash[i] >> (j * 8)) & 255;
        result += (b < 16 ? '0' : '') + b.toString(16);
      }
    }
    return result;
  }

  function unlocked() {
    try { return sessionStorage.getItem(STORE_KEY) === '1'; } catch (e) { return false; }
  }
  function reveal() {
    try { sessionStorage.setItem(STORE_KEY, '1'); } catch (e) {}
    document.documentElement.className = document.documentElement.className.replace(/\bgated\b/g, '');
    var g = document.getElementById('portal-gate');
    if (g && g.parentNode) g.parentNode.removeChild(g);
  }

  if (unlocked()) {
    document.documentElement.className = document.documentElement.className.replace(/\bgated\b/g, '');
    return;
  }

  function css() {
    return '' +
      '#portal-gate{position:fixed;inset:0;z-index:99999;display:flex;min-height:100vh;background:#0a0a0c;color:#fff;font-family:Inter,-apple-system,"Segoe UI",sans-serif;visibility:visible;overflow-y:auto}' +
      '#portal-gate #pg-net{position:fixed;inset:0;width:100%;height:100%;z-index:0}' +
      '#portal-gate .pg-aurora{position:fixed;inset:-20%;z-index:0;pointer-events:none;filter:blur(70px);opacity:.9}' +
      '#portal-gate .pg-aurora i{position:absolute;border-radius:50%}' +
      '#portal-gate .pg-aurora i:nth-child(1){width:55vmax;height:55vmax;left:-10%;top:10%;background:radial-gradient(circle,rgba(230,57,70,.30),transparent 65%);animation:pg-drift1 18s ease-in-out infinite alternate}' +
      '#portal-gate .pg-aurora i:nth-child(2){width:40vmax;height:40vmax;right:0;bottom:-5%;background:radial-gradient(circle,rgba(198,40,40,.26),transparent 65%);animation:pg-drift2 22s ease-in-out infinite alternate}' +
      '#portal-gate .pg-aurora i:nth-child(3){width:28vmax;height:28vmax;left:38%;top:-8%;background:radial-gradient(circle,rgba(255,77,90,.14),transparent 65%);animation:pg-drift1 26s ease-in-out infinite alternate-reverse}' +
      '@keyframes pg-drift1{to{transform:translate(8vw,6vh) scale(1.15)}}' +
      '@keyframes pg-drift2{to{transform:translate(-7vw,-8vh) scale(1.2)}}' +
      '#portal-gate .pg-grid{position:fixed;inset:0;z-index:0;pointer-events:none;background-image:linear-gradient(rgba(255,255,255,.025) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.025) 1px,transparent 1px);background-size:56px 56px;-webkit-mask-image:radial-gradient(ellipse at 35% 50%,#000 10%,transparent 70%);mask-image:radial-gradient(ellipse at 35% 50%,#000 10%,transparent 70%)}' +
      '#portal-gate .pg-spot{position:fixed;inset:0;z-index:0;pointer-events:none;background:radial-gradient(520px circle at var(--mx,40%) var(--my,40%),rgba(230,57,70,.13),transparent 60%)}' +
      '#portal-gate .pg-vig{position:fixed;inset:0;z-index:0;pointer-events:none;background:radial-gradient(ellipse at center,transparent 40%,rgba(0,0,0,.55) 100%)}' +
      '#portal-gate .pg-left{flex:1;display:flex;align-items:center;justify-content:center;padding:48px;position:relative;z-index:1}' +
      '#portal-gate .pg-promo{max-width:560px;width:100%;display:flex;flex-direction:column;align-items:flex-start}' +
      '#portal-gate .pg-badge{display:inline-flex;align-items:center;gap:8px;font-size:.7rem;font-weight:600;letter-spacing:.14em;text-transform:uppercase;color:rgba(255,255,255,.55);border:1px solid rgba(255,255,255,.08);padding:7px 15px;border-radius:100px;margin-bottom:34px;background:rgba(255,255,255,.03)}' +
      '#portal-gate .pg-live{width:7px;height:7px;border-radius:50%;background:#ff4d5a;position:relative}' +
      '#portal-gate .pg-live::after{content:"";position:absolute;inset:-4px;border-radius:50%;border:1.5px solid #ff4d5a;animation:pg-ping 1.8s ease-out infinite}' +
      '@keyframes pg-ping{from{transform:scale(.6);opacity:.9}to{transform:scale(2.2);opacity:0}}' +
      '#portal-gate .pg-portrait{position:relative;width:clamp(190px,24vw,260px);aspect-ratio:1;margin-bottom:34px}' +
      '#portal-gate .pg-ring{position:absolute;inset:-5px;border-radius:50%;padding:3px;background:conic-gradient(from var(--ang,0deg),transparent 0 40%,rgba(230,57,70,.95) 68%,#ff8a93 78%,transparent 92%)}' +
      '#portal-gate .pg-glow{position:absolute;inset:-30px;border-radius:50%;background:radial-gradient(circle,rgba(230,57,70,.45),transparent 68%);filter:blur(22px)}' +
      '#portal-gate .pg-portrait img{position:relative;width:100%;height:100%;object-fit:cover;border-radius:50%;display:block;border:5px solid #0a0a0c;box-shadow:0 30px 70px -20px rgba(230,57,70,.55)}' +
      '#portal-gate h2{font-size:clamp(2.2rem,4.2vw,3.4rem);font-weight:800;line-height:1.05;letter-spacing:-.035em;margin-bottom:16px;color:#fff}' +
      '#portal-gate .pg-grad{background:linear-gradient(100deg,#ff4d5a 0%,#e63946 40%,#ff8a93 60%,#e63946 100%);-webkit-background-clip:text;background-clip:text;color:transparent}' +
      '#portal-gate .pg-sub{font-size:1.02rem;color:rgba(255,255,255,.55);line-height:1.7;max-width:420px;margin:0}' +
      '#portal-gate .pg-right{width:500px;min-width:500px;display:flex;align-items:center;justify-content:center;padding:40px;position:relative;z-index:1}' +
      '#portal-gate .pg-cardwrap{width:100%;max-width:390px}' +
      '#portal-gate .pg-card{position:relative;border-radius:26px;padding:1.5px;background:linear-gradient(135deg,rgba(230,57,70,.55),rgba(255,255,255,.06) 40%,rgba(230,57,70,.45));box-shadow:0 30px 90px -20px rgba(230,57,70,.35)}' +
      '#portal-gate .pg-cardin{border-radius:25px;padding:36px 32px 28px;background:linear-gradient(160deg,rgba(24,24,28,.96),rgba(12,12,15,.97));position:relative;overflow:hidden}' +
      '#portal-gate .pg-lock{width:54px;height:54px;margin:0 auto 18px;border-radius:16px;display:flex;align-items:center;justify-content:center;background:linear-gradient(135deg,rgba(240,68,82,.18),rgba(198,40,40,.08));border:1px solid rgba(230,57,70,.35);box-shadow:0 8px 30px -8px rgba(230,57,70,.5)}' +
      '#portal-gate .pg-lock svg{width:24px;height:24px;stroke:#ff4d5a;fill:none;stroke-width:1.9}' +
      '#portal-gate .pg-logo{text-align:center;margin-bottom:26px}' +
      '#portal-gate .pg-logo h1{font-size:1.25rem;font-weight:700;letter-spacing:-.02em;color:#fff;margin:0}' +
      '#portal-gate .pg-logo p{font-size:.8rem;color:rgba(255,255,255,.45);margin:5px 0 0}' +
      '#portal-gate label{display:block;font-size:.75rem;font-weight:500;color:rgba(255,255,255,.55);margin-bottom:7px}' +
      '#portal-gate .pg-field{position:relative;margin-bottom:16px}' +
      '#portal-gate .pg-field>svg{position:absolute;left:14px;top:50%;transform:translateY(-50%);width:17px;height:17px;stroke:rgba(255,255,255,.3);fill:none;stroke-width:1.8;pointer-events:none}' +
      '#portal-gate input{width:100%;padding:14px 44px 14px 42px;border:1.5px solid rgba(255,255,255,.09);border-radius:13px;font-family:inherit;font-size:.92rem;color:#fff;outline:none;background:rgba(255,255,255,.04);box-sizing:border-box}' +
      '#portal-gate input:focus{border-color:#e63946;box-shadow:0 0 0 4px rgba(230,57,70,.16)}' +
      '#portal-gate input::placeholder{color:rgba(255,255,255,.22)}' +
      '#portal-gate .pg-eye{position:absolute;right:8px;top:50%;transform:translateY(-50%);background:none;border:0;cursor:pointer;padding:8px;border-radius:8px;color:rgba(255,255,255,.35);display:flex}' +
      '#portal-gate .pg-eye:hover{color:#fff}' +
      '#portal-gate .pg-eye svg{width:17px;height:17px;stroke:currentColor;fill:none;stroke-width:1.8}' +
      '#portal-gate button.pg-btn{position:relative;width:100%;padding:15px;margin-top:8px;border:none;border-radius:13px;cursor:pointer;background:linear-gradient(135deg,#f04452,#c62828);color:#fff;font-family:inherit;font-size:.95rem;font-weight:700;box-shadow:0 10px 30px -8px rgba(230,57,70,.6)}' +
      '#portal-gate button.pg-btn:hover{transform:translateY(-2px)}' +
      '#portal-gate button.pg-btn:disabled{opacity:.6;cursor:not-allowed}' +
      '#portal-gate .pg-err{display:none;font-size:.82rem;color:#ff8a8a;margin-bottom:16px;padding:11px 14px;background:rgba(230,57,70,.1);border:1px solid rgba(230,57,70,.28);border-radius:11px}' +
      '#portal-gate .pg-err.show{display:block}' +
      '#portal-gate .pg-ok{display:none;text-align:center;padding:6px 0 4px}' +
      '#portal-gate .pg-ok.visible{display:block}' +
      '#portal-gate .pg-ok .pg-big{width:54px;height:54px;margin:0 auto 14px;border-radius:50%;display:flex;align-items:center;justify-content:center;background:rgba(34,197,94,.12);border:1.5px solid rgba(34,197,94,.4)}' +
      '#portal-gate .pg-ok .pg-big svg{width:26px;height:26px;stroke:#22c55e;fill:none;stroke-width:2.4}' +
      '#portal-gate .pg-ok h3{font-size:1.05rem;font-weight:700;margin-bottom:6px;color:#fff}' +
      '#portal-gate .pg-ok p{font-size:.82rem;color:rgba(255,255,255,.5);margin:0}' +
      '#portal-gate .pg-foot{text-align:center;margin-top:22px;font-size:.72rem;color:rgba(255,255,255,.32)}' +
      '#portal-gate .pg-hidden{display:none!important}' +
      '@media(max-width:960px){#portal-gate{flex-direction:column}#portal-gate .pg-left{padding:40px 24px 8px}#portal-gate .pg-promo{align-items:center;text-align:center}#portal-gate .pg-right{width:100%;min-width:0;padding:24px 20px 48px}}';
  }

  function mount() {
    var st = document.createElement('style');
    st.type = 'text/css';
    st.appendChild(document.createTextNode(css()));
    document.getElementsByTagName('head')[0].appendChild(st);
    var g = document.createElement('div');
    g.id = 'portal-gate';
    g.innerHTML =
      '<canvas id="pg-net" aria-hidden="true"></canvas>' +
      '<div class="pg-aurora" aria-hidden="true"><i></i><i></i><i></i></div>' +
      '<div class="pg-grid" aria-hidden="true"></div>' +
      '<div class="pg-spot" id="pg-spot" aria-hidden="true"></div>' +
      '<div class="pg-vig" aria-hidden="true"></div>' +
      '<div class="pg-left"><div class="pg-promo">' +
      '<div class="pg-badge"><span class="pg-live"></span>V4 Company Peretto &amp; Co</div>' +
      '<div class="pg-portrait"><div class="pg-glow"></div><div class="pg-ring"></div>' +
      '<img src="' + PHOTO_SRC + '" alt="Marcos Luciano" width="260" height="260" onerror="this.onerror=null;this.src=\'' + LOGO_SRC + '\';this.style.objectFit=\'contain\';this.style.padding=\'30px\';"></div>' +
      '<h2>Marcos <span class="pg-grad">Luciano</span></h2>' +
      '<p class="pg-sub">Estrategia, dados e inteligencia artificial a servico do crescimento.</p>' +
      '</div></div>' +
      '<div class="pg-right"><div class="pg-cardwrap"><div class="pg-card" id="pg-card"><div class="pg-cardin">' +
      '<div class="pg-lock"><svg viewBox="0 0 24 24"><rect x="4" y="10" width="16" height="11" rx="2.5"/><path d="M8 10V7a4 4 0 018 0v3"/></svg></div>' +
      '<div class="pg-logo"><h1>Acesso restrito</h1><p>Informe a senha para continuar</p></div>' +
      '<div id="pg-formbox"><div class="pg-err" id="pg-err">Senha incorreta. Tente de novo.</div>' +
      '<form id="pg-form" autocomplete="off"><label for="pg-pass">Senha</label>' +
      '<div class="pg-field"><svg viewBox="0 0 24 24"><rect x="4" y="10" width="16" height="11" rx="2.5"/><path d="M8 10V7a4 4 0 018 0v3"/></svg>' +
      '<input type="password" id="pg-pass" placeholder="••••••••" autocomplete="current-password">' +
      '<button type="button" class="pg-eye" id="pg-eye" aria-label="Mostrar senha"><svg viewBox="0 0 24 24"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg></button></div>' +
      '<button type="submit" class="pg-btn" id="pg-btn"><span>Entrar &rarr;</span></button></form></div>' +
      '<div class="pg-ok" id="pg-ok"><div class="pg-big"><svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></div><h3>Acesso confirmado</h3><p>Bem-vindo, Marcos.</p></div>' +
      '<div class="pg-foot">Ambiente privado &middot; Apenas pessoas autorizadas</div>' +
      '</div></div></div></div>';
    document.body.appendChild(g);
    var input = document.getElementById('pg-pass');
    if (input) input.focus();
    document.getElementById('pg-eye').onclick = function () {
      var s = input.type === 'password';
      input.type = s ? 'text' : 'password';
    };
    document.getElementById('pg-form').onsubmit = function (ev) {
      if (ev && ev.preventDefault) ev.preventDefault();
      var btn = document.getElementById('pg-btn');
      btn.disabled = true;
      document.getElementById('pg-err').className = 'pg-err';
      var val = input ? input.value.trim() : '';
      if (sha256(val) === PORTAL_HASH) {
        reveal();
      } else {
        document.getElementById('pg-err').className = 'pg-err show';
        if (input) { input.value = ''; input.focus(); }
        btn.disabled = false;
      }
      return false;
    };
    try {
      var spot = document.getElementById('pg-spot'), card = document.getElementById('pg-card');
      document.addEventListener('pointermove', function (e) {
        if (spot) { spot.style.setProperty('--mx', e.clientX + 'px'); spot.style.setProperty('--my', e.clientY + 'px'); }
        if (!card || window.innerWidth < 960) return;
        var r = card.getBoundingClientRect();
        var x = (e.clientX - (r.left + r.width / 2)) / (window.innerWidth / 2);
        var y = (e.clientY - (r.top + r.height / 2)) / (window.innerHeight / 2);
        card.style.transform = 'rotateY(' + (x * 5).toFixed(2) + 'deg) rotateX(' + (-y * 4).toFixed(2) + 'deg)';
      });
    } catch (e2) {}
    try {
      var cv = document.getElementById('pg-net'), ctx = cv.getContext('2d'), W, H, dpr, nodes = [], Mx = -9999, My = -9999, pulses = [], DD = 150;
      var reduce = false;
      try { reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e3) {}
      function size() {
        dpr = Math.min(window.devicePixelRatio || 1, 2); W = window.innerWidth; H = window.innerHeight;
        cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        var q = Math.min(110, Math.floor(W * H / 15000)); nodes = [];
        for (var i = 0; i < q; i++) nodes.push({ x: Math.random() * W, y: Math.random() * H, vx: (Math.random() - .5) * .35, vy: (Math.random() - .5) * .35, r: Math.random() * 1.6 + .8, hub: Math.random() < .12 });
      }
      size(); window.addEventListener('resize', size);
      document.addEventListener('pointermove', function (e) { Mx = e.clientX; My = e.clientY; });
      function frame() {
        ctx.clearRect(0, 0, W, H);
        for (var i = 0; i < nodes.length; i++) {
          var a = nodes[i];
          if (!reduce) {
            a.x += a.vx; a.y += a.vy;
            if (a.x < 0 || a.x > W) a.vx *= -1; if (a.y < 0 || a.y > H) a.vy *= -1;
          }
          for (var j = i + 1; j < nodes.length; j++) {
            var b = nodes[j], ex = a.x - b.x, ey = a.y - b.y, dist = Math.sqrt(ex * ex + ey * ey);
            if (dist < DD) {
              var o = (1 - dist / DD) * .38;
              ctx.strokeStyle = 'rgba(230,57,70,' + o + ')';
              ctx.lineWidth = .7; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
            }
          }
        }
        for (var k = 0; k < nodes.length; k++) {
          var n = nodes[k]; ctx.beginPath(); ctx.arc(n.x, n.y, n.hub ? n.r + 1.6 : n.r, 0, 6.283);
          ctx.fillStyle = n.hub ? 'rgba(255,100,110,.95)' : 'rgba(255,255,255,.55)';
          if (n.hub) { ctx.shadowColor = '#e63946'; ctx.shadowBlur = 14; } ctx.fill(); ctx.shadowBlur = 0;
        }
        if (!reduce) {
          if (Math.random() < .07 && nodes.length > 2) {
            var s = nodes[(Math.random() * nodes.length) | 0], best = null, bd = DD;
            for (var m = 0; m < nodes.length; m++) { var qn = nodes[m]; if (qn === s) continue; var ddh = Math.hypot(s.x - qn.x, s.y - qn.y); if (ddh < bd) { bd = ddh; best = qn; } }
            if (best) pulses.push({ a: s, b: best, t: 0 });
          }
          for (var p = pulses.length - 1; p >= 0; p--) {
            var pu = pulses[p]; pu.t += .025; if (pu.t >= 1) { pulses.splice(p, 1); continue; }
            ctx.beginPath(); ctx.arc(pu.a.x + (pu.b.x - pu.a.x) * pu.t, pu.a.y + (pu.b.y - pu.a.y) * pu.t, 2.4, 0, 6.283);
            ctx.fillStyle = '#fff'; ctx.shadowColor = '#ff4d5a'; ctx.shadowBlur = 18; ctx.fill(); ctx.shadowBlur = 0;
          }
          requestAnimationFrame(frame);
        }
      }
      frame();
    } catch (e4) {}
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', mount);
  } else {
    mount();
  }
})();
