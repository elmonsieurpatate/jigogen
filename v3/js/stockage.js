/* La maquette partage l'adresse de l'application : ses réglages sont gardés à
   part, pour ne jamais toucher à ceux du véritable arbre. Script classique,
   chargé avant tout le reste. */
(function () {
  const PREFIXE = 'maquette-v3:';
  for (const nom of ['getItem', 'setItem', 'removeItem']) {
    const origine = Storage.prototype[nom];
    Storage.prototype[nom] = function (cle, ...reste) { return origine.call(this, PREFIXE + cle, ...reste); };
  }
}());
