/**
 * Les dimensions de la production : cartes plates, 104 d'un voisin à l'autre,
 * 160 d'une génération à la suivante. Les positions sont des centres.
 */
export const COL = 104;                   // entre deux voisins d'une rangée
export const RANG = 160;                  // entre deux générations
export const ENTRE_FRATRIES = 40;         // en plus, entre enfants de familles différentes
export const ENTRE_LIGNEES = 60;          // en plus, entre paternels et maternels
export const MARQUE = 26;                 // entre deux losanges

export const CARTE = { l: 92, h: 30 };
export const PHOTO = 36;                  // hauteur ajoutée à une carte avec photo

export const moyenne = l => l.reduce((a, b) => a + b, 0) / l.length;
