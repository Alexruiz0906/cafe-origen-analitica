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
