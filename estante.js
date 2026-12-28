(async function(){
const $=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e};
const hash=s=>{let h=2166136261;for(const c of s){h^=c.codePointAt(0);h=Math.imul(h,16777619)}h^=h>>>15;h=Math.imul(h,2246822507);h^=h>>>13;return h>>>0};
const norm=s=>(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
// fundo, texto, faixa
const CORES=[['#b3261e','#fff','#f2d7b6'],['#17345c','#fff','#e8b23a'],['#f3efe4','#111','#b3261e'],['#e0a21b','#111','#111'],['#1f5b3f','#fff','#f3efe4'],['#111','#fff','#b3261e'],['#d9d9d6','#111','#444'],['#d4581f','#fff','#17345c'],['#5a2a4d','#fff','#e0a21b'],['#3f7fa8','#fff','#fff'],['#fff','#111','#1f5b3f'],['#6d4a32','#fff','#e8d9bd'],['#a9c3b0','#111','#1f5b3f'],['#27464a','#fff','#d4581f']];
const raiz=document.getElementById('estantes'),busca=document.getElementById('busca'),areas=document.getElementById('areas');
let area='',sub='',modo='lombadas',ordem='assunto',aberto=null;
let dados;
try{const r=await fetch('estante/livros.json',{cache:'no-cache'});if(!r.ok)throw 0;dados=await r.json()}
catch(e){raiz.textContent='Não foi possível carregar a estante agora.';return}
const partes=a=>(a||'').split(/, (?!Jr)| e (?!Silva$)/),curtoA=a=>partes(a).length>3?partes(a)[0]+' et al.':a||'';
const livros=dados.map((l,i)=>{const h=hash(l.titulo+l.autor);const p=l.paginas||180+h%420;
  // 12 px por cm; com foto da lombada, a grossura é a do livro.
  const alt=Math.round(Math.max(172,Math.min(300,(l.altura_foto||l.altura||20+(h>>>5)%4)*12)));
  return{...l,id:i,h,alt,larg:l.lombada?Math.max(15,Math.round(alt*l.prop)):Math.round(Math.min(64,Math.max(24,14+p/12.5)))}});
// Cores da capa desenhada tiradas da própria lombada.
function doTom(t){const c=[1,3,5].map(i=>parseInt(t.slice(i,i+2),16)),claro=c[0]*.3+c[1]*.59+c[2]*.11>140;
  return[t,claro?'#111':'#fff',`rgb(${c.map(v=>Math.round(claro?v*.72:v+(255-v)*.28))})`]}
let ant=-1;livros.forEach(l=>{let c=l.h%CORES.length;if(c===ant)c=(c+5)%CORES.length;ant=c;l.cor=l.tom?doTom(l.tom):CORES[c]});
// Sub-áreas de um grupo de livros, da maior para a menor; quem não tem fica por último, sem etiqueta.
const subs=g=>{const m=new Map();g.forEach(l=>{const k=l.subarea===l.assunto?'':l.subarea||'';m.set(k,[...(m.get(k)||[]),l])});return[...m].sort((a,b)=>!a[0]-!b[0]||b[1].length-a[1].length)};
const subareas=$('div');subareas.id='subareas';areas.after(subareas);
const letras=$('div');letras.id='letras';letras.setAttribute('aria-label','Ir para a letra');subareas.after(letras);
const conta=n=>livros.filter(l=>l.assunto===n).length;
const nomes=[...new Set(livros.map(l=>l.assunto))].sort((a,b)=>conta(b)-conta(a));

function isbn10(s){if(s.length===10)return s;const b=s.slice(3,12);let t=0;for(let i=0;i<9;i++)t+=(10-i)*b[i];const d=(11-t%11)%11;return b+(d===10?'X':d)}
function chip(txt,n,v){const b=$('button','area',txt);b.append($('sup','',n));b.setAttribute('aria-pressed',area===v);
  b.onclick=()=>{area=v;sub='';aberto=null;desenha()};return b}
function chipSub(n,q){const b=$('button','area',n);b.append($('sup','',q));b.setAttribute('aria-pressed',sub===n);
  b.onclick=()=>{sub=sub===n?'':n;aberto=null;desenha()};return b}
// Capa: foto própria, depois Amazon e Open Library pelo ISBN. Baixada uma vez por livro e guardada em l.img.
// Imagem ausente vem com 1 pixel; deitada é página interna.
function buscaCapa(l){return l.busca||=(async()=>{
  const fontes=l.capa==='desenhada'?[]:l.capa?[l.capa]:l.isbn?[`https://images-na.ssl-images-amazon.com/images/P/${isbn10(l.isbn)}.01.L.jpg`,`https://covers.openlibrary.org/b/isbn/${l.isbn}-L.jpg?default=false`]:[];
  for(const u of fontes){const i=new Image();i.alt='';i.referrerPolicy='no-referrer';i.src=u;
    try{await i.decode()}catch(e){continue}
    if(i.naturalWidth>20&&i.naturalWidth<i.naturalHeight)return l.img=i}
  return null})()}
// Adianta as capas das lombadas visíveis (e das próximas), para abrirem sem espera.
// No modo Capas, cada capa é baixada quando chega perto da tela, mesmo com economia de dados: é o que se pediu para ver.
const poupa=navigator.connection?.saveData,olho='IntersectionObserver'in window?new IntersectionObserver(es=>es.forEach(e=>{
  if(e.isIntersecting){olho.unobserve(e.target);const l=livros[e.target.dataset.id];modo==='capas'?poeCapa(l,e.target.firstChild):buscaCapa(l)}}),{rootMargin:'300px'}):null;
function capa(l){const c=$('span','capa');c.style.cssText=`background:${l.cor[0]};color:${l.cor[1]}`;
  c.append($('span','capa-t',l.titulo),$('span','capa-a',curtoA(l.autor)));c.style.setProperty('--faixa',l.cor[2]);
  if(l.img){l.img.classList.remove('surge');c.append(l.img)}
  else if(modo!=='capas'||!olho)poeCapa(l,c);
  return c}
function poeCapa(l,c){buscaCapa(l).then(i=>{if(i&&c.isConnected){i.classList.add('surge');c.append(i)}})}
function sobren(a){const n=(partes(a)[0]||'').replace(/\s+et al\.?$/,'').replace(/,?\s+Jr\.?$/,'');
  // Nomes que a regra do último sobrenome erraria.
  const x=n.match(/(Mello e Silva|García (Márquez|Canclini)|Dávila Bolliger|^Sun Tzu|^Vogliamo tutto)$/);if(x)return x[0];
  return(n.match(/((Du|De|Di|Le|Van|Von) )?\S+( (Júnior|Junior|Filho|Neto))?$/)||[''])[0]}
// Ordem por autor: sobrenome do primeiro autor, depois o prenome; dentro do autor, o título sem o artigo.
const semArtigo=t=>norm(t).replace(/^(os?|as?|um|uma|the|an|les?|la|l'|el|los|las)\s*(?<=\s|')/,'').replace(/^[^a-z0-9]+/,'');
livros.forEach(l=>{l.sob=sobren(l.autor);l.ka=l.sob?norm(l.sob)+'|'+norm(l.autor).split(/[\s.]/)[0]:'';l.kt=semArtigo(l.titulo)});
const cmp=new Intl.Collator('pt',{numeric:true}).compare;
const porAutor=(a,b)=>!a.ka-!b.ka||cmp(a.ka,b.ka)||cmp(a.kt,b.kt);
// Livros já ordenados -> [[autor, livros]].
const autores=g=>{const r=[];let k=null;g.forEach(l=>{if(l.ka!==k){k=l.ka;r.push([l.ka?partes(l.autor)[0]:'',[]])}r[r.length-1][1].push(l)});return r};
// Nas lombadas, só leva etiqueta o autor cujos livros ocupam a largura do nome; os outros ficam juntos, sem etiqueta.
const autoresLargos=g=>{const r=[];autores(g).forEach(([n,x])=>{const cabe=n&&x.reduce((s,l)=>s+l.larg+2,0)>n.length*6.6+4;
  if(cabe)r.push([n,x]);else if(r.length&&!r[r.length-1][0])r[r.length-1][1].push(...x);else r.push(['',[...x]])});return r};
// Seções da tela: [nome, livros, grupos com etiqueta].
function secoes(vis){
  if(ordem==='assunto')return nomes.map(n=>{const g=vis.filter(l=>l.assunto===n);return[n,g,sub?[['',g]]:subs(g)]}).filter(x=>x[1].length);
  const m=new Map();[...vis].sort(porAutor).forEach(l=>{const k=l.ka?l.ka[0].toUpperCase():'Sem autor indicado';m.set(k,[...(m.get(k)||[]),l])});
  return[...m].map(([k,g])=>[k,g,modo==='lombadas'?autoresLargos(g):modo==='capas'?autores(g):[['',g]]])}
function livro(l){const b=$('button','livro');b.dataset.id=l.id;b.title=`${l.titulo} · ${curtoA(l.autor)}`;b.setAttribute('aria-label',b.title);
  const ab=aberto===l.id;b.setAttribute('aria-expanded',ab);
  b.style.cssText=`height:${l.alt}px;--w:${l.larg}px;--c:${Math.round(l.alt*(l.prop_capa||.67))}px;--p:${l.prop_capa||.67}`;
  if(ab||modo==='capas')b.append(capa(l));
  else if(l.lombada){const s=$('span','lombada foto'),i=l.foto||=new Image();s.style.background=l.tom;if(!i.src){i.alt='';i.loading='lazy';i.draggable=false;i.src=l.lombada}
    i.onerror=()=>{delete l.lombada;b.replaceWith(livro(l))};s.append(i);b.append(s)}
  else{const s=$('span','lombada tipo'+(l.h>>>9)%4);s.style.cssText=`background:${l.cor[0]};color:${l.cor[1]};--faixa:${l.cor[2]}`;
    const curto=l.titulo.match(/^[^:]*?[?!](?=\s)|^[^:]+/)[0],esp=l.alt-(l.larg>=26?82:34);
    const duas=l.larg>=38,fs=Math.max(8.5,Math.min(l.larg*(duas?.36:.5),17,esp*(duas?1.75:1)/(curto.length*.62)));
    const t=$('span','lt',curto);t.style.fontSize=fs+'px';t.style.maxHeight=esp+'px';if(duas)t.style.whiteSpace='normal';s.append(t);
    if(l.larg>=26)s.append($('span','la',sobren(l.autor)));
    b.append(s)}
  if(modo==='capas'?!l.img:!l.busca&&!poupa)olho?.observe(b);b.onpointerenter=()=>buscaCapa(l);
  b.onclick=()=>{aberto=ab?null:l.id;desenha(l.id)};return b}
function ficha(l){const d=$('div','ficha');const x=$('button','fechar','×');x.setAttribute('aria-label','Fechar');x.onclick=()=>{aberto=null;desenha(l.id)};
  const linha=[l.editora,l.ano,l.paginas&&l.paginas+' p.',l.idioma].filter(Boolean).join(' · ');
  const pa=$('p','ficha-a');
  // Tocar num autor mostra todos os livros dele.
  let resto=l.autor||'';partes(l.autor).filter(Boolean).forEach(n=>{const k=resto.indexOf(n);if(k)pa.append(resto.slice(0,k));resto=resto.slice(k+n.length);
    const t=livros.filter(o=>partes(o.autor).includes(n)).length;
    if(t>1){const b=$('button','autor',n);b.title=`Ver os ${t} livros`;b.onclick=()=>{busca.value=n;area=sub='';aberto=null;desenha();busca.scrollIntoView({block:'center'})};pa.append(b)}else pa.append(n)});
  d.append(x,$('h4','',l.titulo),pa);if(linha)d.append($('p','ficha-d',linha));if(l.nota)d.append($('p','ficha-n',l.nota));return d}
// Redesenha sem mover a página: a altura fica presa durante a troca e a prateleira tocada volta ao mesmo lugar na tela.
function desenha(foco){
  const topo=()=>raiz.querySelector(`[data-id="${foco}"]`)?.closest(modo==='capas'?'.livro':'.prateleira').getBoundingClientRect().top;
  const antes=foco==null?null:topo();raiz.style.minHeight=raiz.offsetHeight+'px';
  monta(foco);
  raiz.style.minHeight='';
  if(antes!=null){const d=topo()-antes;if(d)window.scrollBy({top:d,behavior:'instant'})}}
function monta(foco){
  const pos={};raiz.querySelectorAll('.prateleira').forEach(p=>pos[p.dataset.a]=p.scrollLeft);
  areas.replaceChildren(chip('Todos',livros.length,''),...nomes.map(n=>chip(n,livros.filter(l=>l.assunto===n).length,n)));
  subareas.replaceChildren(...(area?subs(livros.filter(l=>l.assunto===area)).filter(([n])=>n).map(([n,g])=>chipSub(n,g.length)):[]));
  const q=norm(busca.value.trim());
  const vis=livros.filter(l=>(!area||l.assunto===area)&&(!sub||l.subarea===sub)&&(!q||norm(l.titulo+' '+l.autor+' '+(l.editora||'')+' '+(l.subarea||'')).includes(q)));
  olho?.disconnect();letras.replaceChildren();raiz.replaceChildren();raiz.className=modo;
  if(!vis.length){raiz.append($('p','vazio','Nenhum livro encontrado.'));return}
  const secs=secoes(vis);
  if(ordem==='autor'&&secs.length>1)letras.append(...secs.map(([n],i)=>{const b=$('button','area',n[1]?'Sem autor':n);b.onclick=()=>raiz.children[i].scrollIntoView({behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'});return b}));
  for(const[n,g,gs]of secs){const div=gs.some(([k])=>k);
    const larga=g.reduce((s,l)=>s+l.larg+2,0)>300;const s=$('section','secao'+(larga?'':' curta')),h=$('h3'),ht=$('span','',n);ht.append($('sup','',g.length));h.append(ht);s.append(h);
    if(modo==='lombadas'){const p=$('div','prateleira');p.dataset.a=n;p.style.minHeight=(larga?Math.max(...g.map(l=>l.alt)):288)+14+'px';
      if(div)for(const[k,x]of gs){const gr=$('div','grupo'),f=$('div','fila');x.forEach(l=>f.append(livro(l)));gr.append(f,$('span','etiqueta',k));p.append(gr)}
      else g.forEach(l=>p.append(livro(l)));
      p.classList.toggle('dividida',div);s.append(p);
      const a=g.find(l=>l.id===aberto);if(a)s.append(ficha(a));raiz.append(s);p.scrollLeft=pos[n]||0}
    else if(modo==='capas'){const v=$('div','vitrine'+(div?' dividida':''));
      // Cada livro tem a sua parte da tábua; a etiqueta da sub-área fica sob o primeiro livro dela.
      (div?gs:[['',g]]).forEach(([k,x])=>x.forEach((l,i)=>{const n=$('div','nicho'),t=$('div','tabua');t.append(livro(l));n.append(t);
        if(div)n.append($('span','etiqueta',i?'':k));v.append(n);if(l.id===aberto)v.append(ficha(l))}));
      s.append(v);raiz.append(s)}
    else{const u=$('ul','lista');(div?gs:[['',g]]).forEach(([k,x])=>{if(k)u.append($('li','li-sub',k));x.forEach(l=>{const li=$('li');li.append($('span','li-t',l.titulo),$('span','li-a',l.autor));u.append(li)})});s.append(u);raiz.append(s)}}
  if(foco!=null){const b=raiz.querySelector(`[data-id="${foco}"]`);if(b){b.focus({preventScroll:true});const p=b.closest('.prateleira'),m=p&&b.offsetLeft-p.offsetLeft;
    if(p&&aberto===foco){b.style.animation='none';const w=b.offsetWidth;if(m<p.scrollLeft||m+w>p.scrollLeft+p.clientWidth)p.scrollLeft=m-(p.clientWidth-w)/2}}}}
busca.oninput=()=>{aberto=null;desenha()};
document.querySelectorAll('[data-modo]').forEach(b=>b.onclick=()=>{modo=b.dataset.modo;aberto=null;document.querySelectorAll('[data-modo]').forEach(o=>o.setAttribute('aria-pressed',o===b));desenha()});
document.querySelectorAll('[data-ordem]').forEach(b=>b.onclick=()=>{ordem=b.dataset.ordem;aberto=null;document.querySelectorAll('[data-ordem]').forEach(o=>o.setAttribute('aria-pressed',o===b));desenha()});
addEventListener('keydown',e=>{if(e.key==='Escape'&&aberto!=null){const i=aberto;aberto=null;desenha(i)}});
desenha();
})();
