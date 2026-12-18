// MiniReto 6: diagnóstico del reporte de clientes recurrentes (ciclos anidados).
const ventasDia1 = require("./datos");
const { clientesRecurrentes } = require("./analitica");
const { generarVentas } = require("./generador");

// 1. Correctitud con los 12 datos del Día 1: debe dar C01, C02 y C03.
const resultado = clientesRecurrentes(ventasDia1);
const ok = JSON.stringify([...resultado].sort()) === JSON.stringify(["C01", "C02", "C03"]);
console.log(`${ok ? "OK" : "FALLA"} datos del Día 1 → ${resultado.join(", ")}`);

// 2. Comparaciones: con n ventas el ciclo interno se ejecuta n(n-1)/2 veces.
const comparaciones = (n) => (n * (n - 1)) / 2;
console.log(`Con 5 ventas: ${comparaciones(5)} comparaciones`);

// 3. Tiempo real para tamaños que se duplican (console.time / console.timeEnd).
//    Además se guarda el tiempo en ms para armar la tabla.
const tamanos = [1000, 2000, 4000, 8000, 16000];
const tabla = [];
for (const n of tamanos) {
    const ventas = generarVentas(n);
    const etiqueta = `clientesRecurrentes n=${n}`;
    console.time(etiqueta);
    const inicio = performance.now();
    clientesRecurrentes(ventas);
    const ms = performance.now() - inicio;
    console.timeEnd(etiqueta);
    tabla.push({ n, comparaciones: comparaciones(n), ms: Number(ms.toFixed(1)) });
}
tabla.forEach((fila, i) => {
    fila["x vs anterior"] = i === 0 ? "-" : `x${(fila.ms / tabla[i - 1].ms).toFixed(2)}`;
});
console.log("\nTiempos medidos");
console.table(tabla);

// 4. Estimación con la medición más grande: t(n) ≈ t(16.000) × (n / 16.000)².
const base = tabla[tabla.length - 1];
const estimar = (n) => base.ms * (n / base.n) ** 2;
const formato = (ms) => (ms < 60000 ? `${(ms / 1000).toFixed(1)} s` : `${(ms / 60000).toFixed(1)} min`);
console.log("\nEstimaciones (a partir de n = 16.000)");
for (const n of [100000, 1000000]) console.log(`  n = ${n.toLocaleString("es-CO")}: ~${formato(estimar(n))}`);

// 5. Solo se ejecuta 100.000 si la estimación es menor a dos minutos.
if (estimar(100000) < 2 * 60 * 1000) {
    const ventas = generarVentas(100000);
    console.time("clientesRecurrentes n=100000");
    const inicio = performance.now();
    clientesRecurrentes(ventas);
    const real = performance.now() - inicio;
    console.timeEnd("clientesRecurrentes n=100000");
    console.log(`  real n = 100.000: ${formato(real)} (estimado ~${formato(estimar(100000))})`);
} else {
    console.log("  n = 100.000 no se ejecuta: la estimación supera dos minutos.");
}

// 6. Costo oculto: recurrentes.includes también recorre un arreglo.
//    Peor caso: n/4 clientes que compran 2 veces (llenan `recurrentes`) y luego
//    un mismo cliente n/2 veces (muchos pares iguales que llaman a includes).
const pasosIncludes = (ventas) => {
    let pasos = 0;
    const recurrentes = [];
    for (let i = 0; i < ventas.length; i++) {
        for (let j = i + 1; j < ventas.length; j++) {
            if (ventas[i].cliente === ventas[j].cliente) {
                const pos = recurrentes.indexOf(ventas[i].cliente); // lo mismo que recorre includes
                pasos += pos === -1 ? recurrentes.length : pos + 1;
                if (pos === -1) recurrentes.push(ventas[i].cliente);
            }
        }
    }
    return pasos;
};
const peorCaso = (n) => {
    const ventas = [];
    for (let c = 0; c < n / 4; c++) ventas.push({ cliente: `A${c}` }, { cliente: `A${c}` });
    for (let k = 0; k < n / 2; k++) ventas.push({ cliente: "X" });
    return ventas;
};
console.log("\nPasos dentro de includes");
console.table(
    [200, 400, 800].map((n) => ({
        n,
        comparaciones: comparaciones(n),
        "includes (generador)": pasosIncludes(generarVentas(n)),
        "includes (peor caso)": pasosIncludes(peorCaso(n)),
    }))
);
