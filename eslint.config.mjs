import nextVitals from 'eslint-config-next/core-web-vitals';
import nextTs from 'eslint-config-next/typescript';

/**
 * Arquitetura por feature (bulletproof-react):
 *  - uma feature não importa outra (a combinação acontece em src/app);
 *  - o código compartilhado (components, config, lib, utils) não importa
 *    features nem app;
 *  - features não importam src/app.
 */
const FEATURES = ['auth', 'history', 'imports', 'people', 'rules', 'transactions'];

const crossFeature = FEATURES.map((f) => ({
  target: `./src/features/${f}`,
  from: './src/features',
  except: [`./${f}`],
  message: 'Uma feature não importa outra. Combine as duas em src/app.',
}));

const config = [
  { ignores: ['.next/**', 'node_modules/**', 'next-env.d.ts'] },
  ...nextVitals,
  ...nextTs,
  {
    rules: {
      'import/no-restricted-paths': [
        'error',
        {
          zones: [
            ...crossFeature,
            { target: './src/features', from: './src/app', message: 'Features não importam a camada app.' },
            {
              target: ['./src/components', './src/config', './src/lib', './src/utils'],
              from: ['./src/features', './src/app'],
              message: 'Código compartilhado não depende de features nem de app.',
            },
          ],
        },
      ],
    },
  },
];

export default config;
