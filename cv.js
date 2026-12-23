// Página do CV: lê cv/pt.md, cv/en.md ou cv/fr.md e monta a página. O idioma vai no endereço (cv.html?lang=en).
(function(){
const UI={
  pt:{titulo:'Curriculum vitae',baixar:'Baixar PDF',erro:'Não foi possível carregar o CV agora. Você pode baixar o PDF.',idioma:'Idioma do CV'},
  en:{titulo:'Curriculum vitae',baixar:'Download PDF',erro:'The CV could not be loaded. You can download the PDF.',idioma:'CV language'},
  fr:{titulo:'Curriculum vitæ',baixar:'Télécharger le PDF',erro:'Impossible de charger le CV. Vous pouvez télécharger le PDF.',idioma:'Langue du CV'}};
const cv=document.getElementById('cv'),pdf=document.getElementById('baixar'),titulo=document.getElementById('titulo');
const botoes=[...document.querySelectorAll('[data-lang]')];
const esc=s=>s.replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
// Markdown em linha: **negrito**, *itálico* e [texto](endereço)
const linha=s=>esc(s).replace(/\[([^\[\]]+)\]\((https?:[^\s)]+|mailto:[^\s)]+)\)/g,'<a href="$2" target="_blank" rel="noopener">$1</a>')
  .replace(/\*\*(.+?)\*\*/g,'<strong>$1</strong>').replace(/\*(.+?)\*/g,'<em>$1</em>');
function html(md){
  const m=md.match(/^((?:papel|endereco):.*\n)+/),dados=Object.fromEntries((m?m[0]:'').split('\n').filter(Boolean).map(l=>{const i=l.indexOf(':');return[l.slice(0,i).trim(),l.slice(i+1).trim()]}));
  let o='<div class="cv-topo"><p class="cv-nome">Guilherme Olímpio Fagundes</p><p class="cv-papel">'+linha(dados.papel||'')+'</p><p class="cv-end">'+(dados.endereco||'').split(' | ').map(linha).join('<br>')+'</p>'
    +'<p class="cv-end"><a href="mailto:guilherme.olimpio@usp.br">guilherme.olimpio@usp.br</a><span> · </span><a href="https://guilhermeolimpio.github.io">guilhermeolimpio.github.io</a><span> · </span><a href="https://orcid.org/0000-0002-5915-056X">ORCID 0000-0002-5915-056X</a></p></div>';
  let lista=false,secao=false,ano='';
  const fecha=()=>{if(lista){o+='</div></li></ul>';lista=false}ano=''};
  for(const l of md.slice(m?m[0].length:0).split('\n')){
    let x;
    if(!l.trim())continue;
    if(x=l.match(/^## (.+)/)){fecha();if(secao)o+='</section>';secao=true;o+='<section><h3>'+linha(x[1])+'</h3>'}
    else if(x=l.match(/^### (.+)/)){fecha();o+='<h4>'+linha(x[1])+'</h4>'}
    else if(x=l.match(/^- (.+?) :: (.+)/)){
      o+=lista?'</div></li>':'<ul>';lista=true;
      o+='<li><span class="ano'+(x[1]===ano?' igual':'')+'">'+linha(x[1])+'</span><div>'+linha(x[2]);ano=x[1]}
    else if(lista&&/^\s{2,}/.test(l))o+='<span class="det">'+linha(l.trim())+'</span>';
    else{fecha();o+='<p class="bio">'+linha(l)+'</p>'}}
  fecha();return o+(secao?'</section>':'')}
let pedido=0;
async function mostra(lang){
  if(!UI[lang])lang='pt';const u=UI[lang],n=++pedido;
  document.documentElement.lang=lang==='pt'?'pt-BR':lang;
  titulo.textContent=u.titulo;pdf.lastElementChild.textContent=u.baixar;
  pdf.href='cv/Fagundes_CV_'+lang+'.pdf';pdf.download='CV_Guilherme_Olimpio_Fagundes_'+lang.toUpperCase()+'.pdf';
  document.getElementById('idiomas').setAttribute('aria-label',u.idioma);
  document.title=(lang==='pt'?'CV':u.titulo)+' · Guilherme Olímpio Fagundes';
  botoes.forEach(b=>b.dataset.lang===lang?b.setAttribute('aria-current','true'):b.removeAttribute('aria-current'));
  try{const r=await fetch('cv/'+lang+'.md',{cache:'no-cache'});if(!r.ok)throw 0;const t=await r.text();if(n===pedido){cv.innerHTML=html(t);cv.dataset.pronto=lang}}
  catch(e){if(n===pedido)cv.innerHTML='<p>'+u.erro+'</p>'}}
const atual=()=>new URLSearchParams(location.search).get('lang')||'pt';
botoes.forEach(b=>b.addEventListener('click',e=>{if(e.ctrlKey||e.metaKey||e.shiftKey)return;e.preventDefault();
  history.pushState(null,'',b.getAttribute('href'));mostra(b.dataset.lang)}));
addEventListener('popstate',()=>mostra(atual()));
mostra(atual());
})();
