const typescript = require('rollup-plugin-typescript2');
const dts = require('rollup-plugin-dts').default;

const external = ['react', 'vue'];

const createConfig = (input, output, format) => ({
  input,
  output: {
    file: output,
    format,
    sourcemap: true,
    name: format === 'umd' ? 'HybridTracking' : undefined,
    globals: {
      react: 'React',
      vue: 'Vue'
    }
  },
  external,
  plugins: [
    typescript({
      typescript: require('typescript'),
      useTsconfigDeclarationDir: true
    }),
  ]
});

module.exports = [
  // Main library builds
  createConfig('src/index.ts', 'dist/index.js', 'cjs'),
  createConfig('src/index.ts', 'dist/index.esm.js', 'es'),
  createConfig('src/index.ts', 'dist/index.umd.js', 'umd'),

  // React adapter builds
  createConfig('src/adapters/react/index.ts', 'dist/react.js', 'cjs'),
  createConfig('src/adapters/react/index.ts', 'dist/react.esm.js', 'es'),

  // Vue adapter builds
  createConfig('src/adapters/vue/index.ts', 'dist/vue.js', 'cjs'),
  createConfig('src/adapters/vue/index.ts', 'dist/vue.esm.js', 'es'),

  // Vanilla adapter builds
  createConfig('src/adapters/vanilla/index.ts', 'dist/vanilla.js', 'cjs'),
  createConfig('src/adapters/vanilla/index.ts', 'dist/vanilla.esm.js', 'es'),

  // Type definitions
  {
    input: 'src/index.ts',
    output: {
      file: 'dist/index.d.ts',
      format: 'es'
    },
    plugins: [dts()]
  },
  {
    input: 'src/adapters/react/index.ts',
    output: {
      file: 'dist/react.d.ts',
      format: 'es'
    },
    plugins: [dts()],
    external
  },
  {
    input: 'src/adapters/vue/index.ts',
    output: {
      file: 'dist/vue.d.ts',
      format: 'es'
    },
    plugins: [dts()],
    external
  },
  {
    input: 'src/adapters/vanilla/index.ts',
    output: {
      file: 'dist/vanilla.d.ts',
      format: 'es'
    },
    plugins: [dts()]
  }
];