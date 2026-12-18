// MiniReto 8: mide todas las funciones del motor con 10.000 ventas y proyecta 1.000.000.
const a = require("./analitica");
const { generarVentas } = require("./generador");

// [nombre, función a medir, crecimiento]. El crecimiento se usa para proyectar.
const funciones = [
    ["primeraVenta", (v) => (v.length > 0 ? v[0] : null), "1"],
    ["totalVendido", a.totalVendido, "n"],
    ["unidadesVendidas", a.unidadesVendidas, "n"],
    ["ventaMayor", a.ventaMayor, "n"],
    ["ticketPromedio", a.ticketPromedio, "n"],
    ["ventasPorCiudad", (v) => a.ventasPorCiudad(v, "Medellín"), "n"],
    ["totalVendidoM", a.totalVendidoM, "n"],
    ["unidadesVendidasM", a.unidadesVendidasM, "n"],
    ["ventasPorCiudadM", (v) => a.ventasPorCiudadM(v, "Medellín"), "n"],
    ["totalPorCiudad", a.totalPorCiudad, "n"],
    ["nombresCiudades", a.nombresCiudades, "n"],
    ["unidadesPorProducto", a.unidadesPorProducto, "n"],
    ["rankingPorUnidades", a.rankingPorUnidades, "n"],
    ["topProductosPorValor", (v) => a.topProductosPorValor(v, 3), "n"],
    ["ventasDelDia", (v) => a.ventasDelDia(v, "2026-06-15"), "n"],
    ["totalCiudadCadena", (v) => a.totalCiudadCadena(v, "Medellín"), "n"],
    ["totalCiudadUnaPasada", (v) => a.totalCiudadUnaPasada(v, "Medellín"), "n"],
    // reporte.js calcula el periodo ordenando todas las fechas.
    ["periodoReporte", (v) => v.map((x) => x.fecha).sort(), "n log n"],
    ["clientesRecurrentes", a.clientesRecurrentes, "n²"],
];

// Tiempo promedio en ms (con una ejecución de calentamiento).
const medir = (fn, datos, repeticiones) => {
    fn(datos);
    const inicio = performance.now();
    for (let i = 0; i < repeticiones; i++) fn(datos);
    return (performance.now() - inicio) / repeticiones;
};

const formato = (ms) => {
    if (ms < 1) return `${ms.toFixed(3)} ms`;
    if (ms < 1000) return `${ms.toFixed(1)} ms`;
    if (ms < 60000) return `${(ms / 1000).toFixed(1)} s`;
    return `${(ms / 60000).toFixed(1)} min`;
};

const N = 10000;
const ventas10k = generarVentas(N);
const ventas100k = generarVentas(100000);
const tabla = [];
for (const [nombre, fn, crecimiento] of funciones) {
    const t10k = medir(fn, ventas10k, crecimiento === "n²" ? 3 : 50);
    // Para las lineales y n log n también se mide 100.000 y se proyecta desde ahí (más estable).
    const t100k = crecimiento.startsWith("n") && crecimiento !== "n²" ? medir(fn, ventas100k, 10) : null;
    let proyeccion;
    if (crecimiento === "1") proyeccion = t10k;
    else if (crecimiento === "n") proyeccion = t100k * (1000000 / 100000);
    else if (crecimiento === "n log n") proyeccion = t100k * ((1000000 * Math.log2(1000000)) / (100000 * Math.log2(100000)));
    else proyeccion = t10k * (1000000 / N) ** 2;
    tabla.push({
        función: nombre,
        crece: crecimiento,
        "10.000": formato(t10k),
        "100.000": t100k === null ? "-" : formato(t100k),
        "1.000.000 (proyección)": formato(proyeccion),
    });
}
console.log("Tiempo promedio por función");
console.table(tabla);
