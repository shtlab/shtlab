(function(){
'use strict';
var doc=document.documentElement,$=function(id){return document.getElementById(id)},todos=function(s,r){return [].slice.call((r||document).querySelectorAll(s))};
var parado=matchMedia('(prefers-reduced-motion: reduce)').matches,ZAP='https://wa.me/558194465372?text=';

/* entrada dos blocos: uma vez só */
if('IntersectionObserver' in window&&!parado){
  var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}})},{rootMargin:'0px 0px -6% 0px'});
  todos('.rv').forEach(function(el){io.observe(el)});
}else todos('.rv').forEach(function(el){el.classList.add('in')});

/* ---------- monta o site do visitante na hora (nada é enviado, roda só no aparelho dele) ---------- */
var S='color-mix(in srgb,var(--k) 72%,#000)',L='color-mix(in srgb,var(--k) 62%,#fff)',LL='color-mix(in srgb,var(--k) 22%,#fff)';
var fundo='<circle cx="150" cy="104" r="86" fill="'+L+'" opacity=".45"/>';
var ARTE={
  barbearia:fundo+'<g transform="rotate(14 150 100) translate(24 19) scale(.84)"><rect x="118" y="6" width="64" height="188" rx="10" fill="#fff"/><g clip-path="url(#pb)"><path d="M108 60 192 18v26l-84 42zM108 112l84-42v26l-84 42zM108 164l84-42v26l-84 42z" fill="'+S+'"/><path d="M108 86 192 44v26l-84 42zM108 138l84-42v26l-84 42zM108 190l84-42v26l-84 42z" fill="var(--k)"/><path d="M162 0h20v200h-20z" fill="#000" opacity=".16"/><path d="M125 0h7v200h-7z" fill="#fff" opacity=".6"/></g><clipPath id="pb"><rect x="122" y="30" width="56" height="140"/></clipPath><path d="M112 14h76v18h-76zM112 168h76v18h-76z" fill="#1b1b20"/><path d="M112 14h76v6h-76zM112 168h76v6h-76z" fill="#55565f"/><circle cx="150" cy="4" r="17" fill="#e9e9ee"/><path d="M150-13a17 17 0 0 1 0 34 26 26 0 0 0 0-34z" fill="#b8b9c3"/></g>',
  personal:fundo+'<g transform="rotate(-24 150 100)"><rect x="70" y="91" width="160" height="18" rx="5" fill="#d5d6dd"/><rect x="70" y="101" width="160" height="8" rx="4" fill="#93949f"/><g fill="#17171b"><rect x="62" y="38" width="30" height="124" rx="9"/><rect x="34" y="54" width="26" height="92" rx="8"/><rect x="208" y="38" width="30" height="124" rx="9"/><rect x="240" y="54" width="26" height="92" rx="8"/></g><g fill="#4a4b55"><rect x="66" y="44" width="6" height="112" rx="3"/><rect x="38" y="60" width="5" height="80" rx="2"/><rect x="212" y="44" width="6" height="112" rx="3"/><rect x="244" y="60" width="5" height="80" rx="2"/></g><rect x="14" y="88" width="20" height="24" rx="5" fill="#93949f"/><rect x="266" y="88" width="20" height="24" rx="5" fill="#93949f"/></g>',
  clinica:fundo+'<path d="M150 46c-18-16-62-14-62 26 0 26 12 36 16 62 4 28 8 44 20 44 14 0 10-46 26-46s12 46 26 46c12 0 16-16 20-44 4-26 16-36 16-62 0-40-44-42-62-26z" fill="#fff"/><path d="M178 38c18 2 34 12 34 34 0 26-12 36-16 62-4 28-8 44-20 44-6 0-9-8-11-18 20-8 14-40 22-62 8-20 6-44-9-60z" fill="'+LL+'"/><path d="M104 68c2-10 9-15 18-16" stroke="'+L+'" stroke-width="7" stroke-linecap="round" fill="none"/><path d="m236 40 5 13 13 5-13 5-5 13-5-13-13-5 13-5zM62 116l4 9 9 4-9 4-4 9-4-9-9-4 9-4z" fill="#fff"/>',
  comida:fundo+'<path d="M66 92c0-48 38-68 84-68s84 20 84 68z" fill="#e59a3c"/><path d="M190 34c26 10 44 28 44 58h-34c4-24 2-42-10-58z" fill="#c47a22"/><g fill="#ffe3b0"><ellipse cx="112" cy="54" rx="6" ry="3.6" transform="rotate(-24 112 54)"/><ellipse cx="146" cy="42" rx="6" ry="3.6"/><ellipse cx="180" cy="54" rx="6" ry="3.6" transform="rotate(20 180 54)"/><ellipse cx="136" cy="68" rx="6" ry="3.6" transform="rotate(12 136 68)"/><ellipse cx="164" cy="72" rx="6" ry="3.6" transform="rotate(-14 164 72)"/></g><path d="M56 96q14-10 26 0t27 0 27 0 27 0 27 0 27 0 27 0v14H56z" fill="#63b42d"/><rect x="64" y="108" width="172" height="12" rx="6" fill="#e5382f"/><path d="M62 118h176l-34 20-22-14-120-2z" fill="#ffca2e"/><rect x="60" y="124" width="180" height="26" rx="13" fill="#5b2f1a"/><path d="M62 118h176l-32 18-24-14z" fill="#ffca2e"/><path d="M66 154h168c0 22-14 30-34 30H100c-20 0-34-8-34-30z" fill="#e59a3c"/><path d="M200 154h34c0 22-14 30-34 30h-20c14-4 20-14 20-30z" fill="#c47a22"/>',
  loja:fundo+'<path d="M150 40c0-10 14-10 14-20a14 14 0 0 0-28 0" fill="none" stroke="#1b1b20" stroke-width="5" stroke-linecap="round"/><path d="M150 38 92 66h116z" fill="none" stroke="#1b1b20" stroke-width="5" stroke-linejoin="round"/><path d="M118 52 72 70 48 116l32 16 12-18v78h116v-78l12 18 32-16-24-46-46-18c-6 16-58 16-64 0z" fill="#fff"/><path d="m182 52 46 18 24 46-32 16-12-18v78h-34c14-40 18-90 8-140z" fill="'+LL+'"/><path d="M118 52c6 16 58 16 64 0" fill="none" stroke="'+S+'" stroke-width="5"/><circle cx="150" cy="122" r="21" fill="var(--k)"/><path d="m150 108 4.300 9 10 1.300-7.300 6.800 1.900 9.900-8.900-4.900-8.900 4.900 1.900-9.900-7.300-6.800 10-1.300z" fill="#fff"/>',
  pet:fundo+'<path d="M92 74C70 40 72 18 84 16c14-2 34 18 42 34zM208 74c22-34 20-56 8-58-14-2-34 18-42 34z" fill="#8a5a34"/><path d="M150 38c-44 0-70 28-70 70 0 48 30 80 70 80s70-32 70-80c0-42-26-70-70-70z" fill="#c98d56"/><path d="M182 45c24 10 38 32 38 63 0 48-30 80-70 80 40-20 56-80 32-143z" fill="#ab723f"/><path d="M150 38c-9 0-15 2-15 2 5 24 5 44-7 68-10 20-14 34-14 44 0 22 16 36 36 36s36-14 36-36c0-10-4-24-14-44-12-24-12-44-7-68 0 0-6-2-15-2z" fill="#fff3e2"/><circle cx="112" cy="102" r="9" fill="#1b1b20"/><circle cx="188" cy="102" r="9" fill="#1b1b20"/><circle cx="115" cy="99" r="3" fill="#fff"/><circle cx="191" cy="99" r="3" fill="#fff"/><path d="M134 130c0-8 32-8 32 0 0 9-10 16-16 16s-16-7-16-16z" fill="#1b1b20"/><path d="M150 146v10m0 0c-4 10-20 10-24 1m24-1c4 10 20 10 24 1" fill="none" stroke="#1b1b20" stroke-width="4.500" stroke-linecap="round"/><path d="M138 163h24v10a12 12 0 0 1-24 0z" fill="#f0657a"/>'
};
var RAMOS={
  barbearia:{r:'Barbearia',n:'Barbearia do Centro',f:'forte',k:'#E11D2E',t:'Corte na régua, hora marcada.',b:'Marcar meu horário',i:[['Corte','R$ 35'],['Barba','R$ 25'],['Corte + barba','R$ 55']]},
  loja:{r:'Loja',n:'Ateliê Flor de Sal',f:'fino',claro:1,k:'#E0487F',t:'Peças novas toda semana.',b:'Pedir pelo WhatsApp',i:[['Camisa básica','R$ 59'],['Vestido midi','R$ 129']]},
  comida:{r:'Comida',n:'Brasa Burger',f:'forte',k:'#F5B700',t:'Feito na hora, do seu jeito.',b:'Fazer meu pedido',i:[['X-Brasa','R$ 28'],['Combo da casa','R$ 39'],['Batata','R$ 15']]},
  clinica:{r:'Clínica',n:'Clínica Boa Vista',f:'limpo',claro:1,k:'#1D4ED8',t:'Cuidado de perto, sem fila de espera.',b:'Agendar consulta',i:[['Limpeza','Agendar'],['Clareamento','Agendar']]},
  personal:{r:'Personal',n:'Studio Movimento',f:'forte',k:'#FF6B00',t:'Treino presencial e online.',b:'Começar a treinar',i:[['Avaliação','Agendar'],['Plano mensal','Ver'],['Online','Ver']]},
  pet:{r:'Pet shop',n:'Pata Amiga',f:'leve',claro:1,k:'#0E8A4B',t:'Banho, tosa e muito carinho.',b:'Marcar banho e tosa',i:[['Banho','R$ 45'],['Banho e tosa','R$ 80']]}
};
var CORES=[['#E11D2E','Vermelho'],['#FF6B00','Laranja'],['#F5B700','Amarelo'],['#0E8A4B','Verde'],['#1D4ED8','Azul'],['#E0487F','Rosa']];
var prev=$('prev'),nome=$('mNome'),ramo='barbearia',cor=RAMOS.barbearia.k,mexeu=false,corDele=false;

function escuro(h){ /* branco enquanto der pra ler bem em cima da cor, senão preto */
  var c=[1,3,5].map(function(i){var v=parseInt(h.substr(i,2),16)/255;return v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4)});
  var l=.2126*c[0]+.7152*c[1]+.0722*c[2];return 1.05/(l+.05)>=3?'#fff':'#111114';
}
function nomeTela(){
  var R=RAMOS[ramo],t=nome.value.trim()||R.n,maior=Math.max.apply(null,t.split(/\s+/).map(function(p){return p.length}));
  $('pMarca').textContent=t;$('pNome').textContent=t;
  var larg={forte:.64,fino:.5,leve:.56,limpo:.6}[R.f],tam=Math.min(15,86/(maior*larg),86*2*.86/(t.length*larg));
  prev.style.setProperty('--tn',Math.max(7,tam).toFixed(2)+'cqw');
}
function pintaCor(){
  prev.style.setProperty('--k',cor);prev.style.setProperty('--sk',escuro(cor));
  todos('#mCores button').forEach(function(b){b.setAttribute('aria-pressed',b.dataset.k===cor)});
}
function desenha(){
  var R=RAMOS[ramo],l=$('pLista');
  prev.className='prev f-'+R.f+(R.claro?' claro':'');
  $('pArte').innerHTML='<svg viewBox="0 0 300 200" preserveAspectRatio="xMidYMid slice">'+ARTE[ramo]+'</svg>';
  $('pFrase').textContent=R.t;$('pBotao').textContent=R.b;l.textContent='';
  R.i.forEach(function(x){var li=document.createElement('li'),s=document.createElement('span');li.textContent=x[0];s.textContent=x[1];li.appendChild(s);l.appendChild(li)});
  nome.placeholder='Ex: '+R.n;nomeTela();pintaCor();
}
var tt;
function trocaRamo(r){
  ramo=r;if(!corDele)cor=RAMOS[r].k;
  todos('#mRamos button').forEach(function(b){b.setAttribute('aria-pressed',b.dataset.r===r)});
  clearTimeout(tt);if(parado){desenha();return}
  prev.classList.add('troca');tt=setTimeout(desenha,320);
}
function para(){mexeu=true}
Object.keys(RAMOS).forEach(function(r){var b=document.createElement('button');b.type='button';b.dataset.r=r;b.textContent=RAMOS[r].r;b.setAttribute('aria-pressed',r===ramo);
  b.addEventListener('click',function(){para();trocaRamo(r)});$('mRamos').appendChild(b)});
var livre=$('mLivre');
CORES.forEach(function(c){var b=document.createElement('button'),i=document.createElement('i');b.type='button';b.dataset.k=c[0];b.setAttribute('aria-label',c[1]);i.style.setProperty('--k',c[0]);b.appendChild(i);
  b.addEventListener('click',function(){para();corDele=true;cor=c[0];pintaCor()});livre.before(b)});
livre.querySelector('input').addEventListener('input',function(e){para();corDele=true;cor=e.target.value;pintaCor()});
nome.addEventListener('focus',para);
nome.addEventListener('input',function(){para();nomeTela();$('bNegocio').value=nome.value});
desenha();
/* enquanto ninguém mexe, passeia pelos ramos (para no primeiro toque e fora da tela) */
if(!parado&&'IntersectionObserver' in window){
  var vendo=false,ks=Object.keys(RAMOS);new IntersectionObserver(function(e){vendo=e[0].isIntersecting},{threshold:.4}).observe(prev);
  var giro=setInterval(function(){if(mexeu){clearInterval(giro);return}if(vendo&&!document.hidden)trocaRamo(ks[(ks.indexOf(ramo)+1)%ks.length])},3800);
}
$('mQuero').addEventListener('click',function(){
  var n=nome.value.trim(),c=CORES.filter(function(x){return x[0]===cor})[0],m='Oi! Vim pelo site da shtlab e quero um site';
  if(mexeu){m+=n?' pra *'+n+'* ('+RAMOS[ramo].r.toLowerCase()+')':' pro meu negócio ('+RAMOS[ramo].r.toLowerCase()+')';if(corDele)m+=c?', em '+c[1].toLowerCase():', na cor '+cor}else m+=' pro meu negócio';
  this.href=ZAP+encodeURIComponent(m+'.');
});

/* ---------- PIX / cartão ---------- */
var bt=todos('.troca-pg button');
bt.forEach(function(b){b.addEventListener('click',function(){
  bt.forEach(function(x){x.setAttribute('aria-pressed',x===b)});
  todos('.preco').forEach(function(p){
    var v=p.dataset[b.dataset.modo].split('|');p.classList.add('troca');
    setTimeout(function(){p.querySelector('small').textContent=v[0];p.querySelector('em').textContent=v[1];p.querySelector('span').textContent=v[2];p.classList.remove('troca')},parado?0:280);
  });
})});

/* planos no celular: abre no mais escolhido, bolinhas acompanham */
var pl=$('planos'),cs=todos('.plano',pl),pts=todos('.pontos button');
function alvo(c){return c.offsetLeft-(pl.clientWidth-c.offsetWidth)/2}
function marca(){var m=pl.scrollLeft+pl.clientWidth/2,b=0,d=1e9;cs.forEach(function(c,i){var x=Math.abs(c.offsetLeft+c.offsetWidth/2-m);if(x<d){d=x;b=i}});pts.forEach(function(p,i){p.classList.toggle('on',i===b)})}
function centra(){if(pl.scrollWidth>pl.clientWidth+4)pl.scrollLeft=alvo(cs[1]);marca()}
pl.addEventListener('scroll',marca,{passive:true});
pts.forEach(function(p,i){p.addEventListener('click',function(){pl.scrollTo({left:alvo(cs[i]),behavior:parado?'auto':'smooth'})})});
centra();addEventListener('load',centra);var lw=innerWidth;addEventListener('resize',function(){if(innerWidth!==lw){lw=innerWidth;centra()}});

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
