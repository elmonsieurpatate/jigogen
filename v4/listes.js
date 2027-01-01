/* Les listes : familles, sources, qualité des données, et les actes (en galerie ou en tableau). */
window.V4listes = (() => {
  const { esc, I, bouton, icone } = V4ui;
    const PAGES = {
    families: { legende: 'Les unions, familles monoparentales et fratries de votre arbre.', image: 'heart-handshake', lignes: () => V4.tables.families, colonnes: ['Famille / union','Date de l’union','Type','Lieu','Enfants'] },
    sources: { legende: 'Les sources citées dans les fiches.', image: 'book-open', lignes: () => V4.tables.sources, colonnes: ['Source','Date / période','Type','Personnes','Citations'] },
    quality: { legende: 'Les incohérences et les fiches à prouver.', image: 'shield-check', lignes: () => V4.tables.quality, colonnes: ['Personne','Date','Anomalie','Lieu','État'], indices:[0,2,4] },
    acts: { legende: 'Registres, actes et pièces justificatives.', image: 'file-text', lignes: () => V4.actes, colonnes: ['Intitulé de l’acte', 'Année', 'Type', 'Lieu', 'Pièce'] },
  };
  const typesActes=()=>['Tous',...new Set(V4.actes.map(a=>a[2]))];

  const memoire = {
    lire: () => { try { return localStorage.getItem('v4-actes') || 'galerie'; } catch { return 'galerie'; } },
    garder: v => { try { localStorage.setItem('v4-actes', v); } catch { /* navigation privée */ } },
  };
  let affichage = memoire.lire();
  let saisie = '', type = 'Tous', triee = false;
  let acteOuvert=null,familleOuverte=null,sourceOuverte=null;
  let montrees = [];          // les lignes à l'écran, dans l'ordre : un bouton désigne la sienne par son rang

  const teinte = v => (v === 'Image' || v === 'Documenté' || v === 'Naissance' ? 'green' : v === 'Mariage' ? 'purple' : 'orange');

  function intitule(ligne, rang, page) {
    const [texte, , , , , lien] = ligne;
    const contenu = `${I(PAGES[page].image)}<span class="doc-title-text">${esc(texte)}</span>`;
    if(lien?.startsWith('famille:'))return `<button type="button" class="doc-title" data-famille="${esc(lien.slice(8))}">${contenu}</button>`;
    if(lien?.startsWith('source:'))return `<button type="button" class="doc-title" data-source-catalogue="${esc(lien.slice(7))}">${contenu}</button>`;
    if (lien?.startsWith('fiche-source:')) {
      const [,i,id] = lien.split(':');
      return `<button type="button" class="doc-title" data-person-source="${esc(i)}" data-source="${esc(decodeURIComponent(id))}">${contenu}</button>`;
    }
    if (lien?.startsWith('fiche:')) return `<button type="button" class="doc-title" data-person="${lien.slice(6)}">${contenu}</button>`;
    if (page === 'acts') return `<button type="button" class="doc-title" data-acte="${rang}">${contenu}</button>`;
    return lien ? `<a class="doc-title" href="${esc(lien)}">${contenu}</a>` : `<span class="doc-title">${contenu}</span>`;
  }

  function tableau(page){
    const p=PAGES[page],indices=p.indices??p.colonnes.map((_,i)=>i);
    function cellule(r,i,c){
      const contenu=c===0?intitule(r,i,page):c===4&&['acts','quality'].includes(page)||c===2&&page==='acts'?`<span class="jg-status ${teinte(r[c])}">${esc(r[c])}</span>`:esc(r[c]);
      const vide = c!==0 && ['','—','Autre'].includes(String(r[c]??''));
      return `<td data-label="${esc(p.colonnes[c])}"${vide?' data-vide':''}>${contenu}</td>`;
    }
    return `<div class="jg-table-wrap"><table class="jg-table" data-liste="${page}"><thead><tr>${indices.map(c=>`<th>${esc(p.colonnes[c])}</th>`).join('')}</tr></thead><tbody>${montrees.map((r,i)=>`<tr>${indices.map(c=>cellule(r,i,c)).join('')}</tr>`).join('')}</tbody></table></div>`;
  }


  /* La vignette d'un acte : sa première image, ou la première page de son PDF (vignettes.js). */
  function vignette(acte, rang) {
    const pieces = acte[6], image = pieces.find(v => !v.pdf);
    const pdf = !image && pieces.length ? `data-pdf="${esc(pieces[0].src)}"` : '';
    const contenu = image ? `<img src="${esc(image.src)}" alt="" loading="lazy">` : I(pieces.length ? 'file-pdf' : 'book-open');
    return `<button type="button" class="v4-piece" data-acte="${rang}"><span class="v4-image" ${pdf}>${contenu}</span><b>${esc(acte[0])}</b><small>${esc(acte[1])} · ${esc(acte[2])}</small></button>`;
  }

  function page(nom) {
    const { legende, lignes } = PAGES[nom];
    const actes = nom === 'acts', galerie = actes && affichage === 'galerie';
    montrees = lignes().filter(r => V4contient([ ...r.slice(0,5),r[7]?.transcription,...(r[7]?.personnes??[]).map(p=>p.nom),...(r[7]?.pages??[]) ].filter(Boolean).join(' '), saisie) && (!actes || type === 'Tous' || r[2] === type));
    if (triee) montrees.sort((a, b) => a[0].localeCompare(b[0], 'fr'));
    const outils = `<div class="jg-toolbar-group"><label class="jg-input">${I('search')}<input type="search" name="q" autocomplete="off" enterkeyhint="search" data-recherche="liste" aria-label="Rechercher" placeholder="Rechercher…" value="${esc(saisie)}"></label>${actes ? `<label class="jg-type-acte"><span>Type</span><select data-type-acte aria-label="Filtrer par type d’acte">${typesActes().map(t=>`<option value="${esc(t)}" ${t===type?'selected':''}>${esc(t==='Tous'?'Tous les types':t)}</option>`).join('')}</select></label>` : ''}</div>
      <div class="jg-toolbar-group">${icone('Trier par intitulé', 'arrow-down-up', `data-trier aria-pressed="${triee}"`)}</div>`;
    const bascule = actes ? bouton(galerie ? 'Liste' : 'Galerie', galerie ? 'list' : 'image', `data-actes="${galerie ? 'liste' : 'galerie'}"`) : '';
    return `${V4coque.entete(V4coque.titre(nom), legende, bascule)}
      <div class="jg-panel"><div class="jg-toolbar">${outils}</div><div data-resultats>
        ${galerie ? `<div class="v4-galerie">${montrees.map(vignette).join('')}</div>` : tableau(nom)}
        ${montrees.length ? '' : '<div class="jg-empty">Aucun résultat.</div>'}
        <div class="jg-table-count">${montrees.length} élément(s)</div></div></div>`;
  }

  /* Un acte : ses pièces en grand (et, à la suite, celles des actes voisins) ; sans pièce, l'ancienne fiche. */
  function ouvrirActe(rang) {
    acteOuvert=montrees[rang]??null;
  }
  const section=(titre,contenu)=>`<section class="pf-card"><header class="pf-card-title"><h3>${titre}</h3></header><div class="v4-acte-contenu">${contenu}</div></section>`;
  const fermeture=()=>bouton('Fermer','x','data-acte-fermer');
  const fermerFenetre=()=>{acteOuvert=null;familleOuverte=null;sourceOuverte=null;};
  const personnes=liste=>liste.map(p=>{const i=V4.ids.indexOf(p.id);return i>=0?bouton(p.nom,'user',`data-person="${i}"`):`<p>${esc(p.nom)}</p>`;}).join('');
  function detailFamille(){
    const f=(V4.familles??[]).find(x=>x.id===familleOuverte);
    if(!f)return V4ui.fenetre({titre:'Famille indisponible',fermer:'data-acte-fermer',corps:'Cette famille n’est plus disponible.',actions:fermeture()});
    const nom=f.conjoints.map(p=>p.nom).join(' — ')||'Parents non renseignés';
    const s=f.sources??[];
    const html=[section('Parents / conjoints',personnes(f.conjoints)+(f.conjoints.length<2?'<p class="pf-unknown">'+(f.conjoints.length?'Autre parent non renseigné.':'Aucun parent renseigné.')+'</p>':'')),section('Union',`<p>${esc(f.mariage?.date||'Date non renseignée')}</p><p>${esc(f.mariage?.lieu||'Lieu non renseigné')}</p>${f.divorce?`<p>Divorce${f.divorceDate?' · '+esc(f.divorceDate):''}</p>`:''}`),section(`Enfants (${f.enfants.length})`,personnes(f.enfants)||'<p>Aucun enfant renseigné.</p>'),section('Sources de la famille',s.map(c=>{const i=V4.personnes.findIndex(p=>p.sources.some(x=>x.id===c.id));return `<div class="mx-piece"><b>${esc(c.title)}</b><p>${esc([c.contexte,c.reference,c.certainty].filter(Boolean).join(' · '))}</p>${i>=0?bouton('Consulter la citation','book-open',`data-person-source="${i}" data-source="${esc(c.id)}"`):''}</div>`;}).join('')||'<p>Aucune source associée.</p>')].join('');
    return V4ui.fenetre({titre:nom,large:true,fermer:'data-acte-fermer',corps:html,actions:fermeture()});
  }
  function detailSource(){
    const s=(V4.catalogueSources??[]).find(x=>x.id===sourceOuverte),documentSource=V4.fichiers.find(f=>f.source===sourceOuverte);
    const citations=s?V4.personnes.flatMap((p,i)=>(p.sources??[]).filter(c=>(c.ref??c.id)===s.id).map(c=>({i,c,p}))):[];
    const medias=s?(s.mediaIds??[]).map(id=>V4.fichiers.find(f=>f.obje===id)).filter(Boolean):[];
    const html=s?[section('Source du catalogue',[s.type,s.date,s.repository].filter(Boolean).map(x=>`<p>${esc(x)}</p>`).join('')+(s.url&&/^https?:\/\//i.test(s.url)?`<a href="${esc(s.url)}" target="_blank" rel="noopener noreferrer">Source originale</a>`:'')),section('Notes',`<p class="v4-transcription">${esc(s.notes||'Aucune note renseignée.')}</p>`),section('Transcription',documentSource?.texteHtml?`<div class="mx-lecture">${V4mediaUtil.cleanHTML(documentSource.texteHtml)}</div>`:`<p class="v4-transcription">${esc(s.transcription||'Aucune transcription renseignée.')}</p>`),
      section('Citations',citations.map(({i,c,p})=>bouton([[p.first,p.last].filter(Boolean).join(' '),V4ui.libelleCitation(c)].filter(Boolean).join(' — '),'book-open',`data-person-source="${i}" data-source="${esc(c.id)}"`)).join('')||'<p>Aucune citation associée.</p>'),
      section('Médias de la source',medias.map(f=>bouton(f.name,'file-text',`data-global-media="${esc(f.id)}"`)).join('')||'<p>Aucun média associé.</p>')].join(''):'La source n’est plus disponible.';

    return V4ui.fenetre({titre:s?.title||'Source indisponible',large:true,fermer:'data-acte-fermer',corps:html,actions:fermeture()});
  }
  function fenetre() {
    if(familleOuverte)return detailFamille();
    if(sourceOuverte)return detailSource();
    if(!acteOuvert)return '';
    const a=acteOuvert,detail=a[7]??{},pieces=a[6]??[];
    const liens=(detail.liens??[]).filter(l=>/^https?:\/\//i.test(l));

    const html=[
      `<p>${esc([a[1],a[2],a[3],detail.depot].filter(Boolean).join(' · '))}</p>`,
      section('Personnes concernées',(detail.personnes??[]).map(p=>bouton(p.nom,'user',`data-person="${p.i}"`)).join('')||'<p>Aucune personne liée explicitement.</p>'),
      section('Références et liens',[...(detail.pages??[]).map(p=>`<p>${esc(p)}</p>`),...liens.map(l=>`<p><a href="${esc(l)}" target="_blank" rel="noopener noreferrer">${esc(l)}</a></p>`)].join('')||'<p>Aucun lien ou référence indiqué.</p>'),
      section('Images originales',pieces.length?pieces.map((p,i)=>bouton('Voir la pièce '+(i+1),'search',`data-acte-image="${i}"`)).join(''):'<p>Aucune image disponible pour cet acte.</p>'),
      ...(detail.manquants?.length?[section('Pièces manquantes',`<p>${detail.manquants.length} fichier(s) référencé(s) mais non disponible(s).</p>`)]:[]),
      section('Transcription',detail.transcription?`<p class="v4-transcription">${esc(detail.transcription)}</p>`:'<p>Aucune transcription renseignée.</p>'),
    ].join('');
    return V4ui.fenetre({titre:a[0],large:true,fermer:'data-acte-fermer',corps:html,actions:bouton('Fermer','x','data-acte-fermer')});
  }

  return {
    a: nom => nom in PAGES,
    page,
    fenetre,
    ouvrirDirect(i){acteOuvert=V4.actes[i]??null;},
    ouvrirFamille(id){familleOuverte=id;},
    ouvrirSource(id){sourceOuverte=id;},
    filtrerType(v){if(typesActes().includes(v))type=v;},
    fermerFenetre,
    oublier() { saisie = ''; type = 'Tous'; fermerFenetre(); },
    chercher(texte) { saisie = texte; },
    /** Un bouton des listes ? Vrai s'il faut redessiner. */
    clic(b) {
      if (b.dataset.acte !== undefined) { ouvrirActe(Number(b.dataset.acte)); return true; }
      if(b.dataset.famille!==undefined){familleOuverte=b.dataset.famille;return true;}
      if(b.dataset.sourceCatalogue!==undefined){sourceOuverte=b.dataset.sourceCatalogue;return true;}
      if(b.hasAttribute('data-acte-fermer')){fermerFenetre();return true;}
      if(b.dataset.acteImage!==undefined&&acteOuvert){const a=acteOuvert;V4galerie.ouvrir(a[6].map(p=>({...p,titre:a[0],sous:a[1]+' · '+a[2]})),Number(b.dataset.acteImage));return false;}
      if (b.dataset.actes) { affichage = b.dataset.actes; memoire.garder(affichage); }
      else if (b.hasAttribute('data-trier')) triee = !triee;
      else return false;
      return true;
    },
  };
})();
