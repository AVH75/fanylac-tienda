/* script.js - Tienda Quesos Del Valle
    - Código actualizado y optimizado.
    - FIX: Permite eliminar productos reduciendo la cantidad a cero.
    - FIX: Mejor manejo de eventos en el carrito (delegación).
    - Refactor: Lógica de filtrado combinada (DRY).
*/

let productos = [];
let carrito = [];

document.addEventListener("DOMContentLoaded", () => {
    cargarProductos();
    
    // Asigna eventos a botones de filtrado y búsqueda
    document.querySelectorAll(".categoria").forEach(btn => btn.addEventListener("click", filtrarCategoria));
    document.getElementById("search").addEventListener("input", buscarProductos);
    
    // Eventos del carrito
    document.getElementById("carrito-icono").addEventListener("click", toggleCarrito);
    document.getElementById("cerrar-carrito").addEventListener("click", toggleCarrito);
    document.getElementById("vaciar-carrito").addEventListener("click", vaciarCarrito);
    document.getElementById("btn-whatsapp").addEventListener("click", enviarWhatsApp);

    // Delegación de eventos para los botones ➕ y ➖ del carrito (Mejora)
    document.getElementById("lista-carrito").addEventListener("click", manejarBotonesCarrito);
});

/* ---------- Cargar productos ---------- */
async function cargarProductos() {
    try {
        const res = await fetch("data/productos.json");
        productos = await res.json();
        mostrarProductos(productos);
    } catch (err) {
        console.error("Error cargando productos:", err);
        document.getElementById("productos").innerHTML = "<p style='color:#f55'>Error al cargar productos.</p>";
    }
}

/* ---------- Mostrar productos ---------- */
function mostrarProductos(lista) {
    const cont = document.getElementById("productos");
    cont.innerHTML = "";

    lista.forEach(p => {
        const card = document.createElement("div");
        card.className = "producto";
        
        card.innerHTML = `
            <div class="producto-imagen-wrapper"> 
                <img src="${p.imagen}" alt="${escapeHtml(p.nombre)}" 
                    onerror="this.src='https://via.placeholder.com/400x300?text=Imagen'">
            </div>
            <div class="producto-contenido">
                <h3>${escapeHtml(p.nombre)}</h3>
                <p class="descripcion">${escapeHtml(p.descripcion)}</p>
                <p class="precio">S/ ${Number(p.precio).toFixed(2)}</p>
                <p class="stock">Stock: <span data-stock-id="${p.id}">${p.stock}</span></p>
                <div style="display:flex;justify-content:center;">
                    <button class="boton-agregar" data-id="${p.id}" ${p.stock <= 0 ? "disabled" : ""}>
                        ${p.stock > 0 ? "Agregar" : "Agotado"}
                    </button>
                </div>
            </div>
        `;

        // Evento para toda la tarjeta (solo si se hace clic en la imagen, título o botón)
        card.addEventListener("click", e => {
            if (
                e.target.classList.contains("boton-agregar") ||
                e.target.tagName === "IMG" ||
                e.target.tagName === "H3"
            ) {
                // Si el stock es 0, el botón ya estará deshabilitado, pero comprobamos
                const productoParaAgregar = productos.find(prod => prod.id === p.id);
                if (productoParaAgregar.stock > 0) {
                    agregarAlCarrito(p.id);
                    mostrarAlertaProducto(p.nombre);
                }
            }
        });

        cont.appendChild(card);
    });
}

/* ---------- Lógica unificada de Filtrado y Búsqueda (Mejora DRY) ---------- */
function aplicarFiltros() {
    const q = document.getElementById("search").value.trim().toLowerCase();
    const catBtn = document.querySelector(".categoria.activo");
    // Si no hay botón activo, asume "todos"
    const cat = catBtn ? catBtn.dataset.cat : "todos"; 

    let filtrados = productos;

    // 1. Filtrar por categoría
    if (cat !== "todos") {
        filtrados = filtrados.filter(p => p.categoria === cat);
    }

    // 2. Filtrar por búsqueda
    if (q) {
        filtrados = filtrados.filter(p => p.nombre.toLowerCase().includes(q) || p.descripcion.toLowerCase().includes(q));
    }
    
    mostrarProductos(filtrados);
}

function filtrarCategoria(e) {
    document.querySelectorAll(".categoria").forEach(b => b.classList.remove("activo"));
    e.target.classList.add("activo");
    aplicarFiltros();
}

function buscarProductos() {
    aplicarFiltros();
}

/* ---------- Agregar al carrito ---------- */
function agregarAlCarrito(id) {
    const producto = productos.find(p => p.id === id);
    if (!producto) return;
    
    // Ya comprobado en el listener de la tarjeta, pero es una buena defensa
    if (producto.stock <= 0) {
        mostrarAlerta("❌ Producto agotado");
        return;
    }

    const item = carrito.find(i => i.id === id);
    if (item) {
        // Aumenta cantidad y reduce stock
        item.cantidad++;
        producto.stock--;
    } else {
        // Agrega nuevo ítem y reduce stock
        carrito.push({
            id: producto.id,
            nombre: producto.nombre,
            precio: producto.precio,
            imagen: producto.imagen,
            cantidad: 1
        });
        producto.stock--;
    }

    actualizarCarrito();
    actualizarStockUI(producto.id, producto.stock);
}

/* ---------- Actualizar stock visual ---------- */
function actualizarStockUI(id, nuevoStock) {
    // 1. Actualiza el span de stock en la tarjeta
    const span = document.querySelector(`[data-stock-id="${id}"]`);
    if (span) span.textContent = nuevoStock;

    // 2. Actualiza el botón de agregar (Usa el data-id del botón, mejora de eficiencia)
    const btn = document.querySelector(`.boton-agregar[data-id="${id}"]`);

    if (btn) {
        if (nuevoStock <= 0) {
            btn.textContent = "Agotado";
            btn.disabled = true;
        } else {
            btn.textContent = "Agregar";
            btn.disabled = false;
        }
    }
}

/* ---------- Manejo de botones de carrito (Delegación de Eventos) ---------- */
function manejarBotonesCarrito(e) {
    e.stopPropagation(); // Evita que el clic en el botón cierre el carrito
    const boton = e.target.closest('button');
    if (!boton) return;
    
    // El ID se lee del elemento <li> padre
    const li = boton.closest(".item-carrito");
    if (!li || !li.dataset.id) return;
    
    const itemId = parseInt(li.dataset.id); 
    
    if (boton.classList.contains('btn-aumentar')) {
        aumentar(e, itemId);
    } else if (boton.classList.contains('btn-disminuir')) {
        disminuir(e, itemId);
    }
}


/* ---------- Mostrar carrito ---------- */
function actualizarCarrito() {
    const ul = document.getElementById("lista-carrito");
    ul.innerHTML = "";
    let total = 0;
    let cantidadTotal = 0;

    carrito.forEach(item => {
        total += item.precio * item.cantidad;
        cantidadTotal += item.cantidad;

        const li = document.createElement("li");
        li.className = "item-carrito";
        li.dataset.id = item.id; // CLAVE para la delegación de eventos
        
        li.innerHTML = `
            <img src="${item.imagen}" alt="${escapeHtml(item.nombre)}"
                style="width:50px;height:50px;object-fit:cover;border-radius:6px;">
            <div class="info" style="flex:1;">
                <div style="font-weight:600">${escapeHtml(item.nombre)}</div>
                <div style="font-size:13px;color:#ccc;">S/ ${item.precio.toFixed(2)} x ${item.cantidad} = 
                    S/ ${(item.precio * item.cantidad).toFixed(2)}</div>
            </div>
            <div class="acciones" style="display:flex;gap:6px;align-items:center;">
                <button class="btn-disminuir" title="Quitar uno">➖</button>
                <span>${item.cantidad}</span>
                <button class="btn-aumentar" title="Agregar uno">➕</button>
            </div>
        `;
        ul.appendChild(li);
    });

    document.getElementById("contador-carrito").textContent = cantidadTotal;
    document.getElementById("total").textContent = `S/ ${total.toFixed(2)}`;
}

/* ---------- Aumentar cantidad ---------- */
function aumentar(e, id) {
    // e.stopPropagation() se maneja en manejarBotonesCarrito
    const item = carrito.find(i => i.id === id);
    const producto = productos.find(p => p.id === id);
    if (!item || !producto) return;

    if (producto.stock <= 0) {
        mostrarAlerta("❌ No hay más stock disponible");
        return;
    }

    item.cantidad++;
    producto.stock--;
    actualizarCarrito();
    actualizarStockUI(id, producto.stock);
}

/* ---------- Disminuir cantidad (CORRECCIÓN CRÍTICA) ---------- */
function disminuir(e, id) {
    // e.stopPropagation() se maneja en manejarBotonesCarrito
    const itemIndex = carrito.findIndex(i => i.id === id);
    const item = carrito[itemIndex];
    const producto = productos.find(p => p.id === id);
    if (!item || !producto) return;

    if (item.cantidad <= 1) {
        // CORRECCIÓN: Si es 1, lo elimina del carrito y recupera el stock.
        carrito.splice(itemIndex, 1);
        producto.stock++;
    } else {
        // Si es mayor a 1, solo disminuye la cantidad y recupera el stock.
        item.cantidad--;
        producto.stock++;
    }

    actualizarCarrito();
    actualizarStockUI(id, producto.stock);

    // Opcional: Re-renderizar los productos si el stock cambia significativamente (por si un producto agotado se repone)
    if (producto.stock > 0) { 
        aplicarFiltros(); 
    }
}

/* ---------- Vaciar carrito ---------- */
function vaciarCarrito() {
    carrito.forEach(i => {
        const p = productos.find(prod => prod.id === i.id);
        if (p) p.stock += i.cantidad;
    });
    carrito = [];
    actualizarCarrito();
    aplicarFiltros(); // Usa la función unificada para mantener los filtros aplicados
}

/* ---------- Abrir / cerrar carrito ---------- */
function toggleCarrito() {
    document.getElementById("carrito").classList.toggle("open");
}
function cerrarCarrito() {
    document.getElementById("carrito").classList.remove("open");
}

/* ---------- Cerrar carrito al hacer clic fuera ---------- */
document.addEventListener("click", (e) => {
    const carritoEl = document.getElementById("carrito");
    const icono = document.getElementById("carrito-icono");

    if (
        carritoEl.classList.contains("open") &&
        !carritoEl.contains(e.target) &&
        !icono.contains(e.target)
    ) {
        cerrarCarrito();
    }
});

/* ---------- Enviar pedido instantáneamente a WhatsApp ---------- */
function enviarWhatsApp() {
    if (carrito.length === 0) {
        mostrarAlerta("Tu carrito está vacío");
        return;
    }

    const numero = "51920165696"; // 👈 tu número con código país (51)
    const productosTexto = carrito
        .map(i => `• ${escapeHtml(i.nombre)} x${i.cantidad} - S/ ${(i.precio * i.cantidad).toFixed(2)}`)
        .join("%0A");

    const total = carrito
        .reduce((sum, i) => sum + i.precio * i.cantidad, 0)
        .toFixed(2);

    const mensaje =
        `🧀 *Pedido Quesos Del Valle*%0A${productosTexto}%0A%0A💰 *Total:* S/ ${total}%0A📍 Por favor, confirmar disponibilidad.`;

    const isMobile = /Android|iPhone|iPad/i.test(navigator.userAgent);
    const url = isMobile
        ? `whatsapp://send?phone=${numero}&text=${mensaje}`
        : `https://wa.me/${numero}?text=${mensaje}`;

    const nuevaVentana = window.open(url, "_blank", "noopener,noreferrer");
    if (nuevaVentana) nuevaVentana.opener = null;

    vaciarCarrito();
    cerrarCarrito();
    mostrarAlerta("✅ Pedido enviado por WhatsApp");
}

/* ---------- Mostrar alerta elegante (general) ---------- */
function mostrarAlerta(texto) {
    const alerta = document.createElement("div");
    alerta.className = "alerta";
    alerta.textContent = texto;
    document.body.appendChild(alerta);
    setTimeout(() => alerta.classList.add("visible"), 50);
    setTimeout(() => {
        alerta.classList.remove("visible");
        setTimeout(() => alerta.remove(), 300);
    }, 2000);
}

/* ---------- Alerta al agregar producto ---------- */
function mostrarAlertaProducto(nombre) {
    const alerta = document.createElement("div");
    alerta.className = "alerta producto-agregado"; // Clase adicional para estilo si es necesario
    alerta.textContent = `🛒 ${nombre} agregado`;
    document.body.appendChild(alerta);
    setTimeout(() => alerta.classList.add("visible"), 50);
    setTimeout(() => {
        alerta.classList.remove("visible");
        setTimeout(() => alerta.remove(), 300);
    }, 1500);
}

/* ---------- Escape HTML para seguridad (XSS) ---------- */
function escapeHtml(text) {
    return String(text)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
}