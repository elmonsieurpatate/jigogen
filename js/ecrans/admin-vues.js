/** Administration › Vues de l'arbre : les proposer ou non, et les nommer. */
import { etat } from '../donnees.js';
import { envoyer } from '../serveur.js';
import { aide, bouton, carte, champ, interrupteur, tete } from '../ui/composants.js';
import { dire } from '../ui/message.js';
import { vuesReglees } from '../vues.js';

const rang = v => `<div class="reglage-rang">${champ(`nom-${v.id}`, `Vue « ${v.origine} »`, v.nom, 'maxlength="20" autocomplete="off"')}${
  interrupteur(v.id, v.actif, `Proposer la vue ${v.origine}`)}</div>`;

export function ecranVues(zone) {
  const dessiner = () => {
    zone.innerHTML = `${tete('Vues de l’arbre', 'Les onglets au-dessus de l’arbre, pour tout le monde.')}
      ${carte(`<form>${vuesReglees(etat.vues).map(rang).join('')}<div class="carte-corps">${bouton('Enregistrer', { attrs: 'type="submit"' })}${
      aide('Un nom vide reprend le nom d’origine. Il faut garder au moins une vue.')}</div></form>`)}`;
  };
  zone.onchange = null;
  zone.onsubmit = async e => {
    e.preventDefault();
    const vues = Object.fromEntries(vuesReglees(etat.vues).map(v => [v.id, {
      nom: e.target[`nom-${v.id}`].value.trim() === v.origine ? '' : e.target[`nom-${v.id}`].value.trim(),
      actif: e.target.querySelector(`[data-interrupteur="${v.id}"]`).checked,
    }]));
    try {
      etat.vues = (await envoyer('vues.php', { vues })).vues;
      dessiner();
      dire('Enregistré');
    } catch (err) { dire(err.message); }
  };
  dessiner();
}
