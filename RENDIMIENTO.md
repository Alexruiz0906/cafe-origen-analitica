# Informe de rendimiento — Motor de analítica Café Origen v0.2

Este documento describe cuánto tiempo y cuánta memoria usa cada función del motor a medida que crece el número de ventas. Todo lo que dice se basa en mediciones que se pueden repetir.

**Cómo se midió**
- Datos: `src/generador.js` crea `n` ventas al azar con la estructura del Día 1 (5 productos, 5 ciudades, clientes entre `C01` y `C⌊n/3⌋`, cantidad de 1 a 5).
- Operaciones: `node src/medir.js` (funciones instrumentadas con un contador).
- Tiempos: `node src/rendimiento.js` mide el promedio de 50 ejecuciones con 10.000 ventas (3 para `clientesRecurrentes`) y de 10 con 100.000, después de una ejecución de calentamiento. Detalle de `clientesRecurrentes`: `node src/lento.js`. Detalle de `totalCiudad`: `node src/memoria.js`.
- Equipo: Linux, Node.js v22. Los milisegundos cambian según la máquina y entre ejecuciones; lo que importa es **cómo crecen**.

**Notación.** `n` = número de ventas. `c` = ciudades distintas, `p` = productos distintos, `m` = ventas que pasan un filtro (de una ciudad o de un día), `r` = clientes recurrentes. Todos son ≤ n. El espacio es la memoria **adicional** que usa la función, sin contar el arreglo `ventas` que recibe.

## 1. Clasificación de las funciones

| Función | Qué hace | Tiempo | Espacio | Justificación (código) | Medido con 10.000 ventas |
|---|---|---|---|---|---|
| `valorVenta` | `cantidad × precio` de una venta | O(1) | O(1) | Una multiplicación, sin ciclos. | — (lo usan las demás) |
| `normalizar` | Quita espacios, tildes y mayúsculas a un texto | O(1)* | O(1)* | Depende del largo del texto, no de `n`; los nombres de ciudad son cortos. | — (lo usan las demás) |
| `primeraVenta` | Devuelve la venta en la posición 0 | O(1) | O(1) | Acceso directo `ventas[0]`, sin ciclo. | 1 operación · 0,001 ms |
| `totalVendido` | Suma el valor de todas las ventas | O(n) | O(1) | Un `for...of`, una visita por venta; solo un acumulador. | 10.000 operaciones · 0,234 ms |
| `unidadesVendidas` | Suma las unidades | O(n) | O(1) | Un `for...of`; un acumulador. | 0,041 ms |
| `ventaMayor` | Venta de mayor valor | O(n) | O(1) | Un ciclo con una comparación por venta (2n pasos → O(n)); guarda una referencia. | 20.000 operaciones · 0,121 ms |
| `ticketPromedio` | Total ÷ ventas con cantidad > 0 | O(n) | O(1) | Un ciclo para contar + `totalVendido` = 2n → O(n). | 0,076 ms |
| `ventasPorCiudad` | Total de una ciudad (versión con ciclo) | O(n) | O(1) | Un ciclo; normaliza la ciudad de la venta **y la buscada** en cada vuelta (2 normalizaciones por venta, por eso es la lineal más lenta). | 4,7 ms |
| `totalVendidoM` | `totalVendido` con `map` + `reduce` | O(n) | O(n) | Dos recorridos (2n → O(n)); `map` crea un arreglo de n valores. | 0,168 ms |
| `unidadesVendidasM` | `unidadesVendidas` con `reduce` | O(n) | O(1) | Un recorrido; `reduce` no crea arreglos. | 0,071 ms |
| `ventasPorCiudadM` | Total de una ciudad con `filter` + `map` + `reduce` | O(n) | O(m) → O(n) | `filter` recorre n; `map` y `reduce` recorren m ≤ n. Crea dos arreglos de m. | 1,9 ms |
| `totalCiudadCadena` | Total de una ciudad con `map` → `filter` → `map` → `reduce` | O(n) | O(n) | 4 recorridos (n + n + m + m ≤ 4n → O(n)); crea 3 arreglos (n, m, m) y una copia de cada venta. | 24.040 elementos visitados · 2,2 ms |
| `totalCiudadUnaPasada` | Total de una ciudad en un solo ciclo | O(n) | O(1) | Un recorrido; solo `buscada` y `total`. **Es la versión que usa el motor.** | 10.000 elementos visitados · 2,0 ms |
| `totalPorCiudad` | `{ ciudad: total }` | O(n) | O(c) → O(n) peor caso | Un `reduce`; leer/escribir una clave del objeto es O(1). El objeto tiene una clave por ciudad: con 5 ciudades es casi constante, pero si cada venta tuviera una ciudad distinta tendría n claves. | 10.000 operaciones · 2,7 ms |
| `nombresCiudades` | `{ clave: nombre legible }` | O(n) | O(c) → O(n) peor caso | Un `reduce`; una clave por ciudad. | 3,3 ms |
| `unidadesPorProducto` | `{ producto: unidades }` | O(n) | O(p) → O(n) peor caso | Un `reduce`; una clave por producto. | 0,296 ms |
| `rankingPorUnidades` | Productos ordenados por unidades | O(n + p log p) → O(n) con p fijo; O(n log n) peor caso | O(p) → O(n) peor caso | Agrupa (O(n)) y ordena p productos (O(p log p)). Crea objeto + `entries` + lista + copia `[...]`. | 0,290 ms |
| `topProductosPorValor` | Los k productos que más dinero generaron | O(n + p log p) → O(n) con p fijo; O(n log n) peor caso | O(p) → O(n) peor caso | Igual que el ranking, más `slice(0, k)`. La copia `[...]` evita modificar los datos originales. | 0,308 ms |
| `ventasDelDia` | Resumen de una fecha | O(n) | O(m) → O(n) peor caso | `filter` recorre n; el resto recorre m. `filter` y `totalVendidoM` crean arreglos de m. | 0,111 ms |
| Periodo del reporte (`reporte.js`) | Primera y última fecha | O(n log n) | O(n) | `ventas.map(fecha).sort()`: crea un arreglo de n fechas y lo ordena. | 1,7 ms |
| `clientesRecurrentes` | Clientes con más de una compra | **O(n²)** (peor caso O(n³)) | O(r) → O(n) | Ciclo dentro de ciclo: n(n − 1)/2 comparaciones. Además `recurrentes.includes` recorre otro arreglo en cada coincidencia, que en el peor caso lleva el total a O(n³) (ver bitácora, MiniReto 6). | 49.995.000 comparaciones · 304,6 ms |
| `generarVentas` | Crea n ventas de prueba | O(n) | O(n) | Un ciclo de n; el resultado mismo ocupa n. | — (herramienta de prueba) |
| Versiones `...Contado` | Igual que la original, con contador | Igual que la original | Igual que la original | El contador es un solo objeto: O(1) extra. | Ver `medir.js` |

\* Si se mide contra el largo `L` del texto sería O(L), pero `L` no crece con el número de ventas.

**Comprobación de las clases con los números** (`medir.js` y `lento.js`):
- Lineales: al multiplicar `n` por 10, las operaciones se multiplican exactamente por 10 (100 → 1.000 → 10.000 → 100.000).
- Constante: `primeraVenta` hace 1 operación con cualquier `n`.
- Cuadrática: al duplicar `n`, el tiempo de `clientesRecurrentes` se multiplica por ~4 (x3,86, x3,79, x3,93 entre 2.000 y 16.000).

## 2. Proyección para 1.000.000 de ventas

Cálculo a partir de las mediciones, según la clase de cada función:
- **O(1):** igual que con 10.000.
- **O(n):** `t(1.000.000) = t(100.000) × 10`.
- **O(n log n):** `t(1.000.000) = t(100.000) × (10⁶ · log 10⁶) / (10⁵ · log 10⁵) = t(100.000) × 12`.
- **O(n²):** `t(1.000.000) = t(10.000) × (10⁶ / 10⁴)² = t(10.000) × 10.000`.

| Función | 10.000 | 100.000 | 1.000.000 (proyección) |
|---|---:|---:|---:|
| `primeraVenta` | 0,001 ms | — | 0,001 ms |
| `unidadesVendidas` | 0,041 ms | 0,128 ms | 1,3 ms |
| `ticketPromedio` | 0,076 ms | 0,248 ms | 2,5 ms |
| `totalVendido` | 0,234 ms | 0,329 ms | 3,3 ms |
| `unidadesVendidasM` | 0,071 ms | 0,646 ms | 6,5 ms |
| `ventaMayor` | 0,121 ms | 0,944 ms | 9,4 ms |
| `ventasDelDia` | 0,111 ms | 1,1 ms | 11,3 ms |
| `totalVendidoM` | 0,168 ms | 2,4 ms | 24,4 ms |
| `rankingPorUnidades` | 0,290 ms | 2,9 ms | 28,8 ms |
| `unidadesPorProducto` | 0,296 ms | 2,9 ms | 29,0 ms |
| `topProductosPorValor` | 0,308 ms | 3,4 ms | 33,7 ms |
| `totalCiudadUnaPasada` | 2,0 ms | 17,8 ms | 178,2 ms |
| `ventasPorCiudadM` | 1,9 ms | 20,6 ms | 205,7 ms |
| Periodo del reporte | 1,7 ms | 19,8 ms | 237,8 ms |
| `totalPorCiudad` | 2,7 ms | 27,1 ms | 271,5 ms |
| `nombresCiudades` | 3,3 ms | 33,0 ms | 329,6 ms |
| `totalCiudadCadena` | 2,2 ms | 33,0 ms | 329,5 ms |
| `ventasPorCiudad` | 4,7 ms | 45,9 ms | 458,5 ms |
| **`clientesRecurrentes`** | **304,6 ms** | 41,3 s (medido en `lento.js`) | **≈ 51 min** |

Cruce con el MiniReto 6: desde la medición de 16.000 ventas (833 ms) la proyección daba ≈ 54 min. Las dos estimaciones coinciden: **entre 50 minutos y una hora**. Con 100.000 ventas el valor real (41,3 s) fue algo mayor que el estimado (32,5 s), así que la cifra para un millón puede quedarse corta.

**Lectura para el negocio:** todo el reporte actual (secciones 1 a 5) tardaría bastante menos de 2 segundos con un millón de ventas. Si se agrega el reporte de clientes recurrentes tal como está, el total pasa a **cerca de una hora**.

## 3. Riesgos

Criterio para ordenarlas, de mayor a menor riesgo cuando crecen los datos:
1. **Clase de crecimiento del tiempo** (lo que más pesa): O(n²) ≫ O(n log n) > O(n) > O(1). Una función cuadrática se vuelve inutilizable; una lineal solo se vuelve un poco más lenta.
2. **Memoria adicional:** O(n) es un riesgo en el servidor del marketplace, que tiene memoria limitada; O(1) no.
3. **Constante medida:** entre funciones de la misma clase, la que tarda más con 1.000.000.

| # | Función | Tiempo | Espacio | 1.000.000 | Por qué está en este lugar |
|---|---|---|---|---|---|
| 1 | **`clientesRecurrentes`** | O(n²) (peor O(n³)) | O(n) | ≈ 51 min | La única que no escala. Duplicar los datos cuadruplica el tiempo. Es la que "se queda pensando". |
| 2 | Periodo del reporte (`sort` de fechas) | O(n log n) | O(n) | ≈ 238 ms | Crece un poco más rápido que lineal y copia todas las fechas. Se puede hacer en O(n) con mínimo y máximo. |
| 3 | `rankingPorUnidades`, `topProductosPorValor` | O(n) con p fijo; O(n log n) peor caso | O(p) | ≈ 30 ms | Ordenan; si el catálogo creciera mucho, el `sort` y las copias empezarían a pesar. Hoy son rápidas. |
| 4 | `totalCiudadCadena` | O(n) | O(n) | ≈ 330 ms | Lineal, pero crea 3 arreglos y una copia de cada venta: con un millón de ventas, un millón de objetos extra en memoria. Ya no la usa el motor. |
| 5 | `ventasPorCiudadM`, `totalVendidoM`, `ventasDelDia` | O(n) | O(n) / O(m) | 11–206 ms | Lineales en tiempo pero crean arreglos intermedios. |
| 6 | `ventasPorCiudad`, `nombresCiudades`, `totalPorCiudad`, `unidadesPorProducto` | O(n) | O(1) / O(c) / O(p) | 29–459 ms | Lineales y con poca memoria. `ventasPorCiudad` es la más lenta porque normaliza dos textos por venta. |
| 7 | `totalCiudadUnaPasada`, `totalVendido`, `ventaMayor`, `ticketPromedio`, `unidadesVendidas`, `unidadesVendidasM` | O(n) | O(1) | 1–178 ms | Lineales, un solo recorrido, sin memoria extra. Sin riesgo. |
| 8 | `primeraVenta`, `valorVenta`, `normalizar` | O(1) | O(1) | constante | No dependen de `n`. |

## 4. Plan de optimización (sin implementar todavía)

**Función:** `clientesRecurrentes`, la de mayor riesgo.

**¿Qué trabajo se repite?**
- Para cada venta `i`, el ciclo interno vuelve a recorrer **todas las ventas siguientes** buscando el mismo cliente. Las ventas del final se leen n veces en total: el motor "olvida" lo que ya vio y lo vuelve a buscar.
- Cada vez que encuentra una coincidencia, `recurrentes.includes` **vuelve a recorrer** la lista de recurrentes para no repetir clientes. Es una segunda búsqueda lineal metida dentro del doble ciclo.

**¿Qué información se podría guardar para no buscarla de nuevo?**
- Mientras se recorren las ventas **una sola vez**, se puede llevar un **registro de cuántas veces ha aparecido cada cliente**: un objeto o un `Map` `{ cliente: compras }`, o un `Set` de "clientes ya vistos". Saber si un cliente ya se vio es una consulta de tiempo constante en lugar de un recorrido.
- Para no repetir clientes en el resultado, en vez de `includes` sobre un arreglo, se puede guardar un **`Set` de recurrentes** (también con consulta constante), o simplemente al final quedarse con los clientes cuyo conteo es mayor que 1.

**Efecto esperado:** se pasa de comparar cada venta con todas las demás (n²/2 comparaciones) a **visitar cada venta una vez**: tiempo O(n), memoria O(k), donde k = clientes distintos. Con 1.000.000 de ventas, el reporte pasaría de cerca de una hora a una fracción de segundo, al nivel de las otras funciones lineales de la tabla.

**Cómo se validará (MiniReto 9):** debe seguir devolviendo `C01, C02, C03` con los datos del Día 1, dar el mismo resultado que la versión actual con el generador, y repetir la tabla de tiempos de `lento.js` mostrando que al duplicar `n` el tiempo se duplica (no se cuadruplica).

**Otras mejoras de menor prioridad:**
- Periodo del reporte: buscar la fecha mínima y la máxima en un recorrido, en vez de ordenar todas las fechas (de O(n log n) a O(n) en tiempo y de O(n) a O(1) en memoria).
- `ventasPorCiudad`: normalizar la ciudad buscada una sola vez, fuera del ciclo, como ya hace `totalCiudadUnaPasada`.
