/* app-unificado.js - Quesos Del Valle + FanyLac
   - Integración completa: Slider + Tienda + Carrito + WhatsApp.
   - Colores originales del primer script conservados.
   - Carga productos y promociones desde data/productos.json.
*/

let productos = [];
let carrito = [];
let sliderData = [];

/* ------------------------------------------- */
/* ---------- SLIDER PROMOCIONAL (Código anterior...) ---------- */
/* ------------------------------------------- */
let currentSlideIndex = 0;
let slideInterval;

function inicializarSlider() {
    if (sliderData.length > 0) {
        renderSlides();
        resetInterval();
    } else {
        console.log("No hay datos de promociones en el JSON.");
    }
}

function renderSlides() {
    const sliderContainer = document.getElementById('slider-container');
    const dotsContainer = document.getElementById('dots-container');
    sliderContainer.innerHTML = '';
    dotsContainer.innerHTML = '';

    sliderData.forEach((slide, index) => {
        const slideEl = document.createElement('div');
        slideEl.className = 'slide';
        slideEl.style.backgroundImage = `url(${slide.img})`;
        slideEl.innerHTML = `
            <div class="slide-overlay">
                <h2 class="text-4xl md:text-6xl font-extrabold text-white mb-2">${slide.title}</h2>
                <p class="text-xl md:text-2xl text-white mb-6">${slide.subtitle}</p>
                <button onclick="mostrarAlerta('Navegación: ${slide.link_action}')"
                         class="boton-slider"> ${slide.cta} </button>
            </div>
        `;
        sliderContainer.appendChild(slideEl);

        const dot = document.createElement('div');
        dot.className = 'dot';
        dot.dataset.index = index;
        dot.addEventListener('click', () => goToSlide(index));
        dotsContainer.appendChild(dot);
    });
    updateSlider();
}

function updateSlider() {
    const sliderContainer = document.getElementById('slider-container');
    if (!sliderContainer) return;
    const offset = -currentSlideIndex * 100;
    sliderContainer.style.transform = `translateX(${offset}%)`;

    const dots = document.querySelectorAll('.dot');
    dots.forEach((dot, i) => dot.classList.toggle('activo', i === currentSlideIndex));
}

function nextSlide() {
    if (sliderData.length === 0) return;
    currentSlideIndex = (currentSlideIndex + 1) % sliderData.length;
    updateSlider();
}
function prevSlide() {
    if (sliderData.length === 0) return;
    currentSlideIndex = (currentSlideIndex - 1 + sliderData.length) % sliderData.length;
    updateSlider();
}
function goToSlide(index) {
    currentSlideIndex = index;
    updateSlider();
    resetInterval();
}
function resetInterval() {
    clearInterval(slideInterval);
    if (sliderData.length > 1) slideInterval = setInterval(nextSlide, 5000);
}


/* ------------------------------------------- */
/* ---------- UTILIDAD: Generar Estrellas de Calificación (NUEVA) ---------- */
/* ------------------------------------------- */
function generarEstrellas(score = 0) {
    const maxStars = 5;
    // La clase text-fanny-yellow debe estar definida en tu CSS/Tailwind config
    let starsHtml = '<div class="rating-stars text-fanny-yellow text-base mb-1" aria-label="Calificación promedio">'; 

    // Generar estrellas llenas, medias y vacías
    for (let i = 1; i <= maxStars; i++) {
        if (score >= i) {
            starsHtml += '<i class="fas fa-star"></i>'; 
        } else if (score >= i - 0.5) {
            starsHtml += '<i class="fas fa-star-half-alt"></i>'; 
        } else {
            starsHtml += '<i class="far fa-star text-gray-400"></i>';
        }
    }

    starsHtml += '</div>';
    return starsHtml;
}


/* ------------------------------------------- */
/* ---------- PRODUCTOS Y TIENDA (ACTUALIZADO) ---------- */
/* ------------------------------------------- */
async function cargarProductos() {
    try {
        const res = await fetch("data/productos.json");
        const data = await res.json();
        productos = data.productos || data; // compatibilidad
        sliderData = data.slider_promociones || [];
        mostrarProductos(productos);
        inicializarSlider();
    } catch (err) {
        console.error("Error cargando productos:", err);
        document.getElementById("productos").innerHTML =
            "<p style='color:#f55'>Error al cargar productos.</p>";
    }
}

function mostrarProductos(lista) {
    const cont = document.getElementById("productos");
    cont.innerHTML = "";

    if (lista.length === 0) {
        cont.innerHTML = "<p style='text-align:center;color:#777;'>No hay productos disponibles.</p>";
        return;
    }

    lista.forEach(p => {
        const card = document.createElement("div");
        card.className = "producto";
        
        // ⭐ LÓGICA DE STOCK BAJO (Para colorear el texto)
        const stockClass = p.stock <= 10 && p.stock > 0 ? 'text-fanny-red font-bold' : '';

        card.innerHTML = `
            <div class="producto-imagen-wrapper">
                <img src="${p.imagen}" alt="${escapeHtml(p.nombre)}"
                    onerror="this.src='https://via.placeholder.com/400x300?text=Imagen'">
            </div>
            <div class="producto-contenido">
                <h3>${escapeHtml(p.nombre)}</h3>
                
                ${generarEstrellas(p.calificacion || 0)} <p class="descripcion">${escapeHtml(p.descripcion)}</p>
                <p class="precio">S/ ${Number(p.precio).toFixed(2)}</p>
                
                <p class="stock">Stock: <span data-stock-id="${p.id}" class="${stockClass}">${p.stock}</span></p>
                
                <div style="display:flex;justify-content:center;">
                    <button class="boton-agregar" data-id="${p.id}" ${p.stock <= 0 ? "disabled" : ""}>
                        ${p.stock > 0 ? "Agregar" : "Agotado"}
                    </button>
                </div>
            </div>
        `;
        
        // ⭐ LÓGICA DE CLIC MEJORADA (Solo el botón agrega al carrito)
        card.addEventListener("click", e => {
            // SOLO si el clic viene del botón 'Agregar'
            if (e.target.classList.contains("boton-agregar")) {
                const prod = productos.find(pr => pr.id === p.id);
                if (prod && prod.stock > 0) {
                    agregarAlCarrito(p.id);
                    mostrarAlertaProducto(p.nombre);
                } else {
                    mostrarAlerta("❌ Producto agotado");
                }
            }
            // Los clics en imagen o título ya no ejecutan la función de carrito.
        });
        cont.appendChild(card);
    });
}

/* ---------- FILTROS (CORREGIDO) ---------- */
function aplicarFiltros() {
    const q = document.getElementById("search").value.trim().toLowerCase();
    
    // ⭐ MÁS SEGURO: Usamos .closest() para obtener el elemento activo principal
    const catBtn = document.querySelector(".categoria.activo");
    const cat = catBtn ? catBtn.dataset.cat.toLowerCase() : "todos";

    let filtrados = productos;

    // 🔹 1. Filtrar por categoría (si no es "todos")
    if (cat !== "todos") {
        // Aseguramos que la categoría del producto existe y está en minúsculas
        filtrados = filtrados.filter(p => (p.categoria || '').toLowerCase() === cat);
    }

    // 🔹 2. Filtrar por texto (solo nombre o descripción, NO categoría)
    if (q) {
        filtrados = filtrados.filter(p =>
            (p.nombre || '').toLowerCase().includes(q) ||
            (p.descripcion || '').toLowerCase().includes(q)
        );
    }

    // 🔹 3. Mostrar los resultados o mensaje vacío
    if (filtrados.length === 0) {
        const cont = document.getElementById("productos");
        cont.innerHTML = `
            <p style="text-align:center;color:#ffcc00;font-weight:600;margin-top:20px;">
                ⚠️ No se encontraron productos que coincidan con "<strong>${q}</strong>".
            </p>
        `;
    } else {
        mostrarProductos(filtrados);
    }
}

function filtrarCategoria(e) {
    // ⭐ CORRECCIÓN: Usar closest para asegurar que seleccionamos el botón principal
    const targetElement = e.target.closest(".categoria");
    if (!targetElement) return; 

    document.querySelectorAll(".categoria").forEach(b => b.classList.remove("activo"));
    targetElement.classList.add("activo");
    
    aplicarFiltros();
}

function buscarProductos() {
    aplicarFiltros();
}

/* ------------------------------------------- */
/* ---------- CARRITO (con botón eliminar, mínimo 1 y totales) ---------- */
/* ------------------------------------------- */

function agregarAlCarrito(id) {
    const producto = productos.find(p => p.id === id);
    if (!producto || producto.stock <= 0) {
        mostrarAlerta("❌ Producto agotado");
        return;
    }
    const item = carrito.find(i => i.id === id);
    if (item) {
        item.cantidad++;
        producto.stock--;
    } else {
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

function actualizarStockUI(id, nuevoStock) {
    const span = document.querySelector(`[data-stock-id="${id}"]`);
    if (span) span.textContent = nuevoStock;
    const btn = document.querySelector(`.boton-agregar[data-id="${id}"]`);
    if (btn) {
        btn.textContent = nuevoStock > 0 ? "Agregar" : "Agotado";
        btn.disabled = nuevoStock <= 0;
    }
}

function manejarBotonesCarrito(e) {
    const boton = e.target.closest("button");
    if (!boton) return;
    e.stopPropagation(); // ✅ evita que se cierre el carrito

    const li = boton.closest(".item-carrito");
    if (!li || !li.dataset.id) return;
    const itemId = parseInt(li.dataset.id);

    if (boton.classList.contains("btn-aumentar")) aumentarCantidad(itemId);
    else if (boton.classList.contains("btn-disminuir")) disminuirCantidad(itemId);
    else if (boton.classList.contains("btn-eliminar")) eliminarProducto(itemId);
}

function aumentarCantidad(id) {
    const item = carrito.find(i => i.id === id);
    const producto = productos.find(p => p.id === id);
    if (item && producto && producto.stock > 0) {
        item.cantidad++;
        producto.stock--;
        actualizarCarrito();
        actualizarStockUI(producto.id, producto.stock);
    }
}

function disminuirCantidad(id) {
    const item = carrito.find(i => i.id === id);
    const producto = productos.find(p => p.id === id);
    if (item && producto && item.cantidad > 1) { // ✅ mínimo 1
        item.cantidad--;
        producto.stock++;
        actualizarCarrito();
        actualizarStockUI(producto.id, producto.stock);
    }
}

function eliminarProducto(id) {
    const index = carrito.findIndex(i => i.id === id);
    if (index !== -1) {
        const item = carrito[index];
        const producto = productos.find(p => p.id === id);
        if (producto) producto.stock += item.cantidad;
        carrito.splice(index, 1);
        actualizarCarrito();
        actualizarStockUI(id, producto.stock);
        mostrarAlerta("🗑️ Producto eliminado");
    }
}

function actualizarCarrito() {
    const ul = document.getElementById("lista-carrito");
    ul.innerHTML = "";
    let subtotal = 0, cantidadTotal = 0;

    carrito.forEach(item => {
        subtotal += item.precio * item.cantidad;
        cantidadTotal += item.cantidad;

        const li = document.createElement("li");
        li.className = "item-carrito";
        li.dataset.id = item.id;
        li.innerHTML = `
            <img src="${item.imagen}" alt="${escapeHtml(item.nombre)}"
                style="width:50px;height:50px;object-fit:cover;border-radius:6px;">
            <div class="info" style="flex:1;">
                <div style="font-weight:600">${escapeHtml(item.nombre)}</div>
                <div style="font-size:13px;color:#ccc;">
                    S/ ${item.precio.toFixed(2)} x ${item.cantidad} = 
                    S/ ${(item.precio * item.cantidad).toFixed(2)}
                </div>
            </div>
            <div class="acciones" style="display:flex;gap:6px;align-items:center;">
                <button class="btn-disminuir">➖</button>
                <span>${item.cantidad}</span>
                <button class="btn-aumentar">➕</button>
                <button class="btn-eliminar" title="Eliminar">❌</button>
            </div>
        `;
        ul.appendChild(li);
    });

    // 🚚 Envío incluido en el precio
    const costoEnvio = 0;
    const total = subtotal + costoEnvio;

    // 📊 Actualizar totales
    document.getElementById("contador-carrito").textContent = cantidadTotal;
    if (document.getElementById("subtotal"))
        document.getElementById("subtotal").textContent = `S/ ${subtotal.toFixed(2)}`;
    if (document.getElementById("costo-envio"))
        document.getElementById("costo-envio").textContent = `S/ ${costoEnvio.toFixed(2)}`;
    document.getElementById("total").textContent = `S/ ${total.toFixed(2)}`;

    // 🟡 Mensaje de envío
    let mensajeElemento = document.getElementById("mensaje-envio");
    if (!mensajeElemento) {
        mensajeElemento = document.createElement("p");
        mensajeElemento.id = "mensaje-envio";
        mensajeElemento.className = "text-sm text-center text-fanny-yellow font-semibold mt-2";
        const footer = document.querySelector(".carrito-footer .totales-resumen");
        if (footer) footer.appendChild(mensajeElemento);
    }
    mensajeElemento.textContent = "🚚 Delivery gratis";
}



/* ------------------------------------------- */
/* ---------- WHATSAPP (versión mejorada y profesional) ---------- */
/* ------------------------------------------- */
function enviarWhatsApp() {
    if (carrito.length === 0) {
        mostrarAlerta("🛒 Tu carrito está vacío. Agrega productos para hacer tu pedido.");
        return;
    }

    const numero = "51920165696"; // 📱 Tu número de WhatsApp
    
    // 1. Generar la lista de productos
    const productosLista = carrito.map(i =>
        // Usa negritas (*) y saltos de línea (%0A) para formatear
        `*${escapeHtml(i.nombre)}* (x${i.cantidad}) - S/ ${(i.precio * i.cantidad).toFixed(2)}`
    ).join("%0A");

    // 2. Calcular Totales
    const subtotal = carrito.reduce((sum, i) => sum + i.precio * i.cantidad, 0);
    const costoEnvio = 0.00; // Asumimos 0 por ahora, basado en tu código
    const total = subtotal + costoEnvio;

    // 3. Crear el mensaje final
    const msg = `
*--- 🧀 PEDIDO NUEVO: FanyLac ---*
%0A
*Detalle del Pedido:*
%0A${productosLista}%0A
*----------------------------------------*
*Subtotal:* S/ ${subtotal.toFixed(2)}
*Costo de Envío:* S/ ${costoEnvio.toFixed(2)}
*TOTAL A PAGAR:* S/ *${total.toFixed(2)}*%0A
*----------------------------------------*
%0A
_Por favor, confírmame la dirección de entrega y el método de pago (Yape/Transferencia) para procesar tu compra. ¡Gracias!_
    `.trim(); // Eliminar espacios iniciales/finales

    const url = /Android|iPhone|iPad/i.test(navigator.userAgent)
        ? `whatsapp://send?phone=${numero}&text=${encodeURIComponent(msg)}` // Usamos encodeURIComponent
        : `https://wa.me/${numero}?text=${encodeURIComponent(msg)}`; // Usamos encodeURIComponent

    // 🔹 Abrir WhatsApp
    const w = window.open(url, "_blank");
    if (w) w.opener = null;

    // 🔹 Vaciar y cerrar carrito
    // NO vacíes el carrito ANTES de que se envíe el mensaje.
    // Lo ideal es vaciarlo cuando el usuario confirma el envío en WhatsApp.
    // Sin embargo, para mantener el flujo de tu app actual:
    setTimeout(() => {
        carrito = [];
        actualizarCarrito();
        cerrarCarrito();
        mostrarAlerta("✅ Pedido generado. ¡Te esperamos en WhatsApp!");
    }, 500);
}


/* ------------------------------------------- */
/* ---------- ALERTAS ---------- */
/* ------------------------------------------- */
function mostrarAlerta(texto) {
    const alerta = document.createElement("div");
    alerta.className = "alerta";
    alerta.textContent = texto;
    document.body.appendChild(alerta);
    setTimeout(() => alerta.classList.add("visible"), 50);
    setTimeout(() => { alerta.classList.remove("visible"); setTimeout(() => alerta.remove(), 300); }, 2000);
}
function mostrarAlertaProducto(nombre) {
    const alerta = document.createElement("div");
    alerta.className = "alerta producto-agregado";
    alerta.textContent = `🛒 ${nombre} agregado`;
    document.body.appendChild(alerta);
    setTimeout(() => alerta.classList.add("visible"), 50);
    setTimeout(() => { alerta.classList.remove("visible"); setTimeout(() => alerta.remove(), 300); }, 1500);
}
function escapeHtml(text) {
    return String(text)
        .replace(/&/g, "&amp;").replace(/</g, "&lt;")
        .replace(/>/g, "&gt;").replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
}

/* ------------------------------------------- */
/* ---------- EVENTOS ---------- */
/* ------------------------------------------- */
document.addEventListener("DOMContentLoaded", () => {
    cargarProductos();
    document.querySelectorAll(".categoria").forEach(btn =>
        btn.addEventListener("click", filtrarCategoria)
    );
    document.getElementById("search").addEventListener("input", buscarProductos);
    document.getElementById("carrito-icono").addEventListener("click", toggleCarrito);
    document.getElementById("cerrar-carrito").addEventListener("click", toggleCarrito);
    document.getElementById("seguir-comprando").addEventListener("click", () => {
        cerrarCarrito();
    });
    document.getElementById("btn-whatsapp").addEventListener("click", enviarWhatsApp);
    document.getElementById("lista-carrito").addEventListener("click", manejarBotonesCarrito);
    document.getElementById("next-btn")?.addEventListener("click", () => {
        nextSlide();
        resetInterval();
    });
    document.getElementById("prev-btn")?.addEventListener("click", () => {
        prevSlide();
        resetInterval();
    });

    // 🧺 Cerrar carrito al hacer clic fuera (sin afectar los botones internos)
    document.addEventListener("click", (e) => {
        const carritoEl = document.getElementById("carrito");
        const icono = document.getElementById("carrito-icono");

        if (!carritoEl || !icono) return;

        // 🚫 Si haces clic dentro del carrito, en el icono o en un botón interno, no cerrar
        if (
            carritoEl.contains(e.target) ||
            icono.contains(e.target) ||
            e.target.closest(".btn-aumentar") ||
            e.target.closest(".btn-disminuir")
        ) return;

        // ✅ Solo cerrar si haces clic fuera completamente
        if (carritoEl.classList.contains("open")) {
            cerrarCarrito();
        }
    });
}); // 👈 cierre correcto del DOMContentLoaded

/* ---------- Toggle Carrito ---------- */
function toggleCarrito() {
    document.getElementById("carrito").classList.toggle("open");
}

function cerrarCarrito() {
    document.getElementById("carrito").classList.remove("open");
}

/* ---------- Seguir comprando ---------- */
function seguirComprando() {
    cerrarCarrito();
    mostrarAlerta("🧺 Puedes seguir comprando.");
}
