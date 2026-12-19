import nextVitals from 'eslint-config-next/core-web-vitals';

const eslintConfig = [
  ...nextVitals,
  {
    rules: {
      // Apostrophes and quotes in JSX copy are intentional
      'react/no-unescaped-entities': 'off',
      // Fonts are loaded once in the root layout, which is the right place in the App Router
      '@next/next/no-page-custom-font': 'off',
    },
  },
  { ignores: ['.next/**', 'node_modules/**'] },
];

export default eslintConfig;
