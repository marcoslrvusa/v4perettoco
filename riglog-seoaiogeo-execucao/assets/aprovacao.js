/* Aprovação por item (mesma lógica da biblioteca da Brasland):
   decisão salva no navegador + envio por e-mail via FormSubmit.
   API: window.RigReview.mark(slugs, comentario) e window.RigReview.refresh(). */
(function(){
var ENDPOINT="https://formsubmit.co/ajax/marcosluciano.rodrigues@v4company.com",KEY="riglog-review-v1",PRE="RigLog SEO · ";
var SYNC_URL="",SYNC_TOKEN="";
var rm={},syncAt="",painters=[];
function repaintAll(){painters.forEach(function(f){try{f()}catch(e){}})}
var LAB={aprovado:"APROVADO",ajustar:"APROVADO COM AJUSTE",rejeitado:"REJEITADO"},LBL={aprovado:"Aprovado",ajustar:"Aprovado c/ ajuste",rejeitado:"Rejeitado"};
var st={};
function load(){try{st=JSON.parse(localStorage.getItem(KEY)||"{}")}catch(e){st={}}return st}
function save(){try{localStorage.setItem(KEY,JSON.stringify(st))}catch(e){}}
load();
(function(){var c=document.createElement("style");c.textContent=".rmsync{display:none;font-size:12px;font-weight:600;color:#B00710;background:#FEF8F8;border:1px solid #FDECEC;border-radius:8px;padding:7px 10px;margin:0 0 10px}";document.head.appendChild(c)})();
function post(subject,resumo,txt,nome,ok,bad){
 fetch(ENDPOINT,{method:"POST",headers:{"Content-Type":"application/json",Accept:"application/json"},body:JSON.stringify({_subject:subject,_template:"box",_captcha:"false",Revisor:nome,Resumo:resumo,Enviado_em:new Date().toLocaleString("pt-BR"),Decisoes:txt})})
 .then(function(r){return r.json().catch(function(){return{}}).then(function(j){if(!r.ok||j.success==="false")throw new Error(j.message||r.status)})}).then(ok).catch(bad)}
function syncWrite(rows){if(!SYNC_URL||!rows.length)return;try{fetch(SYNC_URL,{method:"POST",mode:"no-cors",headers:{"Content-Type":"text/plain"},body:JSON.stringify({token:SYNC_TOKEN,rows:rows})}).catch(function(){})}catch(e){}}
function syncStatus(){var el=document.getElementById("rvSync");if(el)el.textContent=SYNC_URL?("Sync: "+Object.keys(rm).length+" decisões do cliente"+(syncAt?" · atualizado "+syncAt:"")):"Sync desligado (sem URL do Apps Script)"}
function syncRead(){if(!SYNC_URL){syncStatus();return}fetch(SYNC_URL+"?token="+encodeURIComponent(SYNC_TOKEN)).then(function(r){return r.json()}).then(function(j){if(j&&j.decisions){rm=j.decisions;syncAt=new Date().toLocaleTimeString("pt-BR",{hour:"2-digit",minute:"2-digit"})}}).catch(function(){}).finally(function(){paintBadges();repaintAll();syncStatus()})}
function mailto(subject,txt){return '<a href="mailto:marcosluciano.rodrigues@v4company.com?subject='+encodeURIComponent(subject)+'&body='+encodeURIComponent(txt)+'">Enviar pelo seu e-mail</a>'}

/* ----- selos nos cards (só aparece quando há decisão) ----- */
function paintBadges(){
 var cards=[].slice.call(document.querySelectorAll(".art-card")),n=0;
 cards.forEach(function(c){
  var s=st[c.dataset.slug]||{},v=s.v,remote=false;if(!v&&rm[c.dataset.slug]){v=rm[c.dataset.slug].v;remote=true}if(v)n++;
  var top=c.querySelector(".art-top");if(!top)return;
  var el=top.querySelector(".st");
  if(v){if(!el){el=document.createElement("span");top.appendChild(el)}el.className="st "+v+(remote?" rm":"");el.textContent=LBL[v];if(remote)el.title="Decisão do cliente (sincronizada)"}
  else if(el){el.parentNode.removeChild(el)}
 });
 var sum=document.getElementById("rvsum");
 if(sum)sum.innerHTML="<b>"+n+"</b> de "+cards.length+" itens com decisão. Abra um item para ler e decidir, aprove um pack acima ou envie tudo em lote no fim da página.";
 var bar=document.getElementById("rvbar"),pct=document.getElementById("rvpct");
 if(bar)bar.style.width=(cards.length?Math.round(n/cards.length*100):0)+"%";
 if(pct)pct.textContent=(cards.length?Math.round(n/cards.length*100):0)+"%";
 [].slice.call(document.querySelectorAll(".quick-apv")).forEach(function(q){
  var s=st[q.dataset.slug]||{};
  [].slice.call(q.querySelectorAll("button")).forEach(function(b){b.classList.toggle("on",b.dataset.v===s.v)});
 });
}
window.RigReview={mark:function(slugs,comment){load();slugs.forEach(function(s){st[s]={v:"aprovado",c:comment||""}});save();paintBadges();repaintAll()},set:function(slug,v,comment){load();if(!v){delete st[slug]}else{st[slug]={v:v,c:comment||""}}save();paintBadges();repaintAll()},refresh:function(){load();paintBadges();repaintAll()},clear:function(){try{localStorage.removeItem(KEY)}catch(e){}location.reload()}};
[].slice.call(document.querySelectorAll("[data-rv-clear]")).forEach(function(b){b.addEventListener("click",function(e){e.preventDefault();if(confirm("Limpar todas as decisões salvas neste navegador?"))window.RigReview.clear()})});

/* ----- decisão rápida no card (sem abrir o artigo) ----- */
function quickInit(){
 [].slice.call(document.querySelectorAll(".quick-apv")).forEach(function(q){
  if(q.dataset.ready)return;q.dataset.ready="1";
  var slug=q.dataset.slug;
  q.innerHTML='<button type="button" class="q-ok" data-v="aprovado">✓ Aprovar</button><button type="button" class="q-aj" data-v="ajustar">✎ Ajuste</button><button type="button" class="q-no" data-v="rejeitado">✕ Rejeitar</button>';
  [].slice.call(q.querySelectorAll("button")).forEach(function(b){
   b.onclick=function(ev){
    ev.preventDefault();ev.stopPropagation();
    load();var cur=st[slug]||{},v=b.dataset.v,c=cur.c||"";
    if(cur.v===v){window.RigReview.set(slug,null,"");return}
    if(v!=="aprovado"){var txt=prompt(v==="ajustar"?"O que precisa ser ajustado neste item?":"Por que este item deve ser rejeitado?",c||"");if(txt===null)return;c=txt.trim();if(!c){alert("Escreva o comentário para registrar o ajuste ou a rejeição.");return}}
    else{c=""}
    window.RigReview.set(slug,v,c);
   };
  });
 });
 paintBadges();
}
window.RigReview.quickInit=quickInit;
quickInit();

/* ----- caixas por item ----- */
[].slice.call(document.querySelectorAll(".apv-host")).forEach(function(host){
 var slug=host.dataset.slug,TITLE=host.dataset.title||slug,box=document.createElement("section");box.className="apv";
 box.innerHTML='<h2>Aprovação · '+TITLE+'</h2><div class="rmsync"></div><p class="s">Sua decisão fica salva neste navegador e aparece na biblioteca. Ao enviar, o resultado chega por e-mail ao time da V4.</p>'
 +'<div class="apv-opts"><button type="button" class="o" data-v="aprovado">✓ Aprovar</button><button type="button" class="o" data-v="ajustar">✎ Aprovar com ajuste</button><button type="button" class="o" data-v="rejeitado">✕ Rejeitar</button></div>'
 +'<textarea placeholder="Comentário (obrigatório para Aprovar com ajuste ou Rejeitar)" aria-label="Comentário"></textarea>'
 +'<div class="row"><input type="text" placeholder="Seu nome" aria-label="Seu nome" autocomplete="name"><button type="button" class="send">Enviar aprovação</button></div><div class="msg" role="status"></div>';
 host.appendChild(box);
 var rn=box.querySelector(".rmsync");var btns=[].slice.call(box.querySelectorAll(".o")),ta=box.querySelector("textarea"),nm=box.querySelector("input"),msg=box.querySelector(".msg"),send=box.querySelector(".send");
 nm.value=st._name||"";nm.oninput=function(){st._name=nm.value;save()};
 function paint(){var c=st[slug]||{};btns.forEach(function(b){b.classList.toggle("on",b.dataset.v===c.v)});ta.value=c.c||"";var r=(!c.v&&rm[slug])?rm[slug]:null;if(r){rn.style.display="block";rn.textContent="Decisão sincronizada do cliente: "+LAB[r.v]+(r.at?" · "+r.at:"")+(r.by?" · "+r.by:"")}else{rn.style.display="none";rn.textContent=""}}painters.push(paint);paint();
 btns.forEach(function(b){b.onclick=function(){var c=st[slug]||{};if(c.v===b.dataset.v)delete st[slug];else st[slug]={v:b.dataset.v,c:c.c||""};save();paint();paintBadges();box.classList.remove("err")}});
 ta.oninput=function(){if(!st[slug])return;st[slug].c=ta.value;save();box.classList.remove("err")};
 function show(t,c){msg.className="msg show "+c;msg.innerHTML=t}
 send.onclick=function(){var c=st[slug],n=nm.value.trim();
  if(!c||!c.v){show("Escolha Aprovar, Aprovar com ajuste ou Rejeitar.","bad");return}
  if(c.v!=="aprovado"&&!(c.c||"").trim()){box.classList.add("err");show("Escreva um comentário para Aprovar com ajuste ou Rejeitar.","bad");ta.focus();return}
  if(!n){show("Informe seu nome para enviar.","bad");nm.focus();return}
  var url=location.href.split("#")[0],txt="["+LAB[c.v]+"] "+TITLE+"\n  "+url+((c.c||"").trim()?"\n  Comentário: "+c.c.trim():""),sub=PRE+LAB[c.v]+" · "+TITLE+" · "+n;
  send.disabled=true;show("Enviando…","");
  post(sub,LAB[c.v]+" · 1 item",txt,n,function(){syncWrite([{slug:slug,title:TITLE,v:c.v,c:(c.c||"").trim(),by:n,at:new Date().toLocaleString("pt-BR"),orig:"item"}]);syncRead();show("Aprovação enviada. Obrigado!","ok");send.disabled=false;paintBadges()},function(){send.disabled=false;show("Não foi possível enviar agora. "+mailto(sub,txt)+".","bad")})}
});

/* ----- envio em lote ----- */
var bulk=document.getElementById("rvbulk");
if(bulk){
 var nm=bulk.querySelector("input[type=text]"),b=bulk.querySelector(".send"),m=bulk.querySelector(".msg"),gc=bulk.querySelector("textarea"),radios=[].slice.call(bulk.querySelectorAll("input[name=geral]"));
 var G=st._geral||{};radios.forEach(function(r){r.checked=(G.v===r.value);r.onchange=function(){st._geral={v:r.value,c:gc.value};save()}});gc.value=G.c||"";gc.oninput=function(){var v=(radios.filter(function(r){return r.checked})[0]||{}).value;st._geral={v:v,c:gc.value};save()};
 nm.value=st._name||"";nm.oninput=function(){st._name=nm.value;save()};
 b.onclick=function(){load();var cards=[].slice.call(document.querySelectorAll(".art-card")),lines=[],cnt={aprovado:0,ajustar:0,rejeitado:0},rows=[];
  cards.forEach(function(c){var s=st[c.dataset.slug];if(s&&s.v){cnt[s.v]++;var a=c.querySelector("a");lines.push("["+LAB[s.v]+"] "+(c.dataset.title||c.dataset.slug)+"\n  "+(a?a.href:location.href)+(s.c&&s.c.trim()?"\n  Comentário: "+s.c.trim():""));rows.push({slug:c.dataset.slug,title:(c.dataset.title||c.dataset.slug),v:s.v,c:(s.c||"").trim(),by:nm.value.trim(),at:new Date().toLocaleString("pt-BR"),orig:"lote"});}});
  var who=nm.value.trim(),g=st._geral||{},gv=g.v;
  if(!lines.length&&!gv){m.className="msg show bad";m.textContent="Escolha a decisão geral ou marque ao menos um item.";return}
  if(gv&&gv!=="aprovado"&&!(gc.value||"").trim()){m.className="msg show bad";m.textContent="Escreva um comentário para Aprovar com ajuste ou Rejeitar.";gc.focus();return}
  if(!who){m.className="msg show bad";m.textContent="Informe seu nome para enviar.";nm.focus();return}
  var head=gv?"DECISÃO GERAL: "+LAB[gv]+((gc.value||"").trim()?"\n  Comentário: "+gc.value.trim():"")+"\n\n":"",txt=head+(lines.length?"ITENS:\n"+lines.join("\n\n"):"(sem decisões por item)"),
  res=(gv?LAB[gv]+" · ":"")+cnt.aprovado+" aprovados · "+cnt.ajustar+" c/ ajuste · "+cnt.rejeitado+" rejeitados",sub=PRE+(gv?LAB[gv]+" · ":"decisões em lote · ")+who;b.disabled=true;m.className="msg show";m.textContent="Enviando…";
  if(gv)rows.push({slug:"__geral__",title:"Decisão geral",v:gv,c:(gc.value||"").trim(),by:who,at:new Date().toLocaleString("pt-BR"),orig:"lote"});post(sub,res,txt,who,function(){syncWrite(rows);syncRead();m.className="msg show ok";m.textContent="Decisões enviadas ("+res+"). Obrigado!";b.disabled=false;paintBadges()},function(){b.disabled=false;m.className="msg show bad";m.innerHTML="Não foi possível enviar agora. "+mailto(sub,txt)+"."})}
 var adm=document.getElementById("rvadmin");
 if(adm){var sd=document.createElement("div");sd.className="s";sd.id="rvSync";adm.appendChild(sd)}
 if(adm&&/[?&]admin/.test(location.search)){adm.style.display="block";var ab=document.getElementById("rvact"),am=document.getElementById("rvactmsg");
  ab.onclick=function(){ab.disabled=true;am.textContent="Enviando…";post(PRE+"TESTE de ativação do envio","Teste","Teste de ativação do painel de aprovação da biblioteca RigLog.","teste",function(){ab.disabled=false;am.textContent="Enviado. Se o FormSubmit pedir, abra o e-mail e clique em Activate."},function(){ab.disabled=false;am.textContent="Falhou. Tente de novo."})}}
}
paintBadges();syncRead();setInterval(syncRead,60000);

/* ----- antes e depois (páginas de serviço antigas) ----- */
[].slice.call(document.querySelectorAll(".cmp-bar button")).forEach(function(b){b.onclick=function(){var w=document.querySelector(".cmp");w.dataset.mode=b.dataset.m;[].forEach.call(document.querySelectorAll(".cmp-bar button"),function(x){x.classList.toggle("on",x===b)})}});
})();
