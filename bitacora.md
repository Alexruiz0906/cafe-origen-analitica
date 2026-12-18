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

Hice `src/generador.js` con `generarVentas(n)`, que arma n ventas con la misma estructura del Día 1 (productos, ciudades y precios de listas fijas, cliente al azar entre C01 y n/3, cantidad de 1 a 5).
En `src/instrumentadas.js` copié `totalVendido`, `ventaMayor` y `totalPorCiudad` pero recibiendo un objeto `contador` que sube 1 por cada venta visitada o comparación. También agregué `primeraVenta` para tener una constante.

Predicción antes de medir (si n se multiplica x10):
- totalVendido: x10, recorre todo una vez
- ventaMayor: x10, recorre y compara una vez cada venta
- totalPorCiudad: x10
- primeraVenta: no cambia, solo mira la posición 0

Resultado de `node src/medir.js`:

| n | totalVendido | ventaMayor | totalPorCiudad | primeraVenta |
|---:|---:|---:|---:|---:|
| 100 | 100 | 200 | 100 | 1 |
| 1000 | 1000 | 2000 | 1000 | 1 |
| 10000 | 10000 | 20000 | 10000 | 1 |
| 100000 | 100000 | 200000 | 100000 | 1 |

Acerté. Lo que no esperaba es que ventaMayor da el doble (2n) porque cuento la visita y la comparación, pero igual crece x10.

Clasificación:
- primeraVenta: O(1), no tiene ciclo, siempre 1 operación.
- totalVendido: O(n), un for que pasa una vez por cada venta.
- ventaMayor: O(n), es 2n pero la constante se quita.
- totalPorCiudad: O(n), un recorrido y guardar en el objeto no depende de n.

## Minireto 6 — El reporte que se volvió lento

Agregué `clientesRecurrentes` a analitica.js tal como la hizo el compañero. Con los datos del Día 1 devuelve C01, C02 y C03, está bien.

Traza con 5 ventas (las 5 primeras: C01, C02, C03, C01, C04):
- i=0 (C01) compara con 1,2,3,4 → 4 comparaciones, en j=3 encuentra C01 y lo guarda
- i=1 (C02) → 3 comparaciones, nada
- i=2 (C03) → 2 comparaciones, nada
- i=3 (C01) → 1 comparación, nada
- i=4 → 0

Total 10. Con n ventas son (n-1)+(n-2)+...+1 = n(n-1)/2, o sea O(n²).

Tiempos (`node src/lento.js`, con console.time):

| n | comparaciones | ms | vs anterior |
|---:|---:|---:|---:|
| 1000 | 499500 | 4.9 | - |
| 2000 | 1999000 | 14.5 | x2.96 |
| 4000 | 7998000 | 55.9 | x3.86 |
| 8000 | 31996000 | 211.7 | x3.79 |
| 16000 | 127992000 | 833 | x3.93 |

Cada vez que duplico n el tiempo sube casi x4, que es lo que pasa con n² ((2n)² = 4n²). El primero da menos porque con 1000 es muy poquito tiempo y Node apenas está arrancando.

Estimación con el de 16000 (833 ms):
- 100.000 → 833 × (100000/16000)² ≈ 32 s
- 1.000.000 → 833 × (1000000/16000)² ≈ 3.254.000 ms ≈ 54 min

Como 100.000 daba menos de 2 minutos lo corrí: 41.3 s. Dio más de lo estimado, creo que porque recurrentes se hace más grande y el includes tarda más.

Lo del includes: includes también recorre el arreglo `recurrentes`, y se llama cada vez que dos ventas son del mismo cliente. Con datos normales no cambia mucho (sigue siendo n²), pero en el peor caso (muchos clientes ya guardados y después un cliente con muchísimas compras) cada par vuelve a recorrer todo recurrentes y se vuelve como n³. Lo probé contando pasos con un caso armado así:

| n | comparaciones | pasos includes (generador) | pasos includes (peor caso) |
|---:|---:|---:|---:|
| 200 | 19900 | 6935 | 253674 |
| 400 | 79800 | 29236 | 2014849 |
| 800 | 319600 | 117932 | 16059699 |

En el peor caso sube x8 al duplicar, o sea cúbico.

Conclusión para la gerente: el reporte compara cada venta contra todas las demás una por una. Entonces si las ventas se duplican el reporte no tarda el doble sino 4 veces más. Con 100.000 ventas ya tarda como 40 segundos y con un millón se demoraría casi una hora. No es el computador, es cómo está hecho el reporte, y se puede arreglar para que revise las ventas una sola vez.

## Minireto 7 — Tiempo, memoria y cadenas de métodos

- `totalCiudadCadena`: map (normaliza ciudad) → filter → map (valor) → reduce
- `totalCiudadUnaPasada`: un for...of que hace todo en el mismo recorrido

Con 10.000 ventas del generador las dos dan exactamente lo mismo en todas las ciudades, también con " BOGOTA " y con una ciudad que no existe (0). Se prueba con `node src/memoria.js`.

Contando Medellín con 10.000 ventas (2020 son de Medellín):

| versión | recorridos | elementos visitados | arreglos nuevos | tiempo | espacio |
|---|---:|---|---:|---|---|
| cadena | 4 | 10000 + 10000 + 2020 + 2020 = 24040 | 3 (10000, 2020, 2020) | O(n) | O(n) |
| una pasada | 1 | 10000 | 0 | O(n) | O(1) |

Tiempos promedio: con 10.000 → 2.51 ms vs 1.85 ms, con 1.000.000 → 362 ms vs 178 ms.

¿Por qué las dos son O(n) si una recorre 4 veces? En el peor caso la cadena hace 4n pasos, pero Big O mide cómo crece, y 4n crece igual que n (si n va x10, 4n también va x10). Las constantes se quitan: O(4n) = O(n). En el reloj sí se nota (casi el doble), pero las dos escalan igual.
En memoria sí cambia: la cadena crea arreglos del tamaño de los datos, y el primer map además copia cada venta. La de una pasada solo usa dos variables.

Memoria extra de las funciones del motor:
- O(1): valorVenta, normalizar, totalVendido, unidadesVendidas, ventaMayor, ticketPromedio, ventasPorCiudad, unidadesVendidasM, primeraVenta, totalCiudadUnaPasada
- O(n): totalVendidoM (el map), ventasPorCiudadM (filter + map), totalCiudadCadena, ventasDelDia (filter), clientesRecurrentes (el arreglo recurrentes, peor caso), generarVentas
- totalPorCiudad y nombresCiudades: una clave por ciudad, O(c). Con 5 ciudades es casi nada, pero si todas las ciudades fueran distintas sería O(n).
- unidadesPorProducto, rankingPorUnidades, topProductosPorValor: una clave por producto, O(p). Ranking y top además hacen entries, map y la copia [...] para ordenar, son varias estructuras del tamaño de p.

Decisión: dejo `totalCiudadUnaPasada`. El servidor del marketplace tiene poca memoria y con un millón de ventas la cadena crea un millón de copias solo para normalizar. Además fue el doble de rápida. Se lee un poco menos bonito que la cadena pero igual es corta y se entiende. La cadena la dejé en el código solo para la comparación.

## Minireto 8 — Analítica v0.2: el informe de rendimiento

Hice `RENDIMIENTO.md` con todas las funciones, la proyección a un millón, los riesgos y el plan. Los tiempos salen de `node src/rendimiento.js`.

Lo más importante:
- clientesRecurrentes es la que más riesgo tiene: unos 305 ms con 10.000 y unos 51 min proyectado con 1.000.000 (parecido a los 54 min del reto 6).
- Lo demás del reporte con un millón no pasa de unos 2 segundos sumado.
- Al medir todo me di cuenta de que ventasPorCiudad es la lineal más lenta porque normaliza la ciudad buscada en cada vuelta del for. Sigue siendo O(n) pero hace trabajo de más.
- La idea para arreglar clientesRecurrentes es guardar los clientes que ya vi para no volver a buscarlos, y recorrer una sola vez. Eso va en el reto 9.

## Minireto 9 — Clientes recurrentes en tiempo lineal

Método:
1. Entender: entra el arreglo de ventas, sale la lista de clientes que aparecen más de una vez, sin repetir. Restricción: tiene que responder en menos de 1 s con 100.000 ventas.
2. Ejemplos y casos borde: Día 1 → C01, C02, C03. Arreglo vacío → []. Todos distintos → []. Un cliente con 5 compras → sale una sola vez. Una venta con cantidad 0 (la 8, C06) cuenta como aparición igual que en la original, para que den lo mismo.
3. Fuerza bruta: la del compañero, comparar cada venta con las siguientes. O(n²) y en el peor caso peor por el includes (reto 6).
4. Optimizar: el trabajo repetido es volver a buscar clientes que ya vi. Si los guardo en un Set, preguntar `has` es O(1), entonces con un solo recorrido alcanza.
5. Implementar: `clientesRecurrentesSet` (Set de vistos + Set de recurrentes) y `comprasPorCliente` (Map cliente → compras) con `clientesRecurrentesMap` que se queda con los que tienen más de 1.
6. Probar: `node src/optimizar.js` compara las tres ordenadas, con el Día 1 y con 5000 generadas. Todo OK (en las 5000 salen 1338 recurrentes en las tres).

Tiempos:

| n | original | Set | Map |
|---:|---:|---:|---:|
| 1.000 | 2.88 ms | 0.07 ms | 0.13 ms |
| 10.000 | 315.8 ms | 0.78 ms | 1.77 ms |
| 100.000 | 41.3 s (reto 6, no la vuelvo a correr) | 9.82 ms | 19.6 ms |

La original sube x100 cuando n va x10 (cuadrática). Set y Map suben más o menos x10 (lineal). Con 100.000 la del Set tarda 10 ms, muy debajo del segundo que pide el marketplace.

Tiempo vs memoria: la original casi no usaba memoria extra aparte del arreglo de recurrentes, pero hacía n² comparaciones. Las nuevas guardan un Set o un Map con todos los clientes distintos, que es O(n) de memoria en el peor caso (si todos los clientes son distintos). Cambio memoria por tiempo, y vale la pena: con 100.000 ventas son unos 33.000 clientes guardados a cambio de pasar de 41 s a 10 ms. El Map gasta un poco más que el Set porque guarda también el número, pero esa info sirve para otras cosas (por ejemplo el cliente para el cupón del reto 10).

## Minireto 10 — Combos de regalo y frecuencias

El catálogo quedó en `src/catalogo.js` y las funciones en `src/campana.js` (`node src/campana.js` corre las pruebas).

### Combo de regalo
Fuerza bruta (`comboRegaloBruta`): dos for, prueba todos los pares → n(n-1)/2 pares → O(n²). Con 8 productos son 28 pares, no se nota, pero si el catálogo crece sí.

Optimizada (`comboRegalo`): un solo for con un Map de precios ya vistos. Para cada producto calculo lo que falta (valor - precio) y pregunto si ya vi un producto con ese precio.

Traza con 87.000:

| producto | precio | falta | ¿está en el Map? | Map después |
|---|---:|---:|---|---|
| Origen Nariño 250 g | 26000 | 61000 | no | {26000} |
| Origen Huila 500 g | 42000 | 45000 | no | {26000, 42000} |
| Origen Sierra 500 g | 45000 | 42000 | sí (Huila 500 g) | → devuelve |

Resultado: Origen Huila 500 g + Origen Sierra 500 g. Solo revisó 3 productos.

Pruebas:
- 87.000 → Huila 500 g + Sierra 500 g
- 61.000 → Nariño 250 g + Taza de cerámica
- 50.000 → null (no hay dos que sumen eso)
- catálogo vacío → null

En las tres la fuerza bruta da lo mismo. Como guardo el producto después de preguntar, un producto no se puede combinar consigo mismo (ej. 84.000 no da Huila 500 g + Huila 500 g).

### Producto estrella por ciudad
`productoEstrellaPorCiudad`: un Map por ciudad (normalizada) que cuenta cuántas veces sale cada producto, y después busco el máximo de cada una.
- No cuento ventas con cantidad 0 (como la 8), porque no fue una venta real.
- Desempate: si dos productos tienen las mismas apariciones gana el que apareció primero en las ventas (solo cambio si es estrictamente mayor, y el Map guarda el orden en que entraron).

Con el Día 1: Medellín → Origen Huila 500 g (2), Bogotá → Origen Nariño 250 g (3), Cali → Prensa francesa (1, empata con Sierra 500 g pero salió primero), Pereira → Origen Huila 500 g (1). Arreglo vacío → {}.

### Primer cliente único
`primerClienteUnico`: primer recorrido cuenta compras por cliente en un Map, segundo recorrido devuelve el primero con 1. Con el Día 1 da **C04** (C01, C02 y C03 repiten). Vacío o todos repetidos → null.

### Complejidad
- comboRegalo: O(n) tiempo (un recorrido del catálogo, has/get/set son O(1)), O(n) memoria por el Map.
- productoEstrellaPorCiudad: O(n) tiempo (un recorrido de las ventas + recorrer los conteos que son c × p ≤ n), O(c × p) memoria.
- primerClienteUnico: O(n) tiempo (dos recorridos = 2n), O(clientes) memoria.

## Minireto 11 — La mejor racha y el presupuesto exacto

Todo está en `src/rachas.js` (`node src/rachas.js`).

### Mejor semana
- `mejorSemanaBruta(dias, k)`: para cada inicio suma los k días desde cero. Son (n-k+1) ventanas × k sumas → O(n·k).
- `mejorSemana(dias, k)`: sumo la primera ventana y después muevo: sumo el día que entra y resto el que sale. Cada día entra una vez y sale una vez → O(n), sin importar k.
- Si k es mayor que los días (o 0) las dos devuelven null.

Las tres primeras ventanas (k = 7):

```
días  1  2  3  4  5  6  7  8  9
     [320 410 280 390 510 620 700]                 = 3230
         [410 280 390 510 620 700 300]             = 3230 - 320 + 300 = 3210
             [280 390 510 620 700 300 290]         = 3210 - 410 + 290 = 3090
```

**Mejor semana de septiembre: del día 24 al 30, total 3.670 (miles de pesos)**. La fuerza bruta da lo mismo.

Con 100.000 días al azar las dos dan el mismo resultado. Tiempos:

| k | bruta | ventana |
|---:|---:|---:|
| 7 | 1.86 ms | 1.42 ms |
| 30 | 1.9 ms | 0.2 ms |
| 365 | 17.4 ms | 0.1 ms |

Con k = 7 casi no hay diferencia porque 7 es muy poquito, pero mientras más grande la ventana más se nota: la bruta depende de k y la deslizante no.

### Par más cercano al presupuesto
`parMasCercano(catalogo, presupuesto)`: copio el catálogo, lo ordeno por precio de menor a mayor y pongo un puntero en cada extremo.
- Si la suma se pasa del presupuesto, muevo el derecho a la izquierda (necesito algo más barato; con el izquierdo no gano nada porque solo sube).
- Si cabe, la guardo si es la mejor y muevo el izquierdo a la derecha (para intentar acercarme más).
- Si es exacta paro, no hay nada mejor.

Traza con 100.000 (ordenados: Filtros 18, Nariño 26, Taza 35, Huila 500 42, Sierra 45, Huila 1kg 79, Prensa 95, Molino 120):

| paso | izq | der | suma | ¿cabe? | qué hago |
|---:|---|---|---:|---|---|
| 1 | Filtros 18 | Molino 120 | 138 | no | se pasa → der a la izquierda |
| 2 | Filtros 18 | Prensa 95 | 113 | no | se pasa → der a la izquierda |
| 3 | Filtros 18 | Huila 1kg 79 | 97 | sí, mejor = 97 | izq a la derecha |
| 4 | Nariño 26 | Huila 1kg 79 | 105 | no | der a la izquierda |
| 5 | Nariño 26 | Sierra 45 | 71 | sí (menor que 97) | izq a la derecha |
| 6 | Taza 35 | Sierra 45 | 80 | sí (menor que 97) | izq a la derecha |
| 7 | Huila 500 42 | Sierra 45 | 87 | sí (menor que 97) | izq a la derecha, se cruzan y termina |

Resultados:
- 100.000 → Filtros de papel x100 + Origen Huila 1 kg = 97.000
- 140.000 → Origen Sierra 500 g + Prensa francesa = 140.000 (exacto)
- 40.000 → null (los dos más baratos ya suman 44.000)

Nunca se pasa porque solo guardo sumas que cumplen `suma <= presupuesto`.

### Complejidad
- mejorSemanaBruta: O(n·k) tiempo, O(1) memoria.
- mejorSemana: O(n) tiempo (cada día entra y sale una vez), O(1) memoria.
- parMasCercano: ordenar cuesta O(n log n) y los punteros recorren a lo sumo n pasos (O(n)), entonces queda O(n log n) porque manda el sort. Memoria O(n) por la copia ordenada (la hago para no cambiar el catálogo original).

## Minireto 12 — Analítica v1.0

- `src/reporte.js` ahora usa clientesRecurrentesSet y tiene 5 secciones nuevas: clientes recurrentes, producto estrella por ciudad, combo para tarjeta regalo, cliente para cupón y mejor semana.
- Se puede correr con los datos reales (`node src/reporte.js`) o con n ventas generadas (`node src/reporte.js 100000`). Si el parámetro no es un número muestra cómo usarlo.
- El periodo ya no ordena las fechas, lo saco con un for (mínimo y máximo).
- Para la mejor semana armo los totales de cada día del periodo con un Map (los días sin ventas quedan en 0) y le paso la ventana deslizante. Con los datos reales solo hay 6 días, así que muestra que faltan días y también muestra la mejor semana de septiembre con los totales diarios del reto 11.
- `node src/reporte.js 100000` tarda 0.18 s y con 1.000.000 tarda 1.69 s.
- Comparación v0.1 vs v1.0 en `node src/comparar.js` y en RENDIMIENTO.md: con 100.000 ventas la v1.0 tarda 0.14 s con el doble de secciones, y si se hubiera agregado recurrentes sin optimizar serían 41 s.
- Actualicé RENDIMIENTO.md con las funciones nuevas y el README para que alguien lo pueda correr sin ayuda.

## Resumen de la semana

| Reto | Qué hice | Estrategia |
|---|---|---|
| 1 | Repositorio, datos y casos borde (cantidad 0, clientes repetidos) | Entender los datos antes de programar |
| 2 | Indicadores con ciclos (total, unidades, venta mayor, ticket, por ciudad) | Recorrer, filtrar y acumular |
| 3 | Lo mismo con map/filter/reduce, agrupaciones y rankings | Métodos de arreglo + verificar contra el ciclo |
| 4 | Reporte v0.1 y arreglo de Bogotá duplicado y el NaN | Depurar: síntoma, entrada, hipótesis, prueba, causa |
| 5 | Generador de ventas y contador de operaciones | Medir antes de opinar, Big O con números |
| 6 | Diagnóstico de clientes recurrentes (O(n²)) | Traza, tabla de tiempos duplicando n, estimación |
| 7 | Cadena de métodos vs una pasada, memoria del motor | Complejidad espacial, quitar constantes |
| 8 | RENDIMIENTO.md v0.2 con riesgos y plan | Priorizar por clase de crecimiento |
| 9 | Clientes recurrentes O(n) | Set de vistos (búsqueda en O(1)) |
| 10 | Combo de regalo, producto estrella, cliente para cupón | Complemento con Map y conteo de frecuencias |
| 11 | Mejor semana y par más cercano al presupuesto | Ventana deslizante y dos punteros |
| 12 | Reporte v1.0, comparación y documentación | Integrar todo y medir el antes y después |

Lo que más me quedó: casi siempre la optimización fue dejar de repetir trabajo, guardando lo que ya vi (Set/Map) o reutilizando la suma anterior (ventana), y siempre comprobando que la versión nueva da lo mismo que la vieja.
