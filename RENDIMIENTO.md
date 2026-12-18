# Rendimiento del motor Café Origen (v1.0)

Cómo medí:
- Datos generados con `src/generador.js` (5 productos, 5 ciudades, clientes entre C01 y n/3).
- Operaciones contadas con `node src/medir.js`.
- Tiempos con `node src/rendimiento.js`: promedio de varias corridas con 10.000 y 100.000 ventas. Los de clientes recurrentes también están en `node src/lento.js`.
- Lo hice en Linux con Node 22, los ms pueden cambiar en otro equipo.

n = número de ventas, c = ciudades distintas, p = productos distintos, m = ventas que pasan un filtro.

## Tabla de funciones

| Función | Qué hace | Tiempo | Espacio | Por qué | 10.000 ventas |
|---|---|---|---|---|---|
| valorVenta | cantidad × precio | O(1) | O(1) | una multiplicación | - |
| normalizar | quita espacios, tildes y mayúsculas | O(1) | O(1) | depende del largo del nombre, no de n | - |
| primeraVenta | devuelve ventas[0] | O(1) | O(1) | no hay ciclo | 1 operación, 0.001 ms |
| totalVendido | suma el valor de todo | O(n) | O(1) | un for, un acumulador | 10000 operaciones, 0.234 ms |
| unidadesVendidas | suma unidades | O(n) | O(1) | un for | 0.041 ms |
| ventaMayor | la venta de más valor | O(n) | O(1) | un for con una comparación por venta (2n) | 20000 operaciones, 0.121 ms |
| ticketPromedio | total / ventas válidas | O(n) | O(1) | un for para contar + totalVendido | 0.076 ms |
| ventasPorCiudad | total de una ciudad (for) | O(n) | O(1) | un for, pero normaliza la ciudad buscada en cada vuelta | 4.7 ms |
| totalVendidoM | totalVendido con map + reduce | O(n) | O(n) | el map crea un arreglo de n | 0.168 ms |
| unidadesVendidasM | con reduce | O(n) | O(1) | reduce no crea arreglos | 0.071 ms |
| ventasPorCiudadM | filter + map + reduce | O(n) | O(m) | filter y map crean arreglos | 1.9 ms |
| totalCiudadCadena | map, filter, map, reduce | O(n) | O(n) | 4 recorridos y 3 arreglos nuevos | 24040 visitas, 2.2 ms |
| totalCiudadUnaPasada | total de una ciudad en un for | O(n) | O(1) | 1 recorrido sin arreglos (la que dejé) | 10000 visitas, 2.0 ms |
| totalPorCiudad | { ciudad: total } | O(n) | O(c) | un reduce, una clave por ciudad | 10000 operaciones, 2.7 ms |
| nombresCiudades | nombre bonito de cada ciudad | O(n) | O(c) | un reduce | 3.3 ms |
| unidadesPorProducto | { producto: unidades } | O(n) | O(p) | un reduce | 0.296 ms |
| rankingPorUnidades | productos por unidades | O(n + p log p) | O(p) | agrupa y ordena los p productos | 0.290 ms |
| topProductosPorValor | top k por dinero | O(n + p log p) | O(p) | igual que el ranking + slice | 0.308 ms |
| ventasDelDia | resumen de una fecha | O(n) | O(m) | filter por fecha | 0.111 ms |
| periodo en reporte v0.1 | primera y última fecha | O(n log n) | O(n) | map de fechas + sort | 1.7 ms |
| clientesRecurrentes | clientes con más de una compra (versión vieja) | O(n²) | O(n) | for dentro de for, n(n-1)/2 comparaciones, más el includes | 49.995.000 comparaciones, 304.6 ms |
| clientesRecurrentesSet | recurrentes con dos Set | O(n) | O(clientes) | un recorrido, has/add son O(1) | 0.645 ms |
| comprasPorCliente / clientesRecurrentesMap | compras por cliente en un Map y los que tienen más de 1 | O(n) | O(clientes) | un recorrido + recorrer el Map | 0.470 ms |
| comboRegaloBruta | dos productos que sumen el valor (todos los pares) | O(n²) | O(1) | dos for sobre el catálogo (n = productos) | 8 productos, ~0 ms |
| comboRegalo | lo mismo con Map de complementos | O(n) | O(n) | un recorrido del catálogo | 8 productos, ~0 ms |
| productoEstrellaPorCiudad | producto que más sale en cada ciudad | O(n) | O(c·p) | un recorrido contando en Maps + recorrer los conteos | 2.3 ms |
| primerClienteUnico | primer cliente que compró una sola vez | O(n) | O(clientes) | dos recorridos (2n) | 0.428 ms |
| mejorSemanaBruta | mejor bloque de k días sumando cada uno | O(n·k) | O(1) | for de ventanas con for de k adentro | 10.000 días, 0.054 ms |
| mejorSemana | mejor bloque con ventana deslizante | O(n) | O(1) | cada día entra y sale una vez | 10.000 días, 0.036 ms |
| parMasCercano | par más cercano al presupuesto | O(n log n) | O(n) | sort + dos punteros O(n) | 8 productos, ~0 ms |
| periodo (v1.0) | primera y última fecha | O(n) | O(1) | un for con mínimo y máximo | 0.177 ms |
| totalesDiarios | total de cada día del periodo | O(n + d) | O(d) | un recorrido a un Map + uno por los d días | 0.660 ms |
| generarVentas | crea n ventas | O(n) | O(n) | un for de n | - |

Con p y c fijos (5 productos, 5 ciudades) el ranking y el top se portan como O(n). Si hubiera un producto distinto por venta serían O(n log n).

(n en las funciones del catálogo es el número de productos, en las de semana el número de días, y d son los días del periodo.)

## Proyección a 1.000.000 de ventas

Cómo calculé:
- O(n): tiempo con 100.000 × 10
- O(n log n): tiempo con 100.000 × 12 (porque 10⁶·log10⁶ / 10⁵·log10⁵ ≈ 12)
- O(n²): tiempo con 10.000 × 10.000 (porque (10⁶/10⁴)²)

| Función | 10.000 | 100.000 | 1.000.000 |
|---|---:|---:|---:|
| primeraVenta | 0.001 ms | - | 0.001 ms |
| unidadesVendidas | 0.041 ms | 0.128 ms | 1.3 ms |
| ticketPromedio | 0.076 ms | 0.248 ms | 2.5 ms |
| totalVendido | 0.234 ms | 0.329 ms | 3.3 ms |
| unidadesVendidasM | 0.071 ms | 0.646 ms | 6.5 ms |
| ventaMayor | 0.121 ms | 0.944 ms | 9.4 ms |
| ventasDelDia | 0.111 ms | 1.1 ms | 11.3 ms |
| totalVendidoM | 0.168 ms | 2.4 ms | 24.4 ms |
| rankingPorUnidades | 0.290 ms | 2.9 ms | 28.8 ms |
| unidadesPorProducto | 0.296 ms | 2.9 ms | 29.0 ms |
| topProductosPorValor | 0.308 ms | 3.4 ms | 33.7 ms |
| totalCiudadUnaPasada | 2.0 ms | 17.8 ms | 178 ms |
| ventasPorCiudadM | 1.9 ms | 20.6 ms | 206 ms |
| periodo (sort) | 1.7 ms | 19.8 ms | 238 ms |
| totalPorCiudad | 2.7 ms | 27.1 ms | 272 ms |
| nombresCiudades | 3.3 ms | 33.0 ms | 330 ms |
| totalCiudadCadena | 2.2 ms | 33.0 ms | 330 ms |
| ventasPorCiudad | 4.7 ms | 45.9 ms | 459 ms |
| clientesRecurrentes | 304.6 ms | 41.3 s | ~51 min |

En el reto 6 me había dado ~54 min calculando desde 16.000, así que más o menos coincide: entre 50 min y una hora. Con 100.000 el real fue más que lo estimado, entonces puede que sea un poco más.

Todo el reporte actual con un millón tarda menos de 2 segundos. Si le meto clientesRecurrentes así como está, se va a casi una hora.

## Riesgos (en la v0.2)

Las ordené primero por cómo crece el tiempo (n² es lo peor), después por memoria (O(n) es problema en el servidor del marketplace) y si empatan por el tiempo medido.

1. clientesRecurrentes: O(n²), ~51 min con un millón. Es la única que no aguanta.
2. Periodo del reporte (sort de fechas): O(n log n) y copia todas las fechas. Se podría hacer con un for buscando mínimo y máximo.
3. rankingPorUnidades y topProductosPorValor: ordenan, si el catálogo crece mucho empiezan a pesar. Hoy van rápido.
4. totalCiudadCadena: O(n) pero gasta memoria O(n) con copias. Ya no la uso.
5. ventasPorCiudadM, totalVendidoM, ventasDelDia: O(n) con arreglos intermedios.
6. ventasPorCiudad, totalPorCiudad, nombresCiudades, unidadesPorProducto: O(n) y poca memoria.
7. totalCiudadUnaPasada, totalVendido, ventaMayor, ticketPromedio, unidadesVendidas: O(n) y O(1) de memoria, sin problema.
8. primeraVenta, valorVenta, normalizar: O(1).

## Plan de optimización que hice en la v0.2 (clientesRecurrentes)

Qué se repite: para cada venta vuelvo a recorrer todas las siguientes buscando el mismo cliente, o sea las ventas se leen muchísimas veces. Y cuando hay coincidencia el includes vuelve a recorrer recurrentes.

Qué guardar: mientras recorro las ventas una vez, guardo los clientes que ya vi en un Set (o cuántas veces compró cada uno en un Map). Preguntar si ya lo vi es instantáneo, no hay que buscar. Los recurrentes también en un Set para no repetir sin usar includes.

Con eso pasa de n²/2 comparaciones a una sola pasada, O(n) en tiempo y O(número de clientes) en memoria. Con un millón debería bajar de casi una hora a menos de un segundo.

Otras cosas que se pueden mejorar después:
- el periodo del reporte con mínimo y máximo en vez de sort
- ventasPorCiudad: normalizar la ciudad buscada una vez antes del for

## v0.1 vs v1.0

Lo que cambió:
- clientesRecurrentes pasó de O(n²) a O(n) con Set (reto 9).
- El periodo ya no se saca ordenando todas las fechas, ahora es un for con mínimo y máximo: O(n log n) → O(n).
- Se agregaron 5 secciones nuevas (recurrentes, producto estrella, combo regalo, cupón, mejor semana) y todas son O(n) o mejor sobre las ventas.

Tiempo total del reporte, sin imprimir en pantalla (`node src/comparar.js`):

| n | v0.1 (5 secciones) | v0.1 + recurrentes viejo | v1.0 (10 secciones) |
|---:|---:|---:|---:|
| 10.000 | 0.025 s | 0.330 s | 0.018 s |
| 100.000 | 0.103 s | 41.2 s | 0.136 s |

La v1.0 hace el doble de secciones y tarda casi lo mismo que la v0.1. Si hubiéramos agregado los recurrentes como estaban, con 100.000 ventas el reporte se iba a 41 segundos; con la v1.0 son 0.14 s. Corriendo `node src/reporte.js 100000` completo (imprimiendo todo) da 0.18 s, muy por debajo de los 5 s pedidos.

Proyección con un millón: como todo el reporte v1.0 es O(n) (lo más caro es el ranking, que es O(n + p log p) con p chiquito), debería ser unas 10 veces lo de 100.000, más o menos 1.5 segundos. Lo probé con `node src/reporte.js 1000000` y dio 1.69 s. Antes, solo los recurrentes se iban a ~51 minutos.

Ninguna función que usa el reporte v1.0 es O(n²). Las O(n²) que quedan en el código (clientesRecurrentes y comboRegaloBruta) están solo para comparar.
