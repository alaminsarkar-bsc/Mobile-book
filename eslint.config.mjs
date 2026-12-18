import firebaseRulesPlugin from '@firebase/eslint-plugin-security-rules';

export default [
  {
    ignores: ['dist/**/*', 'node_modules/**/*', 'src/**/*', 'desktop-app/**/*'],
  },
  firebaseRulesPlugin.configs['flat/recommended'],
];
