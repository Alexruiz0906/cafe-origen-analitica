// Reporte v0.1 (como estaba en el commit de v0.1) pero como función, solo para comparar tiempos.
const {
    totalVendido, unidadesVendidas, ventaMayor, ticketPromedio, valorVenta,
    totalPorCiudad, nombresCiudades, rankingPorUnidades, topProductosPorValor, ventasDelDia,
} = require("./analitica");

const ANCHO = 52;
const pesos = (valor) => `$ ${Math.round(valor).toLocaleString("es-CO")}`;
const linea = (etiqueta, valor) => `  ${etiqueta.padEnd(28, ".")} ${String(valor).padStart(20)}`;
const titulo = (texto) => `\n${"=".repeat(ANCHO)}\n  ${texto.toUpperCase()}\n${"=".repeat(ANCHO)}`;

function reporteV01(ventas) {
    const imprimirDia = (fecha) => {
        const dia = ventasDelDia(ventas, fecha);
        console.log(`\n  Día ${dia.fecha}${dia.registros === 0 ? "  (sin ventas)" : ""}`);
        console.log(linea("Registros", dia.registros));
        console.log(linea("Unidades", dia.unidades));
        console.log(linea("Total vendido", pesos(dia.total)));
        console.log(linea("Ticket promedio", pesos(dia.ticketPromedio)));
    };
    console.log(titulo("Café Origen · Reporte de ventas v0.1"));
    const fechas = ventas.map((v) => v.fecha).sort();
    console.log(`  Periodo: ${fechas[0]} a ${fechas[fechas.length - 1]}`);
    console.log(titulo("1. Resumen general"));
    const mayor = ventaMayor(ventas);
    console.log(linea("Registros de venta", ventas.length));
    console.log(linea("Unidades vendidas", unidadesVendidas(ventas)));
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
    imprimirDia("2026-09-03");
    imprimirDia("2026-09-10");
}

module.exports = { reporteV01 };
