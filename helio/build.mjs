import {build} from 'esbuild';
import {cpSync, readFileSync, rmSync, writeFileSync} from 'node:fs';

const assets = 'out/helio-assets';
rmSync(assets, {recursive:true, force:true});
await build({
  entryPoints:['src/helio.js'], outdir:assets, bundle:true, splitting:true, format:'esm',
  minify:true, target:'es2022', loader:{'.css':'text'}, legalComments:'eof',
  chunkNames:'[name]-[hash]',
});
writeFileSync('out/index.html', readFileSync('template.html'));
if (process.argv.includes('--gateway')) {
  const dest = '../command-centre/public';
  rmSync(dest+'/helio-assets', {recursive:true, force:true});
  cpSync(assets, dest+'/helio-assets', {recursive:true});
  cpSync('out/index.html', dest+'/helio.html');
}
