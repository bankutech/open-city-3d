import { defineConfig, mergeConfig } from 'vitest/config';
import viteConfig from './vite.config';

const jsdomFiles = [
  'src/__tests__/plazaFoodCourt.test.tsx',
  'src/__tests__/servicesClicks.test.tsx',
  'src/__tests__/airportBoarding.test.ts',
  'src/__tests__/facilityInteriors.test.tsx',
  'src/__tests__/freecityRemediation.test.tsx',
];

export default mergeConfig(
  viteConfig,
  defineConfig({
    test: {
      projects: [
        {
          extends: true,
          test: {
            name: 'jsdom',
            environment: 'jsdom',
            include: jsdomFiles,
          },
        },
        {
          extends: true,
          test: {
            name: 'node',
            environment: 'node',
            include: ['src/**/*.test.{ts,tsx}'],
            exclude: jsdomFiles,
          },
        },
      ],
    },
  }),
);
