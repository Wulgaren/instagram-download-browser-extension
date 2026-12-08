import { argv } from 'node:process';
import { cp, readFile, writeFile, rm, rename } from 'node:fs/promises';

import pkg from './package.json' with { type: 'json' };
import * as esbuild from 'esbuild';
import { sassPlugin } from 'esbuild-sass-plugin';

const platform = argv[2];

try {
   await rm(`dist/${platform}`, { recursive: true });
} catch { }

const entryPoints = ['src/content/index.ts', 'src/content/loader.ts', 'src/popup/index.tsx', 'src/options/index.ts', 'src/mute-lock.ts'];

if (platform === 'chrome') {
   entryPoints.push('src/background/chrome.ts', 'src/xhr.ts', 'src/inject.ts');
}
if (platform === 'firefox') {
   entryPoints.push('src/background/firefox.ts');
}
if (platform === 'safari') {
   entryPoints.push('src/background/safari.ts', 'src/xhr.safari.ts', 'src/inject.safari.ts');
}

const ctx = await esbuild.context({
   entryPoints,
   outdir: `dist/${platform}`,
   bundle: true,
   format: 'esm',
   splitting: true,
   alias: {
      'react': 'preact/compat',
      'react-dom/test-utils': 'preact/test-utils',
      'react-dom': 'preact/compat',
      'react/jsx-runtime': 'preact/jsx-runtime',
   },
   plugins: [
      sassPlugin({
         embedded: true
      }),
      {
         name: 'copy-manifest',
         setup(build) {
            build.onEnd(async () => {
               await cp('public', `dist/${platform}`, { recursive: true });
               const contents = await readFile(`./src/manifest.${platform}.json`, { encoding: 'utf8' });
               const replacedContents = contents.replace(/__MSG_extVersion__/g, pkg.version);
               await writeFile(`dist/${platform}/manifest.json`, replacedContents, { encoding: 'utf8' });

               if (platform === 'safari') {
                  try {
                     await rename(`dist/${platform}/xhr.safari.js`, `dist/${platform}/xhr.js`);
                     await rename(`dist/${platform}/inject.safari.js`, `dist/${platform}/inject.js`);
                  } catch {}
               }

               console.log(`[${Date()}] manifest copied and replaced successfully`);
            });
         },
      },
   ],
});

// Builds once and exits; pass --watch (npm run build:chrome -- --watch) to keep rebuilding on changes.
if (argv.includes('--watch')) {
   await ctx.watch();
} else {
   await ctx.rebuild();
   await ctx.dispose();
}
