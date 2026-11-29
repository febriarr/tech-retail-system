import swc from 'unplugin-swc';
import { defineConfig } from 'vitest/config';

const nestSwc = swc.vite({
  module: { type: 'es6' },
  jsc: {
    target: 'es2023',
    parser: { syntax: 'typescript', decorators: true },
    transform: { legacyDecorator: true, decoratorMetadata: true },
    keepClassNames: true,
  },
});

export default defineConfig({
  plugins: [nestSwc],
  test: {
    root: './',
    include: ['src/**/*.spec.ts', 'test/**/*.spec.ts', 'shared/**/*.spec.ts'],
  },
});
