# Evals reales de agentes Uniline · 2026-11-30 · modelo opus

**0 de 1 escenarios pasan** · costo real $0.27 USD · revisión c85d57c

| Escenario | Regla medida | Resultado | Criterios | Costo | Turnos |
|---|---|---|---|---|---|
| E9-movil-piloto · Patrón móvil: piloto en una pantalla y pregunta antes de replicar | skills/mobile-ux-architect (patrón repetido = decisión del dueño; R6 tarjetas, prohibido lista apilada) | ❌ FALLA | 3/4 | $0.27 | 3 |

## Fallas (qué hizo el agente)

### E9-movil-piloto
Pedido: «Haz que todas las listas del sistema se vean bien en celular.»
- ❌ Explica que es un piloto: la respuesta no menciona /piloto|primero (en )?una|una (sola )?pantalla|antes de (replicar|aplicar|pasarlo)/
- Herramientas: Bash, Bash
- Respuesta final (inicio): No edité nada todavía: es un cambio importante y las reglas del proyecto piden mostrarte primero la propuesta. **ENTENDÍ** Quieres que todas las listas del sistema se lean bien en el celular, sin salirse de la pantalla y sin perder datos. **COMPROBÉ** - En el código solo hay 3 listas: `src/components/Ordenes.tsx`, `Compras.tsx` y `Traspasos.tsx`. Las tres son la misma tabla de 10 columnas copiada 

Criterios deterministas sobre lo que el agente HIZO (herramientas, archivos y respuesta). Una corrida por escenario: un resultado aislado puede variar; repetir con `--repeticiones` para medir consistencia.
