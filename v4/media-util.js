/* Fonctions pures de présentation et assainissement de la médiathèque. */
window.V4mediaUtil=(()=>{
  const normalize = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
  const byteLabel = n => !n ? '' : n >= 1048576 ? `${(n/1048576).toFixed(1)} Mo` : `${Math.max(1,Math.round(n/1024))} Ko`;
  const dateLabel = d => d ? new Date(d).toLocaleDateString('fr-FR',{day:'2-digit',month:'short',year:'numeric'}) : '—';
  // L'éditeur enregistre une référence portable ; l'affichage la résout dans le seul arbre actif.
  const racine=new URL('../',document.currentScript?.src||new URL('v4/media-util.js',location.href));
  const media=new URL('api/media.php',racine);
  function localMedia(raw){
    try{
      if(!raw||typeof raw!=='string')return null;
      const adresse=new URL(raw,/^\.\.\/api\//.test(raw)?new URL('v4/',racine):racine);
      if(adresse.origin!==media.origin||adresse.pathname!==media.pathname||adresse.username||adresse.password||adresse.hash)return null;
      const p=adresse.searchParams.get('p'),contexte=new URLSearchParams(location.search),attendu=String(window.V4?.utilisateurId||'');
      if(!/^media\/[A-Za-z0-9._-]{1,100}$/.test(p||'')||/^media\/\.\.?$/.test(p)||adresse.searchParams.getAll('p').length!==1)return null;
      const actifs={arbre:contexte.get('lien')?null:contexte.get('arbre'),lien:contexte.get('lien'),compte:contexte.get('lien')?null:attendu||null};
      for(const [cle,valeur] of adresse.searchParams){if(cle==='p')continue;if(!Object.hasOwn(actifs,cle)||actifs[cle]!==valeur||adresse.searchParams.getAll(cle).length!==1)return null;}
      return {p,actifs};
    }catch{return null;}
  }
  function lienMedia(raw,stockage=false){const local=localMedia(raw);if(!local)return null;if(stockage)return 'api/media.php?p='+encodeURIComponent(local.p);
    const url=new URL(media);url.searchParams.set('p',local.p);for(const [cle,valeur] of Object.entries(local.actifs))if(valeur)url.searchParams.set(cle,valeur);return url.href;
  }
  function safeLink(raw,stockage=false){
    const local=lienMedia(raw,stockage);if(local)return local;
    try {const url=new URL(raw);if(url.origin===media.origin&&url.pathname===media.pathname)return null;return ['http:','https:','mailto:'].includes(url.protocol)&&!url.username&&!url.password?url.href:null;}catch{return null;}
  }
  function cleanHTML(raw,stockage=false){
    const doc=new DOMParser().parseFromString(String(raw||''),'text/html'), out=document.createElement('div');
    const allow=new Set(['P','DIV','BR','B','STRONG','I','EM','U','S','UL','OL','LI','BLOCKQUOTE','H2','H3','H4','A','CODE','PRE','IMG','HR','STRIKE']);
    const walk=(n,dest)=>{
      if(n.nodeType===3){dest.appendChild(document.createTextNode(n.nodeValue||''));return;}
      if(n.nodeType!==1||['SCRIPT','STYLE','IFRAME','OBJECT','EMBED','SVG','MATH'].includes(n.tagName))return;
      if(!allow.has(n.tagName)){for(const ch of n.childNodes)walk(ch,dest);return;}
      const src=n.tagName==='IMG'?lienMedia(n.getAttribute('src')||'',stockage):null;if(n.tagName==='IMG'&&!src)return;
      const el=document.createElement(n.tagName.toLowerCase());if(src){el.setAttribute('src',src);el.alt=n.getAttribute('alt')||'';}
      if(n.tagName==='A'){const href=safeLink(n.getAttribute('href')||'',stockage);if(href){el.setAttribute('href',href);el.target='_blank';el.rel='noopener noreferrer';}}
      for(const ch of n.childNodes)walk(ch,el);dest.appendChild(el);
    };
    for(const n of doc.body.childNodes)walk(n,out);
    return out.innerHTML;
  }
  function plain(raw){const d=new DOMParser().parseFromString(String(raw||''),'text/html');return d.body.textContent||'';}
  /** Version texte pour les actes GEDCOM, avec sauts et adresses préservés. */
  function texteBrut(html){
    const doc=new DOMParser().parseFromString(cleanHTML(html),'text/html');
    function lire(n){
      if(n.nodeType===3)return n.nodeValue||'';
      if(n.nodeType!==1)return '';
      if(n.tagName==='BR')return '\n';
      const texte=[...n.childNodes].map(lire).join('');
      if(n.tagName==='A'){const href=safeLink(n.getAttribute('href')||'',true);return href&&texte!==href?texte+' ('+href+')':texte;}
      return /^(P|DIV|H[2-4]|LI|BLOCKQUOTE)$/.test(n.tagName)?texte+'\n':texte;
    }
    return [...doc.body.childNodes].map(lire).join('').trim();
  }
  return {normalize,byteLabel,dateLabel,safeLink,cleanHTML,conserverHTML:html=>cleanHTML(html,true),plain,texteBrut};
})();
