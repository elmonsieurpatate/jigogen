# Règles obligatoires pour tout le dépôt

- Centraliser tout le CSS dans le thème global unique. Interdiction de créer des styles à la volée, des blocs de style locaux ou des attributs style.
- Utiliser exclusivement les composants réutilisables de components/ui/ pour les boutons, champs et cartes. Ne jamais les recréer dans les pages.
- Respecter la même structure et le même design pour tous les formulaires.
- Ne jamais modifier les fichiers sans rapport avec la demande en cours.
- Avant de terminer chaque tâche, exécuter npm run build et npm test puis npm run verifier pour les tests PHP et Chromium. Corriger chaque échec et relancer les commandes avant de répondre.
