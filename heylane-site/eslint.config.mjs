import nextCoreWebVitals from 'eslint-config-next/core-web-vitals';
import nextTypescript from 'eslint-config-next/typescript';

const config = [
  ...nextCoreWebVitals,
  ...nextTypescript,
  { ignores: ['node_modules/**', '.next/**', '.next-qa/**', '.next-qa-*/**', '.next-cust/**', '.next-biz/**', '.next-customer/**', '.next-business/**', 'out/**', 'reference/**', 'next-env.d.ts'] },
];

export default config;
