// Página do CV: lê cv/<idioma>.md (acadêmico) ou cv/resumo-<idioma>.md (resumo profissional) e monta a página.
// O endereço guarda a escolha: cv.html?lang=en&tipo=resumo
(function(){
const UI={
  pt:{titulo:'Curriculum vitae',completo:'Acadêmico',resumo:'Resumo profissional',baixar:'Baixar PDF',erro:'Não foi possível carregar o CV agora. Você pode baixar o PDF.',idioma:'Idioma do CV'},
  en:{titulo:'Curriculum vitae',completo:'Academic',resumo:'Professional résumé',baixar:'Download PDF',erro:'The CV could not be loaded. You can download the PDF.',idioma:'CV language'},
  fr:{titulo:'Curriculum vitæ',completo:'Académique',resumo:'CV professionnel',baixar:'Télécharger le PDF',erro:'Impossible de charger le CV. Vous pouvez télécharger le PDF.',idioma:'Langue du CV'}};
const cv=document.getElementById('cv'),pdf=document.getElementById('baixar'),titulo=document.getElementById('titulo');
const botoes=[...document.querySelectorAll('[data-lang]')];
const LINKS='[guilherme.olimpio@usp.br](mailto:guilherme.olimpio@usp.br) | [guilhermeolimpio.github.io](https://guilhermeolimpio.github.io) | [ORCID 0000-0002-5915-056X](https://orcid.org/0000-0002-5915-056X)';
const esc=s=>s.replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
// Markdown em linha: **negrito**, *itálico* e [texto](endereço)
const linha=s=>esc(s).replace(/\[([^\[\]]+)\]\((https?:[^\s)]+|mailto:[^\s)]+)\)/g,'<a href="$2" target="_blank" rel="noopener">$1</a>')
  .replace(/\*\*(.+?)\*\*/g,'<strong>$1</strong>').replace(/\*(.+?)\*/g,'<em>$1</em>');
function html(md,resumo){
  const m=md.match(/^((?:papel|endereco|links):.*\n)+/),dados=Object.fromEntries((m?m[0]:'').split('\n').filter(Boolean).map(l=>{const i=l.indexOf(':');return[l.slice(0,i).trim(),l.slice(i+1).trim()]}));
  let o='<div class="cv-topo"><p class="cv-nome">Guilherme Olímpio Fagundes</p><p class="cv-papel">'+linha(dados.papel||'')+'</p>'+(dados.endereco?'<p class="cv-end">'+dados.endereco.split(' | ').map(linha).join('<br>')+'</p>':'')
    +'<p class="cv-end">'+(dados.links||LINKS).split(' | ').map(linha).join('<span> · </span>')+'</p></div>';
  let lista=false,secao=false,ano='';
  const fecha=()=>{if(lista){o+='</div></li></ul>';lista=false}ano=''};
  for(const l of md.slice(m?m[0].length:0).split('\n')){
    let x;
    if(!l.trim())continue;
    if(x=l.match(/^## (.+)/)){fecha();if(secao)o+='</section>';secao=true;o+='<section><h3>'+linha(x[1])+'</h3>'}
    else if(x=l.match(/^### (.+)/)){fecha();o+='<h4>'+linha(x[1])+'</h4>'}
    else if(x=l.match(/^- (.+?) :: (.+)/)){
      o+=lista?'</div></li>':'<ul>';lista=true;
      // Resumo: uma coluna, na ordem em que os sistemas de triagem (ATS) leem: texto, depois data; ou "Rótulo: texto"
      if(resumo){o+=/^\d/.test(x[1])?'<li><div><span class="cab"><span>'+linha(x[2])+'</span> <span class="ano">'+linha(x[1])+'</span></span>'
        :'<li><div><strong>'+linha(x[1])+(document.documentElement.lang==='fr'?'\u00a0':'')+':</strong> '+linha(x[2]);continue}
      o+='<li><span class="ano'+(x[1]===ano?' igual':'')+'">'+linha(x[1])+'</span><div>'+linha(x[2]);ano=x[1]}
    else if(lista&&/^\s{2,}/.test(l))o+='<span class="det'+(resumo&&!/^(Ferramentas|Tools|Outils)/.test(l.trim())?' ponto':'')+'">'+linha(l.trim())+'</span>';
    else{fecha();o+='<p class="bio">'+linha(l)+'</p>'}}
  fecha();return o+(secao?'</section>':'')}
let pedido=0;
const abas=[...document.querySelectorAll('[data-tipo]')];
const url=(lang,tipo)=>{const p=new URLSearchParams();if(lang!=='pt')p.set('lang',lang);if(tipo==='resumo')p.set('tipo',tipo);return 'cv.html'+(p.size?'?'+p:'')};
async function mostra(){
  const p=new URLSearchParams(location.search),lang=UI[p.get('lang')]?p.get('lang'):'pt',tipo=p.get('tipo')==='resumo'?'resumo':'completo',r1=tipo==='resumo';
  const u=UI[lang],n=++pedido;
  document.documentElement.lang=lang==='pt'?'pt-BR':lang;
  titulo.textContent=u.titulo;pdf.lastElementChild.textContent=u.baixar;
  pdf.href='cv/Fagundes_'+(r1?'Resumo':'CV')+'_'+lang+'.pdf';pdf.download=r1?'Guilherme_Fagundes_'+(lang==='pt'?'Cientista_de_Dados':'Data_Scientist_'+lang.toUpperCase())+'.pdf':'CV_Guilherme_Olimpio_Fagundes_'+lang.toUpperCase()+'.pdf';
  document.getElementById('idiomas').setAttribute('aria-label',u.idioma);
  document.title=(r1?u.resumo:lang==='pt'?'CV':u.titulo)+' · Guilherme Olímpio Fagundes';
  const marca=(b,s)=>s?b.setAttribute('aria-current','true'):b.removeAttribute('aria-current');
  botoes.forEach(b=>{marca(b,b.dataset.lang===lang);b.href=url(b.dataset.lang,tipo)});
  abas.forEach(b=>{marca(b,b.dataset.tipo===tipo);b.href=url(lang,b.dataset.tipo);b.textContent=u[b.dataset.tipo]});cv.className=tipo;
  try{const r=await fetch('cv/'+(r1?'resumo-':'')+lang+'.md',{cache:'no-cache'});if(!r.ok)throw 0;const t=await r.text();if(n===pedido){cv.innerHTML=html(t,r1);cv.dataset.pronto=tipo+'-'+lang}}
  catch(e){if(n===pedido)cv.innerHTML='<p>'+u.erro+'</p>'}}
[...botoes,...abas].forEach(b=>b.addEventListener('click',e=>{if(e.ctrlKey||e.metaKey||e.shiftKey)return;e.preventDefault();
  history.pushState(null,'',b.getAttribute('href'));mostra()}));
addEventListener('popstate',mostra);
mostra();
})();
