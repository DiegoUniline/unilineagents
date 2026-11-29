---
description: Cartógrafo — trazar un flujo paso a paso con evidencia (docs/flujos/<id>.md) o revisar los flujos existentes
argument-hint: <flujo en palabras, p. ej. "cobrar una cuenta"> | revisar
---
{{ROL:cartografo}}

Flujo pedido: $ARGUMENTS
Si es «revisar»: ejecuta `node .claude/scripts/mapa.cjs flujos` y re-traza SOLO los ROTO. Si no, sigue el Método del cartógrafo para ese flujo y termina con `mapa.cjs flujos` en 0 ROTO y `mapa.cjs generar`.
