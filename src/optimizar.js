// Reto 9: clientes recurrentes original vs Set vs Map
const ventasDia1 = require("./datos");
const { clientesRecurrentes, clientesRecurrentesSet, clientesRecurrentesMap } = require("./analitica");
const { generarVentas } = require("./generador");

const ordenado = (arr) => JSON.stringify([...arr].sort());

// mismas respuestas (ordenadas porque el orden puede cambiar)
for (const [nombre, datos] of [["datos Día 1", ventasDia1], ["5000 generadas", generarVentas(5000)]]) {
    const original = ordenado(clientesRecurrentes(datos));
    const conSet = ordenado(clientesRecurrentesSet(datos));
    const conMap = ordenado(clientesRecurrentesMap(datos));
    const ok = original === conSet && original === conMap;
    console.log(`${ok ? "OK" : "DIFERENTE"} ${nombre} (${clientesRecurrentesSet(datos).length} recurrentes)`);
}
console.log("Día 1:", clientesRecurrentesSet(ventasDia1).join(", "));

const tiempo = (fn, datos) => {
    const inicio = performance.now();
    fn(datos);
    return Number((performance.now() - inicio).toFixed(2));
};

const tabla = [];
for (const n of [1000, 10000, 100000]) {
    const datos = generarVentas(n);
    console.time(`Set n=${n}`);
    clientesRecurrentesSet(datos);
    console.timeEnd(`Set n=${n}`);
    tabla.push({
        n,
        "original (ms)": n <= 10000 ? tiempo(clientesRecurrentes, datos) : "41300 (medido en lento.js)",
        "Set (ms)": tiempo(clientesRecurrentesSet, datos),
        "Map (ms)": tiempo(clientesRecurrentesMap, datos),
    });
}
console.table(tabla);
