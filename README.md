# uniline-agents (privado)

## Subir a GitHub (una vez)
```bash
(ya creado: github.com/DiegoUniline/unilineagents)
```

## Claude Code web / app (sin plugins)
Copiar `dist/proyecto/.claude/` y `dist/proyecto/AGENTS.md` a la raíz del repo del proyecto. Claude Code los carga solo al abrirlo.

## Claude Code
```
/plugin marketplace add DiegoUniline/unilineagents
/plugin install uniline-agents@uniline
```
Actualizar: `/plugin marketplace update uniline`

| Comando | Agente |
|---|---|
| `/iniciar` | prepara /docs y CLAUDE.md |
| `/disenar <sistema>` · `/modulo <m>` · `/proponer <m>` · `APROBADO <m>` | arquitecto |
| `/inventario` · `/auditar <m>` · `/reauditar` | auditor |
| `/cambio <qué>` · `/corregir <bug>` | desarrollador |
| `/probar <m\|todo>` | qa |
| `/respuestas P-001: A, …` · `/estado` | todos |

## Claude.ai
Settings → Capabilities → Skills: subir cada zip de `dist/claude-ai/zips/`.
Proyecto → Instrucciones: pegar `dist/claude-ai/instrucciones-proyecto.md`.

## ChatGPT
GPT personalizado → Instrucciones: `dist/chatgpt/instrucciones.md` · Conocimiento: `dist/chatgpt/uniline-conocimiento.md`.

## Lovable
Project settings → Knowledge: `dist/lovable/knowledge.md`. Copiar `dist/AGENTS.md` a la raíz del repo.

## Codex · Cursor · Gemini CLI · Windsurf
Copiar `dist/AGENTS.md` a la raíz del proyecto.

## Método completo
Ver `docs/metodo-uniline.md` (22 pasos: qué hace el agente, qué te pide y qué obtienes).

## Editar los agentes
Editar `core/`, `skills/`, `src/` → `node scripts/build.cjs` → `node scripts/test-guardian.cjs` → commit + push.


## AutoPrompter v2 · «Que la IA no sea una IA»

Skill transversal: `skills/autoprompter/SKILL.md`; comando: `/autoprompt <solicitud>`. Antes de construir comprueba contexto, objeta omisiones, identifica dependencias y dialoga decisiones materiales; después verifica y actualiza memoria. No interroga por tareas triviales.

- Detalle: `docs/auto-prompter-v2.md`.
- Prueba documental: `node scripts/test-autoprompter.cjs`.
- Para regenerar distribuciones: `node scripts/build.cjs`.
- Claude Code plugin: `/plugin marketplace update uniline`.
- En proyectos con `.claude/` copiada desde `dist/proyecto`, es necesario sincronizar los nuevos archivos, conservando instrucciones locales.


### Contrato visible AutoPrompter 2.1
Para toda solicitud nueva MATERIAL, la PRIMERA RESPUESTA VISIBLE antes de editar deberá mostrar: DIJISTE, ENTENDÍ, ESTO COMPROBÉ, ESTO DETECTÉ, ESTO PROPONGO, ESTO AFECTARÁ, ASÍ FUNCIONARÁ, NECESITO QUE DECIDAS y VERIFICARÉ. Después, seguir las decisiones pendientes sin repetir toda la plantilla. Consulta el contrato en `skills/autoprompter/SKILL.md`; no constituye una garantía determinista de cumplimiento.

## Uniline Agents v3 — conversación natural y UX/UI SaaS

- **AutoPrompter v3:** analiza internamente, explica lo necesario y adapta la profundidad al riesgo; nueve apartados ya NO son obligatorios en el diálogo.
- **ux-ui-jerarquia-saas:** dirección visual, jerarquía operativa, tokens y componentes existentes, modo claro/oscuro, responsive y WCAG 2.2. No reemplaza `sistema-diseno` de cada proyecto.
- **contexto-eficiente:** recuperación progresiva, menos lecturas duplicadas y uso selectivo de skills.
- **continuidad-proyecto:** checkpoint versionado de decisiones, pruebas y dependencias entre sesiones.
- **evaluacion-agente:** escenarios y métricas para medir comportamiento con Claude real.

Para sincronizar salidas de Claude Code, Claude.ai, ChatGPT y otras plataformas, ejecutar `node scripts/build.cjs`; validar con `node scripts/test-autoprompter.cjs` y `node scripts/test-guardian.cjs`. En proyectos que copiaron `.claude`, sincronizar esa carpeta sin borrar reglas particulares. El plugin instalado puede requerir actualización y una sesión nueva.

Los documentos principales se mantienen por proyecto; las skills se cargan bajo demanda. Las pruebas de presencia no demuestran calidad UX real ni ahorro de tokens medido.

## Supabase SaaS Enterprise y Auditor de Evaluación

La skill `skills/supabase-saas-enterprise/SKILL.md` especializa a los agentes en PostgreSQL, Auth, RLS, Data API/RPC, Realtime, caché, concurrencia, Edge Functions, Storage, operaciones, migraciones, backups, colas, POS y procesos empresariales. **Reutiliza la skill oficial** `supabase` y los módulos especializados existentes; las referencias se leen bajo demanda para ahorrar contexto.

El rol `evaluador` y el comando `/evaluar <agente|skill|módulo>` auditan resultados reales, omisiones, suposiciones, continuidad, eficiencia y pruebas. Siempre distinguen tests estáticos, simulaciones y evaluaciones ejecutadas con el modelo.

Actualización de paquetes: `node scripts/build.cjs`; pruebas `node scripts/test-supabase-enterprise.cjs` y `node scripts/test-guardian.cjs`. No modifica esquemas, datos ni aplicaciones de clientes.

## Mobile UX Architect y objetivo de calidad 9.5/10

- `mobile-ux-architect`: experiencia táctil empresarial, textos completos, listas compactas, teclado, safe area, responsive, claros/oscuros y accesibilidad, sin afectar el escritorio ni reglas de negocio.
- `evaluacion-ux-movil`: rúbrica 100 puntos por pantalla, con evidencia/cobertura y bloqueos; jamás puntuar 100 por defecto.
- `/calidad`: auditor independiente para comprobar las áreas de Uniline Agents y preparar un expediente de pruebas.
- `continuidad-proyecto/references/checkpoint-esquema.md`: memoria versionada de reglas y dependencias.
- `node scripts/quality-gate.cjs reporte.json`: validador de evidencia y cobertura; no evalúa por sí solo Claude ni autentica las fuentes externas.
- `node scripts/test-quality-gate.cjs`: pruebas unitarias sobre expedientes SIMULADOS.

El objetivo de 95/100 por competencia **requiere evaluaciones reales** con resultados observables; las pruebas de CI sólo validan integración y reglas técnicas. Ver `docs/calidad-95.md`.

### AutoPrompter v3.1: seis apartados visibles
En cambios IMPORTANTES, después de investigar y antes de editar, Claude debe mostrar **ENTENDÍ / COMPROBÉ / PROPONGO / TAMBIÉN AFECTARÁ / RESULTADO / NECESITO QUE DECIDAS**. Breve en cada sección y sin los nueve encabezados. Preguntas posteriores no repiten toda la estructura; tareas triviales exentas. Ver `docs/auto-prompter-v2.md`. Este contrato es instruccional, no una garantía determinista de ejecución.

## Clasificación causal de auditorías — objetivo 9.5 sin notas ficticias
La skill `clasificacion-hallazgos` separa defectos confirmados o inferidos, riesgos de arquitectura, decisiones empresariales pendientes, recomendaciones, brechas de pruebas, desviaciones de proceso y falsos positivos. Asigna responsabilidades a arquitectura, desarrollo, QA, auditoría y negocio con evidencia. No penalizar preferencias técnicas/comerciales no aprobadas; no encubrir fallos de seguridad bajo una decisión pendiente. Usar `/evaluar` o `/calidad` y consultar `docs/criterios-auditoria-causal.md`. Criterio: calidad > velocidad; 9.5/10 se demuestra, no se impone.

## Memoria asociativa por módulo
La skill `memoria-asociativa` y el router `node .claude/scripts/contexto.cjs route ventas --risk normal` descubren rutas, no leen todo el repositorio. Con `--risk high` amplían relaciones; `check --base HEAD~1` señala documentación potencialmente obsoleta. Un índice sin vínculos no prueba ausencia de efectos. Conserva fuentes y decisiones al consolidar cambios. El ahorro real de tokens requiere medición. Ver `docs/memoria-asociativa.md`.

## Aprendizaje comprobable de errores (objetivo 9.5)
La skill `aprendizaje-verificable` convierte fallos comprobados en incidentes `docs/incidentes/INC-XXX.md` con causa, evidencia reproducible anterior al arreglo, caso de regresión y revisión independiente. La plantilla `calidad/aprendizajes.json` registra hallazgos y `calidad/verificar-entrega.cjs` exige prueba vigente + evidencia para `verified` y bloquea críticas/altas abiertas. Se conserva el mapa `memoria-asociativa` sin copiar todos los módulos. **Los controles estáticos, CI y registro vacío no garantizan ausencia de fallos ni nota 9.5:** QA debe buscar defectos no registrados y un auditor revisar adaptadores reales.

## Un solo lugar para editar · plantilla espejo
Todo se edita aquí. `DiegoUniline/uniline-plantilla` es un espejo de `dist/plantilla`: su workflow `espejo-plantilla.yml` la iguala a diario (o a mano desde Actions) y publica en su `main`. Los workflows de la plantilla no se copian solos (GitHub no deja que Actions los cambie); si cambias `templates/plantilla/*.yml`, actualízalos a mano allá. Los proyectos siguen recibiendo cambios por el PR semanal de `.uniline/sync.cjs`.

## Memoria automática, instintos, presupuesto y seguridad de configuración
- **Hook `Stop` (`hooks/memoria.cjs`):** si hay cambios de código más nuevos que `docs/00-estado.md` y `docs/bitacora.md`, pide actualizarlos antes de cerrar. Bloquea una sola vez por turno.
- **Instintos (`scripts/instintos.cjs`, `docs/instintos.json`):** patrones con confianza (0.3 → +0.2 por evidencia, −0.3 si se contradicen). Los ≥ 0.7 se cargan al iniciar sesión. Detalle en `aprendizaje-verificable`.
- **`/presupuesto` (`scripts/presupuesto.cjs`):** estima cuánto contexto entra siempre y qué skills pesan más.
- **`/seguridad-config` (`scripts/revisar-config.cjs`):** revisa hooks, permisos, servidores MCP y secretos en configuración; sale con código 1 si hay hallazgos ALTA.

Pruebas: `node scripts/build.cjs && node scripts/test-mejoras.cjs`.

## Mapa de impacto (cerebro chico)
`scripts/mapa.cjs` lee el código sin IA (tablas, funciones SQL, triggers, RPC, Edge Functions, imports) y las secciones de `docs/modulos/` y `docs/decisiones.md`.
- `generar` → `docs/contexto/mapa.md` (≈700 tokens en mesa-pro, se carga al iniciar sesión) y el detalle en `.claude/cache/mapa.json` (no se versiona).
- `impacto <archivo|tabla|función|edge-function>` → qué código, funciones SQL y triggers se afectan y las **secciones exactas** a leer.
- Se rehace solo: el hook `Stop` y cualquier consulta lo regeneran si el código cambió.
- Medición en mesa-pro (10 cambios reales, estimado por caracteres): ≈125,700 tokens leyendo el módulo principal completo → ≈35,400 con mapa (−72%). Detecta dependencias de código; las reglas de negocio siguen en los docs.

## Evals reales de los agentes (con el modelo de verdad)
`scripts/eval-agentes.cjs` corre a Claude real (`claude -p`) sobre una copia de `dist/plantilla` (+ `evals/fixtures/*`) con los hooks, skills y CLAUDE.md de Uniline, y califica con criterios deterministas lo que el agente HIZO: herramientas usadas, archivos tocados y respuesta. Escenarios en `evals/escenarios.json`, cada uno con la regla que mide (`fuente`).
- Correr: `node scripts/build.cjs && node scripts/eval-agentes.cjs --model opus [--solo E1,E3] [--repeticiones 3] [--tope 15]`. **Cuesta tokens reales**: no se corre en CI.
- Resultados: `evals/resultados/<fecha>-<modelo>.md|json`.
- Los calificadores se prueban sin modelo en CI: `node scripts/test-eval-agentes.cjs`.

## Color UX (paletas medidas, no a ojo)
`skills/color-ux`: método de color para apps de negocio (80–90 % neutros, marca, un acento, 4 estados con base/soft/strong separados de la marca, claro y oscuro) + `scripts/colores.cjs`: `generar --marca '#hex' [--css]` arma la paleta con todos los pares ≥ 4.5:1 (OKLCH, conserva la marca si alcanza) y `revisar` mide las variables CSS del proyecto (hex/rgb/hsl/oklch/shadcn/var(), claro y oscuro) y avisa de paletas de plantilla y estados que se confunden con la marca. Pruebas: `node scripts/test-color-ux.cjs`. Eval real E8.
