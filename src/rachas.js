// Reto 11: mejor semana (ventana deslizante) y par más cercano al presupuesto (dos punteros)

// Totales diarios de septiembre en miles de pesos (día 1 = posición 0)
const ventasDiarias = [320, 410, 280, 390, 510, 620, 700, 300, 290, 450,
    480, 530, 610, 680, 350, 330, 420, 470, 560, 640,
    710, 380, 360, 440, 500, 590, 650, 720, 400, 370];

// Fuerza bruta: suma cada bloque de k días desde cero. O(n·k)
function mejorSemanaBruta(dias, k) {
    if (k <= 0 || k > dias.length) return null;
    let mejor = null;
    for (let i = 0; i + k <= dias.length; i++) {
        let suma = 0;
        for (let j = i; j < i + k; j++) suma += dias[j];
        if (mejor === null || suma > mejor.total) mejor = { total: suma, inicio: i };
    }
    return mejor;
}

// Ventana deslizante: primera ventana y luego sumo el que entra y resto el que sale. O(n)
// inicio = posición en el arreglo (día del mes = inicio + 1)
function mejorSemana(dias, k) {
    if (k <= 0 || k > dias.length) return null;
    let suma = 0;
    for (let i = 0; i < k; i++) suma += dias[i];
    let mejor = { total: suma, inicio: 0 };
    for (let i = k; i < dias.length; i++) {
        suma += dias[i] - dias[i - k];
        if (suma > mejor.total) mejor = { total: suma, inicio: i - k + 1 };
    }
    return mejor;
}

// Dos productos cuya suma sea la mayor posible sin pasarse del presupuesto. O(n log n) por el sort
function parMasCercano(catalogo, presupuesto, traza = null) {
    const ordenados = [...catalogo].sort((a, b) => a.precio - b.precio);
    let izq = 0;
    let der = ordenados.length - 1;
    let mejor = null;
    while (izq < der) {
        const suma = ordenados[izq].precio + ordenados[der].precio;
        const cabe = suma <= presupuesto;
        if (cabe && (mejor === null || suma > mejor.suma)) {
            mejor = { suma, productos: [ordenados[izq], ordenados[der]] };
        }
        if (traza) traza.push({ izq: ordenados[izq].producto, der: ordenados[der].producto, suma, cabe, mueve: cabe ? "izq →" : "← der" });
        if (suma === presupuesto) break; // no hay nada mejor
        if (cabe) izq++;
        else der--;
    }
    return mejor;
}

module.exports = { ventasDiarias, mejorSemanaBruta, mejorSemana, parMasCercano };

if (require.main === module) {
    const catalogo = require("./catalogo");

    const sep = mejorSemana(ventasDiarias, 7);
    console.log("Septiembre, ventana deslizante:", sep, `→ días ${sep.inicio + 1} a ${sep.inicio + 7}`);
    console.log("Septiembre, fuerza bruta:     ", mejorSemanaBruta(ventasDiarias, 7));
    console.log("Primeras ventanas:");
    let suma = ventasDiarias.slice(0, 7).reduce((a, b) => a + b, 0);
    for (let i = 0; i < 3; i++) {
        if (i > 0) suma += ventasDiarias[i + 6] - ventasDiarias[i - 1];
        console.log(`  días ${i + 1}-${i + 7}: [${ventasDiarias.slice(i, i + 7).join(", ")}] = ${suma}`);
    }
    console.log("k mayor que los días:", mejorSemana(ventasDiarias, 40), mejorSemanaBruta(ventasDiarias, 40));

    // 100.000 días al azar
    const muchos = Array.from({ length: 100000 }, () => Math.floor(Math.random() * 900) + 100);
    console.time("bruta 100000 días");
    const b = mejorSemanaBruta(muchos, 7);
    console.timeEnd("bruta 100000 días");
    console.time("ventana 100000 días");
    const v = mejorSemana(muchos, 7);
    console.timeEnd("ventana 100000 días");
    console.log(JSON.stringify(b) === JSON.stringify(v) ? "OK mismas respuestas" : "DIFERENTE", v);
    for (const k of [30, 365]) {
        let t = performance.now(); mejorSemanaBruta(muchos, k); const tb = performance.now() - t;
        t = performance.now(); mejorSemana(muchos, k); const tv = performance.now() - t;
        console.log(`k=${k}: bruta ${tb.toFixed(1)} ms, ventana ${tv.toFixed(1)} ms`);
    }

    console.log("\nPar más cercano");
    for (const presupuesto of [100000, 140000, 40000]) {
        const traza = [];
        const r = parMasCercano(catalogo, presupuesto, traza);
        console.log(presupuesto, "→", r ? `${r.productos.map((p) => p.producto).join(" + ")} = ${r.suma}` : null);
        if (presupuesto === 100000) console.table(traza);
    }
}
