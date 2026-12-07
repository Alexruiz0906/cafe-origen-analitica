const ventas = require("./datos.js");

function valorVenta(venta) {
    return venta.cantidad * venta.precio;
}

function totalVendido(ventas) {
    let total = 0;
    for (const v of ventas) {
        total += valorVenta(v);
    }
    return total;
}
function unidadesVendidas(ventas) {
    let unidades = 0;
    for (const v of ventas) {
        unidades += v.cantidad;
    }
    return unidades;
}
function ventaMayor(ventas) {
    let mayor = null;
    for (const v of ventas) {
        if (mayor === null || valorVenta(v) > valorVenta(mayor)) {
            mayor = v;
        }
    }
    return mayor;
}
function ticketPromedio(ventas) {
    let promedio = 0;
    let ventaValida = 0;
    for (const v of ventas) {
        if (v.cantidad > 0) {
            ventaValida++;
        }
    }
    if (ventaValida === 0) return 0
    promedio = totalVendido(ventas) / ventaValida
    return promedio
}
function ventasPorCiudad(ventas , ciudad){
    let ventaTotal = 0
    for (const v of ventas) {
        if(v.ciudad.trim().toLowerCase() === ciudad.trim().toLowerCase()){
            ventaTotal += valorVenta(v)
        }
    }
    return ventaTotal
}
console.log(`Total vendido: ${totalVendido(ventas)}`);
console.log(`Total unidades vendidas: ${unidadesVendidas(ventas)}`);
console.log("mayor venta:", ventaMayor(ventas));
console.log("Ticket promedio:", ticketPromedio(ventas));
console.log("ventas en medellin:", ventasPorCiudad(ventas , "medellín"));