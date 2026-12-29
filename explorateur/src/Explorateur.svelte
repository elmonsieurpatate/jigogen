<!--
  Le gestionnaire de fichiers SVAR, sans logique métier : il affiche les éléments
  reçus et transmet chaque action à l'application (donnees.actions), qui écrit sur
  le serveur puis rend la nouvelle liste par maj().
-->
<script>
  import { Filemanager, Willow, getMenuOptions } from '@svar-ui/svelte-filemanager';
  import { Locale } from '@svar-ui/svelte-core';
  import { fr } from '@svar-ui/core-locales';
  import { moisCourts, words } from './fr.js';
  import './icones.css';

  let { donnees } = $props();
  let p = $state.raw(donnees);
  let dossier = $state.raw(donnees.chemin ?? '/');
  let api;

  export const chemin = () => { const e = api.getState(); return e.panels[e.activePanel].path; };
  export function maj(neuves) {
    dossier = chemin();
    p = neuves;
  }

  const vues = () => { try { return localStorage.getItem('explorateur-mode'); } catch { return null; } };
  // sur téléphone : des vignettes aux titres entiers plutôt que trois colonnes tronquées
  const mode = vues() ?? (innerWidth < 768 ? 'cards' : 'table');

  function init(a) {
    api = a;
    const relais = (action, faire) => api.intercept(action, e => { faire(e); return false; });
    relais('create-file', e => p.actions.ajouter(e.file, e.parent));
    relais('rename-file', e => p.actions.renommer(e.id, e.name));
    relais('move-files', e => p.actions.deplacer(e.ids, e.target));
    relais('delete-files', e => p.actions.supprimer(e.ids));
    relais('copy-files', e => p.actions.deplacer(e.ids, e.target));
    relais('download-file', e => p.actions.telecharger(e.id));
    relais('open-file', e => p.actions.ouvrir(e.id));
    api.on('set-mode', e => { try { localStorage.setItem('explorateur-mode', e.mode); } catch { /* sans mémoire */ } });
  }

  /**
   * Au doigt, un toucher ouvre : iOS n'a ni clic droit ni double clic fiables.
   * Le bouton « ⋮ » de chaque vignette garde le menu.
   */
  function toucher(noeud) {
    if (!matchMedia('(pointer: coarse)').matches) return undefined;
    const ouvrir = e => {
      const x = e.target.closest('.wx-item[data-id], .wx-row[data-id]');
      if (!x || e.target.closest('.wx-more')) return;
      const id = x.dataset.id.replace(/^:/, '');
      if (api.getFile(id)?.type === 'folder') api.exec('set-path', { id });
      else p.actions.ouvrir(id);
    };
    noeud.addEventListener('click', ouvrir);
    return { destroy: () => noeud.removeEventListener('click', ouvrir) };
  }

  function menu(type, item) {
    // un document n'existe qu'une fois : on le déplace, on ne le copie pas ; on n'en crée pas de vide
    const l = getMenuOptions(type).filter(o => o.id !== 'copy' && o.id !== 'add-file');
    if (type !== 'file' || !item) return l;
    const a = (id, text, icon) => ({ id, text, icon, handler: () => p.actions[id](item.id) });
    return [a('ouvrir', 'Ouvrir', 'wxi-eye'), a('modifier', 'Modifier', 'wxi-edit'), ...l.filter(o => o.id !== 'paste')];
  }
</script>

<Willow fonts={false}>
  <Locale words={{ ...fr, ...words, calendar: { ...fr.calendar, monthShort: moisCourts } }}>
    <div class="zone" use:toucher>
      <Filemanager data={p.elements} {mode} readonly={p.lecture} panels={[{ path: dossier }, { path: '/' }]} {init}
        menuOptions={menu} previews={file => p.apercu(file.id)} extraInfo={file => p.infos(file.id)} icons={file => p.icone(file)} />
    </div>
  </Locale>
</Willow>
