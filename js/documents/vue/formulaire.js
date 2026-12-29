/** Décrire un document : ses métadonnées, ses fichiers, ses personnes, sa transcription. */
import { etat, modifier } from '../../donnees.js';
import { adresseFichier } from '../../serveur.js';
import { bouton, champ, coche, esc, liste, rond, zoneTexte } from '../../ui/composants.js';
import { dire } from '../../ui/message.js';
import { brancherEditeur, editeur, enTexte } from '../../ui/texte-riche.js';
import { avecFichiers, enregistrer } from '../actions.js';
import { estImage, estMemo, estWeb } from '../lecture.js';
import { NIVEAUX, TYPES } from '../types.js';
import { selecteur } from './personnes.js';

const page = m => `<li data-media="${esc(m.id)}">${estImage(m.fichier) && !estWeb(m.fichier) ? `<img src="${esc(adresseFichier(m.fichier))}" alt="">` : '<span></span>'}
  <span>${esc(m.titre || m.fichier)}</span><button type="button" class="rond" data-monter aria-label="Monter">↑</button>${rond('fermer', 'Retirer ce fichier', 'data-oter-fichier')}</li>`;

/** `d` nul : un nouveau document. `fin(cle)` : clé enregistrée, ou rien si on annule. */
export function monterFormulaire(zone, d, fin, { type = '', personnes = [] } = {}) {
  const memo = d?.medias.find(m => estMemo(m.fichier));
  const fichiers = d?.medias.filter(m => !estMemo(m.fichier)) ?? [];
  const texteAvant = memo ? memo.note : d?.texteSource ?? '';
  const avant = { titre: d?.titre ?? '', type: d?.type ?? type, date: d?.date ?? '', lieu: d?.lieu ?? '', cote: d?.cote ?? '', auteur: d?.auteur ?? '',
    depot: d?.depot ?? '', certitude: String(d?.niveau ?? ''), verifier: d?.verifier ?? false, dossier: d?.dossier ?? '', note: d?.commentaire ?? '' };
  zone.innerHTML = `<form class="doc doc-form"><h2>${d ? 'Modifier le document' : type === 'note' ? 'Nouvelle note' : 'Nouveau document'}</h2>
    ${champ('titre', 'Titre', avant.titre, 'required maxlength="250"')}
    <div class="doc-champs">${liste('type', 'Type', [...(d ? [] : [['', 'D’après le titre']]), ...Object.entries(TYPES)], avant.type)}${champ('date', 'Date', avant.date, 'placeholder="12 JAN 1919" maxlength="60"')}
      ${champ('lieu', 'Commune', avant.lieu)}${liste('certitude', 'Certitude', [['', 'Non évaluée'], ...Object.entries(NIVEAUX).reverse()], avant.certitude)}
      ${champ('cote', 'Cote', avant.cote)}${champ('auteur', 'Source', avant.auteur, 'placeholder="Archives départementales…"')}
      ${champ('depot', 'Dépôt', avant.depot)}${champ('dossier', 'Classement', avant.dossier, 'placeholder="Actes/Scaër"')}</div>
    ${coche('verifier', 'À vérifier', avant.verifier)}
    <h3>Personnes et rôles</h3><div class="f-personnes"></div>
    <h3>Fichiers et liens</h3><ul class="doc-pages">${fichiers.map(page).join('')}</ul>
    <label class="champ"><span>Ajouter des scans, photos ou PDF</span><input type="file" name="fichiers" accept="image/*,application/pdf" multiple></label>
    ${champ('url', 'Ajouter un lien', '', 'type="url" placeholder="https://…"')}
    <h3>Transcription</h3>${editeur(texteAvant, 'Transcription')}
    ${zoneTexte('note', 'Commentaire', avant.note)}
    <div class="doc-actions">${bouton('Enregistrer', { attrs: 'type="submit"' })}${bouton('Annuler', { genre: 'doux', attrs: 'data-annuler' })}</div></form>`;
  const form = zone.firstElementChild;
  const prises = personnes.length ? personnes : (d?.personnes ?? []).map(id => ({ id, role: d.roles[id].role }));
  const gens = selecteur(form.querySelector('.f-personnes'), { arbre: etat.arbre, choisis: prises });
  const texte = brancherEditeur(form);
  const texteInitial = enTexte(texte);
  const gensInitiaux = d ? JSON.stringify(gens()) : '[]';
  const retires = [];
  let ordonne = false;

  form.addEventListener('click', e => {
    const b = e.target.closest('[data-annuler],[data-monter],[data-oter-fichier]');
    if (!b) return;
    const li = b.closest('li');
    if (b.hasAttribute('data-annuler')) fin();
    else if (b.hasAttribute('data-monter')) { if (li.previousElementSibling) { li.previousElementSibling.before(li); ordonne = true; } }
    else { retires.push(li.dataset.media); li.remove(); }
  });
  form.addEventListener('submit', async e => {
    e.preventDefault();
    const f = form.elements;
    const lu = Object.fromEntries(Object.keys(avant).map(k => [k, k === 'verifier' ? f[k].checked : f[k].value.trim()]));
    lu.date = lu.date.toUpperCase();
    // seul ce qui change part : ce qu'on devine d'un titre n'est pas écrit d'office
    const champs = Object.fromEntries(Object.entries(lu).filter(([k, v]) => (d ? v !== avant[k] : v !== '' && v !== false)));
    if ('certitude' in champs && champs.certitude !== '') champs.certitude = Number(champs.certitude);
    const neuf = enTexte(texte), change = neuf !== texteInitial;
    if (change && !memo) champs.transcription = neuf;
    const url = f.url.value.trim(), ajouts = [...f.fichiers.files];
    const bouton_ = form.querySelector('[type=submit]');
    bouton_.disabled = true;
    try {
      const cle = await avecFichiers(ajouts, dire, async envoyes => {
        const plan = {
          ajouter: [...envoyes.map(chemin => ({ chemin })), ...(url ? [{ url }] : [])], retirer: retires,
          ordre: ordonne ? [...form.querySelectorAll('.doc-pages li')].map(li => li.dataset.media) : [],
        };
        const touche = plan.ajouter.length || retires.length || ordonne;
        const sortie = await enregistrer(d, champs, { personnes: JSON.stringify(gens()) === gensInitiaux ? null : gens(), fichiers: touche ? plan : null });
        if (change && memo) await modifier([{ op: 'media.definir', id: memo.id, titre: lu.titre, note: neuf }]);
        return sortie;
      });
      dire('Enregistré');
      fin(cle);
    } catch (err) { dire(err.message); bouton_.disabled = false; }
  });
}
