(function(){
'use strict';
var doc=document.documentElement,$=function(id){return document.getElementById(id)},todos=function(s,r){return [].slice.call((r||document).querySelectorAll(s))};
var parado=matchMedia('(prefers-reduced-motion: reduce)').matches,ZAP='https://wa.me/558194465372?text=';

/* entrada dos blocos: uma vez só */
var tem='IntersectionObserver' in window&&!parado;
if(tem){
  var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}})},{rootMargin:'0px 0px -8% 0px'});
  todos('.rv,.sb,.passos li').forEach(function(el){io.observe(el)});
}else todos('.rv,.sb,.passos li').forEach(function(el){el.classList.add('in')});

/* ---------- telas de verdade rolando como se fosse um dedo: passa, para, passa ----------
   data-ini = onde começa (0 a 1), data-paradas = quantas paradas, data-seg = segundos por parada */
var telas=todos('[data-rola]').map(function(cx){return{cx:cx,img:cx.querySelector('img'),an:null,vendo:false,h:0}});
function arma(t){
  var sobra=t.img.offsetHeight-t.cx.clientHeight,ini=+(t.cx.dataset.ini||0),n=+(t.cx.dataset.paradas||5),seg=+(t.cx.dataset.seg||3.2);
  if(sobra<20||sobra===t.h)return;t.h=sobra;
  var pos=t.an?t.an.currentTime:0;if(t.an)t.an.cancel();
  if(parado||!t.img.animate){t.img.style.transform='translateY('+(-sobra*ini)+'px)';return}
  var pts=[],k=[],i;for(i=0;i<n;i++)pts.push(i/(n-1));
  /* vai até o fim e volta, começando do ponto pedido */
  var volta=pts.concat(pts.slice(1,-1).reverse()),de=0;volta.forEach(function(p,j){if(j<n&&Math.abs(p-ini)<Math.abs(volta[de]-ini))de=j});
  volta=volta.slice(de).concat(volta.slice(0,de));volta.push(volta[0]);
  volta.forEach(function(p,j){var q=j/(volta.length-1),y='translateY('+(-sobra*p).toFixed(1)+'px)';
    k.push({offset:q,transform:y,easing:'linear'});
    if(j<volta.length-1)k.push({offset:q+.42/(volta.length-1),transform:y,easing:'cubic-bezier(.6,0,.12,1)'})});
  t.an=t.img.animate(k,{duration:(volta.length-1)*seg*1000,iterations:Infinity});
  t.an.currentTime=pos;if(!t.vendo)t.an.pause();
}
telas.forEach(function(t){
  if(t.img.complete)arma(t);else t.img.addEventListener('load',function(){arma(t)});
  if(tem)new IntersectionObserver(function(e){t.vendo=e[0].isIntersecting;if(t.an)t.vendo?t.an.play():t.an.pause()},{threshold:.15}).observe(t.cx);
});
var rz;addEventListener('resize',function(){clearTimeout(rz);rz=setTimeout(function(){telas.forEach(arma)},200)});

/* na abertura, cada coluna sobe num ritmo diferente quando a pessoa rola a página */
var rolos=todos('.rolo'),abre=$('inicio'),pd=false;
if(!parado)addEventListener('scroll',function(){if(pd)return;pd=true;requestAnimationFrame(function(){pd=false;
  if(scrollY>abre.offsetHeight+80)return;[-.05,-.12,-.02].forEach(function(f,i){if(rolos[i])rolos[i].style.transform='translateY('+(scrollY*f).toFixed(1)+'px)'})})},{passive:true});

/* ---------- PIX / cartão ---------- */
var bt=todos('.troca-pg button');
bt.forEach(function(b){b.addEventListener('click',function(){
  bt.forEach(function(x){x.setAttribute('aria-pressed',x===b)});
  todos('.preco').forEach(function(p){
    var v=p.dataset[b.dataset.modo].split('|');p.classList.add('troca');
    setTimeout(function(){p.querySelector('small').textContent=v[0];p.querySelector('em').textContent=v[1];p.querySelector('span').textContent=v[2];p.classList.toggle('parc',b.dataset.modo==='card');p.classList.remove('troca')},parado?0:280);
  });
})});

/* ---------- termos ---------- */
var tm=$('termos');
todos('[data-termos]').forEach(function(b){b.addEventListener('click',function(e){e.preventDefault();tm.showModal();doc.style.overflow='hidden'})});
tm.addEventListener('close',function(){doc.style.overflow=''});
tm.addEventListener('click',function(e){if(e.target===tm)tm.close()});
$('tFecha').addEventListener('click',function(){tm.close()});
$('tAceita').addEventListener('click',function(){$('bAgree').checked=true;tm.close()});

/* ---------- pré-briefing -> WhatsApp ---------- */
var form=$('briefForm');
form.addEventListener('submit',function(e){
  e.preventDefault();if(!form.checkValidity()){form.reportValidity();return}
  function v(id){return $(id).value.trim().slice(0,80)}
  var msg='Oi! Vim pelo site da *shtlab* e preenchi o pré-briefing:\n• *Nome:* '+v('bNome')+'\n• *Negócio:* '+v('bNegocio')+'\n• *Modelo:* '+v('bPlano')+'\n• *Domínio:* '+v('bDominio')+'\n• *Termos:* Sim';
  window.open(ZAP+encodeURIComponent(msg),'_blank','noopener');
});
})();
