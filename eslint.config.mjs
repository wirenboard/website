import baseConfig from '@wirenboard/eslint';
import vueConfig from '@wirenboard/eslint/vue';

const customIgnores = [
  'dist',
];

const getCustomBaseConfig = (cfg) => {
  const { rules, ignores, ...rest } = cfg.at(0);

  return [
    {
      ...rest,
      rules: { ...rules, 'no-undef': 0 },
      ignores: ignores ? [...ignores, ...customIgnores] : customIgnores,
      files: [
        '**/*.js',
        '**/*.mjs',
        '**/*.ts',
        '**/*.tsx',
      ],
    },
  ];
};

// All entries of the Vue config: without them *.vue files get no parser and are silently skipped.
const getCustomConfig = (cfg) => cfg.map(({ rules, ignores, ...rest }) => ({
  ...rest,
  ...(rules ? { rules: { ...rules, 'no-undef': 0 } } : {}),
  ignores: ignores ? [...ignores, ...customIgnores] : customIgnores,
}));

export default [
  { ignores: ['.nuxt/**', '.output/**', '.data/**'] },
  ...getCustomBaseConfig(baseConfig),
  ...getCustomConfig(vueConfig),
  // Nuxt auto-imports
  { rules: { 'no-undef': 0 } },
  {
    files: ['**/*.vue'],
    rules: {
      // the code of this site has no indent at the top level of <script>
      'vue/script-indent': [1, 2, { baseIndent: 0, switchCase: 1 }],
      // Nuxt names pages and components by their files: index.vue, [slug].vue, Pagination.vue
      'vue/multi-word-component-names': 0,
    },
  },
];
