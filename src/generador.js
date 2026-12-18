// Genera historiales de ventas de cualquier tamaño con la misma estructura del Día 1:
// { id, fecha, cliente, producto, ciudad, cantidad, precio }
const PRODUCTOS = [
    { producto: "Origen Huila 500 g", precio: 42000 },
    { producto: "Origen Nariño 250 g", precio: 26000 },
    { producto: "Origen Sierra 500 g", precio: 45000 },
    { producto: "Prensa francesa", precio: 95000 },
    { producto: "Molino manual", precio: 120000 },
];
const CIUDADES = ["Medellín", "Bogotá", "Cali", "Pereira", "Barranquilla"];

// Entero al azar entre min y max (ambos incluidos).
const azar = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;

// Fecha "AAAA-MM-DD" a partir del 2026-01-01 más `dias` días.
const fechaDesde = (dias) => {
    const fecha = new Date(Date.UTC(2026, 0, 1 + dias));
    return fecha.toISOString().slice(0, 10);
};

function generarVentas(n) {
    const totalClientes = Math.max(1, Math.floor(n / 3)); // entre 1 y n/3 clientes distintos
    const ventas = [];
    for (let i = 0; i < n; i++) {
        const { producto, precio } = PRODUCTOS[azar(0, PRODUCTOS.length - 1)];
        ventas.push({
            id: i + 1,
            fecha: fechaDesde(azar(0, 364)),
            cliente: "C" + String(azar(1, totalClientes)).padStart(2, "0"),
            producto,
            ciudad: CIUDADES[azar(0, CIUDADES.length - 1)],
            cantidad: azar(1, 5),
            precio,
        });
    }
    return ventas;
}

module.exports = { generarVentas, PRODUCTOS, CIUDADES };

// "node src/generador.js 5" muestra 5 ventas de ejemplo.
if (require.main === module) {
    console.table(generarVentas(Number(process.argv[2]) || 5));
}
