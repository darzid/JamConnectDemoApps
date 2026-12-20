var typeScriptVersion = '4.0.3';

System.config({
  transpiler: 'ts',
  typescriptOptions: {
    allowImportingTsExtensions: true
  },
  packages: {
    ".": {
      main: './ts/jam303-app.ts',
      defaultExtension: 'ts'
    }
  },
  mime: {
    'text/x-typescript': ['ts','tsx']
  },
  meta: {
    'typescript': { 'exports': 'ts' }
  },
  paths: {
    'npm:': 'https://unpkg.com/'
  },
  map: {
    'ts': 'npm:plugin-typescript@8.0.0/lib/plugin.js',
    'typescript': 'npm:typescript@' + typeScriptVersion + '/lib/typescript.js'
  }
});

System.import('./ts/jam303-app')
  .catch(console.error.bind(console));
