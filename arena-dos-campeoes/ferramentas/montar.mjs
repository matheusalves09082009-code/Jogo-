// Gera index.html: um único arquivo com código, estilo e fontes embutidos (abre direto no celular, sem internet).
import esbuild from 'esbuild';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
const raiz = join(dirname(fileURLToPath(import.meta.url)), '..');
const ler = (p) => readFileSync(join(raiz, p), 'utf8');

export async function montar() {
  const js = await esbuild.build({ entryPoints: [join(raiz, 'src/principal.js')], bundle: true, minify: true, format: 'iife', target: 'es2020', write: false, legalComments: 'inline', charset: 'utf8' });
  const css = await esbuild.build({ entryPoints: [join(raiz, 'src/estilo.css')], bundle: true, minify: true, write: false, loader: { '.woff2': 'dataurl' } });
  const html = ler('src/pagina.html')
    .replace('/*ESTILO*/', () => css.outputFiles[0].text)
    .replace('/*CODIGO*/', () => js.outputFiles[0].text.replaceAll('</script', '<\\/script'));
  writeFileSync(join(raiz, 'index.html'), html);
  return html.length;
}

const kb = await montar();
console.log(`index.html: ${(kb / 1024).toFixed(0)} KB`);
if (process.argv.includes('--servir')) {
  const { createServer } = await import('node:http');
  createServer(async (q, r) => { try { await montar(); r.setHeader('content-type', 'text/html; charset=utf-8'); r.end(ler('index.html')); } catch (e) { r.end('<pre>' + e.message); } }).listen(8080, () => console.log('http://localhost:8080 (remonta a cada recarga)'));
}
