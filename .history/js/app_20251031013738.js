/* app.js - FanyLac Tienda Virtual
 * -------------------------------------------------------------
 * Módulo: Carrito, Slider, Carga de datos (productos.json)
 * Corrección: Filtrado de categorías, Manejo de IDs (String), 
 * Delegación de eventos (Add to Cart).
 * -------------------------------------------------------------
 */

let productos = [];
let carrito = [];
let sliderData = []; 

/* ------------------------------------------- */
/* ---------- LÓGICA DEL SLIDER ---------- */
/* ------------------------------------------- */

let currentSlideIndex = 0;
let slideInterval;

function inicializarSlider() {
    if (sliderData.length > 0) {
        renderSlides();
        resetInterval();
    } else {
        console.warn("No hay datos de promociones en el JSON para el slider.");
    }
}

function renderSlides() {
    const sliderContainer = document.getElementById('slider-container');
    const dotsContainer = document.getElementById('dots-container');
    
    // Si los contenedores no existen, salimos
    if (!sliderContainer || !dotsContainer) return;

    sliderContainer.innerHTML = '';
    dotsContainer.innerHTML = '';

    sliderData.forEach((slide, index) => {
        const slideEl = document.createElement('div');
        // Usamos clases Tailwind para el tamaño y la transición
        slideEl.className = 'slide w-full h-full absolute top-0 left-0 transition-opacity duration-500 ease-in-out';
        slideEl.style.opacity = index === 0 ? 1 : 0; // Inicialmente solo el primero visible
        
        // Establecer la imagen de fondo (usará la cadena Base64 del JSON)
        // Añadimos estilos Tailwind para la imagen de fondo (cover)
        slideEl.style.backgroundImage = `url(${slide.img})`;
        slideEl.classList.add('bg-cover', 'bg-center');

        slideEl.innerHTML = `
            <div class="slide-overlay absolute inset-0 bg-black bg-opacity-40 flex flex-col justify-center items-center p-4">
                <h2 class="text-4xl md:text-6xl font-extrabold text-white mb-2 text-center drop-shadow-lg">${slide.title}</h2>
                <p class="text-xl md:text-2xl text-white mb-6 font-light text-center drop-shadow">${slide.subtitle}</p>
                <button onclick="mostrarAlerta('Navegación a la categoría: ${slide.link_action}')" 
                        class="bg-fanny-red text-white font-bold py-3 px-8 rounded-full shadow-lg hover:bg-red-700 transition">
                    ${slide.cta}
                </button>
            </div>
        `;
        sliderContainer.appendChild(slideEl);
        
        // Crear indicador (Dot)
        const dot = document.createElement('div');
        // Usamos colores de marca para el dot activo
        dot.className = `w-3 h-3 rounded-full cursor-pointer transition ${index === 0 ? 'bg-fanny-yellow' : 'bg-white opacity-50'}`;
        dot.dataset.index = index;
        dot.addEventListener('click', () => goToSlide(index));
        dotsContainer.appendChild(dot);
    });
    updateSlider();
}

function updateSlider() {
    const slides = document.querySelectorAll('#slider-container .slide');
    const dots = document.querySelectorAll('#dots-container div');

    slides.forEach((slide, index) => {
        // Controlamos la visibilidad mediante opacidad (mejor para transiciones suaves)
        slide.style.opacity = index === currentSlideIndex ? 1 : 0;
        slide.style.zIndex = index === currentSlideIndex ? 10 : 1; 
    });

    // Actualizar dots (usando colores de marca)
    dots.forEach((dot, index) => {
        if (index === currentSlideIndex) {
            dot.classList.remove('bg-white', 'opacity-50');
            dot.classList.add('bg-fanny-yellow');
        } else {
            dot.classList.remove('bg-fanny-yellow');
            dot.classList.add('bg-white', 'opacity-50');
        }
    });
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
    if (sliderData.length > 1) {
        slideInterval = setInterval(nextSlide, 5000); // Auto-slide cada 5 segundos
    }
}

/* ------------------------------------------- */
/* ---------- LÓGICA DE LA TIENDA Y CARRITO ---------- */
/* ------------------------------------------- */

/* ---------- Cargar productos y slider desde el JSON integrado ---------- */
async function cargarProductos() {
    try {
        const res = await fetch("data/productos.json"); 
        if (!res.ok) throw new Error("Respuesta de red no fue satisfactoria.");
        
        const data = await res.json();
        
        // Asignar los datos del JSON integrado
        productos = data.productos || [];
        sliderData = data.slider_promociones || [];

        mostrarProductos(productos);
        inicializarSlider(); 
        
        // Asegurar que el botón "Todos" esté activo al inicio
        const botonTodos = document.querySelector('[data-cat="todos"]');
        if(botonTodos) {
            // Aplicar estilos de activo iniciales (para cuando no hay CSS externo)
            botonTodos.classList.add('bg-fanny-yellow', 'text-fanny-black');
            botonTodos.classList.remove('bg-gray-700', 'text-white');
        }

    } catch (err) {
        console.error("Error cargando productos. Verifica la ruta o el formato del JSON.", err);
        const cont = document.getElementById("productos");
        if (cont) cont.innerHTML = "<p class='col-span-full text-center text-fanny-red font-bold p-8'>⚠️ Error al cargar la lista de productos. Verifique `data/productos.json`.</p>";
    }
}

/* ---------- Mostrar productos ---------- */
function mostrarProductos(lista) {
    const cont = document.getElementById("productos");
    if (!cont) return;
    cont.innerHTML = "";

    if (lista.length === 0) {
        cont.innerHTML = "<p class='col-span-full text-center text-gray-500 p-8'>No se encontraron productos que coincidan con la búsqueda o filtro.</p>";
        return;
    }

    lista.forEach(p => {
        const card = document.createElement("div");
        // Clase 'producto' y 'categoria' para filtrado
        card.className = `producto bg-white rounded-lg shadow-xl overflow-hidden transform hover:scale-[1.02] transition duration-300 ${p.categoria}`;
        card.dataset.id = p.id; 
        
        card.innerHTML = `
            <div class="producto-imagen-wrapper h-48 w-full overflow-hidden"> 
                <img src="${p.imagen}" alt="${escapeHtml(p.nombre)}" 
                    class="w-full h-full object-cover transition duration-500 hover:opacity-80"
                    onerror="this.src='https://placehold.co/400x300/e0e0e0/555555?text=Imagen+No+Disp.'">
            </div>
            <div class="producto-contenido p-4 text-center">
                <h3 class="text-xl font-semibold mb-1 text-gray-800">${escapeHtml(p.nombre)}</h3>
                <p class="descripcion text-sm text-gray-600 mb-2 truncate">${escapeHtml(p.descripcion)}</p>
                <p class="precio text-2xl font-bold text-fanny-red">S/ ${Number(p.precio).toFixed(2)}</p>
                <p class="stock text-sm text-gray-500 mb-2">Stock: <span data-stock-id="${p.id}">${p.stock}</span></p>
                <div class="mt-3 flex justify-center">
                    <button class="boton-agregar bg-fanny-yellow text-fanny-black py-2 px-4 rounded-full hover:opacity-90 transition font-bold" data-id="${p.id}" ${p.stock <= 0 ? "disabled" : ""}>
                        ${p.stock > 0 ? "Agregar al Carrito" : "Agotado"}
                    </button>
                </div>
            </div>
        `;
        cont.appendChild(card);
    });
}

/* ---------- Delegación de Eventos para AGREGAR AL CARRITO (Mejor UX/Performance) ---------- */
function manejarAgregarAlCarrito(e) {
    const boton = e.target.closest('.boton-agregar');
    if (!boton || boton.disabled) return; // Si no es el botón o está deshabilitado, ignorar

    const id = boton.dataset.id;
    const productoParaAgregar = productos.find(prod => prod.id === id);

    if (productoParaAgregar && productoParaAgregar.stock > 0) {
        agregarAlCarrito(id);
        mostrarAlertaProducto(productoParaAgregar.nombre);
    } else {
        mostrarAlerta("❌ Producto agotado o no encontrado.");
    }
}


/* ---------- Lógica unificada de Filtrado y Búsqueda (DRY) ---------- */
function aplicarFiltros() {
    const q = document.getElementById("search").value.trim().toLowerCase();
    const catBtn = document.querySelector(".categorias button.bg-fanny-yellow"); // Buscar el botón activo
    const cat = catBtn ? catBtn.dataset.cat : "todos"; 

    let filtrados = productos;

    if (cat !== "todos") {
        filtrados = filtrados.filter(p => p.categoria === cat);
    }

    if (q) {
        filtrados = filtrados.filter(p => p.nombre.toLowerCase().includes(q) || p.descripcion.toLowerCase().includes(q));
    }
    
    mostrarProductos(filtrados);
}

function filtrarCategoria(e) {
    const botonClickeado = e.target.closest('button');
    if (!botonClickeado || botonClickeado.classList.contains('bg-fanny-yellow')) return; // Evitar recalcular si ya está activo

    // 1. Quitar estilos de activo a todos y aplicar el inactivo (gris)
    document.querySelectorAll(".categorias button").forEach(b => {
        b.classList.remove("bg-fanny-yellow", "text-fanny-black", "shadow-md");
        b.classList.add("bg-gray-700", "text-white");
    });
    
    // 2. Aplicar estilos de activo al clickeado (amarillo)
    botonClickeado.classList.remove("bg-gray-700", "text-white");
    botonClickeado.classList.add("bg-fanny-yellow", "text-fanny-black", "shadow-md");
    
    // 3. Aplicar el filtro
    aplicarFiltros();
}

function buscarProductos() {
    aplicarFiltros();
}

/* ---------- LÓGICA DEL CARRITO ---------- */

function agregarAlCarrito(id) {
    const producto = productos.find(p => p.id === id);
    if (!producto || producto.stock <= 0) {
        mostrarAlerta("❌ Producto agotado");
        return;
    }

    const item = carrito.find(i => i.id === id);
    if (item) {
        item.cantidad++;
    } else {
        carrito.push({
            id: producto.id,
            nombre: producto.nombre,
            precio: producto.precio,
            imagen: producto.imagen,
            cantidad: 1
        });
    }

    producto.stock--; // Disminuir stock del producto original
    actualizarCarrito();
    actualizarStockUI(producto.id, producto.stock);
}

/* ---------- Actualizar stock visual ---------- */
function actualizarStockUI(id, nuevoStock) {
    const span = document.querySelector(`[data-stock-id="${id}"]`);
    if (span) span.textContent = nuevoStock;

    const btn = document.querySelector(`.boton-agregar[data-id="${id}"]`);

    if (btn) {
        if (nuevoStock <= 0) {
            btn.textContent = "Agotado";
            btn.disabled = true;
            btn.classList.remove('bg-fanny-yellow', 'hover:opacity-90');
            btn.classList.add('bg-gray-400', 'text-gray-700');
        } else {
            btn.textContent = "Agregar al Carrito";
            btn.disabled = false;
            btn.classList.remove('bg-gray-400', 'text-gray-700');
            btn.classList.add('bg-fanny-yellow', 'hover:opacity-90');
        }
    }
}

/* ---------- Manejo de botones de carrito (Delegación de Eventos) ---------- */
function manejarBotonesCarrito(e) {
    e.stopPropagation(); 
    const boton = e.target.closest('button');
    if (!boton) return;
    
    const li = boton.closest(".item-carrito");
    if (!li || !li.dataset.id) return;
    
    // CORRECCIÓN: Usar ID como string
    const itemId = li.dataset.id; 
    
    if (boton.classList.contains('btn-aumentar')) {
        aumentar(e, itemId);
    } else if (boton.classList.contains('btn-disminuir')) {
        disminuir(e, itemId);
    }
}

/* ---------- Mostrar carrito ---------- */
function actualizarCarrito() {
    const ul = document.getElementById("lista-carrito");
    const contador = document.getElementById("contador-carrito");
    const totalEl = document.getElementById("total");
    
    if (!ul || !contador || !totalEl) return;

    ul.innerHTML = "";
    let total = 0;
    let cantidadTotal = 0;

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
// Estilos Tailwind sugeridos para el .alerta:
// fixed top-4 right-4 p-3 rounded-lg shadow-xl text-white z-50 transition-all duration-300 transform translate-x-full opacity-0
// .alerta.visible: translate-x-0 opacity-100

function mostrarAlerta(texto, esExito = false) {
    const alertaExistente = document.querySelector(".alerta");
    if (alertaExistente) alertaExistente.remove();
    
    const alerta = document.createElement("div");
    // Clase base para la alerta
    alerta.className = `alerta fixed top-4 right-4 p-3 rounded-lg shadow-xl text-white z-50 transition-all duration-300 transform translate-x-full opacity-0 ${esExito ? 'bg-green-500' : 'bg-red-600'}`;
    alerta.textContent = texto;
    document.body.appendChild(alerta);
    
    setTimeout(() => {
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
    // CORREGIDO: Usamos el listener de categorización mejorado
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