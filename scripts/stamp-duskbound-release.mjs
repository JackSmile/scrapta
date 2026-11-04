// Fingerprinted import-map URLs keep a static Pages release coherent when older modules are cached.
import {readFile,writeFile,readdir} from 'node:fs/promises';
import {createHash} from 'node:crypto';
const root=new URL('../',import.meta.url),directory=new URL('games/duskbound/',root);
const hash=async url=>createHash('sha256').update(await readFile(url)).digest('hex').slice(0,12);
const imports={};
for(const file of (await readdir(directory)).filter(file=>file.endsWith('.mjs')).sort()){
 const path=`./games/duskbound/${file}`;imports[path]=`${path}?v=${await hash(new URL(file,directory))}`;
}
const block=`<!-- duskbound-release:start -->\n  <script type="importmap">${JSON.stringify({imports})}</script>\n  <!-- duskbound-release:end -->`;
for(const name of ['duskbound.html','duskbound-skills.html','duskbound-bestiary.html','tests/browser-fixtures/duskbound-relics.html']){
 const url=new URL(name,root);let html=await readFile(url,'utf8');
 html=html.replace(/[ \t]*<!-- duskbound-release:start -->[\s\S]*?<!-- duskbound-release:end -->[ \t]*\n?/g,'');
 const assets=[...html.matchAll(/(?:src|href)="(\.\/games\/duskbound\/[^"?]+\.(?:mjs|css))(?:\?[^"\s]*)?"/g)];
 for(const match of assets){const path=match[1];html=html.replace(match[0],match[0].replace(/"[^" ]+"/,`"${path}?v=${await hash(new URL(path,root))}"`));}
 html=html.replace(/<\/head>/,`  ${block}\n</head>`);
 await writeFile(url,html);
}
console.log(`Stamped ${Object.keys(imports).length} modules across 3 Duskbound pages and the isolated workshop QA fixture.`);
