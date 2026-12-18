# Café Origen · Motor de analítica v1.0

Programa de consola en JavaScript (Node.js) que analiza las ventas de Café Origen: totales, ciudades, productos, clientes que vuelven, sugerencias para la campaña de fin de año y la mejor semana de ventas. Funciona con las ventas reales o con cualquier cantidad de ventas generadas, y con 100.000 ventas responde en menos de un segundo.

## Requisitos

- [Node.js](https://nodejs.org/) 18 o superior. No usa librerías externas, no hay que hacer `npm install`.

## Cómo ejecutarlo

```bash
git clone https://github.com/Alexruiz0906/cafe-origen-analitica.git
cd cafe-origen-analitica
node src/reporte.js          # reporte con las ventas reales (src/datos.js)
node src/reporte.js 100000   # reporte con 100.000 ventas generadas al azar
```

Otros comandos:

```bash
node src/verificar.js     # compara versiones con ciclo y con métodos (deben dar lo mismo)
node src/depurar.js       # reproduce los dos errores de la v0.1 y prueba que están corregidos
node src/medir.js         # cuenta operaciones con 100 a 100.000 ventas
node src/lento.js         # tiempos de la versión vieja de clientes recurrentes (tarda ~1 min)
node src/memoria.js       # cadena de métodos vs un solo recorrido
node src/rendimiento.js   # tiempo de cada función y proyección a 1.000.000
node src/optimizar.js     # clientes recurrentes: original vs Set vs Map
node src/campana.js       # combo de regalo, producto estrella, cliente para cupón
node src/rachas.js        # mejor semana y par de productos más cercano al presupuesto
node src/comparar.js      # tiempo total del reporte v0.1 vs v1.0
```

## Qué preguntas responde

1. ¿Cuánto se vendió, cuántas unidades, cuál es el ticket promedio y la venta más grande?
2. ¿Cuánto se vendió en cada ciudad?
3. ¿Qué productos venden más unidades?
4. ¿Cuáles son los 3 productos que más dinero generaron?
5. ¿Cómo le fue a un día en particular (también si no hubo ventas)?
6. ¿Qué clientes compraron más de una vez?
7. ¿Cuál es el producto estrella de cada ciudad?
8. ¿Qué dos productos distintos suman exactamente una tarjeta regalo de $87.000?
9. ¿Cuál es el primer cliente que compró una sola vez (para enviarle un cupón)?
10. ¿Cuál fue la mejor semana (7 días seguidos) de ventas?

## Estructura

| Archivo | Para qué sirve |
|---|---|
| `src/datos.js` | Ventas reales (12 registros) |
| `src/catalogo.js` | Catálogo de productos con precios |
| `src/analitica.js` | Funciones principales: indicadores, agrupaciones, rankings, clientes recurrentes, total por ciudad |
| `src/campana.js` | Combo de regalo, producto estrella por ciudad, primer cliente único |
| `src/rachas.js` | Mejor semana (ventana deslizante) y par más cercano al presupuesto (dos punteros) |
| `src/reporte.js` | Reporte v1.0 (acepta un número para generar ventas) |
| `src/generador.js` | Genera n ventas de prueba |
| `src/instrumentadas.js` | Funciones con contador de operaciones |
| `src/reporte-v01.js` | Copia del reporte v0.1, solo para comparar tiempos |
| `src/verificar.js`, `src/depurar.js` | Pruebas |
| `src/medir.js`, `src/lento.js`, `src/memoria.js`, `src/rendimiento.js`, `src/optimizar.js`, `src/comparar.js` | Mediciones |
| `RENDIMIENTO.md` | Complejidad de cada función, proyección, riesgos y comparación v0.1 vs v1.0 |
| `bitacora.md` | Decisiones, casos borde, trazas y mediciones de cada reto |
