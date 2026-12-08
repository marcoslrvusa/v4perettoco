(function(){var b=document.getElementById('pgbar');function f(){var h=document.documentElement,m=h.scrollHeight-h.clientHeight;if(b)b.style.width=(m>0?h.scrollTop/m*100:0)+'%';
var cur=null;[].forEach.call(document.querySelectorAll('.stoc a'),function(a){var t=document.querySelector(a.getAttribute('href'));if(t&&t.getBoundingClientRect().top<=160)cur=a});[].forEach.call(document.querySelectorAll('.stoc a'),function(a){a.classList.toggle('on',a===cur)})}
document.addEventListener('scroll',f,{passive:true});f();
var hl=document.getElementById('hl');if(hl)hl.onchange=function(){document.body.classList.toggle('hlnew',hl.checked)}})();
