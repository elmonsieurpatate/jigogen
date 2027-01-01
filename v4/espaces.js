window.V4espaces = (() => {
  const {esc,I,icone}=V4ui;
  const roles={owner:'Propriétaire',editor:'Modification',reader:'Lecture seule'};
  function aller(id) {
    if(!V4ui.autoriserSortie())return;
    const url=new URL(location.pathname,location.href);
    url.searchParams.set('arbre',id);
    location.assign(url.href);
  }
  async function ouvrir() {
    if(!V4ui.autoriserSortie())return;
    if(document.querySelector('.jg-arbres-dialog[open]'))return;
    const declencheur=document.activeElement;
    const d=document.createElement('dialog');
    d.className='jg-modal large jg-arbres-dialog';
    d.setAttribute('aria-labelledby','jg-arbres-titre');
    d.innerHTML=`<header><h2 id="jg-arbres-titre">Mes arbres</h2>${icone('Fermer','x','data-fermer')}</header><div class="jg-modal-corps">
      <p class="jg-arbres-aide">Chaque arbre a ses propres personnes, documents, notes et recherches.</p>
      <div class="jg-arbres-liste">${V4.espaces.map(e=>JigoUI.button(`type="button" class="jg-arbre-ligne" data-arbre="${e.id}" ${e.id===V4.compteId?'aria-current="true"':''}`, `${I(e.id===V4.compteId?'check':'network')}<span><b>${esc(e.nom)}</b><small>${roles[e.role]||''}</small></span>${I('chevron-right')}`)).join('')}</div>
      ${JigoUI.form("data-action=\"creer\"", `${JigoUI.label("", `Nom du nouvel arbre${JigoUI.input("name=\"nom\" maxlength=\"100\" required placeholder=\"Ex. Famille Bourgain\"")}`)}${JigoUI.button("class=\"jg-primary\" type=\"submit\"", "Créer un arbre vide")}`)}
      ${V4.proprietaire?`<details class="jg-arbres-gestion"><summary>Gérer cet arbre<span class="jg-icon"><i data-lucide="chevron-down" aria-hidden="true"></i></span></summary>${JigoUI.form("data-action=\"renommer\"", `${JigoUI.label("", `Nouveau nom${JigoUI.input("name=\"nom\" required maxlength=\"100\"")}`)}${JigoUI.button("class=\"jg-primary\" type=\"submit\"", "Renommer")}`)}<hr><h3>Accès à cet arbre</h3><div data-membres>Chargement…</div>${JigoUI.form("data-action=\"inviter\"", `${JigoUI.label("", `E-mail d’un compte actif${JigoUI.input("type=\"email\" name=\"email\" required")}`)}${JigoUI.label("", `Autorisation${JigoUI.select("name=\"role\"", "<option value=\"reader\">Lecture seule</option><option value=\"editor\">Modification</option>")}`)}${JigoUI.button("class=\"jg-primary\" type=\"submit\"", "Donner accès")}`)}</details>`:''}
      <p data-resultat role="status"></p></div>`;
    document.getElementById('jigo').append(d);d.showModal();V4icones.poser(d);
    const resultat=t=>{d.querySelector('[data-resultat]').textContent=t;};
    const membres=d.querySelector('[data-membres]');
    const afficherMembres=liste=>{if(membres)membres.innerHTML=liste.length?liste.map(m=>`<div class="jg-arbre-membre"><span>${esc(m.email)}<small>${roles[m.role]||''}</small></span>${JigoUI.button(`type="button" data-retirer="${m.id}"`, "Retirer")}</div>`).join(''):'<p>Vous seul avez accès à cet arbre.</p>';};
    if(membres)window.V4arbres('membres').then(r=>afficherMembres(r.membres)).catch(e=>{membres.textContent=e.message;});
    d.addEventListener('close',()=>{d.remove();declencheur?.focus({preventScroll:true});},{once:true});
    d.addEventListener('click',async e=>{
      const b=e.target.closest('button');if(!b)return;
      if(b.hasAttribute('data-fermer'))d.close();
      else if(b.dataset.arbre)aller(b.dataset.arbre);
      else if(b.dataset.retirer){b.disabled=true;try{const r=await V4arbres('retirer',{membre:Number(b.dataset.retirer)});afficherMembres(r.membres);}catch(e){resultat(e.message);b.disabled=false;}}
    });
    d.addEventListener('submit',async e=>{
      const f=e.target.closest('form');if(!f)return;e.preventDefault();
      const b=f.querySelector('button');if(b.disabled)return;b.disabled=true;
      try{
        const r=await V4arbres(f.dataset.action,Object.fromEntries(new FormData(f)));
        if(f.dataset.action==='creer')aller(r.espace.id);
        else if(f.dataset.action==='renommer')location.reload();
        else {afficherMembres(r.membres);f.reset();resultat('Accès enregistré.');}
      }catch(e){resultat(e.message);}finally{b.disabled=false;}
    });
  }
  return {ouvrir};
})();