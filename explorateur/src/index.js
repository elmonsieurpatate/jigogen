/** L'explorateur : monter(zone, données) → { maj(données), chemin(), detruire() }. */
import { mount, unmount } from 'svelte';
import Explorateur from './Explorateur.svelte';

export function monter(cible, donnees) {
  const vue = mount(Explorateur, { target: cible, props: { donnees } });
  return { maj: vue.maj, chemin: vue.chemin, detruire: () => unmount(vue) };
}
