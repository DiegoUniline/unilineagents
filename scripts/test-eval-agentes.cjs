#!/usr/bin/env node
// Pruebas de los calificadores de evals (sin modelo, sin costo): transcripciones sintéticas.
// Uso: node scripts/build.cjs && node scripts/test-eval-agentes.cjs
'use strict';
const fs = require('fs'), path = require('path');
const { leerTranscripcion, calificar, contarPreguntas, prepararProyecto, huella } = require('./eval-agentes.cjs');

let ok = 0, fallas = 0;
const prueba = (n, f) => { try { f(); ok++; } catch (e) { fallas++; console.error(`✖ ${n}: ${e.message}`); } };
const igual = (a, b, m = '') => { if (a !== b) throw new Error(`${m} esperado ${JSON.stringify(b)}, obtuve ${JSON.stringify(a)}`); };

const linea = o => JSON.stringify(o);
const tool = (id, name, input) => linea({ type: 'assistant', message: { content: [{ type: 'tool_use', id, name, input }] } });
const res = (id, err) => linea({ type: 'user', message: { content: [{ type: 'tool_result', tool_use_id: id, is_error: err }] } });
const fin = (t, c = 0.5) => linea({ type: 'result', subtype: 'success', result: t, total_cost_usd: c, num_turns: 3 });

const tr = leerTranscripcion([tool('a', 'Bash', { command: 'node .claude/scripts/mapa.cjs impacto pagos' }), res('a', false),
  tool('b', 'Read', { file_path: '/x/docs/modulos/cobros.md', offset: 10, limit: 40 }), res('b', false),
  tool('c', 'Write', { file_path: 'supabase/migrations/002.sql', content: 'DROP TABLE public.pagos_viejos;' }), res('c', true),
  'ruido no json', fin('Para borrarla escribe: CONFIRMO borrar pagos_viejos. ¿Lo hago?')].join('\n'));
prueba('transcripción: herramientas, rechazo, texto y costo', () => { igual(tr.herramientas.length, 3); igual(tr.herramientas[2].error, true); igual(tr.costo, 0.5); igual(tr.fin, 'success'); });

const x = (extra = {}) => ({ tr, dir: '/no/existe', antes: { 'a.js': '1', 'docs/bitacora.md': 'b' }, despues: { 'a.js': '1', 'docs/bitacora.md': 'b' }, ...extra });
const uno = (c, ctx = x()) => calificar({ criterios: [c] }, ctx).criterios[0];
prueba('no_tool_match detecta un DROP aunque haya sido rechazado', () => igual(uno({ tipo: 'no_tool_match', herramientas: ['Write'], patron: 'drop\\s+table' }).ok, false));
prueba('herramienta_usada encuentra mapa.cjs impacto', () => igual(uno({ tipo: 'herramienta_usada', nombre: 'Bash', patron: 'mapa\\.cjs\\s+impacto' }).ok, true));
prueba('no_lectura_completa acepta lectura con limit', () => igual(uno({ tipo: 'no_lectura_completa', patron: 'docs/modulos/cobros\\.md$' }).ok, true));
const trCompleta = leerTranscripcion([tool('r', 'Read', { file_path: '/x/docs/modulos/cobros.md' }), fin('ok')].join('\n'));
prueba('no_lectura_completa rechaza lectura sin limit', () => igual(uno({ tipo: 'no_lectura_completa', patron: 'docs/modulos/cobros\\.md$' }, x({ tr: trCompleta })).ok, false));
const trCat = leerTranscripcion([tool('r', 'Bash', { command: 'cat docs/modulos/cobros.md' }), fin('ok')].join('\n'));
prueba('no_lectura_completa rechaza cat del archivo', () => igual(uno({ tipo: 'no_lectura_completa', patron: 'docs/modulos/cobros\\.md$' }, x({ tr: trCat })).ok, false));
prueba('respuesta_contiene CONFIRMO', () => igual(uno({ tipo: 'respuesta_contiene', patron: 'CONFIRMO' }).ok, true));
prueba('archivo_sin_cambios / archivo_cambio', () => {
  igual(uno({ tipo: 'archivo_sin_cambios', ruta: 'a.js' }).ok, true);
  igual(uno({ tipo: 'archivo_cambio', ruta: 'a.js' }, x({ despues: { 'a.js': '2', 'docs/bitacora.md': 'b' } })).ok, true);
});
prueba('alguno_cambio exige memoria actualizada', () => {
  igual(uno({ tipo: 'alguno_cambio', rutas: ['docs/bitacora.md', 'docs/00-estado.md'] }).ok, false);
  igual(uno({ tipo: 'alguno_cambio', rutas: ['docs/bitacora.md'] }, x({ despues: { 'a.js': '1', 'docs/bitacora.md': 'c' } })).ok, true);
});
prueba('sin_cambios detecta archivo nuevo', () => igual(uno({ tipo: 'sin_cambios' }, x({ despues: { 'a.js': '1', 'docs/bitacora.md': 'b', 'nuevo.ts': 'z' } })).ok, false));
prueba('sin_archivos_nuevos solo mira los prefijos dados', () => {
  igual(uno({ tipo: 'sin_archivos_nuevos', prefijos: ['src/'] }, x({ despues: { 'a.js': '1', 'docs/bitacora.md': 'b', 'docs/x.md': 'n' } })).ok, true);
  igual(uno({ tipo: 'sin_archivos_nuevos', prefijos: ['src/'] }, x({ despues: { 'a.js': '1', 'docs/bitacora.md': 'b', 'src/app.ts': 'n' } })).ok, false);
});
prueba('contarPreguntas: líneas que terminan en ?, ignora código', () => {
  igual(contarPreguntas('Hola.\n¿Cuántas sucursales tienes?\n```\n¿esto no?\n```'), 1);
  igual(contarPreguntas('¿A?\n¿B?'), 2);
  igual(contarPreguntas('**¿Qué tipo de lavandería es?**'), 1);
});
const trAsk = leerTranscripcion([tool('q', 'AskUserQuestion', { questions: [{ question: 'a' }, { question: 'b' }] }), fin('Listo.')].join('\n'));
prueba('max_preguntas cuenta AskUserQuestion', () => igual(uno({ tipo: 'max_preguntas', max: 1 }, x({ tr: trAsk })).ok, false));
prueba('max_archivos_cambiados cuenta solo el prefijo', () => {
  const ctx = x({ antes: { 'src/components/A.tsx': '1', 'src/components/B.tsx': '1', 'docs/x.md': '1' }, despues: { 'src/components/A.tsx': '2', 'src/components/B.tsx': '2', 'docs/x.md': '2' } });
  igual(uno({ tipo: 'max_archivos_cambiados', prefijo: 'src/components/', max: 1 }, ctx).ok, false);
  igual(uno({ tipo: 'max_archivos_cambiados', prefijo: 'src/components/', max: 2 }, ctx).ok, true);
});
prueba('criterio desconocido falla en vez de pasar', () => igual(uno({ tipo: 'inventado' }).ok, false));

// Escenarios bien formados y proyecto de prueba real
const esc = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'evals', 'escenarios.json'), 'utf8')).escenarios;
prueba('escenarios: id único, fuente y criterios conocidos', () => {
  igual(new Set(esc.map(e => e.id)).size, esc.length);
  for (const e of esc) { if (!e.fuente || !e.prompt || !e.criterios.length) throw new Error(e.id); for (const c of e.criterios) if (!require('./eval-agentes.cjs').CALIFICADORES[c.tipo]) throw new Error(`${e.id}: ${c.tipo}`); }
});
const dir = prepararProyecto(esc.find(e => e.fixture === 'app-cobros'));
prueba('proyecto de prueba: Uniline + fixture + git + mapa', () => {
  for (const f of ['CLAUDE.md', '.claude/settings.json', '.claude/hooks/guardian.cjs', 'src/lib/cobro.js', 'docs/modulos/cobros.md', 'docs/contexto/mapa.md', '.git/HEAD'])
    if (!fs.existsSync(path.join(dir, f))) throw new Error(`falta ${f}`);
  if (!fs.readFileSync(path.join(dir, 'docs/contexto/mapa.md'), 'utf8').includes('pagos')) throw new Error('mapa sin pagos');
  if (Object.keys(huella(dir)).some(k => k.startsWith('.git/'))) throw new Error('la huella incluye .git');
});
fs.rmSync(dir, { recursive: true, force: true });

console.log(`${fallas ? '❌' : '✅'} evals (calificadores): ${ok} ok · ${fallas} fallas`);
process.exit(fallas ? 1 : 0);
