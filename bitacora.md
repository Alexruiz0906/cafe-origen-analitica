# Bitácora — cafe-origen-analitica

## Diccionario de datos

Fuente: arreglo `ventas` en `src/datos.js` (12 registros). Cada registro es una línea de venta: un cliente compra un producto en una fecha.

| Propiedad  | Tipo              | Significado                                                                 | Ejemplo                |
|------------|-------------------|-----------------------------------------------------------------------------|------------------------|
| `id`       | `number` (entero) | Identificador único de la venta. Es consecutivo (1 a 12).                   | `5`                    |
| `fecha`    | `string`          | Fecha de la venta en formato ISO `AAAA-MM-DD`. Es texto, no un objeto `Date`. | `"2026-09-03"`         |
| `cliente`  | `string`          | Código del cliente (`C` + dos dígitos). Un cliente puede tener varias ventas. | `"C01"`                |
| `producto` | `string`          | Nombre del producto. En los cafés incluye el origen y el peso.              | `"Origen Huila 500 g"` |
| `ciudad`   | `string`          | Ciudad de la venta. Se escribe sin tildes (`Medellin`, `Bogota`).           | `"Cali"`               |
| `cantidad` | `number` (entero) | Unidades del producto vendidas en esa venta.                                | `2`                    |

Notas:
- No hay campo de precio, así que con estos datos solo se pueden analizar unidades, no ingresos.
- Hay dos tipos de producto: café (`Origen Huila 500 g`, `Origen Narino 250 g`, `Origen Sierra 500 g`) y accesorios (`Prensa francesa`, `Molino manual`).

## Casos borde detectados


### 1. Venta con `cantidad: 0`
- Dónde: la venta `id: 8` (cliente C06, Origen Huila 500 g, Cali).
- Riesgo: una venta de 0 unidades no es una venta real (puede ser un error de captura o una venta anulada). Si la cuento, se inflan el número de ventas y el número de clientes: C06 aparecería como cliente aunque no compró nada.
- Decisión: solo cuento como válidas las ventas con `cantidad > 0`. La venta 8 queda fuera de los conteos y la reporto aparte como registro excluido. También rechazo cantidades negativas o que no sean un número entero.

### 2. Clientes que se repiten
- Dónde: C01 aparece en las ventas 1, 4 y 11; C02 en las ventas 2 y 7; C03 en las ventas 3 y 9.
- Riesgo: los datos no tienen errores, pero hay una trampa en el análisis: el número de ventas (12) no es el número de clientes. Si uso `ventas.length` como "clientes", cuento de más.
- Decisión: para contar clientes, cuento los códigos únicos (`new Set(ventas.map(v => v.cliente)).size`). Hay 8 clientes en total y 7 si excluyo la venta de cantidad 0 (C06). Las métricas "ventas", "unidades" y "clientes" las calculo por separado.

## Minireto 3 — Métodos de arreglo, agrupaciones y rankings

Regla: cada versión con métodos debe dar el mismo resultado que el ciclo que reemplaza. `node src/verificar.js` compara cada par con los datos de `datos.js`, con datos extra con casos borde (`"Bogotá "`, `" MEDELLÍN"`) y con un arreglo vacío. Resultado: todo **OK**.

Normalización de ciudades: `normalizar(texto)` hace `trim()`, quita tildes (`normalize("NFD")`) y pasa a minúsculas, así `"Bogotá"`, `"Bogotá "` y `"bogota"` caen en el mismo grupo. La uso también en `ventasPorCiudad` (versión con ciclo) para que ambas versiones comparen igual.

| Función | ¿Qué recorro? | ¿Qué filtro? | ¿Qué transformo? | ¿Qué acumulo? | ¿Cómo agrupo? |
|---|---|---|---|---|---|
| `totalVendidoM` | Todas las ventas | Nada | Cada venta → su valor (`map(valorVenta)`) | Suma de valores (`reduce`, inicial 0) | No agrupo |
| `unidadesVendidasM` | Todas las ventas | Nada | Nada (leo `cantidad`) | Suma de unidades (`reduce`, inicial 0) | No agrupo |
| `ventasPorCiudadM` | Todas las ventas | Solo las de la ciudad pedida (normalizada) | Venta → valor | Suma de valores | No agrupo (una sola ciudad) |
| `totalPorCiudad` | Todas las ventas | Nada | Ciudad → nombre normalizado; venta → valor | Valor sumado en `grupos[ciudad]` | Objeto diccionario, clave = ciudad normalizada |
| `unidadesPorProducto` | Todas las ventas | Nada | Producto → nombre sin espacios extra | Unidades sumadas en `grupos[producto]` | Objeto diccionario, clave = producto |
| `rankingPorUnidades` | Las entradas de `unidadesPorProducto` (`Object.entries`) | Nada | `[producto, unidades]` → `{ producto, unidades }` | Nada | Ya agrupado; copio con `[...]` y ordeno con `sort((a, b) => b.unidades - a.unidades)` |
| `topProductosPorValor(ventas, k)` | Todas las ventas, luego las entradas del diccionario | Me quedo con los `k` primeros (`slice(0, k)`) | Venta → valor; entrada → `{ producto, total }` | Valor sumado por producto | Diccionario por producto; copio con `[...]`, ordeno de mayor a menor y corto. El arreglo `ventas` original no se modifica (lo comprueba `verificar.js`). |

Resultados con `datos.js`:
- Total por ciudad: Medellín 356.000 · Bogotá 276.000 · Cali 185.000 · Pereira 168.000.
- Ranking por unidades: Origen Huila 500 g (7), Origen Nariño 250 g (6), Origen Sierra 500 g (5), Prensa francesa (2), Molino manual (1).
- Top 3 por valor: Origen Huila 500 g (294.000), Origen Sierra 500 g (225.000), Prensa francesa (190.000).

## Minireto 4 — Reporte v0.1 y depuración

Los dos errores se reproducen con `node src/depurar.js`, que corre la versión preliminar (con el error) y la v0.1 con la misma entrada.

### Error 1: Bogotá aparece dos veces
- **Síntoma:** en ventas por ciudad, Bogotá sale en dos grupos con totales separados.
- **Entrada que lo produce:** ventas con `ciudad: "Bogotá"` y `ciudad: "Bogotá "` (espacio al final). En `datos.js` pasa lo mismo con `"Medellín"` y `"medellín"`.
- **Hipótesis:** la agrupación usa el texto de la ciudad tal cual como clave del objeto, y `"Bogotá" !== "Bogotá "`.
- **Prueba realizada:** imprimí con `console.log(Object.keys(...))` las claves de la versión preliminar: `['Medellín', 'Bogotá', 'Cali', 'medellín', 'Pereira', 'Bogotá ']`.
- **Causa:** las claves del diccionario no se normalizan (espacios, mayúsculas, tildes).
- **Corrección:** `totalPorCiudad` agrupa por `normalizar(v.ciudad)` (`trim` + sin tildes + minúsculas). Claves en v0.1: `['medellin', 'bogota', 'cali', 'pereira']`. El reporte muestra el nombre legible con `nombresCiudades`.

### Error 2: ticket promedio da NaN en un día sin ventas
- **Síntoma:** al filtrar un día sin ventas, el ticket promedio muestra `NaN`.
- **Entrada que lo produce:** `fecha = "2026-09-10"` (no hay registros ese día).
- **Hipótesis:** se divide por la cantidad de ventas y esa cantidad es 0.
- **Prueba realizada:** con `console.log` en la versión preliminar: total = 0, `ventas.length` = 0, resultado `0 / 0 = NaN`.
- **Causa:** división entre cero sin validar el arreglo vacío.
- **Corrección:** `ticketPromedio` cuenta solo ventas con `cantidad > 0` y devuelve 0 si no hay ninguna. `ventasDelDia(ventas, "2026-09-10")` devuelve `{ registros: 0, unidades: 0, total: 0, ticketPromedio: 0 }`. La prueba de `depurar.js` confirma que ningún valor es `NaN` ni `undefined`.

### Verificación del reporte
`node src/reporte.js | grep -cE "NaN|undefined"` da **0**, y ventas por ciudad muestra 4 ciudades sin duplicados.

## Minireto 5 — ¿Cuánto cuesta cada reporte?

`src/generador.js` crea `n` ventas con la estructura del Día 1 (producto, ciudad y precio salen de listas fijas; cliente entre `C01` y `C⌊n/3⌋`; cantidad entre 1 y 5). `src/instrumentadas.js` tiene versiones de `totalVendido`, `ventaMayor`, `totalPorCiudad` y `primeraVenta` que reciben un objeto `contador` y suman 1 por cada elemento visitado y por cada comparación. El objeto se pasa por referencia, así que la función que llama ve el total al final. `node src/medir.js` primero comprueba que las versiones instrumentadas dan lo mismo que las originales con los datos del Día 1.

### Predicción (escrita antes de medir)
Si `n` se multiplica por 10:
- `totalVendido`: visita cada venta una vez → las operaciones se multiplican por **10**.
- `ventaMayor`: visita y compara cada venta una vez → **x10** (el doble de operaciones que `totalVendido`, pero crece igual).
- `totalPorCiudad`: una visita por venta; sumar en el objeto no depende de `n` → **x10**.
- `primeraVenta`: solo lee la posición 0 → **x1** (no crece).

### Resultados (`node src/medir.js`)

| n | totalVendido | ventaMayor | totalPorCiudad | primeraVenta |
|---:|---:|---:|---:|---:|
| 100 | 100 | 200 | 100 | 1 |
| 1.000 | 1.000 | 2.000 | 1.000 | 1 |
| 10.000 | 10.000 | 20.000 | 10.000 | 1 |
| 100.000 | 100.000 | 200.000 | 100.000 | 1 |

Factor de crecimiento en cada salto de x10: **x10** para las tres lineales y **x1** para `primeraVenta`.

### Comparación con la predicción
Acerté en las cuatro. Lo único que no había pensado es que `ventaMayor` hace exactamente `2n` operaciones (visita + comparación), no `n`. Aun así crece al mismo ritmo, porque el 2 es una constante.

### Clasificación Big O
| Función | Big O | Justificación (código) | Justificación (números) |
|---|---|---|---|
| `primeraVenta` | **O(1)** | Un acceso directo `ventas[0]`, sin ciclo. | Siempre 1 operación, sea `n` 100 o 100.000. |
| `totalVendido` | **O(n)** | Un solo `for...of` que visita cada venta una vez. | `n` operaciones; x10 cuando `n` crece x10. |
| `ventaMayor` | **O(n)** | Un solo ciclo con una comparación por venta → `2n`, y la constante se elimina. | `2n` operaciones; x10 cuando `n` crece x10. |
| `totalPorCiudad` | **O(n)** | Un solo recorrido; leer y escribir una clave del objeto cuesta lo mismo sin importar `n`. | `n` operaciones; x10 cuando `n` crece x10. |

Ninguna de estas es O(n²): ninguna tiene un ciclo dentro de otro ciclo.

## Minireto 6 — El reporte que se volvió lento

`clientesRecurrentes(ventas)` (la versión del compañero) está en `src/analitica.js`. `node src/lento.js` hace todo el diagnóstico: correctitud, tiempos, estimaciones y el costo de `includes`.

**Correctitud:** con los 12 datos del Día 1 devuelve `C01, C02, C03` ✅.

### Traza con 5 ventas
Las 5 primeras ventas del Día 1: `[C01, C02, C03, C01, C04]` (posiciones 0 a 4).

| i | cliente[i] | j que recorre | Comparaciones | ¿Coincide? | recurrentes |
|---|---|---|---:|---|---|
| 0 | C01 | 1, 2, 3, 4 | 4 | sí con j = 3 (C01) → `push` | `[C01]` |
| 1 | C02 | 2, 3, 4 | 3 | no | `[C01]` |
| 2 | C03 | 3, 4 | 2 | no | `[C01]` |
| 3 | C01 | 4 | 1 | no | `[C01]` |
| 4 | C04 | — | 0 | — | `[C01]` |

Total: 4 + 3 + 2 + 1 + 0 = **10 comparaciones**.
Generalizando, con `n` ventas: (n − 1) + (n − 2) + … + 1 + 0 = **n(n − 1) / 2** = n²/2 − n/2 → **O(n²)** (el término n² es el que manda y el ½ es una constante).

### Tiempos medidos (`console.time` / `console.timeEnd`)

| n | Comparaciones n(n−1)/2 | Tiempo (ms) | x vs anterior |
|---:|---:|---:|---:|
| 1.000 | 499.500 | 4,9 | — |
| 2.000 | 1.999.000 | 14,5 | x2,96 |
| 4.000 | 7.998.000 | 55,9 | x3,86 |
| 8.000 | 31.996.000 | 211,7 | x3,79 |
| 16.000 | 127.992.000 | 833,0 | x3,93 |

### Análisis
Cuando `n` se duplica, el tiempo se multiplica **aproximadamente por 4** (x3,8 a x3,9 desde 4.000). Eso es lo que predice O(n²): (2n)² = 4n². El primer salto (x2,96) es menor porque con 1.000 ventas el tiempo es tan pequeño que pesa el "calentamiento" de Node (el compilador JIT todavía está optimizando el código).

### Estimación a partir de las mediciones
Uso la medición más grande (16.000 ventas → 833 ms) y la regla cuadrática `t(n) ≈ 833 ms × (n / 16.000)²`:
- **100.000 ventas:** 833 × (100.000 / 16.000)² = 833 × 39,06 ≈ **32,5 s**.
- **1.000.000 de ventas:** 833 × (1.000.000 / 16.000)² = 833 × 3.906,25 ≈ 3.254.000 ms ≈ **54 minutos**.

Como la estimación para 100.000 era menor a dos minutos, la ejecuté: tardó **41,3 s** (estimado 32,5 s). Es un poco más porque, con más datos, `recurrentes` es más largo y cada `includes` recorre más (ver el punto siguiente) y los datos ya no caben tan bien en la caché del procesador. La estimación sirve como orden de magnitud: con un millón de ventas hablamos de casi una hora o más.

### Costo oculto: `recurrentes.includes`
`includes` no es gratis: recorre `recurrentes` desde el inicio hasta encontrar el cliente, o completo si no está. Se ejecuta cada vez que dos ventas son del mismo cliente (por el `&&` solo se evalúa si la primera condición es verdadera).
- Con datos normales (cada cliente compra ~3 veces) hay pocos pares iguales y `includes` agrega menos pasos que las comparaciones del doble ciclo. La función sigue en **O(n²)**.
- **Peor caso:** muchos clientes que ya están en `recurrentes` (que puede crecer hasta ~n/2) y, después, un cliente con muchísimas compras. Cada par de ese cliente vuelve a recorrer todo `recurrentes`: ~n²/8 pares × ~n/4 pasos ≈ n³/32 → **O(n³)**.

Lo comprobé contando los pasos dentro de `includes` (`node src/lento.js`, última tabla):

| n | Comparaciones | Pasos de includes (generador) | Pasos de includes (peor caso) |
|---:|---:|---:|---:|
| 200 | 19.900 | 6.935 | 253.674 |
| 400 | 79.800 | 29.236 | 2.014.849 |
| 800 | 319.600 | 117.932 | 16.059.699 |

En el peor caso los pasos se multiplican **x8** al duplicar `n` (2³ = 8): crecimiento cúbico. Con datos del generador crecen x4, igual que las comparaciones.

### Conclusión para la gerente
El reporte de clientes recurrentes revisa cada venta contra todas las demás, una por una, como si para saber quién volvió a comprar se leyera el cuaderno de ventas completo una vez por cada venta. Por eso, cada vez que el número de ventas se duplica, el reporte no tarda el doble sino **cuatro veces más**. Hoy, con unos miles de ventas, tarda menos de un segundo; con 100.000 ventas tarda unos 40 segundos y con el millón de ventas que esperamos el próximo año tardaría **cerca de una hora**. No es un problema del computador sino de la forma en que está escrito el reporte: se puede reescribir para que lea el cuaderno una sola vez (lo haremos en la siguiente etapa).

## Minireto 7 — Tiempo, memoria y cadenas de métodos

En `src/analitica.js`:
- `totalCiudadCadena(ventas, ciudad)`: `map` (normaliza la ciudad) → `filter` (deja la ciudad buscada) → `map` (valor de la venta) → `reduce` (suma).
- `totalCiudadUnaPasada(ventas, ciudad)`: un `for...of` que normaliza, compara y suma en el mismo recorrido, sin arreglos intermedios.

`node src/memoria.js` comprueba con 10.000 ventas del generador que ambas dan **exactamente el mismo valor** para las 5 ciudades, para `" BOGOTA "` (espacios y sin tilde) y para `"Tunja"` (0). Todo **OK**.

### Recorridos y arreglos intermedios (Medellín, 10.000 ventas, m = 2.020 ventas de Medellín)

| Versión | Recorridos | Elementos visitados | Arreglos nuevos | Tamaño | Tiempo | Espacio extra |
|---|---:|---|---:|---|---|---|
| `totalCiudadCadena` | 4 (2 sobre n, 2 sobre m) | 10.000 + 10.000 + 2.020 + 2.020 = 24.040 | 3 | n, m, m (10.000 / 2.020 / 2.020) | **O(n)** | **O(n)** |
| `totalCiudadUnaPasada` | 1 | 10.000 | 0 | — | **O(n)** | **O(1)** |

El primer `map` es el más costoso en memoria: crea **una copia de cada venta** (`{ ...v }`), es decir, n objetos nuevos además del arreglo.

Tiempo promedio medido (10 repeticiones):

| n | cadena | una pasada |
|---:|---:|---:|
| 10.000 | 2,51 ms | 1,85 ms |
| 1.000.000 | 362,51 ms | 178,49 ms |

### ¿Por qué ambas son O(n) si una recorre 4 veces?
En el peor caso (todas las ventas son de la ciudad buscada, m = n) la cadena hace n + n + n + n = **4n** pasos. Big O describe **cómo crece** el trabajo, no cuántos pasos exactos hay: si n se multiplica por 10, 4n también se multiplica por 10, igual que n. Por la regla de simplificación, **las constantes multiplicativas se eliminan**: O(4n) = O(n). (Igual pasa con O(2n + 3) = O(n).) La constante sí se nota en el reloj: con 1.000.000 de ventas la cadena tarda ~2 veces más. Pero las dos escalan igual; ninguna se "rompe" como la O(n²) del MiniReto 6.

En memoria la diferencia sí es de clase: la cadena crea arreglos que crecen con n (**O(n)**); la de una pasada solo usa `buscada` y `total` (**O(1)**).

### Complejidad espacial de todo el motor
Memoria **adicional** (sin contar el arreglo `ventas` que entra). c = ciudades distintas, p = productos distintos, m = ventas que pasan un filtro, r = clientes recurrentes. Todos son ≤ n.

| Función | Espacio extra | Por qué |
|---|---|---|
| `valorVenta`, `normalizar` | O(1) | Trabajan con una sola venta / un texto corto. |
| `totalVendido`, `unidadesVendidas`, `ventaMayor`, `ticketPromedio`, `ventasPorCiudad` | O(1) | Solo acumuladores (`total`, `mayor`, contador). |
| `unidadesVendidasM` | O(1) | `reduce` directo, no crea arreglos. |
| `primeraVenta` | O(1) | Devuelve una referencia, no copia nada. |
| `totalCiudadUnaPasada` | O(1) | Un acumulador. |
| `totalVendidoM` | **O(n)** | `map` crea un arreglo de n valores antes del `reduce`. |
| `ventasPorCiudadM` | O(m) → **O(n)** peor caso | `filter` y `map` crean dos arreglos de m. |
| `totalCiudadCadena` | **O(n)** | Tres arreglos intermedios (n, m, m) y n copias de ventas. |
| `totalPorCiudad` | O(c) → **O(n)** peor caso | Un objeto con una clave por ciudad. Con 5 ciudades es prácticamente constante, pero si cada venta tuviera una ciudad distinta el objeto tendría n claves. |
| `nombresCiudades` | O(c) → O(n) peor caso | Igual que `totalPorCiudad`. |
| `unidadesPorProducto` | O(p) → O(n) peor caso | Una clave por producto. |
| `rankingPorUnidades` | O(p) → O(n) peor caso | Objeto + `Object.entries` + `map` + copia `[...lista]` para ordenar: ~4 estructuras de tamaño p. |
| `topProductosPorValor` | O(p) → **O(n)** peor caso | Igual que el ranking: objeto, entries, lista y copia de tamaño p, más el resultado de k. La copia `[...]` es memoria extra a cambio de no modificar los datos originales. |
| `ventasDelDia` | O(m) → O(n) peor caso | `filter` crea las ventas del día y `totalVendidoM` otro arreglo del mismo tamaño. |
| `clientesRecurrentes` | O(r) → O(n) peor caso | El arreglo `recurrentes`. |
| `generarVentas` | O(n) | Su resultado es un arreglo de n ventas (es lo que se le pide). |
| Versiones `...Contado` | Igual que la original | El contador es un solo objeto: O(1) extra. |

### Decisión: ¿cuál `totalCiudad` dejo en el motor?
Dejo **`totalCiudadUnaPasada`** para el reporte.
- **Recursos:** el marketplace va a correr en un servidor con memoria limitada. Con 1.000.000 de ventas, la cadena crea un arreglo de un millón de copias de ventas solo para normalizar la ciudad, más otros dos arreglos; la de una pasada no crea nada y además tardó la mitad (178 ms vs. 362 ms).
- **Legibilidad:** la cadena se lee muy bien, pero la versión de una pasada también es corta (un ciclo, un `if` y una suma) y tiene nombres claros. La pérdida de legibilidad es mínima y la ganancia en memoria crece con los datos.
- Dejo `totalCiudadCadena` en el código solo como referencia para la comparación del informe; para consultar el total de una ciudad, el motor usa `totalCiudadUnaPasada`.

## Minireto 8 — Analítica v0.2: el informe de rendimiento

El informe completo está en [`RENDIMIENTO.md`](RENDIMIENTO.md). Los tiempos con 10.000 y 100.000 ventas salen de `node src/rendimiento.js`, que mide todas las funciones del motor (incluido el ordenamiento de fechas que hace `reporte.js` para el periodo) y proyecta 1.000.000 de ventas según la clase de cada una.

Conclusiones principales:
- `clientesRecurrentes` es el **mayor riesgo**: O(n²), ≈ 305 ms con 10.000 ventas y **≈ 51 min proyectados con 1.000.000**. Coincide con la estimación del MiniReto 6 (≈ 54 min desde 16.000).
- Todo el reporte actual (secciones 1 a 5) proyecta menos de 2 s con 1.000.000 de ventas: las demás funciones son O(n), O(n log n) u O(1).
- Hallazgo nuevo al medir todo: `ventasPorCiudad` (la versión con ciclo) es la función lineal más lenta (≈ 4,7 ms con 10.000, contra ≈ 2,0 ms de `totalCiudadUnaPasada`) porque normaliza la ciudad buscada en **cada** vuelta del ciclo. No cambia su clase (sigue siendo O(n)), pero es trabajo repetido. Quedó en el plan de optimización.
- Plan para `clientesRecurrentes`: guardar los clientes ya vistos (conteo en un objeto/`Map` o un `Set`) para recorrer las ventas una sola vez → O(n). Se implementa en el MiniReto 9.

### Revisión de un compañero
> **Pendiente:** pedirle a un compañero que revise `RENDIMIENTO.md` y anotar aquí al menos una de sus observaciones y mi respuesta.
>
> - Compañero:
> - Observación:
> - Mi respuesta / cambio realizado:
