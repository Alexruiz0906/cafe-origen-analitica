// Reto 10: análisis para la campaña de fin de año
const { normalizar } = require("./analitica");

// Fuerza bruta: prueba todos los pares. O(n²)
function comboRegaloBruta(catalogo, valor) {
    for (let i = 0; i < catalogo.length; i++) {
        for (let j = i + 1; j < catalogo.length; j++) {
            if (catalogo[i].precio + catalogo[j].precio === valor) {
                return [catalogo[i], catalogo[j]];
            }
        }
    }
    return null;
}

// Con Map de precios ya vistos: para cada producto busco su complemento. O(n)
function comboRegalo(catalogo, valor) {
    const vistos = new Map(); // precio -> producto
    for (const item of catalogo) {
        const falta = valor - item.precio;
        if (vistos.has(falta)) {
            return [vistos.get(falta), item];
        }
        vistos.set(item.precio, item);
    }
    return null;
}

// { ciudad: { producto, veces } } con el producto que más veces aparece en cada ciudad.
// Solo cuenta ventas con cantidad > 0. Si hay empate gana el que apareció primero.
function productoEstrellaPorCiudad(ventas) {
    const conteo = new Map(); // ciudad -> Map(producto -> veces)
    for (const v of ventas) {
        if (v.cantidad <= 0) continue;
        const ciudad = normalizar(v.ciudad);
        if (!conteo.has(ciudad)) conteo.set(ciudad, new Map());
        const productos = conteo.get(ciudad);
        productos.set(v.producto, (productos.get(v.producto) || 0) + 1);
    }
    const estrellas = {};
    for (const [ciudad, productos] of conteo) {
        let mejor = null;
        for (const [producto, veces] of productos) {
            if (mejor === null || veces > mejor.veces) mejor = { producto, veces };
        }
        estrellas[ciudad] = mejor;
    }
    return estrellas;
}

// Primer cliente (en orden de las ventas) que aparece una sola vez. Dos recorridos y un Map.
// Las ventas con cantidad 0 no cuentan (ese cliente en realidad no compró).
function primerClienteUnico(ventas) {
    const compras = new Map();
    for (const v of ventas) {
        if (v.cantidad > 0) compras.set(v.cliente, (compras.get(v.cliente) || 0) + 1);
    }
    for (const v of ventas) {
        if (compras.get(v.cliente) === 1) return v.cliente;
    }
    return null;
}

module.exports = { comboRegaloBruta, comboRegalo, productoEstrellaPorCiudad, primerClienteUnico };

if (require.main === module) {
    const catalogo = require("./catalogo");
    const ventas = require("./datos");
    const { generarVentas } = require("./generador");
    const nombres = (combo) => (combo ? combo.map((c) => `${c.producto} (${c.precio})`).join(" + ") : null);

    for (const valor of [87000, 61000, 50000]) {
        const bruta = comboRegaloBruta(catalogo, valor);
        const rapida = comboRegalo(catalogo, valor);
        const iguales = JSON.stringify(bruta?.map((c) => c.producto).sort()) === JSON.stringify(rapida?.map((c) => c.producto).sort());
        console.log(`${valor}: ${nombres(rapida)} ${iguales ? "(igual a fuerza bruta)" : "(DIFERENTE)"}`);
    }
    console.log("vacío:", comboRegalo([], 87000));

    console.log("\nProducto estrella por ciudad (Día 1):");
    console.table(productoEstrellaPorCiudad(ventas));
    console.log("Producto estrella por ciudad (10.000 generadas):");
    console.table(productoEstrellaPorCiudad(generarVentas(10000)));
    console.log("vacío:", productoEstrellaPorCiudad([]));

    console.log("\nPrimer cliente único (Día 1):", primerClienteUnico(ventas));
    console.log("vacío:", primerClienteUnico([]));
    console.log("todos repiten:", primerClienteUnico([{ cliente: "A", cantidad: 1 }, { cliente: "A", cantidad: 2 }]));
}
