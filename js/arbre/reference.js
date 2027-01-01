import { UI } from '../../components/ui/index.js';
import { arbreFamilial } from '../modele.js';
/** Le choix de la personne de référence, commun à toutes les vues d'arbre. */
import { centre, etat, partirDe } from '../donnees.js';
import { bouton, esc, icone, liste } from '../ui/composants.js';
import { dire } from '../ui/message.js';
import { choixPersonnes } from '../ui/personne.js';

export function boutonReference() {
  const nom = arbreFamilial(etat.arbre).personnes.get(centre())?.nom ?? '';
  return UI.button(`type="button" class="arbre-reference" data-reference title="${esc('Changer la personne de référence : ' + nom)}" aria-label="Changer la personne de référence"`, `${icone('cible')}<span><small>Référence</small><strong>${esc(nom)}</strong></span>${icone('modifier')}`);
}

export function choisirReference(declencheur) {
  const d = Object.assign(document.createElement('dialog'), { className: 'reference-dialog' });
  d.setAttribute('aria-labelledby', 'reference-titre');
  const actuel = centre();
  d.innerHTML = UI.form("", `<h2 id="reference-titre">Personne de référence</h2>
    <p>Les générations, la lignée directe et les filtres familiaux partent de cette personne. Aucune fiche n’est modifiée.</p>
    ${liste('reference', 'Rechercher une personne', [['','Choisir une personne…'], ...choixPersonnes(arbreFamilial(etat.arbre))], actuel, 'data-moi-choix')}
    <p class="reference-erreur" role="alert" hidden></p>
    <footer>${bouton('Annuler', { attrs: 'data-annuler', genre: 'doux' })}${bouton('Définir la référence', { attrs: 'type="submit"' })}</footer>`);
  document.body.append(d);
  const form = d.querySelector('form'), select = form.elements.reference, envoyer = form.querySelector('[type=submit]'), annuler = form.querySelector('[data-annuler]'), erreur = form.querySelector('.reference-erreur');
  let enCours = false;
  const verifier = () => { envoyer.disabled = !select.value || select.value === actuel || enCours; };
  select.addEventListener('change', verifier);
  verifier();
  annuler.onclick = () => d.close();
  d.addEventListener('cancel', e => { if (enCours) e.preventDefault(); });
  d.showModal();
  return new Promise(rendre => {
    form.onsubmit = async e => {
      e.preventDefault();
      if (envoyer.disabled) return;
      const id = select.value;
      enCours = true; annuler.disabled = true; verifier();
      erreur.hidden = true;
      try {
        await partirDe(id);
        d.close(id);
        dire('Personne de référence enregistrée');
      } catch (err) { erreur.textContent = err.message; erreur.hidden = false; }
      finally { enCours = false; annuler.disabled = false; verifier(); }
    };
    d.addEventListener('close', () => { const id = d.returnValue; d.remove(); if (declencheur.isConnected) declencheur.focus(); rendre(id || null); }, { once: true });
  });
}