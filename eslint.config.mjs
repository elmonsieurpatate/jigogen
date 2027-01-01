// Le code de l'application : modules ES du navigateur.
import globals from 'globals';

const v4Globals=Object.fromEntries([
  'JigoUI', 'JigoMedia', 'JigoPersons', 'L', 'V4', 'V4accueil', 'V4aller', 'V4api', 'V4cadres', 'V4choix', 'V4contient', 'V4coque', 'V4courante', 'V4galerie', 'V4historique', 'V4icones', 'V4liens', 'V4listes', 'V4mediaUtil', 'V4mediaClassement', 'V4nav', 'V4ouvrir', 'V4pdf', 'V4personne', 'V4redessiner', 'V4recherche', 'V4relire', 'V4sortir', 'V4suivi', 'V4entourage', 'V4espaces', 'V4arbres', 'V4ui', 'pdfjsLib', 'theme'
].map(name=>[name,'readonly']));

export default [{
  files: ['components/ui/**/*.js', 'js/**/*.js', 'v2/js/**/*.js', 'v3/js/**/*.js'],
  languageOptions: { ecmaVersion: 2024, sourceType: 'module', globals: globals.browser },
  rules: {
    'no-undef': 'error', 'no-unused-vars': ['error', { argsIgnorePattern: '^_', caughtErrors: 'none' }],
    'no-var': 'error', 'prefer-const': 'error', eqeqeq: ['error', 'smart'], 'no-implicit-globals': 'error',
    'no-shadow': ['error', { builtinGlobals: false }], 'max-lines': ['error', 200],
  },
}, {
  // La V4 constitue l'interface actuelle : les mêmes garde-fous s'appliquent.
  // Les avertissements quantifient la dette existante et ne sont pas un faux succès.
  files: ['v4/**/*.js'],
  languageOptions: {ecmaVersion:2024,sourceType:'module',globals:{...globals.browser,...v4Globals}},
  rules: {
    'no-undef':'error','no-var':'error','no-implicit-globals':'error',
    'no-unused-vars':['warn',{argsIgnorePattern:'^_',caughtErrors:'none'}],
    'no-shadow':['warn',{builtinGlobals:false}],
    'complexity':['warn',15],'max-statements':['warn',35],
    'max-lines':['warn',{max:200,skipBlankLines:true,skipComments:true}],
  },
}, {
  // les deux scripts classiques
  files: ['theme.js', 'dot.js'],
  languageOptions: { ecmaVersion: 2024, sourceType: 'script', globals: {...globals.browser,JigoUI:'readonly'} },
  rules: { 'no-undef': 'error' },
}];
