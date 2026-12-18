// Versiones instrumentadas de funciones del motor: hacen lo mismo que las de analitica.js,
// pero reciben un objeto contador (por referencia) y le suman 1 por cada elemento
// visitado y por cada comparación.
const { valorVenta, normalizar } = require("./analitica");

function totalVendidoContado(ventas, contador) {
    let total = 0;
    for (const v of ventas) {
        contador.operaciones++; // visita
        total += valorVenta(v);
    }
    return total;
}

function ventaMayorContado(ventas, contador) {
    let mayor = null;
    for (const v of ventas) {
        contador.operaciones++; // visita
        contador.operaciones++; // comparación
        if (mayor === null || valorVenta(v) > valorVenta(mayor)) {
            mayor = v;
        }
    }
    return mayor;
}

function totalPorCiudadContado(ventas, contador) {
    const grupos = {};
    for (const v of ventas) {
        contador.operaciones++; // visita
        const ciudad = normalizar(v.ciudad);
        grupos[ciudad] = (grupos[ciudad] || 0) + valorVenta(v);
    }
    return grupos;
}

// Complejidad constante: siempre hace una sola operación, sin importar n.
function primeraVentaContado(ventas, contador) {
    contador.operaciones++; // acceso directo a la posición 0
    return ventas.length > 0 ? ventas[0] : null;
}

module.exports = {
    totalVendidoContado,
    ventaMayorContado,
    totalPorCiudadContado,
    primeraVentaContado,
};
