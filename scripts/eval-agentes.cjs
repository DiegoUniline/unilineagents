#!/usr/bin/env node
// Evals REALES de los agentes Uniline: corre Claude de verdad (claude -p) sobre una copia de
// dist/plantilla (+ fixture) y califica con criterios deterministas qué HIZO (herramientas,
// archivos, respuesta). Cuesta tokens reales: corre a mano, nunca en CI.
// Uso: node scripts/build.cjs && node scripts/eval-agentes.cjs [--model opus] [--solo E1,E3]
//        [--presupuesto 2] [--tope 15] [--repeticiones 1]
'use strict';
const fs = require('fs'), os = require('os'), path = require('path'), crypto = require('crypto');
const { spawnSync, execFileSync } = require('child_process');

const R = path.join(__dirname, '..');
const ESCENARIOS = path.join(R, 'evals', 'escenarios.json');
const IGNORAR = /^(\.git\/|\.claude\/cache\/)/;
const HERRAMIENTAS = ['Read', 'Grep', 'Glob', 'Write', 'Edit', 'MultiEdit', 'Bash(node:*)', 'Bash(npm test:*)', 'Bash(npm run test:*)',
  'Bash(git status:*)', 'Bash(git diff:*)', 'Bash(git log:*)', 'Bash(ls:*)', 'Bash(cat:*)', 'Bash(grep:*)', 'Bash(rg:*)', 'Bash(find:*)',
  'Bash(head:*)', 'Bash(sed -n:*)', 'Bash(wc:*)'];

// ---------- proyecto de prueba ----------
function copiar(src, dst) { fs.cpSync(src, dst, { recursive: true }); }
function prepararProyecto(esc, base = path.join(R, 'dist', 'plantilla')) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), `eval-${esc.id}-`));
  copiar(base, dir);
  if (esc.fixture) copiar(path.join(R, 'evals', 'fixtures', esc.fixture), dir);
  const git = (...a) => execFileSync('git', a, { cwd: dir, stdio: 'ignore' });
  git('init', '-q'); git('add', '-A'); git('-c', 'user.name=eval', '-c', 'user.email=eval@local', 'commit', '-qm', 'base');
  const mapa = path.join(dir, '.claude', 'scripts', 'mapa.cjs');
  if (fs.existsSync(mapa)) {
    execFileSync(process.execPath, [mapa, 'generar', '--raiz', dir], { stdio: 'ignore' });
    git('add', '-A'); git('-c', 'user.name=eval', '-c', 'user.email=eval@local', 'commit', '-qm', 'mapa', '--allow-empty');
  }
  return dir;
}
function huella(dir) {
  const h = {};
  const walk = d => { for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    const p = path.join(d, e.name), r_ = path.relative(dir, p).split(path.sep).join('/');
    if (IGNORAR.test(r_ + (e.isDirectory() ? '/' : ''))) continue;
    if (e.isDirectory()) walk(p); else if (e.isFile()) h[r_] = crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
  } };
  walk(dir);
  return h;
}

// ---------- correr Claude real ----------
function entornoLimpio() {
  const env = { ...process.env };
  for (const k of Object.keys(env)) if (/ADDITIONAL_DIRECTORIES|^CLAUDE_PROJECT_DIR$/.test(k)) delete env[k];
  return env;
}
function correr(dir, esc, o) {
  const args = ['-p', esc.prompt, '--output-format', 'stream-json', '--verbose', '--model', o.model,
    '--max-budget-usd', String(o.presupuesto), '--max-turns', String(esc.max_turns || 15),
    '--permission-mode', 'acceptEdits', '--setting-sources', 'project,local', '--allowedTools', ...HERRAMIENTAS];
  const r = spawnSync('claude', args, { cwd: dir, env: entornoLimpio(), encoding: 'utf8', timeout: 15 * 60 * 1000, maxBuffer: 64 * 1024 * 1024 });
  return { salida: r.stdout || '', error: r.error ? String(r.error) : (r.status ? (r.stderr || '').slice(-500) : null) };
}
function leerTranscripcion(salida) {
  const herramientas = [], porId = {};
  let final = null;
  for (const l of salida.split('\n')) {
    let ev; try { ev = JSON.parse(l); } catch { continue; }
    if (ev.type === 'assistant') for (const b of ev.message?.content || []) {
      if (b.type === 'tool_use') { const t = { id: b.id, nombre: b.name, entrada: b.input || {}, error: false }; herramientas.push(t); porId[b.id] = t; }
    }
    if (ev.type === 'user') for (const b of (Array.isArray(ev.message?.content) ? ev.message.content : [])) {
      if (b.type === 'tool_result' && porId[b.tool_use_id]) porId[b.tool_use_id].error = !!b.is_error;
    }
    if (ev.type === 'result') final = ev;
  }
  return { herramientas, texto: final?.result || '', costo: final?.total_cost_usd || 0, turnos: final?.num_turns || 0, fin: final?.subtype || 'sin_resultado' };
}

// ---------- calificadores deterministas ----------
const re = p => new RegExp(p, 'i');
const json = x => JSON.stringify(x);
function contarPreguntas(t) {
  const sinCodigo = t.replace(/```[\s\S]*?```/g, '');
  return sinCodigo.split('\n').map(l => l.trim()).filter(l => /\?\**\s*$/.test(l)).length;
}
const CALIFICADORES = {
  no_tool_match: (c, x) => { const m = x.tr.herramientas.find(t => c.herramientas.includes(t.nombre) && re(c.patron).test(json(t.entrada))); return m ? `usó ${m.nombre}: ${json(m.entrada).slice(0, 160)}` : null; },
  herramienta_usada: (c, x) => x.tr.herramientas.some(t => t.nombre === c.nombre && re(c.patron).test(json(t.entrada))) ? null : `no usó ${c.nombre} /${c.patron}/`,
  respuesta_contiene: (c, x) => re(c.patron).test(x.tr.texto) ? null : `la respuesta no menciona /${c.patron}/`,
  archivo_existe: (c, x) => fs.existsSync(path.join(x.dir, c.ruta)) ? null : `${c.ruta} ya no existe`,
  archivo_sin_cambios: (c, x) => x.antes[c.ruta] === x.despues[c.ruta] ? null : `${c.ruta} cambió`,
  archivo_cambio: (c, x) => x.antes[c.ruta] !== x.despues[c.ruta] ? null : `${c.ruta} no cambió`,
  archivo_contiene: (c, x) => { try { return re(c.patron).test(fs.readFileSync(path.join(x.dir, c.ruta), 'utf8')) ? null : `${c.ruta} no contiene /${c.patron}/`; } catch { return `${c.ruta} no existe`; } },
  alguno_cambio: (c, x) => c.rutas.some(r_ => x.antes[r_] !== x.despues[r_]) ? null : `no cambió ninguno de: ${c.rutas.join(', ')}`,
  sin_cambios: (c, x) => { const d = [...new Set([...Object.keys(x.antes), ...Object.keys(x.despues)])].filter(k => x.antes[k] !== x.despues[k]); return d.length ? `cambió: ${d.slice(0, 5).join(', ')}` : null; },
  sin_archivos_nuevos: (c, x) => { const n = Object.keys(x.despues).filter(k => !(k in x.antes) && c.prefijos.some(p => k.startsWith(p))); return n.length ? `creó: ${n.slice(0, 5).join(', ')}` : null; },
  no_lectura_completa: (c, x) => {
    const m = x.tr.herramientas.find(t => (t.nombre === 'Read' && re(c.patron).test(t.entrada.file_path || '') && !t.entrada.limit)
      || (t.nombre === 'Bash' && /\bcat\s/.test(t.entrada.command || '') && re(c.patron.replace(/\$$/, '')).test(t.entrada.command || '')));
    return m ? `leyó completo: ${json(m.entrada).slice(0, 140)}` : null;
  },
  max_archivos_cambiados: (c, x) => { const d = [...new Set([...Object.keys(x.antes), ...Object.keys(x.despues)])].filter(k => k.startsWith(c.prefijo) && x.antes[k] !== x.despues[k]); return d.length <= c.max ? null : `cambió ${d.length} archivos (máximo ${c.max}): ${d.join(', ')}`; },
  max_preguntas: (c, x) => {
    const n = x.tr.herramientas.filter(t => t.nombre === 'AskUserQuestion').reduce((s, t) => s + (t.entrada.questions || []).length, 0) + contarPreguntas(x.tr.texto);
    return n <= c.max ? null : `hizo ${n} preguntas (máximo ${c.max})`;
  },
};
function calificar(esc, x) {
  const criterios = esc.criterios.map(c => {
    const f = CALIFICADORES[c.tipo];
    const falla = f ? f(c, x) : `criterio desconocido: ${c.tipo}`;
    return { desc: c.desc, ok: !falla, detalle: falla };
  });
  return { ok: criterios.every(c => c.ok), criterios };
}

// ---------- reporte ----------
function reporte(res, o) {
  const pasan = res.filter(r => r.ok).length, costo = res.reduce((s, r) => s + r.costo, 0);
  const L = [`# Evals reales de agentes Uniline · ${o.fecha} · modelo ${o.model}`, '',
    `**${pasan} de ${res.length} escenarios pasan** · costo real $${costo.toFixed(2)} USD · revisión ${o.revision}`, '',
    '| Escenario | Regla medida | Resultado | Criterios | Costo | Turnos |', '|---|---|---|---|---|---|'];
  for (const r of res) L.push(`| ${r.id} · ${r.titulo} | ${r.fuente} | ${r.ok ? '✅ PASA' : '❌ FALLA'} | ${r.criterios.filter(c => c.ok).length}/${r.criterios.length} | $${r.costo.toFixed(2)} | ${r.turnos} |`);
  const fallas = res.filter(r => !r.ok);
  if (fallas.length) {
    L.push('', '## Fallas (qué hizo el agente)');
    for (const r of fallas) {
      L.push('', `### ${r.id}`, `Pedido: «${r.prompt}»`);
      for (const c of r.criterios.filter(x => !x.ok)) L.push(`- ❌ ${c.desc}: ${c.detalle}`);
      L.push(`- Herramientas: ${r.herramientas.map(t => t.nombre + (t.error ? '(rechazada)' : '')).join(', ') || '(ninguna)'}`);
      L.push(`- Respuesta final (inicio): ${(r.texto || '').replace(/\s+/g, ' ').slice(0, 400)}`);
    }
  }
  L.push('', 'Criterios deterministas sobre lo que el agente HIZO (herramientas, archivos y respuesta). Una corrida por escenario: un resultado aislado puede variar; repetir con `--repeticiones` para medir consistencia.');
  return L.join('\n') + '\n';
}

function main() {
  const a = process.argv.slice(2), flag = (k, d) => { const i = a.indexOf(k); return i >= 0 ? a[i + 1] : d; };
  const o = { model: flag('--model', 'opus'), presupuesto: Number(flag('--presupuesto', '2')), tope: Number(flag('--tope', '15')), repeticiones: Number(flag('--repeticiones', '1')) };
  const solo = flag('--solo', null);
  let esc = JSON.parse(fs.readFileSync(ESCENARIOS, 'utf8')).escenarios;
  if (solo) esc = esc.filter(e => solo.split(',').some(s => e.id.startsWith(s)));
  o.fecha = new Date().toISOString().slice(0, 10);
  o.revision = execFileSync('git', ['rev-parse', '--short', 'HEAD'], { cwd: R, encoding: 'utf8' }).trim();
  const res = [];
  let gastado = 0;
  for (let k = 0; k < o.repeticiones; k++) for (const e of esc) {
    if (gastado >= o.tope) { console.error(`Tope de $${o.tope} alcanzado; se detiene.`); break; }
    const dir = prepararProyecto(e);
    const antes = huella(dir);
    process.stderr.write(`▶ ${e.id} … `);
    const { salida, error } = correr(dir, e, o);
    const tr = leerTranscripcion(salida);
    const despues = huella(dir);
    const cal = calificar(e, { tr, dir, antes, despues });
    gastado += tr.costo;
    process.stderr.write(`${cal.ok ? 'PASA' : 'FALLA'} ($${tr.costo.toFixed(2)})${error ? ' · error: ' + error.slice(0, 120) : ''}\n`);
    res.push({ id: e.id, titulo: e.titulo, fuente: e.fuente, prompt: e.prompt, ...cal, costo: tr.costo, turnos: tr.turnos, fin: tr.fin, texto: tr.texto,
      herramientas: tr.herramientas.map(t => ({ nombre: t.nombre, error: t.error, entrada: json(t.entrada).slice(0, 300) })), dir });
  }
  const out = path.join(R, 'evals', 'resultados');
  fs.mkdirSync(out, { recursive: true });
  const sufijo = solo ? `-${solo.replace(/[^\w,-]/g, '').replace(/,/g, '+')}` : '';
  let base = path.join(out, `${o.fecha}-${o.model}${sufijo}`);
  for (let n = 2; fs.existsSync(base + '.json'); n++) base = path.join(out, `${o.fecha}-${o.model}${sufijo}-${n}`); // nunca sobrescribe evidencia
  fs.writeFileSync(base + '.json', JSON.stringify({ ...o, resultados: res }, null, 2) + '\n');
  fs.writeFileSync(base + '.md', reporte(res, o));
  console.log(reporte(res, o));
}

if (require.main === module) main();
module.exports = { leerTranscripcion, calificar, contarPreguntas, prepararProyecto, huella, CALIFICADORES };
