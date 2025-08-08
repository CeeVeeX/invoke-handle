import { defineConfig } from 'tsup'

export default defineConfig({
  entry: [
    'src/index.ts',
  ],
  splitting: false,
  sourcemap: true,
  target: 'node20',
  clean: true,
  format: ['esm', 'cjs'],
  dts: true,
  external: [],
  minify: true,
})
