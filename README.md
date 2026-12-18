# cafe-origen-analitica

Motor de análisis de ventas de **Café Origen** (v0.2). Lee las ventas de `src/datos.js` y genera un reporte de negocio por consola, sin tener que abrir el código.

## Cómo ejecutarlo

Requiere [Node.js](https://nodejs.org/) (v18 o superior). Desde la carpeta del proyecto:

```bash
node src/reporte.js     # reporte completo de ventas
node src/verificar.js   # comprueba que ciclos y métodos dan el mismo resultado
node src/depurar.js     # reproduce los errores reportados y prueba que están corregidos
node src/medir.js       # cuenta las operaciones de cada función con 100 a 100.000 ventas
node src/lento.js       # diagnóstico del reporte de clientes recurrentes (tarda ~1 min)
node src/memoria.js     # cadena de métodos vs. un solo recorrido
node src/optimizar.js   # clientes recurrentes: original vs Set vs Map
node src/rendimiento.js # tiempo de cada función con 10.000 y 100.000 ventas y proyección a 1.000.000
```

## Qué preguntas responde

- ¿Cuánto se vendió en total, cuántas unidades y cuál es el ticket promedio?
- ¿Cuál fue la venta más grande?
- ¿Cuánto se vendió en cada ciudad?
- ¿Qué productos venden más unidades?
- ¿Cuáles son los 3 productos que más dinero generaron?
- ¿Cómo le fue a un día en particular (incluso si no hubo ventas)?
- ¿Qué clientes compraron más de una vez?

## Estructura

| Archivo | Para qué sirve |
|---|---|
| `src/datos.js` | Datos de ventas |
| `src/analitica.js` | Funciones de cálculo (indicadores, agrupaciones, rankings) |
| `src/reporte.js` | Reporte por consola |
| `src/verificar.js` | Pruebas: versión con ciclo vs. versión con métodos |
| `src/depurar.js` | Reproducción de errores reportados |
| `src/generador.js` | Genera `n` ventas de prueba con la estructura del Día 1 |
| `src/instrumentadas.js` | Funciones del motor con contador de operaciones |
| `src/medir.js` | Tabla de operaciones para varios tamaños de entrada |
| `src/lento.js` | Tiempos y estimaciones de `clientesRecurrentes` (O(n²)) |
| `src/memoria.js` | Recorridos, arreglos intermedios y tiempo de las dos versiones de `totalCiudad` |
| `src/rendimiento.js` | Mediciones de todas las funciones del motor y proyección a 1.000.000 de ventas |
| `RENDIMIENTO.md` | Informe de rendimiento v0.2: complejidad de cada función, proyección, riesgos y plan de optimización |
| `bitacora.md` | Decisiones, casos borde, depuración, predicciones y mediciones |
