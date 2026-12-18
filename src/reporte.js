// Reporte Café Origen v1.0
// Uso:
//   node src/reporte.js          → datos reales (src/datos.js)
//   node src/reporte.js 100000   → 100.000 ventas generadas
const datosReales = require("./datos");
const catalogo = require("./catalogo");
const { generarVentas } = require("./generador");
const {
    totalVendido,
    unidadesVendidas,
    ventaMayor,
    ticketPromedio,
    valorVenta,
    totalPorCiudad,
    nombresCiudades,
    rankingPorUnidades,
    topProductosPorValor,
    ventasDelDia,
    clientesRecurrentesSet,
} = require("./analitica");
const { comboRegalo, productoEstrellaPorCiudad, primerClienteUnico } = require("./campana");
const { mejorSemana, ventasDiarias: septiembre } = require("./rachas");

const ANCHO = 56;
const VALOR_TARJETA = 87000;
const pesos = (valor) => `$ ${Math.round(valor).toLocaleString("es-CO")}`;
const linea = (etiqueta, valor) => `  ${etiqueta.padEnd(30, ".")} ${String(valor).padStart(22)}`;
const titulo = (texto) => `\n${"=".repeat(ANCHO)}\n  ${texto.toUpperCase()}\n${"=".repeat(ANCHO)}`;

// Suma o resta días a una fecha "AAAA-MM-DD"
const moverFecha = (fecha, dias) => {
    const d = new Date(fecha + "T00:00:00Z");
    d.setUTCDate(d.getUTCDate() + dias);
    return d.toISOString().slice(0, 10);
};

// Primera y última fecha en un recorrido (antes era map + sort, O(n log n))
function periodo(ventas) {
    let inicio = null;
    let fin = null;
    for (const v of ventas) {
        if (inicio === null || v.fecha < inicio) inicio = v.fecha;
        if (fin === null || v.fecha > fin) fin = v.fecha;
    }
    return { inicio, fin };
}

// Total de cada día del periodo, en orden y con 0 los días sin ventas
function totalesDiarios(ventas, inicio, fin) {
    const porFecha = new Map();
    for (const v of ventas) porFecha.set(v.fecha, (porFecha.get(v.fecha) || 0) + valorVenta(v));
    const dias = [];
    for (let f = inicio; f <= fin; f = moverFecha(f, 1)) dias.push({ fecha: f, total: porFecha.get(f) || 0 });
    return dias;
}

function reporte(ventas, origen) {
    const { inicio, fin } = periodo(ventas);
    console.log(titulo("Café Origen · Reporte de ventas v1.0"));
    console.log(`  Datos: ${origen}`);
    console.log(`  Periodo: ${inicio} a ${fin}`);

    console.log(titulo("1. Resumen general"));
    const mayor = ventaMayor(ventas);
    console.log(linea("Registros de venta", ventas.length.toLocaleString("es-CO")));
    console.log(linea("Unidades vendidas", unidadesVendidas(ventas).toLocaleString("es-CO")));
    console.log(linea("Total vendido", pesos(totalVendido(ventas))));
    console.log(linea("Ticket promedio", pesos(ticketPromedio(ventas))));
    console.log(linea("Venta mayor", `#${mayor.id} ${pesos(valorVenta(mayor))}`));

    console.log(titulo("2. Ventas por ciudad"));
    const nombres = nombresCiudades(ventas);
    console.table(
        Object.entries(totalPorCiudad(ventas))
            .sort((a, b) => b[1] - a[1])
            .map(([ciudad, total]) => ({ Ciudad: nombres[ciudad], Total: pesos(total) }))
    );

    console.log(titulo("3. Unidades por producto"));
    console.table(rankingPorUnidades(ventas).map(({ producto, unidades }) => ({ Producto: producto, Unidades: unidades })));

    console.log(titulo("4. Top 3 de productos por valor"));
    console.table(topProductosPorValor(ventas, 3).map(({ producto, total }) => ({ Producto: producto, Total: pesos(total) })));

    console.log(titulo("5. Resumen por día"));
    for (const fecha of [inicio, moverFecha(fin, 1)]) {
        const dia = ventasDelDia(ventas, fecha);
        console.log(`\n  Día ${dia.fecha}${dia.registros === 0 ? "  (sin ventas)" : ""}`);
        console.log(linea("Registros", dia.registros));
        console.log(linea("Unidades", dia.unidades));
        console.log(linea("Total vendido", pesos(dia.total)));
        console.log(linea("Ticket promedio", pesos(dia.ticketPromedio)));
    }

    console.log(titulo("6. Clientes recurrentes"));
    const recurrentes = clientesRecurrentesSet(ventas);
    console.log(linea("Clientes que volvieron", recurrentes.length.toLocaleString("es-CO")));
    console.log(`  ${recurrentes.slice(0, 10).join(", ")}${recurrentes.length > 10 ? ", ..." : ""}`);

    console.log(titulo("7. Producto estrella por ciudad"));
    console.table(
        Object.entries(productoEstrellaPorCiudad(ventas)).map(([ciudad, { producto, veces }]) => ({
            Ciudad: nombres[ciudad],
            Producto: producto,
            Veces: veces,
        }))
    );

    console.log(titulo("8. Combo para tarjeta regalo"));
    const combo = comboRegalo(catalogo, VALOR_TARJETA);
    console.log(linea("Valor de la tarjeta", pesos(VALOR_TARJETA)));
    console.log(combo ? `  ${combo[0].producto} + ${combo[1].producto}` : "  No hay dos productos que sumen ese valor");

    console.log(titulo("9. Cliente para cupón de regreso"));
    const unico = primerClienteUnico(ventas);
    console.log(linea("Primer cliente de una compra", unico ?? "ninguno"));

    console.log(titulo("10. Mejor semana"));
    const dias = totalesDiarios(ventas, inicio, fin);
    const semana = mejorSemana(dias.map((d) => d.total), 7);
    if (semana) {
        console.log(linea("Semana", `${dias[semana.inicio].fecha} a ${dias[semana.inicio + 6].fecha}`));
        console.log(linea("Total", pesos(semana.total)));
    } else {
        console.log(`  Los datos tienen ${dias.length} días, se necesitan al menos 7.`);
    }
    const sep = mejorSemana(septiembre, 7);
    console.log(linea("Septiembre (totales diarios)", `días ${sep.inicio + 1} a ${sep.inicio + 7}`));
    console.log(linea("Total septiembre", pesos(sep.total * 1000)));
    console.log(`\n${"=".repeat(ANCHO)}`);
}

module.exports = { reporte, periodo, totalesDiarios };

if (require.main === module) {
    const n = Number(process.argv[2]);
    if (process.argv[2] !== undefined && (!Number.isInteger(n) || n <= 0)) {
        console.log("Uso: node src/reporte.js [cantidad de ventas a generar]");
        process.exit(1);
    }
    const ventas = n ? generarVentas(n) : datosReales;
    const inicio = performance.now();
    reporte(ventas, n ? `${n.toLocaleString("es-CO")} ventas generadas` : "ventas reales (src/datos.js)");
    console.log(`  Tiempo del reporte: ${((performance.now() - inicio) / 1000).toFixed(2)} s`);
}
