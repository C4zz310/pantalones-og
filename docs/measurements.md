# Sistema de Medidas y Patronaje — Pantalones Studio

## Principio de Confección
El sistema separa explícitamente tres magnitudes en centímetros (`cm`):
1. **Medidas Corporales (`body`)**: Referencia anatómica de la talla seleccionada (`XS`, `S`, `M`, `L`, `XL`, `XXL`), editable desde la tabla `size_charts` en PostgreSQL. La talla **M** actúa como referencia inicial.
2. **Holgura de Confección (`ease`)**: Amplitud adicional (o reducción controlada en `Skinny`/`Slim`) propia de cada uno de los **12 cortes** (`garment_patterns`).
3. **Medidas de Prenda Terminada (`finished`)**: Resultado real sobre el que se calcula el patrón 2D SVG (`body + ease`).

## Los 12 Parámetros Geométricos
- Contorno de cintura, contorno de cadera, tiro delantero, tiro trasero.
- Largo total, largo de entrepierna.
- Ancho de muslo, ancho de rodilla, ancho de bajo.
- Altura de pretina/cintura, posición de rodilla, altura de cadera.

Cuando el usuario modifica manualmente cualquier slider o campo numérico, la bandera `isCustomMeasurements` pasa a `true` para identificar la prenda como **Personalizada**.
