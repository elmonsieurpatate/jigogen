// Le code de l'application : modules ES du navigateur.
import globals from 'globals';

export default [{
  files: ['js/**/*.js', 'v2/js/**/*.js', 'v3/js/**/*.js', 'v4/**/*.js'],
  languageOptions: { ecmaVersion: 2024, sourceType: 'module', globals: globals.browser },
  rules: {
    'no-undef': 'error', 'no-unused-vars': ['error', { argsIgnorePattern: '^_', caughtErrors: 'none' }],
    'no-var': 'error', 'prefer-const': 'error', eqeqeq: ['error', 'smart'], 'no-implicit-globals': 'error',
    'no-shadow': ['error', { builtinGlobals: false }], 'max-lines': ['error', 200],
  },
}, {
  // les deux scripts classiques
  files: ['theme.js', 'dot.js'],
  languageOptions: { ecmaVersion: 2024, sourceType: 'script', globals: globals.browser },
  rules: { 'no-undef': 'error' },
}];
