#!/usr/bin/env node
// Pruebas de la skill color-ux: contraste WCAG exacto, generador que siempre pasa 4.5:1,
// y revisor que detecta fallas reales en CSS (hex, hsl, triplete shadcn, oklch, var(), modo oscuro).
'use strict';
const fs = require('fs'), os = require('os'), path = require('path');
const c = require(path.join(__dirname, '..', 'skills', 'color-ux', 'scripts', 'colores.cjs'));

let ok = 0, fallas = 0;
const prueba = (n, f) => { try { f(); ok++; } catch (e) { fallas++; console.error(`✖ ${n}: ${e.message}`); } };
const verdad = (v, m) => { if (!v) throw new Error(m); };

prueba('contraste WCAG: blanco/negro = 21, #777 sobre blanco = 4.48', () => { verdad(c.contraste('#FFFFFF', '#000000') === 21, ''); verdad(c.contraste('#777777', '#FFFFFF') === 4.48, String(c.contraste('#777777', '#FFFFFF'))); });
prueba('formatos: hex corto, rgb, hsl, shadcn y oklch', () => {
  for (const v of ['#fff', 'rgb(255, 255, 255)', 'hsl(0 0% 100%)', '0 0% 100%', 'oklch(1 0 0)', 'oklch(100% 0 0)']) verdad(c.contraste(c.parsearColor(v), '#000000') === 21, v);
});
const MARCAS = ['#10B981', '#FFD43B', '#1E3A8A', '#7C6CF0', '#0D99FF', '#EA7A2E', '#E11D48', '#000000', '#FFFFFF', '#808080'];
prueba('generador: todos los pares ≥ 4.5:1 en claro y oscuro para 10 marcas', () => {
  for (const m of MARCAS) { const g = c.generar(m); for (const t of ['claro', 'oscuro']) for (const p of g.pares[t]) verdad(p.ratio >= 4.5, `${m} ${t} ${p.texto}/${p.fondo} = ${p.ratio}`); }
});
prueba('generador: conserva el color exacto de la marca cuando alcanza el contraste', () => verdad(c.generar('#10B981').claro.primary === '#10B981', c.generar('#10B981').claro.primary));
prueba('generador: ofrece variante para texto blanco cuando la marca exige texto oscuro', () => verdad(c.generar('#0D99FF').avisos.some(a => /texto blanco/.test(a)), ''));
prueba('generador: advertencia en ámbar, distinta de una marca naranja', () => {
  const g = c.generar('#EA7A2E'), w = c.rgbAOklch(c.hexARgb(g.claro.warning)), m = c.rgbAOklch(c.hexARgb('#EA7A2E'));
  verdad(Math.abs(w[2] - m[2]) >= 20, `tono advertencia ${w[2].toFixed(0)} vs marca ${m[2].toFixed(0)}`);
});
prueba('generador: avisa paleta por defecto de Tailwind', () => verdad(c.generar('#3B82F6').avisos.some(a => /Tailwind/.test(a)), ''));
prueba('generador: cuatro estados con base, texto, soft y strong', () => {
  const g = c.generar('#1E3A8A');
  for (const s of ['success', 'info', 'warning', 'danger']) for (const suf of ['', '-foreground', '-soft', '-strong']) verdad(g.claro[s + suf] && g.oscuro[s + suf], s + suf);
});

// Revisor sobre un proyecto con la paleta de las capturas (falla) y otro con la generada (pasa)
const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'color-'));
const malo = tmp();
fs.mkdirSync(path.join(malo, 'src'));
fs.writeFileSync(path.join(malo, 'src', 'index.css'), `/* captura */
:root { --background: 0 0% 100%; --foreground: 222 47% 11%; --primary: #10B981; --primary-foreground: #FFFFFF;
  --brand: #EA7A2E; --warning: #F08A3C; --info: oklch(0.65 0.18 250); --info-foreground: var(--white); --white: #fff; }
.dark { --background: #0B0B0F; --primary: #10B981; --primary-foreground: #FFFFFF; }`);
const rm = c.revisar(malo);
prueba('revisor: encuentra el botón mint con texto blanco (2.5:1)', () => verdad(rm.fallas.some(f => f.texto === 'primary-foreground' && f.tema === 'claro' && f.ratio < 3), JSON.stringify(rm.fallas)));
prueba('revisor: modo oscuro hereda y también falla', () => verdad(rm.fallas.some(f => f.tema === 'oscuro'), ''));
prueba('revisor: resuelve var() y oklch', () => verdad(rm.fallas.some(f => f.texto === 'info-foreground'), JSON.stringify(rm.fallas.map(f => f.texto))));
prueba('revisor: avisa que la advertencia se confunde con la marca naranja', () => verdad(rm.avisos.some(a => /warning/.test(a) && /brand/.test(a)), JSON.stringify(rm.avisos)));
const bueno = tmp();
fs.mkdirSync(path.join(bueno, 'src'));
const g = c.generar('#10B981');
fs.writeFileSync(path.join(bueno, 'src', 'styles.css'), `:root {\n${Object.entries(g.claro).map(([k, v]) => `--${k}: ${v};`).join('\n')}\n}\n.dark {\n${Object.entries(g.oscuro).map(([k, v]) => `--${k}: ${v};`).join('\n')}\n}`);
prueba('revisor: la paleta generada pasa completa', () => { const r = c.revisar(bueno); verdad(r.pares > 30 && r.fallas.length === 0, `${r.pares} pares, ${r.fallas.length} fallas`); });
prueba('revisor: proyecto sin CSS lo dice, no inventa', () => verdad(c.revisar(tmp()).avisos.some(a => /No encontré/.test(a)), ''));
for (const d of [malo, bueno]) fs.rmSync(d, { recursive: true, force: true });

console.log(`${fallas ? '❌' : '✅'} color-ux: ${ok} ok · ${fallas} fallas`);
process.exit(fallas ? 1 : 0);
