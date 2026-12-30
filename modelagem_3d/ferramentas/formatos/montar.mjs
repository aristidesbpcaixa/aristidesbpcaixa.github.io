// junta os leitores do three.js em arquivos pequenos. Uso, nesta pasta: npm i three@0.188 esbuild && node montar.mjs
import {build} from 'esbuild'; import path from 'path'; import fs from 'fs';
await build({entryPoints:fs.readdirSync('.').filter(f=>f.endsWith('.js')),bundle:true,minify:true,format:'esm',outdir:'../../lib/formatos',legalComments:'none',plugins:[{name:'t',setup(b){b.onResolve({filter:/^three$/},()=>({path:'three',external:true}));}}]});
