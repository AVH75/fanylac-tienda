/* app.js Quesos Del Valle + FanyLac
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
        // Solo inicializar si el contenedor existe (para evitar errores si no está en el HTML)
        if (document.getElementById("next-btn")) { 
             document.getElementById("next-btn").addEventListener("click", () => {
                 nextSlide();
                 resetInterval();
             });
             document.getElementById("prev-btn").addEventListener("click", () => {
                 prevSlide();
                 resetInterval();
             });
             resetInterval();
        }
    } else {
        console.log("No hay datos de promociones en el JSON.");
    }
}

function renderSlides() {
    const sliderContainer = document.getElementById('slider-container');
    const dotsContainer = document.getElementById('dots-container');
    if (!sliderContainer || !dotsContainer) return;

    sliderContainer.innerHTML = '';
    dotsContainer.innerHTML = '';

    sliderData.forEach((slide, index) => {
        const slideEl = document.createElement('div');
        slideEl.className = 'slide';
        // Asumiendo que slide.img apunta a una imagen de fondo grande
        slideEl.style.backgroundImage = `url(${slide.img})`;
        slideEl.innerHTML = `
           <div class="slide-overlay">
        
                <div class="flex flex-col justify-center items-center text-center p-4"> 
                    <h2 class="text-4xl md:text-6xl font-extrabold text-white mb-2">${escapeHtml(slide.title)}</h2>
                    <p class="text-xl md:text-2xl text-white mb-6">${escapeHtml(slide.subtitle)}</p>
                    <button onclick="mostrarAlerta('Navegación: ${slide.link_action}')"
                     class="boton-slider"> ${escapeHtml(slide.cta)} </button>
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
    if (!sliderContainer || sliderData.length === 0) return;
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
/* ---------- UTILIDAD: Generar Estrellas y Descuento ---------- */
/* ------------------------------------------- */
function generarEstrellas(score = 0) {
    const maxStars = 5;
    let starsHtml = '<div class="rating-stars text-fanny-yellow text-base mb-1" aria-label="Calificación promedio">'; 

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

function calcularDescuento(precioNormal, precioOferta) {
    if (precioNormal && precioOferta < precioNormal) {
        const descuento = ((precioNormal - precioOferta) / precioNormal) * 100;
        return `-${Math.round(descuento)}%`;
    }
    return '';
}

/* ------------------------------------------- */
/* ---------- PRODUCTOS Y TIENDA (ACTUALIZADO) ---------- */
/* ------------------------------------------- */
async function cargarProductos() {
    try {
        const res = await fetch("data/productos.json"); 
        const data = await res.json();
        
        productos = data.productos || []; 
        sliderData = data.slider_promociones || [];
        
        cargarNovedades();
        cargarOfertas();
        mostrarProductos(productos);
        inicializarSlider();
        
    } catch (err) {
        console.error("Error cargando productos:", err);
        document.getElementById("productos").innerHTML =
            "<p style='color:#991B1B; text-align:center;'>Error al cargar productos. Asegúrate de que 'data/productos.json' exista.</p>";
    }
}

/**
 * 🧀 Tarjeta base (usada por carruseles y grid)
 */
function crearTarjetaCarrusel(p) {

    // 💰 Mostrar precios con o sin oferta
    let precioDisplay = "";
    if (p.es_oferta && p.precio_anterior && p.precio < p.precio_anterior) {
        precioDisplay = `
            <p class="text-lg">
                <span class="line-through text-gray-400 mr-2">S/ ${p.precio_anterior.toFixed(2)}</span>
                <span class="text-fanny-yellow font-bold">S/ ${p.precio.toFixed(2)}</span>
            </p>`;
    } else {
        precioDisplay = `<p class="text-lg font-bold text-fanny-yellow">S/ ${p.precio.toFixed(2)}</p>`;
    }

    const stockClass = p.stock > 0 ? "text-stock-disponible" : "text-stock-agotado";

    // 🔖 Etiquetas visuales (OFERTA o NUEVO)
    let etiquetaHTML = "";
    if (p.es_oferta && p.precio_anterior && p.precio < p.precio_anterior) {
        const descuento = calcularDescuento(p.precio_anterior, p.precio);
        etiquetaHTML = `
            <span class="absolute top-2 left-2 bg-red-600 text-white text-xs font-bold px-3 py-1 rounded-full shadow-md">
                OFERTA ${descuento}
            </span>`;
    } else if (p.es_novedad) {
        etiquetaHTML = `
            <span class="absolute top-2 left-2 bg-blue-500 text-white text-xs font-bold px-3 py-1 rounded-full shadow-md">
                NUEVO
            </span>`;
    }

    return `
    <div class="block relative cursor-default bg-fanny-black rounded-2xl overflow-hidden shadow-lg hover:shadow-2xl transition duration-300">
        ${etiquetaHTML}
        <div class="h-40 overflow-hidden rounded-t-xl">
            <img src="${p.imagen}" alt="${escapeHtml(p.nombre)}"
                class="w-full h-full object-cover transition duration-500 ease-in-out hover:scale-105"
                onerror="this.src='https://via.placeholder.com/280x160?text=${escapeHtml(p.nombre)}'">
        </div>
        <div class="p-4 text-white">
            <h3 class="text-xl font-semibold mb-1 truncate">${escapeHtml(p.nombre)}</h3>
            ${generarEstrellas(p.calificacion || 0)}
            <p class="text-sm text-gray-400 h-10 overflow-hidden mb-3">
                ${escapeHtml(p.descripcion.substring(0, 70))}...
            </p>
            <div class="flex justify-between items-end mt-2">
                <div>
                    ${precioDisplay}
                    <span class="text-xs text-gray-500 stock">
                        <span data-stock-id="${p.id}" class="${stockClass}">Stock: ${p.stock}</span>
                    </span>
                </div>
                <button class="bg-fanny-yellow text-fanny-black font-bold py-2 px-4 rounded-full hover:bg-white transition duration-200 boton-agregar" data-id="${p.id}" ${p.stock <= 0 ? "disabled" : ""}>
                    ${p.stock > 0 ? "Agregar" : "Agotado"}
                </button>
            </div>
        </div>
    </div>
    `;
}


/**
 * 🆕 Sección: Novedades
 */
function cargarNovedades() {
    const contenedorNovedades = document.getElementById('novedades-container');
    if (!contenedorNovedades) return;
    
    const novedades = productos.filter(p => p.es_novedad).slice(0, 5); 

    if (novedades.length === 0) {
        contenedorNovedades.parentElement.style.display = 'none';
        return;
    }

    contenedorNovedades.innerHTML = novedades.map(crearTarjetaCarrusel).join('');

    novedades.forEach(p => {
        contenedorNovedades.querySelectorAll(`.boton-agregar[data-id="${p.id}"]`).forEach(btn => {
            btn.addEventListener("click", (e) => {
                e.preventDefault();
                e.stopPropagation();
                if (p.stock > 0) {
                    agregarAlCarrito(p.id);
                    mostrarAlertaProducto(p.nombre);
                } else {
                    mostrarAlerta("❌ Producto agotado");
                }
            });
        });
    });
}

/**
 * 💸 Sección: Ofertas
 */
function cargarOfertas() {
    const contenedorOfertas = document.getElementById('ofertas-container');
    if (!contenedorOfertas) return;
    
    const ofertas = productos.filter(p => p.es_oferta).slice(0, 5); 

    if (ofertas.length === 0) {
        contenedorOfertas.parentElement.style.display = 'none';
        return;
    }

    contenedorOfertas.innerHTML = ofertas.map(crearTarjetaCarrusel).join('');

    ofertas.forEach(p => {
        contenedorOfertas.querySelectorAll(`.boton-agregar[data-id="${p.id}"]`).forEach(btn => {
            btn.addEventListener("click", () => {
                if (p.stock > 0) {
                    agregarAlCarrito(p.id);
                    mostrarAlertaProducto(p.nombre);
                } else {
                    mostrarAlerta("❌ Producto agotado");
                }
            });
        });
    });
}

/**
 * 🛍️ Grid principal de productos
 */
function mostrarProductos(lista) {
    const cont = document.getElementById("productos");
    if (!cont) return;
    cont.innerHTML = "";

    // 2 columnas en móvil, 4 en PC, tanto si hay productos como si no
    const gridClasses = 'grid grid-cols-2 md:grid-cols-4 gap-6 p-4 md:p-8 bg-fanny-black';
    
    if (lista.length === 0) {
        // Aplica las clases de grid para centrar el mensaje de error
        cont.className = gridClasses; 
        cont.innerHTML = "<p class='col-span-full' style='text-align:center;color:#777;margin-top:20px;'>No hay productos disponibles.</p>";
        return;
    }

    cont.className = gridClasses;
    
    // Asegúrate de volver a agregar el título si no está ya en el HTML
    const title = document.createElement('h2');
    
    // ⭐ AJUSTE DE TAMAÑO RESPONSIVE: text-2xl por defecto (móvil) y md:text-4xl para PC
    title.className = 'col-span-full text-center text-2xl md:text-4xl font-bold pt-4 pb-6 text-white'; 
    title.textContent = "Nuestros Quesos Artesanales y Lácteos Frescos";
    cont.appendChild(title);
    
    lista.forEach(p => {
        const card = document.createElement("div");
        card.className = "producto";
        card.innerHTML = crearTarjetaCarrusel(p);

        card.querySelector(".boton-agregar")?.addEventListener("click", () => {
            if (p.stock > 0) {
                agregarAlCarrito(p.id);
                mostrarAlertaProducto(p.nombre);
            } else {
                mostrarAlerta("❌ Producto agotado");
            }
        });

        cont.appendChild(card);
    });
}

/* ------------------------------------------- */
/* ---------- FILTROS (REVISADO para nueva estructura HTML) ---------- */
/* ------------------------------------------- */
function aplicarFiltros() {
    if (productos.length === 0) return;

    const q = document.getElementById("search").value.trim().toLowerCase();
    
    // ⭐ Determinar la categoría activa (PC chips O enlace de móvil)
    const activeChip = document.querySelector(".categoria-chip.activo");
    const activeLink = document.querySelector(".categoria-link.activo");
    
    let cat = "todos";

    if (activeChip) {
        cat = activeChip.dataset.cat.toLowerCase();
    } else if (activeLink) {
         cat = activeLink.dataset.cat.toLowerCase();
    }
    
    let filtrados = productos; 

    // 🔹 1. Filtrar por categoría (si no es "todos")
    if (cat !== "todos") {
        filtrados = filtrados.filter(p => (p.categoria || '').toLowerCase() === cat);
    }

    // 🔹 2. Filtrar por texto (solo nombre o descripción)
    if (q) {
        filtrados = filtrados.filter(p =>
            (p.nombre || '').toLowerCase().includes(q) ||
            (p.descripcion || '').toLowerCase().includes(q)
        );
    }

    // 🔹 3. Mostrar los resultados
    const cont = document.getElementById("productos");
    if (filtrados.length === 0) {
        cont.className = 'grid grid-cols-1 p-4 md:p-8 bg-fanny-black';
        cont.innerHTML = `
            <h2 class="col-span-full text-center text-4xl font-bold text-white pt-10 pb-6">
                 Nuestros Quesos Artesanales y Lácteos Frescos
            </h2>
            <p style="text-align:center;color:#FFD700;font-weight:600;margin-top:20px;">
                ⚠️ No se encontraron productos que coincidan con "<strong>${escapeHtml(q)}</strong>".
            </p>
        `;
    } else {
        mostrarProductos(filtrados);
    }
    
    // Si estamos en móvil, cerrarlo después de filtrar
    const menuDesplegable = document.getElementById("menuDesplegable");
    if (menuDesplegable && !menuDesplegable.classList.contains('hidden')) {
        menuDesplegable.classList.add('hidden');
    }
}

/**
 * Manejador de click en las categorías (Chips de PC y Enlaces de Móvil)
 */
function filtrarCategoria(e) {
    // Buscar el elemento que contiene el data-cat
    const targetElement = e.target.closest(".categoria-chip, .categoria-link");
    if (!targetElement) return; 
    
    e.preventDefault(); // Previene la navegación si es un <a>

    // Clase para PC (chips)
    document.querySelectorAll(".categoria-chip").forEach(b => {
        b.classList.remove("activo", "bg-fanny-yellow", "text-fanny-black");
        b.classList.add('text-white', 'bg-gray-700');
    });

    // Clase para Móvil (enlaces)
     document.querySelectorAll(".categoria-link").forEach(b => {
        b.classList.remove("activo", "bg-fanny-yellow", "text-fanny-black");
        b.classList.add('text-white', 'bg-gray-700');
    });

    // Aplicar estilos activos (amarillo)
    targetElement.classList.add("activo", "bg-fanny-yellow", "text-fanny-black");
    targetElement.classList.remove('text-white', 'bg-gray-700');
    
    aplicarFiltros();
}

function buscarProductos() {
    aplicarFiltros();
}

/* ------------------------------------------- */
/* ---------- LÓGICA DE CARRITO (Sin cambios importantes, solo ajuste de UI) ---------- */
/* ------------------------------------------- */

function agregarAlCarrito(id) {
    const producto = productos.find(p => p.id === id);
    if (!producto || producto.stock <= 0) {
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
    // Recargar los carruseles si son afectados por el stock
    cargarNovedades(); 
    cargarOfertas();
}

function actualizarStockUI(id, nuevoStock) {
    // Actualizar en el GRID principal
    document.querySelectorAll(`[data-stock-id="${id}"]`).forEach(span => {
        span.textContent = `Stock: ${nuevoStock}`;
        span.classList.toggle('text-fanny-red', nuevoStock <= 10 && nuevoStock > 0);
        span.classList.toggle('font-bold', nuevoStock <= 10 && nuevoStock > 0);
    });
    
    // Actualizar botones en toda la página (Grid y Carruseles)
    document.querySelectorAll(`.boton-agregar[data-id="${id}"]`).forEach(btn => {
        btn.textContent = nuevoStock > 0 ? "Agregar" : "Agotado";
        btn.disabled = nuevoStock <= 0;
    });
}

function manejarBotonesCarrito(e) {
    const boton = e.target.closest("button");
    if (!boton) return;
    e.stopPropagation();

    const li = boton.closest(".item-carrito");
    if (!li || !li.dataset.id) return;
    const itemId = parseInt(li.dataset.id);

    if (boton.classList.contains("btn-aumentar")) aumentarCantidad(itemId);
    else if (boton.classList.contains("btn-disminuir")) disminuirCantidad(itemId);
    else if (boton.classList.contains("btn-eliminar")) eliminarProducto(itemId);
    
    // Recargar el grid principal para reflejar el stock actualizado
    // No llamamos a mostrarProductos() aquí, ya que actualizarStockUI es suficiente
}

function aumentarCantidad(id) {
    const item = carrito.find(i => i.id === id);
    const producto = productos.find(p => p.id === id);
    if (item && producto && producto.stock > 0) {
        item.cantidad++;
        producto.stock--;
        actualizarCarrito();
        actualizarStockUI(producto.id, producto.stock);
        cargarNovedades(); // Recargar por stock
        cargarOfertas();
    }
}

function disminuirCantidad(id) {
    const item = carrito.find(i => i.id === id);
    const producto = productos.find(p => p.id === id);
    if (item && producto && item.cantidad > 1) { 
        item.cantidad--;
        producto.stock++;
        actualizarCarrito();
        actualizarStockUI(producto.id, producto.stock);
        cargarNovedades();
        cargarOfertas();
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
        cargarNovedades();
        cargarOfertas();
    }
}

function actualizarCarrito() {
    const ul = document.getElementById("lista-carrito");
    ul.innerHTML = "";
    let subtotal = 0, cantidadTotal = 0;

    if (carrito.length === 0) {
        ul.innerHTML = `<li class="p-4 text-center text-gray-500">El carrito está vacío.</li>`;
    }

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

    const costoEnvio = 0; 
    const total = subtotal + costoEnvio;

    document.getElementById("contador-carrito").textContent = cantidadTotal;
    if (document.getElementById("subtotal"))
        document.getElementById("subtotal").textContent = `S/ ${subtotal.toFixed(2)}`;
    if (document.getElementById("costo-envio"))
        document.getElementById("costo-envio").textContent = `S/ ${costoEnvio.toFixed(2)}`;
    document.getElementById("total").textContent = `S/ ${total.toFixed(2)}`;

    let mensajeElemento = document.getElementById("mensaje-envio");
    if (mensajeElemento) mensajeElemento.textContent = "🚚 Delivery gratis";
}


function enviarWhatsApp() {
    if (carrito.length === 0) {
        mostrarAlerta("🛒 Tu carrito está vacío. Agrega productos para hacer tu pedido.");
        return;
    }

    const numero = "51920165696"; // 📱 Tu número de WhatsApp

    // 1. Generar lista de productos
    const productosLista = carrito.map(i =>
        `*${escapeHtml(i.nombre)}* (x${i.cantidad}) - S/ ${(i.precio * i.cantidad).toFixed(2)}`
    ).join('\n');

    // 2. Calcular totales
    const subtotal = carrito.reduce((sum, i) => sum + i.precio * i.cantidad, 0);
    const costoEnvio = 0.00;
    const total = subtotal + costoEnvio;

    // 3. Crear mensaje
    const msg = `
*--- PEDIDO NUEVO: FanyLac ---*

*Detalle del Pedido:*

${productosLista}

*----------------------------------------*
*Subtotal:* S/ ${subtotal.toFixed(2)}
*Costo de Envío:* S/ ${costoEnvio.toFixed(2)}
*TOTAL A PAGAR:* S/ *${total.toFixed(2)}*
*----------------------------------------*

_Por favor, confírmame la dirección de entrega y el método de pago (Yape/Transferencia). ¡Gracias!_
    `.trim();

    const encodedMsg = encodeURIComponent(msg);
    const esMovil = /Android|iPhone|iPad/i.test(navigator.userAgent);
    const url = esMovil
        ? `whatsapp://send?phone=${numero}&text=${encodedMsg}`
        : `https://web.whatsapp.com/send?phone=${numero}&text=${encodedMsg}`;

    // 🔹 Cerrar carrito inmediatamente antes de abrir WhatsApp
    cerrarCarrito();

    // 🔹 Abrir WhatsApp en nueva pestaña (tienda sigue abierta)
    const nuevaVentana = window.open(url, "_blank", "noopener,noreferrer");

    // 🔹 Limpiar el carrito y actualizar después de abrir WhatsApp
    setTimeout(() => {
        carrito.forEach(item => {
            const producto = productos.find(p => p.id === item.id);
            if (producto) {
                producto.stock += item.cantidad;
                actualizarStockUI(item.id, producto.stock);
            }
        });

        carrito = [];
        actualizarCarrito();
        cargarNovedades();
        cargarOfertas();
        mostrarAlerta("✅ Pedido enviado correctamente. Puedes seguir comprando.");
    }, 1000);
}


/* ------------------------------------------- */
/* ---------- ALERTAS Y UTILIDADES ---------- */
/* ------------------------------------------- */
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

function mostrarAlertaProducto(nombre) {
    const alerta = document.createElement("div");
    alerta.className = "alerta producto-agregado";
    alerta.textContent = `🛒 ${nombre} agregado`;
    document.body.appendChild(alerta);
    setTimeout(() => alerta.classList.add("visible"), 50);
    setTimeout(() => {
        alerta.classList.remove("visible");
        setTimeout(() => alerta.remove(), 300);
    }, 1500);
}

function escapeHtml(text) {
    return String(text)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
}

/* ------------------------------------------- */
/* ---------- FUNCIONALIDAD DEL MENÚ HAMBURGUESA (NUEVA) ---------- */
/* ------------------------------------------- */
/* --- VERSIÓN CON TRANSICIÓN SUAVE (RECOMENDADO) --- */
function toggleMenuHamburguesa() {
    const btnHamburguesa = document.getElementById("btnHamburguesa");
    const menuDesplegable = document.getElementById("menuDesplegable");
    const iconoHamburguesa = btnHamburguesa ? btnHamburguesa.querySelector('i') : null;

    if (!btnHamburguesa || !menuDesplegable || !iconoHamburguesa) return;

    // Toggle de la clase 'active' (que maneja el max-height: 0 -> 400px)
    const isOpen = menuDesplegable.classList.toggle("active"); 

    // Manejo del Ícono y Scroll
    if (isOpen) {
        // Menú abierto: Muestra la 'X'
        iconoHamburguesa.classList.remove('fa-bars');
        iconoHamburguesa.classList.add('fa-times');
        document.body.style.overflowY = 'hidden'; 
    } else {
        // Menú cerrado: Muestra la hamburguesa
        iconoHamburguesa.classList.remove('fa-times');
        iconoHamburguesa.classList.add('fa-bars');
        document.body.style.overflowY = 'auto'; 
    }
}
// ... (asegúrate de que el addEventListener esté en DOMContentLoaded)

/* ------------------------------------------- */
/* ---------- INICIALIZACIÓN DE EVENTOS ---------- */
/* ------------------------------------------- */
document.addEventListener("DOMContentLoaded", () => {
    cargarProductos();

    // ⭐ Eventos para filtros por Categoría (Chips de PC) y Enlaces de Móvil
    document.querySelectorAll(".categoria-chip, .categoria-link").forEach(btn => 
        btn.addEventListener("click", filtrarCategoria)
    );

    document.getElementById("search").addEventListener("input", buscarProductos);
    
    // ⭐ Evento para el botón de hamburguesa móvil
    const btnHamburguesa = document.getElementById("btnHamburguesa");
    if (btnHamburguesa) {
        btnHamburguesa.addEventListener("click", toggleMenuHamburguesa);
    }
    
    // Eventos de Carrito
    document.getElementById("carrito-icono").addEventListener("click", toggleCarrito);
    document.getElementById("cerrar-carrito").addEventListener("click", toggleCarrito);
    document.getElementById("seguir-comprando").addEventListener("click", cerrarCarrito);
    document.getElementById("btn-whatsapp").addEventListener("click", enviarWhatsApp);
    document.getElementById("lista-carrito").addEventListener("click", manejarBotonesCarrito);

    document.addEventListener("click", (e) => {
        const carritoEl = document.getElementById("carrito");
        const icono = document.getElementById("carrito-icono");

        if (!carritoEl || !icono) return;

        if (
            carritoEl.contains(e.target) ||
            icono.contains(e.target) ||
            e.target.closest(".btn-aumentar") ||
            e.target.closest(".btn-disminuir")
        ) return;

        if (carritoEl.classList.contains("open")) {
            cerrarCarrito();
        }
    });
});

/* ---------- Funciones del carrito ---------- */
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