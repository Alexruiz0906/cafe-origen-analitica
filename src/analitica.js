const ventas = require("./datos.js");

function valorVenta(venta) {
    return venta.cantidad * venta.precio;
}

// Normaliza un nombre: quita espacios al inicio/fin, tildes y mayúsculas.
// "Bogotá ", "bogota" y "Bogotá" quedan como "bogota".
const normalizar = (texto) =>
    texto.trim().normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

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
        if (normalizar(v.ciudad) === normalizar(ciudad)) {
            ventaTotal += valorVenta(v)
        }
    }
    return ventaTotal
}

// ---------- Versiones con métodos de arreglo ----------

const totalVendidoM = (ventas) =>
    ventas.map(valorVenta).reduce((acum, valor) => acum + valor, 0);

const unidadesVendidasM = (ventas) =>
    ventas.reduce((acum, v) => acum + v.cantidad, 0);

const ventasPorCiudadM = (ventas, ciudad) => {
    const buscada = normalizar(ciudad);
    return ventas
        .filter((v) => normalizar(v.ciudad) === buscada)
        .map(valorVenta)
        .reduce((acum, valor) => acum + valor, 0);
};

// ---------- Agrupaciones y rankings ----------

// { ciudad: totalVendido }
const totalPorCiudad = (ventas) =>
    ventas.reduce((grupos, v) => {
        const ciudad = normalizar(v.ciudad);
        grupos[ciudad] = (grupos[ciudad] || 0) + valorVenta(v);
        return grupos;
    }, {});

// { producto: unidades }
const unidadesPorProducto = (ventas) =>
    ventas.reduce((grupos, v) => {
        const producto = v.producto.trim();
        grupos[producto] = (grupos[producto] || 0) + v.cantidad;
        return grupos;
    }, {});

// Ranking de productos por unidades, de mayor a menor.
const rankingPorUnidades = (ventas) => {
    const lista = Object.entries(unidadesPorProducto(ventas)).map(
        ([producto, unidades]) => ({ producto, unidades })
    );
    return [...lista].sort((a, b) => b.unidades - a.unidades);
};

// [{ producto, total }] de los k productos que más dinero generaron, de mayor a menor.
const topProductosPorValor = (ventas, k) => {
    const totales = ventas.reduce((grupos, v) => {
        const producto = v.producto.trim();
        grupos[producto] = (grupos[producto] || 0) + valorVenta(v);
        return grupos;
    }, {});
    const lista = Object.entries(totales).map(([producto, total]) => ({ producto, total }));
    return [...lista].sort((a, b) => b.total - a.total).slice(0, k);
};

// Nombre legible de cada ciudad: { "bogota": "Bogotá" }. Usa la primera forma
// que aparece en los datos, sin espacios y con la primera letra en mayúscula.
const nombresCiudades = (ventas) =>
    ventas.reduce((nombres, v) => {
        const clave = normalizar(v.ciudad);
        if (!(clave in nombres)) {
            const limpio = v.ciudad.trim();
            nombres[clave] = limpio.charAt(0).toUpperCase() + limpio.slice(1);
        }
        return nombres;
    }, {});

// Resumen de un día. Si no hay ventas, todo da 0 (nunca NaN).
const ventasDelDia = (ventas, fecha) => {
    const delDia = ventas.filter((v) => v.fecha === fecha);
    return {
        fecha,
        registros: delDia.length,
        unidades: unidadesVendidasM(delDia),
        total: totalVendidoM(delDia),
        ticketPromedio: ticketPromedio(delDia),
    };
};

// Clientes que compraron más de una vez (versión del compañero, O(n²)).
// Compara cada venta con todas las siguientes.
function clientesRecurrentes(ventas) {
    const recurrentes = [];
    for (let i = 0; i < ventas.length; i++) {
        for (let j = i + 1; j < ventas.length; j++) {
            if (ventas[i].cliente === ventas[j].cliente &&
                !recurrentes.includes(ventas[i].cliente)) {
                recurrentes.push(ventas[i].cliente);
            }
        }
    }
    return recurrentes;
}

// Versión optimizada: un recorrido y dos Set (vistos y recurrentes).
function clientesRecurrentesSet(ventas) {
    const vistos = new Set();
    const recurrentes = new Set();
    for (const v of ventas) {
        if (vistos.has(v.cliente)) {
            recurrentes.add(v.cliente);
        } else {
            vistos.add(v.cliente);
        }
    }
    return [...recurrentes];
}

// Map { cliente: número de compras }
function comprasPorCliente(ventas) {
    const compras = new Map();
    for (const v of ventas) {
        compras.set(v.cliente, (compras.get(v.cliente) || 0) + 1);
    }
    return compras;
}

// Recurrentes a partir del Map de compras.
function clientesRecurrentesMap(ventas) {
    const recurrentes = [];
    for (const [cliente, cantidad] of comprasPorCliente(ventas)) {
        if (cantidad > 1) recurrentes.push(cliente);
    }
    return recurrentes;
}

// ---------- Total de una ciudad: cadena de métodos vs. una pasada ----------

// Legible, pero recorre 4 veces y crea 3 arreglos intermedios.
const totalCiudadCadena = (ventas, ciudad) => {
    const buscada = normalizar(ciudad);
    return ventas
        .map((v) => ({ ...v, ciudad: normalizar(v.ciudad) })) // recorrido 1 → arreglo de n
        .filter((v) => v.ciudad === buscada)                  // recorrido 2 → arreglo de m
        .map(valorVenta)                                       // recorrido 3 → arreglo de m
        .reduce((acum, valor) => acum + valor, 0);             // recorrido 4 → un número
};

// Mismo resultado con un solo recorrido y sin arreglos intermedios.
function totalCiudadUnaPasada(ventas, ciudad) {
    const buscada = normalizar(ciudad);
    let total = 0;
    for (const v of ventas) {
        if (normalizar(v.ciudad) === buscada) {
            total += valorVenta(v);
        }
    }
    return total;
}

module.exports = {
    valorVenta,
    normalizar,
    totalVendido,
    unidadesVendidas,
    ventaMayor,
    ticketPromedio,
    ventasPorCiudad,
    totalVendidoM,
    unidadesVendidasM,
    ventasPorCiudadM,
    totalPorCiudad,
    unidadesPorProducto,
    rankingPorUnidades,
    topProductosPorValor,
    nombresCiudades,
    ventasDelDia,
    clientesRecurrentes,
    clientesRecurrentesSet,
    comprasPorCliente,
    clientesRecurrentesMap,
    totalCiudadCadena,
    totalCiudadUnaPasada,
};

// Solo imprime al ejecutar "node src/analitica.js", no al importarlo.
if (require.main === module) {
    console.log(`Total vendido: ${totalVendido(ventas)}`);
    console.log(`Total unidades vendidas: ${unidadesVendidas(ventas)}`);
    console.log("mayor venta:", ventaMayor(ventas));
    console.log("Ticket promedio:", ticketPromedio(ventas));
    console.log("ventas en medellin:", ventasPorCiudad(ventas, "medellín"));
    console.log("Total por ciudad:", totalPorCiudad(ventas));
    console.log("Ranking por unidades:");
    console.table(rankingPorUnidades(ventas));
    console.log("Top 3 por valor:");
    console.table(topProductosPorValor(ventas, 3));
    console.log("Clientes recurrentes:", clientesRecurrentes(ventas));
}
