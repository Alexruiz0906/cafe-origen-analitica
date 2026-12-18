const ventas = require("./datos");
const a = require("./analitica");

// Datos extra con casos borde: espacios, tildes y mayúsculas en la ciudad.
const ventasPrueba = [
    ...ventas,
    { id: 13, producto: "Molino manual", ciudad: "Bogotá ", cantidad: 1, precio: 120000 },
    { id: 14, producto: "Prensa francesa", ciudad: " MEDELLÍN", cantidad: 2, precio: 95000 },
];

const comparar = (nombre, ciclo, metodos) => {
    const resultado = ciclo === metodos ? "OK" : "DIFERENTE";
    console.log(`${resultado.padEnd(9)} ${nombre}: ciclo=${ciclo} métodos=${metodos}`);
    return resultado === "OK";
};

const resultados = [];
const conjuntos = [["datos.js", ventas], ["datos + casos borde", ventasPrueba], ["arreglo vacío", []]];

for (const [etiqueta, datos] of conjuntos) {
    console.log(`\n--- ${etiqueta} ---`);
    resultados.push(comparar("totalVendido", a.totalVendido(datos), a.totalVendidoM(datos)));
    resultados.push(comparar("unidadesVendidas", a.unidadesVendidas(datos), a.unidadesVendidasM(datos)));
    for (const ciudad of ["Medellin", "Bogotá", "cali ", "Pereira", "Tunja"]) {
        resultados.push(
            comparar(`ventasPorCiudad("${ciudad}")`, a.ventasPorCiudad(datos, ciudad), a.ventasPorCiudadM(datos, ciudad))
        );
    }
}

// Ordenar no debe modificar el arreglo original.
const copia = JSON.stringify(ventas);
a.topProductosPorValor(ventas, 3);
a.rankingPorUnidades(ventas);
const intacto = copia === JSON.stringify(ventas);
console.log(`\n${(intacto ? "OK" : "DIFERENTE").padEnd(9)} arreglo original intacto tras ordenar`);
resultados.push(intacto);

const fallos = resultados.filter((ok) => !ok).length;
console.log(fallos === 0 ? "\nTodo OK" : `\n${fallos} comparaciones DIFERENTES`);
process.exitCode = fallos === 0 ? 0 : 1;
