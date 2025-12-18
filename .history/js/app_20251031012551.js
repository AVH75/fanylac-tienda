/* ... (Código JavaScript anterior) ... */

    if (carrito.length === 0) {
        ul.innerHTML = '<li class="p-4 text-center text-gray-500">El carrito está vacío.</li>';
    }

    carrito.forEach(item => {
        total += item.precio * item.cantidad;
        cantidadTotal += item.cantidad;

        const li = document.createElement("li");
        li.className = "item-carrito flex items-center gap-3 border-b pb-3";
        li.dataset.id = item.id; 
        
        li.innerHTML = `
            <img src="${item.imagen}" alt="${escapeHtml(item.nombre)}"
                class="w-12 h-12 object-cover rounded-md flex-shrink-0">
            <div class="info flex-1">
                <div class="font-semibold text-sm text-gray-800">${escapeHtml(item.nombre)}</div>
                <div class="text-xs text-gray-500">S/ ${item.precio.toFixed(2)} x ${item.cantidad}</div>
                <strong class="text-sm text-fanny-red">S/ ${(item.precio * item.cantidad).toFixed(2)}</strong>
            </div>
            <div class="acciones flex gap-1 items-center flex-shrink-0">
                <button class="btn-disminuir text-sm p-1 bg-gray-200 rounded hover:bg-gray-300 transition" title="Quitar uno">➖</button>
                <span class="font-semibold w-4 text-center text-sm">${item.cantidad}</span>
                <button class="btn-aumentar text-sm p-1 bg-gray-200 rounded hover:bg-gray-300 transition" title="Agregar uno">➕</button>
            </div>
        `;
        ul.appendChild(li);
    });

    contador.textContent = cantidadTotal;
    totalEl.textContent = `S/ ${total.toFixed(2)}`;
}

/* ---------- Aumentar cantidad ---------- */
function aumentar(e, id) {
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

/* ---------- Disminuir cantidad (elimina si es 1) ---------- */
function disminuir(e, id) {
    const itemIndex = carrito.findIndex(i => i.id === id);
    const item = carrito[itemIndex];
    const producto = productos.find(p => p.id === id);
    if (!item || !producto) return;

    if (item.cantidad <= 1) {
        carrito.splice(itemIndex, 1);
    }
    
    item.cantidad--; // Se decrementa la cantidad del item
    producto.stock++; // Se recupera el stock
    
    // Si la cantidad llega a 0 después del decremento, se elimina el item (ya manejado por splice arriba)
    if (item.cantidad <= 0) {
         const itemIndexFinal = carrito.findIndex(i => i.id === id);
         if (itemIndexFinal !== -1) carrito.splice(itemIndexFinal, 1);
    }


    actualizarCarrito();
    actualizarStockUI(id, producto.stock);
    aplicarFiltros(); 
}

/* ---------- Vaciar carrito ---------- */
function vaciarCarrito() {
    carrito.forEach(i => {
        const p = productos.find(prod => prod.id === i.id);
        if (p) p.stock += i.cantidad; // Devuelve el stock
    });
    carrito = [];
    actualizarCarrito();
    aplicarFiltros(); // Actualiza los botones de Agotado/Stock
    mostrarAlerta("🗑️ Carrito vaciado");
}

/* ---------- Abrir / cerrar carrito ---------- */
function toggleCarrito() {
    // Estas clases controlan la animación (Tailwind)
    document.getElementById("carrito").classList.toggle("translate-x-full");
    document.getElementById("carrito").classList.toggle("translate-x-0");
}
function cerrarCarrito() {
    document.getElementById("carrito").classList.remove("translate-x-0");
    document.getElementById("carrito").classList.add("translate-x-full");
}

/* ---------- Enviar pedido instantáneamente a WhatsApp ---------- */
function enviarWhatsApp() {
    if (carrito.length === 0) {
        mostrarAlerta("⚠️ Tu carrito está vacío");
        return;
    }

    const numero = "51920165696"; // Ejemplo de número
    const productosTexto = carrito
        .map(i => `• ${escapeHtml(i.nombre)} x${i.cantidad} - S/ ${(i.precio * i.cantidad).toFixed(2)}`)
        .join("%0A");

    const total = carrito
        .reduce((sum, i) => sum + i.precio * i.cantidad, 0)
        .toFixed(2);

    const mensaje =
        `🧀 *Pedido FanyLac*%0A%0A${productosTexto}%0A%0A💰 *Total:* S/ ${total}%0A%0A📍 Por favor, confirmar disponibilidad.`;

    const url = `https://wa.me/${numero}?text=${mensaje}`;

    // Abrir en nueva ventana (simplificado)
    window.open(url, "_blank", "noopener,noreferrer");

    vaciarCarrito();
    cerrarCarrito();
    mostrarAlerta("✅ Pedido enviado. ¡Te contactaremos pronto!");
}

/* ---------- Alertas y Utilidades ---------- */
function mostrarAlerta(texto, esExito = false) {
    const alertaExistente = document.querySelector(".alerta");
    if (alertaExistente) alertaExistente.remove();
    
    const alerta = document.createElement("div");
    // Clase base para la alerta (Tailwind y clase 'alerta' para el CSS tradicional)
    alerta.className = `alerta fixed top-4 right-4 p-3 rounded-lg shadow-xl text-white z-50 transition-all duration-300 transform translate-x-full opacity-0 ${esExito ? 'bg-green-500' : 'bg-red-600'}`;
    alerta.textContent = texto;
    document.body.appendChild(alerta);
    
    setTimeout(() => {
        // Estas clases controlan la visibilidad/animación (CSS/JS)
        alerta.classList.remove("translate-x-full", "opacity-0");
        alerta.classList.add("translate-x-0", "opacity-100");
    }, 50);

    setTimeout(() => {
        alerta.classList.remove("translate-x-0", "opacity-100");
        alerta.classList.add("translate-x-full", "opacity-0");
        setTimeout(() => alerta.remove(), 300);
    }, 2000);
}

function mostrarAlertaProducto(nombre) {
    mostrarAlerta(`🛒 ${nombre} agregado`, true); // Usamos la función unificada con flag de éxito
}

function escapeHtml(text) {
    return String(text)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
}

/* ---------- Inicialización de Eventos ---------- */
document.addEventListener("DOMContentLoaded", () => {
    cargarProductos();
    
    // Asigna eventos a botones de filtrado y búsqueda
    document.querySelectorAll(".categorias button").forEach(btn => btn.addEventListener("click", filtrarCategoria));
    document.getElementById("search").addEventListener("input", buscarProductos);
    
    // NUEVO LISTENER: Delegación para todos los botones de "Agregar al Carrito"
    document.getElementById("productos").addEventListener("click", manejarAgregarAlCarrito);

    // Eventos del carrito
    document.getElementById("carrito-icono").addEventListener("click", toggleCarrito);
    document.getElementById("cerrar-carrito").addEventListener("click", cerrarCarrito); // Usamos cerrarCarrito específico
    document.getElementById("vaciar-carrito").addEventListener("click", vaciarCarrito);
    document.getElementById("btn-whatsapp").addEventListener("click", enviarWhatsApp);

    // Delegación de eventos para los botones ➕ y ➖ del carrito
    document.getElementById("lista-carrito").addEventListener("click", manejarBotonesCarrito);
    
    // Eventos de navegación del slider
    document.getElementById('next-btn').addEventListener('click', () => { nextSlide(); resetInterval(); });
    document.getElementById('prev-btn').addEventListener('click', () => { prevSlide(); resetInterval(); });
    
    // Cerrar carrito al hacer clic fuera
    document.addEventListener("click", (e) => {
        const carritoEl = document.getElementById("carrito");
        const icono = document.getElementById("carrito-icono");

        if (
            carritoEl.classList.contains("translate-x-0") && // Carrito abierto
            !carritoEl.contains(e.target) &&
            !icono.contains(e.target) &&
            !e.target.closest('.alerta')
        ) {
            cerrarCarrito();
        }
    });

    // Inicializar el carrito (por si hay data guardada, aunque el scope no la guarda)
    actualizarCarrito();
});