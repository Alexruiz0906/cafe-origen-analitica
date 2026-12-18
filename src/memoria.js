// MiniReto 7: cadena de métodos vs. un solo recorrido (tiempo y memoria).
const { generarVentas, CIUDADES } = require("./generador");
const { normalizar, valorVenta, totalCiudadCadena, totalCiudadUnaPasada } = require("./analitica");

// 1. Mismo resultado con 10.000 ventas, para cada ciudad.
const ventas = generarVentas(10000);
let iguales = true;
for (const ciudad of [...CIUDADES, " BOGOTA ", "Tunja"]) {
    const cadena = totalCiudadCadena(ventas, ciudad);
    const unaPasada = totalCiudadUnaPasada(ventas, ciudad);
    if (cadena !== unaPasada) iguales = false;
    console.log(`${cadena === unaPasada ? "OK       " : "DIFERENTE"} ${ciudad.padEnd(14)} cadena=${cadena} unaPasada=${unaPasada}`);
}
console.log(iguales ? "Ambas versiones dan lo mismo con 10.000 ventas\n" : "Hay diferencias\n");

// 2. Recorridos y arreglos intermedios, contando elementos visitados por cada etapa.
const contarCadena = (ventas, ciudad) => {
    const buscada = normalizar(ciudad);
    const visitas = [0, 0, 0, 0];
    const paso1 = ventas.map((v) => (visitas[0]++, { ...v, ciudad: normalizar(v.ciudad) }));
    const paso2 = paso1.filter((v) => (visitas[1]++, v.ciudad === buscada));
    const paso3 = paso2.map((v) => (visitas[2]++, valorVenta(v)));
    paso3.reduce((acum, valor) => (visitas[3]++, acum + valor), 0);
    return { visitas, arreglos: [paso1.length, paso2.length, paso3.length] };
};
const contarUnaPasada = (ventas, ciudad) => {
    const buscada = normalizar(ciudad);
    let visitas = 0;
    let total = 0;
    for (const v of ventas) {
        visitas++;
        if (normalizar(v.ciudad) === buscada) total += valorVenta(v);
    }
    return { visitas, arreglos: [] };
};
const c = contarCadena(ventas, "Medellín");
const u = contarUnaPasada(ventas, "Medellín");
console.log("Medellín con 10.000 ventas");
console.table([
    {
        version: "totalCiudadCadena",
        recorridos: c.visitas.length,
        "elementos visitados": `${c.visitas.join(" + ")} = ${c.visitas.reduce((a, b) => a + b)}`,
        "arreglos nuevos": c.arreglos.length,
        "tamaño de los arreglos": c.arreglos.join(" / "),
    },
    { version: "totalCiudadUnaPasada", recorridos: 1, "elementos visitados": u.visitas, "arreglos nuevos": 0, "tamaño de los arreglos": "-" },
]);

// 3. Tiempo promedio de cada versión (10 repeticiones).
const medir = (fn, datos) => {
    fn(datos, "Medellín"); // calentamiento
    const inicio = performance.now();
    for (let i = 0; i < 10; i++) fn(datos, "Medellín");
    return Number(((performance.now() - inicio) / 10).toFixed(2));
};
const grande = generarVentas(1000000);
console.log("Tiempo promedio (ms)");
console.table([
    { n: 10000, cadena: medir(totalCiudadCadena, ventas), unaPasada: medir(totalCiudadUnaPasada, ventas) },
    { n: 1000000, cadena: medir(totalCiudadCadena, grande), unaPasada: medir(totalCiudadUnaPasada, grande) },
]);
