/**
 * Une note mise en forme. On l'écrit comme dans un traitement de texte ; elle est
 * gardée en texte simple (**gras**, *italique*, ~~barré~~, « ## », « - », « 1. »,
 * [nom](adresse)), lisible telle quelle dans le GEDCOM. Aucun HTML n'y est stocké.
 */
import { esc } from './html.js';

const ADRESSE = /^(https?:\/\/|mailto:)\S+$/i;
const lien = (url, nom) => `<a href="${url}" target="_blank" rel="noopener noreferrer">${nom}</a>`;
// l'astérisque sert aussi de « né le » : il n'ouvre qu'au début d'un mot et ne ferme qu'à la fin d'un autre
const ITALIQUE = /(^|[\s(’'>])\*(?!\s)([^*\n]*?[^\s*])\*(?![\p{L}\d*])/gu;

/** Une ligne, déjà échappée. */
const enLigne = t => t
  .replace(/\[([^\]\n]+)\]\(((?:https?:\/\/|mailto:)[^\s)]+)\)|(https?:\/\/[^\s<]+[^\s<).,;])/g, (tout, nom, url, nue) => lien(url ?? nue, nom ?? nue))
  .replace(/\*\*(?=\S)(.+?\S)\*\*/g, '<b>$1</b>')
  .replace(/~~(?=\S)(.+?\S)~~/g, '<s>$1</s>')
  .replace(ITALIQUE, '$1<i>$2</i>');

/** Le texte gardé, en HTML sans risque : tout est échappé avant la mise en forme. */
export function rendre(texte) {
  let html = '', liste = '';
  const fermer = () => { if (liste) html += `</${liste}>`; liste = ''; };
  for (const ligne of String(texte ?? '').replace(/\r\n?/g, '\n').split('\n')) {
    const [, puce, numero, titre, reste] = /^(?:([-•] )|(\d+\. )|(## ))?(.*)$/.exec(ligne);
    const genre = puce ? 'ul' : numero ? 'ol' : '';
    if (genre !== liste) { fermer(); if (genre) html += `<${genre}>`; liste = genre; }
    const corps = enLigne(esc(reste)) || '<br>';
    html += genre ? `<li>${corps}</li>` : titre ? `<h3>${corps}</h3>` : `<p>${corps}</p>`;
  }
  fermer();
  return html;
}

const MARQUES = { B: '**', STRONG: '**', I: '*', EM: '*', S: '~~', STRIKE: '~~', DEL: '~~' };
const BLOCS = /^(P|DIV|H\d|UL|OL|LI|BLOCKQUOTE)$/;

/** Ce que l'éditeur contient, remis en texte. */
export function enTexte(racine) {
  const lire = noeud => {
    if (noeud.nodeType === 3) return noeud.textContent.replace(/\u00a0/g, ' ');
    const balise = noeud.nodeName;
    if (balise === 'BR') return noeud.nextSibling ? '\n' : '';
    if (balise === 'UL' || balise === 'OL') return `\n${[...noeud.children].map((li, i) => `${balise === 'OL' ? `${i + 1}. ` : '- '}${lire(li).trim()}`).join('\n')}\n`;
    let dedans = [...noeud.childNodes].map(lire).join('');
    const marque = MARQUES[balise];
    // les espaces restent hors des marques, sinon elles ne seraient pas reconnues
    if (marque && dedans.trim()) return dedans.replace(/^(\s*)([\s\S]*?)(\s*)$/, `$1${marque}$2${marque}$3`);
    if (balise === 'A') {
      const url = noeud.getAttribute('href') ?? '';
      return !ADRESSE.test(url) || url === dedans ? dedans : `[${dedans}](${url})`;
    }
    if (!BLOCS.test(balise) || balise === 'LI') return dedans;
    if (/^H\d$/.test(balise)) dedans = `## ${dedans}`;
    return `${noeud.previousSibling && !BLOCS.test(noeud.previousSibling.nodeName) ? '\n' : ''}${dedans}\n`;
  };
  return [...racine.childNodes].map(lire).join('').replace(/\n{3,}/g, '\n\n').trim();
}

const OUTILS = [['bold', '<b>G</b>', 'Gras'], ['italic', '<i>I</i>', 'Italique'], ['strikeThrough', '<s>B</s>', 'Barré'], ['formatBlock', 'T', 'Titre'],
  ['insertUnorderedList', '•', 'Liste à puces'], ['insertOrderedList', '1.', 'Liste numérotée'], ['createLink', '🔗', 'Lien'], ['removeFormat', '⌫', 'Effacer la mise en forme']];

/** La barre d'outils et la zone d'écriture ; à brancher avec `brancherEditeur`. */
export const editeur = (texte, libelle) => `<div class="editeur"><div class="barre-texte" role="toolbar">${
  OUTILS.map(([c, signe, nom]) => `<button type="button" class="rond" data-commande="${c}" title="${nom}" aria-label="${nom}">${signe}</button>`).join('')}</div>
  <div class="note-texte carte carte-corps" contenteditable="true" role="textbox" aria-multiline="true" aria-label="${esc(libelle)}">${rendre(texte)}</div>
  <div class="liens-note"></div></div>`;

/** « www.exemple.fr » devient une adresse complète ; ce qui n'en est pas une, ''. */
export function adresse(saisie) {
  const t = saisie.trim();
  const url = /^[a-z]+:/i.test(t) ? t : /^[^\s/]+\.[a-z]{2,}(\/\S*)?$/i.test(t) ? `https://${t}` : '';
  return ADRESSE.test(url) ? url : '';
}

/** Sous la zone d'écriture, où un lien ne se suit pas : chaque adresse, à essayer. */
function montrerLiens(boite, zone) {
  const vus = [...new Set(enTexte(zone).match(/https?:\/\/[^\s)\]]+/g) ?? [])];
  boite.querySelector('.liens-note').innerHTML = vus.length ? `<small>Liens de la note, à toucher pour vérifier :</small>${vus.map(u => lien(esc(u), esc(u))).join('')}` : '';
}

function appliquer(commande, zone) {
  if (commande === 'formatBlock') {
    const titre = document.queryCommandValue('formatBlock').toLowerCase() === 'h3';
    document.execCommand(commande, false, titre ? 'p' : 'h3');
  } else if (commande === 'createLink') {
    const choisi = getSelection().rangeCount ? getSelection().getRangeAt(0).cloneRange() : null;
    const saisie = prompt('Adresse du lien (https://…)');
    if (!saisie) return;
    const url = adresse(saisie);
    if (!url) { alert('Ce n’est pas une adresse. Exemple : https://www.exemple.fr'); return; }
    zone.focus();
    if (choisi) { getSelection().removeAllRanges(); getSelection().addRange(choisi); }
    if (choisi && !choisi.collapsed) document.execCommand(commande, false, url);
    else document.execCommand('insertHTML', false, `<a href="${esc(url)}">${esc(url)}</a>&nbsp;`);
  } else {
    document.execCommand(commande);
    if (commande === 'removeFormat') document.execCommand('unlink');
  }
}

/** Rend la zone d'écriture, dont `enTexte` donne le contenu. */
export function brancherEditeur(racine) {
  const boite = racine.querySelector('.editeur'), zone = boite.querySelector('.note-texte');
  document.execCommand('defaultParagraphSeparator', false, 'p');
  // le bouton d'un outil ne doit pas prendre le curseur au texte
  boite.addEventListener('mousedown', e => { if (e.target.closest('[data-commande]')) e.preventDefault(); });
  boite.addEventListener('click', e => {
    const b = e.target.closest('[data-commande]');
    if (!b) return;
    if (!zone.contains(getSelection().anchorNode)) zone.focus();
    appliquer(b.dataset.commande, zone);
    montrerLiens(boite, zone);
  });
  zone.addEventListener('input', () => montrerLiens(boite, zone));
  montrerLiens(boite, zone);
  // coller : du texte seul, pour ne pas importer la mise en page d'un autre site
  zone.addEventListener('paste', e => { e.preventDefault(); document.execCommand('insertText', false, e.clipboardData.getData('text/plain')); });
  return zone;
}
