// Reproduce los dos errores reportados por la gerente y prueba que v0.1 no los tiene.
const ventas = require("./datos");
const { totalPorCiudad, ventasDelDia } = require("./analitica");

const revisar = (descripcion, ok) => {
    console.log(`${ok ? "OK       " : "FALLA    "} ${descripcion}`);
    return ok;
};

// ---------- Error 1: "Bogotá aparecía dos veces" ----------
// Entrada: ventas cuya ciudad viene como "Bogotá" y "Bogotá " (espacio al final).
const conEspacio = [
    ...ventas,
    { id: 13, fecha: "2026-09-07", producto: "Molino manual", ciudad: "Bogotá ", cantidad: 1, precio: 120000 },
];

// Versión preliminar (con el error): agrupa por el texto tal cual.
const totalPorCiudadPreliminar = (ventas) =>
    ventas.reduce((grupos, v) => {
        grupos[v.ciudad] = (grupos[v.ciudad] || 0) + v.cantidad * v.precio;
        return grupos;
    }, {});

console.log("\n--- Error 1: ciudad duplicada ---");
console.log("Preliminar:", Object.keys(totalPorCiudadPreliminar(conEspacio)));
console.log("v0.1:      ", Object.keys(totalPorCiudad(conEspacio)));
const claves = Object.keys(totalPorCiudad(conEspacio));
const ok1 = revisar("Bogotá aparece una sola vez", claves.filter((c) => c === "bogota").length === 1 && claves.length === 4);

// ---------- Error 2: "ticket promedio daba NaN en un día sin ventas" ----------
// Entrada: una fecha sin registros, p. ej. "2026-09-10".
const ticketPreliminar = (ventas) => {
    let total = 0;
    for (const v of ventas) total += v.cantidad * v.precio;
    return total / ventas.length; // 0 / 0 = NaN cuando no hay ventas
};

console.log("\n--- Error 2: NaN en día sin ventas ---");
const sinVentas = ventas.filter((v) => v.fecha === "2026-09-10");
console.log("Preliminar:", ticketPreliminar(sinVentas));
console.log("v0.1:      ", ventasDelDia(ventas, "2026-09-10"));
const dia = ventasDelDia(ventas, "2026-09-10");
const ok2 = revisar("Día sin ventas sin NaN", Object.values(dia).every((x) => !Number.isNaN(x) && x !== undefined));

process.exitCode = ok1 && ok2 ? 0 : 1;
