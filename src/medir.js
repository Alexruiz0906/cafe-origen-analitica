// MiniReto 5: cuenta las operaciones de cada función para varios tamaños de entrada.
const { generarVentas } = require("./generador");
const ventasDia1 = require("./datos");
const a = require("./analitica");
const {
    totalVendidoContado,
    ventaMayorContado,
    totalPorCiudadContado,
    primeraVentaContado,
} = require("./instrumentadas");

// Las versiones instrumentadas deben dar el mismo resultado que las originales.
const iguales =
    totalVendidoContado(ventasDia1, { operaciones: 0 }) === a.totalVendido(ventasDia1) &&
    ventaMayorContado(ventasDia1, { operaciones: 0 }) === a.ventaMayor(ventasDia1) &&
    JSON.stringify(totalPorCiudadContado(ventasDia1, { operaciones: 0 })) ===
        JSON.stringify(a.totalPorCiudad(ventasDia1));
console.log(`${iguales ? "OK" : "DIFERENTE"} instrumentadas = originales con los datos del Día 1`);

const funciones = {
    totalVendido: totalVendidoContado,
    ventaMayor: ventaMayorContado,
    totalPorCiudad: totalPorCiudadContado,
    primeraVenta: primeraVentaContado,
};

const tabla = [];
for (const n of [100, 1000, 10000, 100000]) {
    const ventas = generarVentas(n);
    if (ventas.length !== n) throw new Error(`generarVentas(${n}) devolvió ${ventas.length} ventas`);
    const fila = { n };
    for (const [nombre, fn] of Object.entries(funciones)) {
        const contador = { operaciones: 0 };
        fn(ventas, contador);
        fila[nombre] = contador.operaciones;
    }
    tabla.push(fila);
}

console.log("\nOperaciones por función");
console.table(tabla);

// Cuántas veces crece el trabajo cuando n se multiplica por 10.
console.log("Factor de crecimiento (fila / fila anterior)");
console.table(
    tabla.slice(1).map((fila, i) => {
        const factor = { n: `${tabla[i].n} → ${fila.n}` };
        for (const nombre of Object.keys(funciones)) factor[nombre] = `x${fila[nombre] / tabla[i][nombre]}`;
        return factor;
    })
);
