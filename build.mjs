// Baut alles in eine einzige index.html:  npm run build
import { build } from 'esbuild'; import fs from 'node:fs';
const r = f => fs.readFileSync(new URL(f, import.meta.url)), font = (fam, w, f) => `@font-face{font-family:"${fam}";font-weight:${w};font-display:block;src:url(data:font/woff2;base64,${r('node_modules/@fontsource/' + f).toString('base64')}) format("woff2")}`;
const fonts = [font('Lilita One', 400, 'lilita-one/files/lilita-one-latin-400-normal.woff2'), ...[500, 600, 700].map(w => font('Rubik', w, `rubik/files/rubik-latin-${w}-normal.woff2`))].join('\n');
const js = await build({ entryPoints: ['src/main.js'], bundle: true, minify: true, write: false, format: 'iife', target: 'es2022', legalComments: 'none' });
const css = await build({ entryPoints: ['src/style.css'], minify: true, write: false });
const put = (s, k, v) => s.split(k).join(v);
let h = r('src/template.html').toString(); h = put(h, '/*FONTS*/', fonts); h = put(h, '/*CSS*/', css.outputFiles[0].text); h = put(h, '/*JS*/', js.outputFiles[0].text.replace(/<\/script/gi, '<\\/script'));
fs.writeFileSync(new URL('index.html', import.meta.url), h); console.log('index.html', (h.length / 1024).toFixed(0), 'KB');
