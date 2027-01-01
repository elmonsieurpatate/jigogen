/* Fonctions pures de présentation et assainissement de la médiathèque. */
window.V4mediaUtil=(()=>{
  const normalize = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
  const byteLabel = n => !n ? '' : n >= 1048576 ? `${(n/1048576).toFixed(1)} Mo` : `${Math.max(1,Math.round(n/1024))} Ko`;
  const dateLabel = d => d ? new Date(d).toLocaleDateString('fr-FR',{day:'2-digit',month:'short',year:'numeric'}) : '—';
  function safeLink(raw){try {const url=new URL(raw);return ['http:','https:','mailto:'].includes(url.protocol)?url.href:null;}catch{return null;}}
  function cleanHTML(raw){
    const doc=new DOMParser().parseFromString(String(raw||''),'text/html'), out=document.createElement('div');
    const allow=new Set(['P','DIV','BR','B','STRONG','I','EM','U','S','UL','OL','LI','BLOCKQUOTE','H2','H3','A','CODE','PRE','IMG']);
    const walk=(n,dest)=>{
      if(n.nodeType===3){dest.appendChild(document.createTextNode(n.nodeValue||''));return;}
      if(n.nodeType!==1||['SCRIPT','STYLE','IFRAME','OBJECT','EMBED','SVG','MATH'].includes(n.tagName))return;
      if(!allow.has(n.tagName)){for(const ch of n.childNodes)walk(ch,dest);return;}
      if(n.tagName==='IMG'&&!/^\.\.\/api\/media\.php\?p=media(%2F|\/)[\w.-]+$/i.test(n.getAttribute('src')||''))return;
      const el=document.createElement(n.tagName.toLowerCase());if(n.tagName==='IMG'){el.setAttribute('src',n.getAttribute('src'));el.alt=n.getAttribute('alt')||'';}
      if(n.tagName==='A'){const href=safeLink(n.getAttribute('href')||'');if(href){el.href=href;el.target='_blank';el.rel='noopener noreferrer';}}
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
      if(n.tagName==='A'){const href=safeLink(n.getAttribute('href')||'');return href&&texte!==href?texte+' ('+href+')':texte;}
      return /^(P|DIV|H[2-4]|LI|BLOCKQUOTE)$/.test(n.tagName)?texte+'\n':texte;
    }
    return [...doc.body.childNodes].map(lire).join('').trim();
  }
  return {normalize,byteLabel,dateLabel,safeLink,cleanHTML,plain,texteBrut};
})();
