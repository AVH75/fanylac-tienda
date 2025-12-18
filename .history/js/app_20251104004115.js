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
        return `-${Math.round(descuento)}% OFF`;
    }
    return '';
}


/* ------------------------------------------- */
/* ---------- PRODUCTOS Y TIENDA (ACTUALIZADO) ---------- */
/* ------------------------------------------- */
async function cargarProductos() {
    try {
        // Asumiendo que 'data/productos.json' existe
        const res = await fetch("data/productos.json"); 
        const data = await res.json();
        
        productos = data.productos || []; 
        sliderData = data.slider_promociones || [];
        
        // 1. Cargar las secciones destacadas
        cargarNovedades();
        cargarOfertas();

        // 2. Cargar el grid principal
        mostrarProductos(productos);
        
        // 3. Inicializar el slider
        inicializarSlider();
        
    } catch (err) {
        console.error("Error cargando productos:", err);
        document.getElementById("productos").innerHTML =
            "<p style='color:#991B1B; text-align:center;'>Error al cargar productos. Asegúrate de que 'data/productos.json' exista.</p>";
    }
}

/**
 * Genera el HTML de la tarjeta para los CARRUSELES (Novedades/Ofertas).
 */
function crearTarjetaCarrusel(p) {
    let badgeHTML = '';
    let precioDisplay = `<span class="block text-xl font-extrabold text-fanny-yellow">S/ ${p.precio.toFixed(2)}</span>`;
    const stockClass = p.stock <= 10 && p.stock > 0 ? 'text-fanny-red font-bold' : '';

    if (p.es_oferta && p.precio_anterior) {
        // Estilo de Oferta
        const descuento = calcularDescuento(p.precio_anterior, p.precio);
        badgeHTML = `<span class="absolute top-2 left-2 bg-green-500 text-white text-xs font-bold px-3 py-1 rounded-full z-10 uppercase">${descuento}</span>`;
        precioDisplay = `
            <span class="block text-sm font-medium text-gray-500 line-through">S/ ${p.precio_anterior.toFixed(2)}</span>
            <span class="block text-2xl font-extrabold text-fanny-yellow">S/ ${p.precio.toFixed(2)}</span>
        `;
    } else if (p.es_novedad) {
        // Estilo de Novedad
        badgeHTML = `<span class="absolute top-2 left-2 bg-fanny-red text-white text-xs font-bold px-3 py-1 rounded-full z-10 uppercase">¡NUEVO!</span>`;
    }

    return `
        <article class="product-card w-[280px] flex-shrink-0 bg-gray-900 rounded-xl shadow-2xl relative border-2 border-transparent hover:border-fanny-yellow transition duration-300">
            ${badgeHTML}
            <a href="#" class="block">
                <div class="h-40 overflow-hidden rounded-t-xl">
                    <img src="${p.imagen}" alt="${escapeHtml(p.nombre)}" class="w-full h-full object-cover transition duration-500 ease-in-out hover:scale-105" onerror="this.src='https://via.placeholder.com/280x160?text=${escapeHtml(p.nombre)}'">
                </div>
                <div class="p-4 text-white">
                    <h3 class="text-xl font-semibold mb-1 truncate">${escapeHtml(p.nombre)}</h3>
                    ${generarEstrellas(p.calificacion || 0)}
                    <p class="text-sm text-gray-400 h-10 overflow-hidden mb-3">${escapeHtml(p.descripcion.substring(0, 70))}...</p>
                    <div class="flex justify-between items-end mt-2">
                        <div>
                            ${precioDisplay}
                            <span class="text-xs text-gray-500 stock"><span data-stock-id="${p.id}" class="${stockClass}">Stock: ${p.stock}</span></span>
                        </div>
                        <button class="bg-fanny-yellow text-fanny-black font-bold py-2 px-4 rounded-full hover:bg-white transition duration-200 boton-agregar" data-id="${p.id}" ${p.stock <= 0 ? "disabled" : ""}>
                             ${p.stock > 0 ? "Agregar" : "Agotado"}
                        </button>
                    </div>
                </div>
            </a>
        </article>
    `;
}

/**
 * Carga y renderiza los productos marcados como novedad.
 */
function cargarNovedades() {
    const contenedorNovedades = document.getElementById('novedades-container');
    if (!contenedorNovedades) return;
    
    // Filtrar novedades y limitar la cantidad mostrada (ej: a 5)
    const novedades = productos.filter(p => p.es_novedad).slice(0, 5); 

    if (novedades.length === 0) {
        // Ocultar la sección si no hay novedades
        contenedorNovedades.parentElement.style.display = 'none';
        return;
    }

    contenedorNovedades.innerHTML = novedades.map(crearTarjetaCarrusel).join('');
    
    // Asignar eventos de click a los botones 'Agregar' dentro del carrusel
    novedades.forEach(p => {
         contenedorNovedades.querySelectorAll(`.boton-agregar[data-id="${p.id}"]`).forEach(btn => {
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
 * Carga y renderiza los productos marcados con oferta.
 */
function cargarOfertas() {
    const contenedorOfertas = document.getElementById('ofertas-container');
    if (!contenedorOfertas) return;
    
    // Filtrar ofertas y limitar la cantidad mostrada (ej: a 5)
    const ofertas = productos.filter(p => p.es_oferta).slice(0, 5); 

    if (ofertas.length === 0) {
        // Ocultar la sección si no hay ofertas
        contenedorOfertas.parentElement.style.display = 'none';
        return;
    }

    contenedorOfertas.innerHTML = ofertas.map(crearTarjetaCarrusel).join('');
    
    // Asignar eventos de click a los botones 'Agregar' dentro del carrusel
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
 * Genera el HTML para el GRID principal de productos (usa una lógica de tarjeta más simple si es necesario).
 */
function mostrarProductos(lista) {
    const cont = document.getElementById("productos");
    if (!cont) return;
    cont.innerHTML = "";

    // **Nota:** Si las tarjetas del grid principal deben ser diferentes a las del carrusel,
    // se debe crear una función específica (ej: crearTarjetaGrid)
    
    if (lista.length === 0) {
        cont.className = 'grid grid-cols-1 p-4 md:p-8 bg-fanny-black';
        cont.innerHTML = "<p style='text-align:center;color:#777;margin-top:20px;'>No hay productos disponibles.</p>";
        return;
    }

    // Aplicar las clases de grid necesarias para el diseño de la tienda
    cont.className = 'grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-6 p-4 md:p-8 bg-fanny-black';
    
    lista.forEach(p => {
        const card = document.createElement("div");
        card.className = "producto";
        
        const stockClass = p.stock <= 10 && p.stock > 0 ? 'text-fanny-red font-bold' : '';

        // **USANDO LA TARJETA DEL CARRUSEL SIMPLIFICADA PARA EL GRID:**
        card.innerHTML = crearTarjetaCarrusel(p); // Usamos la misma función para la consistencia
        
        // **IMPORTANTE: Asignar evento de click al botón 'Agregar'**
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

/* ---------- FILTROS (REVISADO) ---------- */
function aplicarFiltros() {
    // ⚠️ Se asume que 'productos' es el array global cargado por 'cargarProductos()'
    if (productos.length === 0) return;

    const q = document.getElementById("search").value.trim().toLowerCase();
    
    // ⭐ MÁS SEGURO: Usamos .closest() para obtener el elemento activo principal
    const catBtn = document.querySelector(".categoria.activo");
    const cat = catBtn ? catBtn.dataset.cat.toLowerCase() : "todos";

    let filtrados = productos; // Usa el array global 'productos'

    // 🔹 1. Filtrar por categoría (si no es "todos")
    if (cat !== "todos") {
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
}

function filtrarCategoria(e) {
    const targetElement = e.target.closest(".categoria");
    if (!targetElement) return; 

    document.querySelectorAll(".categoria").forEach(b => {
        b.classList.remove("activo");
        b.style.backgroundColor = ''; // Limpiar estilo
        b.style.color = ''; // Limpiar color
        // Restaurar estilos no activos (gris)
        if (b.dataset.cat !== targetElement.dataset.cat) {
             b.classList.add('text-white', 'bg-gray-700');
             b.classList.remove('text-fanny-black', 'bg-fanny-yellow');
        }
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


/* ------------------------------------------- */
/* ---------- WHATSAPP (CORRECCIÓN FINAL - V9) ---------- */
/* ------------------------------------------- */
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

    // 4. Codificar mensaje
    const encodedMsg = encodeURIComponent(msg);

    // 5. Detectar dispositivo
    const esMovil = /Android|iPhone|iPad/i.test(navigator.userAgent);
    const url = esMovil
        ? `whatsapp://send?phone=${numero}&text=${encodedMsg}`   // App móvil
        : `https://web.whatsapp.com/send?phone=${numero}&text=${encodedMsg}`; // Web directa

    // 6. Abrir WhatsApp (mantener tienda abierta)
    const nuevaVentana = window.open(url, "_blank", "noopener,noreferrer");

    if (!nuevaVentana) {
        mostrarAlerta("⚠️ Por favor, permite las ventanas emergentes para abrir WhatsApp.");
        return;
    }

    // 7. Después de abrir WhatsApp, limpiar carrito y cerrar panel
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
        cerrarCarrito();

        // Recargar ofertas/novedades
        setTimeout(() => {
            cargarNovedades();
            cargarOfertas();
            mostrarAlerta("✅ Pedido enviado correctamente. Te esperamos en WhatsApp.");
        }, 200);
    }, 300);
} // 👈 ESTA LLAVE FALTABA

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
/* ---------- INICIALIZACIÓN DE EVENTOS ---------- */
/* ------------------------------------------- */
document.addEventListener("DOMContentLoaded", () => {
    cargarProductos();

    document.querySelectorAll(".categoria").forEach(btn => 
        btn.addEventListener("click", filtrarCategoria)
    );

    document.getElementById("search").addEventListener("input", buscarProductos);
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
