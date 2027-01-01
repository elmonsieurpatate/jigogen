import { UI } from '../../components/ui/index.js';
import { FICHIER, adresseJointe, agir, chemin, liste, une } from '../notes.js';
import { adresseFichier, arbreSelection } from '../serveur.js';
import { estImage, televerser } from '../televersement.js';
import { bouton, esc, icone, rond, vide } from '../ui/composants.js';
import { dire } from '../ui/message.js';
import { actionsSur } from './notes.js';

const DELAI = 1200;
const afficher = html => arbreSelection ? String(html).replace(/(src|href)="api\/media\.php\?p=([^"]+)"/g, (_,a,p)=>`${a}="${esc(adresseFichier(decodeURIComponent(p)))}"`) : html;
const conserver = html => html?.replace(/(src|href)="[^"]*\/api\/media\.php\?p=([^&"]+)(?:&[^"]*)?"/g,'$1="api/media.php?p=$2"');
const OUTILS = [['undo', '↶', 'Annuler'], ['redo', '↷', 'Rétablir'], ['bold', 'G', 'Gras'], ['italic', 'I', 'Italique'], ['underline', 'S', 'Souligné'],
  ['strikeThrough', 'B', 'Barré'], ['insertUnorderedList', '•', 'Liste à puces'], ['insertOrderedList', '1.', 'Liste numérotée'],
  ['lien', '🔗', 'Lien'], ['fichier', '🖼', 'Photo ou PDF'], ['insertHorizontalRule', '―', 'Séparateur'], ['removeFormat', '⌫', 'Effacer la mise en forme']];

const entete = (notes, note) => `<nav class="fil"><a href="#notes">Mes notes</a>${chemin(notes, note.parent_id).map(n => `${icone('suite')}<a href="#notes/${n.id}">${esc(n.titre)}</a>`).join('')}</nav>
  <div class="note-tete">${UI.input(`class="note-titre" maxlength="200" value="${esc(note.titre)}" aria-label="Titre"`)}${rond('actions', 'Actions', 'data-actions')}</div><p class="note-etat"></p>`;

export async function monterNote(zone, resume, notes, ouvrir) {
  let note;
  try { note = await une(resume.id); } catch (e) { zone.innerHTML = vide(e.message); return; }

  const fichier = note.dossier === FICHIER;
  const piece = fichier ? adresseFichier(note.contenu) : '';
  zone.innerHTML = entete(notes, note) + (fichier
    ? `${estImage(note.contenu) ? `<img class="scan" src="${esc(piece)}" alt="">` : ''}${bouton('Ouvrir en grand', { href: piece, attrs: 'target="_blank" rel="noopener"' })}`
    : `${note.avant === null ? '' : `<p>Dot a modifié cette note. ${bouton('Revenir au texte d’avant', { genre: 'doux', attrs: 'data-restaurer' })}</p>`}
      <div class="barre-texte" role="toolbar">${UI.select("aria-label=\"Style\"", "<option value=\"p\">Paragraphe</option><option value=\"h2\">Titre</option><option value=\"h3\">Sous-titre</option><option value=\"blockquote\">Citation</option>")}
        ${OUTILS.map(([c, signe, nom]) => UI.button(`type="button" class="rond" data-commande="${c}" title="${nom}" aria-label="${nom}"`, String(signe))).join('')}
        ${UI.input("type=\"file\" accept=\"image/*,application/pdf\" multiple hidden")}</div>
      ${UI.card("div", "class=\"note-texte carte carte-corps\" contenteditable=\"true\" aria-label=\"Texte de la note\"", String(afficher(note.contenu) || '<p><br></p>'))}`);

  const titre = zone.querySelector('.note-titre'), texte = zone.querySelector('.note-texte'), message = zone.querySelector('.note-etat');
  let attente = 0, modifie = false, envoi = Promise.resolve(), curseur = null;

  // les envois se suivent : chacun part avec la version rendue par le précédent
  const enregistrer = () => {
    clearTimeout(attente);
    if (!modifie) return envoi;
    modifie = false;
    const corps = { titre: titre.value, contenu: texte ? conserver(texte.innerHTML) : null };
    envoi = envoi.then(async () => {
      try {
        note = (await agir('enregistrer', { id: note.id, version: note.version, ...corps })).note;
        message.textContent = 'Enregistré';
      } catch (e) {
        modifie = true;
        message.textContent = 'Non enregistré';
        dire(e.statut === 409 ? 'Note modifiée ailleurs : copiez votre texte puis rechargez la page.' : e.message);
      }
    });
    return envoi;
  };
  const toucher = () => { modifie = true; message.textContent = '…'; clearTimeout(attente); attente = setTimeout(enregistrer, DELAI); };

  const retenir = () => {
    const s = getSelection();
    if (s.rangeCount && texte?.contains(s.anchorNode)) curseur = s.getRangeAt(0).cloneRange();
  };
  const commande = (nom, valeur) => {
    if (!texte.contains(getSelection().anchorNode)) {
      texte.focus();
      if (curseur) { getSelection().removeAllRanges(); getSelection().addRange(curseur); }
    }
    document.execCommand(nom, false, valeur);
    retenir();
    toucher();
  };
  const joindre = async fichiers => {
    for (const f of fichiers) {
      try {
        message.textContent = 'Envoi…';
        const cheminFichier=await televerser(f,'note-');
        const source = arbreSelection?adresseFichier(cheminFichier):adresseJointe(cheminFichier), nom = f.name.replace(/\.\w+$/, '');
        commande('insertHTML', f.type.startsWith('image/') ? `<p><img src="${esc(source)}" alt="${esc(nom)}"></p><p><br></p>`
          : `<p><a href="${esc(source)}" target="_blank" rel="noopener">📄 ${esc(nom)}</a></p><p><br></p>`);
      } catch (e) { message.textContent = ''; dire(e.message); }
    }
  };

  const ecoutes = new AbortController();
  const options = { signal: ecoutes.signal };
  document.addEventListener('selectionchange', retenir, options);
  document.addEventListener('visibilitychange', () => { if (document.hidden) enregistrer(); }, options);
  addEventListener('beforeunload', e => { if (modifie) { enregistrer(); e.preventDefault(); } }, options);
  // le bouton d'un outil ne doit pas prendre le curseur au texte
  zone.addEventListener('mousedown', e => { if (e.target.closest('[data-commande]')) e.preventDefault(); }, options);
  // coller : du texte seul, pour ne pas importer la mise en page d'un autre site
  texte?.addEventListener('paste', e => {
    e.preventDefault();
    const fichiers = [...e.clipboardData.files];
    if (fichiers.length) joindre(fichiers); else commande('insertText', e.clipboardData.getData('text/plain'));
  }, options);
  zone.quitter = () => { ecoutes.abort(); enregistrer(); };
  if (texte) document.execCommand('defaultParagraphSeparator', false, 'p');

  const relire = async () => {
    zone.quitter();
    await monterNote(zone, resume, await liste(), ouvrir);
  };

  zone.oninput = e => { if (e.target === titre || texte?.contains(e.target)) { retenir(); toucher(); } };
  zone.onchange = e => {
    if (e.target.tagName === 'SELECT') { commande('formatBlock', e.target.value); e.target.value = 'p'; }
    else if (e.target.type === 'file') { const f = [...e.target.files]; e.target.value = ''; joindre(f); }
  };
  zone.onclick = async e => {
    const b = e.target.closest('[data-actions],[data-commande],[data-restaurer],.note-texte a');
    if (!b) return;
    try {
      if (b.hasAttribute('data-actions')) {
        await enregistrer();
        const fait = await actionsSur(notes, { ...resume, titre: note.titre, version: note.version });
        if (fait === 'supprimer') { modifie = false; ouvrir(note.parent_id ? String(note.parent_id) : ''); }
        else if (fait) await relire();
      } else if (b.hasAttribute('data-restaurer')) {
        await enregistrer();
        await agir('restaurer', { id: note.id });
        await relire();
      } else if (b.tagName === 'A') window.open(b.href, '_blank', 'noopener');     // sinon on ne pourrait pas le suivre
      else if (b.dataset.commande === 'fichier') { retenir(); zone.querySelector('.barre-texte input').click(); }
      else if (b.dataset.commande === 'lien') {
        retenir();
        const url = prompt('Adresse du lien (https://…)')?.trim();
        if (!url) return;
        if (!/^(https?:\/\/|mailto:)\S+$/i.test(url)) return dire('Le lien doit commencer par https://');
        if (curseur && !curseur.collapsed) commande('createLink', url); else commande('insertHTML', `<a href="${esc(url)}">${esc(url)}</a>&nbsp;`);
      } else commande(b.dataset.commande);
    } catch (err) { dire(err.message); }
  };
}