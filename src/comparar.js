// Reto 12: tiempo total del reporte v0.1 vs v1.0
const { generarVentas } = require("./generador");
const { reporteV01 } = require("./reporte-v01");
const { reporte } = require("./reporte");
const { clientesRecurrentes } = require("./analitica");

// mide sin imprimir el reporte en pantalla
const medir = (fn) => {
    const log = console.log, table = console.table;
    console.log = () => {};
    console.table = () => {};
    const inicio = performance.now();
    try {
        fn();
    } finally {
        console.log = log;
        console.table = table;
    }
    return performance.now() - inicio;
};
const seg = (ms) => `${(ms / 1000).toFixed(3)} s`;

const filas = [];
for (const n of [10000, 100000]) {
    const ventas = generarVentas(n);
    const v01 = medir(() => reporteV01(ventas));
    const v10 = medir(() => reporte(ventas, "generadas"));
    // v0.1 + recurrentes como lo hizo el compañero (lo que habría pasado sin optimizar)
    const conRecurrentes = medir(() => {
        reporteV01(ventas);
        clientesRecurrentes(ventas);
    });
    filas.push({ n, "v0.1 (5 secciones)": seg(v01), "v0.1 + recurrentes O(n²)": seg(conRecurrentes), "v1.0 (10 secciones)": seg(v10) });
}
console.table(filas);
