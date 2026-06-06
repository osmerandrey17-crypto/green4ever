const PASSWORD = "weshlynxmaria";

let usuarios = JSON.parse(localStorage.getItem("green_usuarios")) || [];

let usuarioActual = JSON.parse(localStorage.getItem("green_usuario_actual")) || null;

let adminActivo = false;

let articuloEditando = null;

let articulos = JSON.parse(localStorage.getItem("green_articulos")) || [];

let categorias = JSON.parse(localStorage.getItem("green_categorias")) || [];

let actividad = JSON.parse(localStorage.getItem("green_actividad")) || [];

let guestCount = parseInt(localStorage.getItem("green_guest_count")) || 0;

let guestSession = sessionStorage.getItem("green_guest_session") || null;

let ubicacionPermitida = localStorage.getItem("green_ubicacion_permitida") === "true";

let ubicacionSolicitadaEnSesion = sessionStorage.getItem("green_ubicacion_solicitada") === "true";

function ubicacionSolicitadaPorUsuario(){
    return usuarioActual ? localStorage.getItem(`green_ubicacion_solicitada_${usuarioActual.correo}`) === "true" : false;
}

function marcarUbicacionSolicitada(){
    sessionStorage.setItem("green_ubicacion_solicitada", "true");
    ubicacionSolicitadaEnSesion = true;
    if(usuarioActual){
        localStorage.setItem(`green_ubicacion_solicitada_${usuarioActual.correo}`, "true");
    }
}

usuarios = usuarios.map(u=>{
    u.descripcion = u.descripcion || "";
    u.guardados = u.guardados || [];
    return u;
});

articulos = articulos.map(a=>{
    a.likes = a.likes || [];
    a.comentarios = a.comentarios || [];
    a.guardados = a.guardados || [];
    a.hashtags = a.hashtags || [];
    return a;
});

if(usuarioActual){
    usuarioActual.descripcion = usuarioActual.descripcion || "";
    usuarioActual.guardados = usuarioActual.guardados || [];
}

function obtenerPersonaAnonima(){
    if(guestSession) return guestSession;
    guestCount++;
    guestSession = `persona #${guestCount}`;
    localStorage.setItem("green_guest_count", String(guestCount));
    sessionStorage.setItem("green_guest_session", guestSession);
    return guestSession;
}

function guardarActividad(){
    localStorage.setItem("green_actividad", JSON.stringify(actividad));
}

function logActividad(texto){
    actividad.unshift({texto, fecha: new Date().toLocaleString()});
    if(actividad.length > 100) actividad.length = 100;
    guardarActividad();
}

function registrarIngreso(){
    const nombre = usuarioActual ? usuarioActual.usuario : obtenerPersonaAnonima();
    logActividad(`${nombre} ha ingresado.`);
}

function abrirMenu(){
    const menu = document.getElementById("sideMenu");
    const overlay = document.getElementById("menuOverlay");
    if(menu) menu.classList.add("open");
    if(overlay) overlay.classList.add("active");
}

function cerrarMenu(){
    const menu = document.getElementById("sideMenu");
    const overlay = document.getElementById("menuOverlay");
    if(menu) menu.classList.remove("open");
    if(overlay) overlay.classList.remove("active");
}

const WEATHER_CODES = {
    0: "☀️ Despejado", 1: "🌤️ Principalmente despejado", 2: "🌤️ Parcialmente nublado",
    3: "☁️ Nublado", 45: "🌫️ Niebla", 48: "🌫️ Niebla con escarcha",
    51: "🌧️ Llovizna ligera", 53: "🌧️ Llovizna moderada", 55: "🌧️ Llovizna densa",
    61: "🌧️ Lluvia ligera", 63: "🌧️ Lluvia moderada", 65: "⛈️ Lluvia fuerte",
    71: "🌨️ Nieve ligera", 73: "🌨️ Nieve moderada", 75: "🌨️ Nieve fuerte", 77: "🌨️ Nieve granulada",
    80: "🌧️ Chubascos ligeros", 81: "🌧️ Chubascos moderados", 82: "⛈️ Chubascos fuertes",
    85: "🌨️ Chaparrones de nieve ligeros", 86: "🌨️ Chaparrones de nieve fuertes",
    95: "⛈️ Tormenta", 96: "⛈️ Tormenta con granizo", 99: "⛈️ Tormenta fuerte con granizo"
};

function obtenerDescripcionClima(codigo){
    return WEATHER_CODES[codigo] || "🌤️ Desconocido";
}

function actualizarHora(){
    const ahora = new Date();
    const horas = String(ahora.getHours()).padStart(2, '0');
    const minutos = String(ahora.getMinutes()).padStart(2, '0');
    const elemento = document.getElementById("horaActual");
    if(elemento) elemento.textContent = `${horas}:${minutos}`;
}

async function obtenerCiudad(lat, lon){
    try{
        const response = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lon}`);
        const data = await response.json();
        const ciudad = data.address?.city || data.address?.town || data.address?.village || data.address?.county || "Ubicación desconocida";
        return ciudad;
    }catch(error){
        console.log("Error obteniendo ciudad:", error);
        return "Ubicación desconocida";
    }
}

async function obtenerClima(lat, lon){
    try{
        const response = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,weather_code,relative_humidity_2m,is_day&timezone=auto`);
        const data = await response.json();
        const temp = Math.round(data.current.temperature_2m);
        const humid = data.current.relative_humidity_2m;
        const codigoClima = data.current.weather_code;
        const esDia = data.current.is_day;

        const ciudad = await obtenerCiudad(lat, lon);
        const descripcion = obtenerDescripcionClima(codigoClima);

        if(!elemCiudad && !elemTemp && !elemDesc) return;
        const elemCiudad = document.getElementById("ciudadNombre");
        const elemTemp = document.getElementById("ubicacionTexto");
        const elemDesc = document.getElementById("climaDescripcion");

        if(elemCiudad) elemCiudad.textContent = ciudad;
        if(elemTemp){
            elemTemp.textContent = `🌡️ ${temp}°C 💧 ${humid}%`;
            elemTemp.title = `Temperatura: ${temp}°C, Humedad: ${humid}%`;
        }
        if(elemDesc) elemDesc.textContent = descripcion;

        aplicarTemaClimatico(codigoClima, esDia);
        logActividad(`Ubicación: ${ciudad} - ${temp}°C - ${descripcion}`);
    }catch(error){
        console.log("Error obteniendo clima:", error);
    }
}

function aplicarTemaClimatico(codigoClima, esDia){
    const body = document.body;
    let clase = "";

    if(codigoClima === 0 || codigoClima === 1){
        clase = esDia ? "clima-dia-despejado" : "clima-noche-despejada";
        limpiarLluvia();
    }
    else if(codigoClima === 2 || codigoClima === 3){
        clase = esDia ? "clima-dia-nublado" : "clima-noche-nublada";
        limpiarLluvia();
    }
    else if(codigoClima === 45 || codigoClima === 48){
        clase = esDia ? "clima-dia-niebla" : "clima-noche-niebla";
        limpiarLluvia();
    }
    else if(codigoClima >= 51 && codigoClima <= 67){
        clase = esDia ? "clima-dia-lluvia" : "clima-noche-lluvia";
        crearLluvia(1.5);
    }
    else if(codigoClima >= 71 && codigoClima <= 86){
        clase = esDia ? "clima-dia-nieve" : "clima-noche-nieve";
        crearLluvia(2);
    }
    else if(codigoClima >= 95 && codigoClima <= 99){
        clase = esDia ? "clima-dia-tormenta" : "clima-noche-tormenta";
        crearLluvia(3);
        iniciarTormenta();
    }

    body.classList.remove("clima-dia-despejado", "clima-noche-despejado", "clima-dia-nublado", "clima-noche-nublada",
        "clima-dia-niebla", "clima-noche-niebla", "clima-dia-lluvia", "clima-noche-lluvia",
        "clima-dia-nieve", "clima-noche-nieve", "clima-dia-tormenta", "clima-noche-tormenta", "theme-light", "theme-dark");

    const tema = (clase === "clima-dia-despejado" || clase === "clima-dia-nieve") ? "theme-light" : "theme-dark";
    body.classList.add(clase, tema);
}

function iniciarTormenta(){
    detenerTormenta();
    const rayosPorTormenta = setInterval(()=>{
        const espera = Math.random() * 3000 + 2000;
        setTimeout(()=>{
            rayoTormenta();
            reproducirSonidoTrueno();
        }, espera);
    }, 6000);
    window.intervaloTormentaActual = rayosPorTormenta;
}

function rayoTormenta(){
    const flash = document.getElementById("flash");
    if(!flash) return;
    flash.style.transition = "none";
    flash.style.opacity = "0.7";
    setTimeout(()=>{ flash.style.opacity = "0.3"; }, 50);
    setTimeout(()=>{
        flash.style.transition = "opacity 0.15s";
        flash.style.opacity = "0";
    }, 100);
}

function detenerTormenta(){
    if(window.intervaloTormentaActual){
        clearInterval(window.intervaloTormentaActual);
        window.intervaloTormentaActual = null;
    }
}

function reproducirSonidoTrueno(){
    try{
        if(!window.audioContext){
            window.audioContext = new (window.AudioContext || window.webkitAudioContext)();
        }
        const ctx = window.audioContext;
        const tiempoActual = ctx.currentTime;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.frequency.setValueAtTime(200, tiempoActual);
        osc.frequency.exponentialRampToValueAtTime(40, tiempoActual + 0.8);
        gain.gain.setValueAtTime(0.2, tiempoActual);
        gain.gain.exponentialRampToValueAtTime(0.01, tiempoActual + 1);
        osc.start(tiempoActual);
        osc.stop(tiempoActual + 1);
    }catch(e){
        console.log("Audio no disponible");
    }
}

function solicitarUbicacion(){
    if(navigator.geolocation){
        navigator.geolocation.getCurrentPosition(
            (position)=>{
                localStorage.setItem("green_ubicacion_permitida","true");
                ubicacionPermitida = true;
                obtenerClima(position.coords.latitude, position.coords.longitude);
            },
            (error)=>{
                alert("No se pudo obtener ubicación. Verifica los permisos del navegador.");
            }
        );
    }else{
        alert("Tu navegador no soporta geolocalización.");
    }
}

setInterval(actualizarHora, 1000);
actualizarHora();

function inicializarUbicacion(){
    if(navigator.geolocation){
        if(!ubicacionPermitida && (usuarioActual ? ubicacionSolicitadaPorUsuario() : ubicacionSolicitadaEnSesion)){
            return;
        }
        navigator.geolocation.getCurrentPosition(
            (position)=>{
                localStorage.setItem("green_ubicacion_permitida", "true");
                ubicacionPermitida = true;
                obtenerClima(position.coords.latitude, position.coords.longitude);
            },
            (error)=>{
                console.log("Permiso de ubicación denegado o no disponible");
                if(error.code === error.PERMISSION_DENIED){
                    localStorage.setItem("green_ubicacion_permitida", "false");
                    marcarUbicacionSolicitada();
                }
            }
        );
    }
}

window.addEventListener("load", inicializarUbicacion);

let lluviaActiva = false;

function crearLluvia(intensidad = 1){
    limpiarLluvia();
    const cantidad = 100 * intensidad;

    for(let i=0; i<cantidad; i++){
        const lluvia = document.createElement("div");
        lluvia.classList.add("lluvia");
        lluvia.style.left = Math.random() * 100 + "vw";
        lluvia.style.animationDuration = (Math.random() * 1.5 + 1.2 - (intensidad * 0.3)) + "s";
        lluvia.style.opacity = Math.random() * 0.8 + 0.2 + (intensidad * 0.1);
        lluvia.style.zIndex = -5;
        document.body.appendChild(lluvia);
    }
    lluviaActiva = true;
}

function limpiarLluvia(){
    const gotas = document.querySelectorAll(".lluvia");
    gotas.forEach(gota => gota.remove());
    lluviaActiva = false;
}

function rayo(){
    const flash = document.getElementById("flash");
    if(!flash) return;
    flash.style.transition = "none";
    flash.style.opacity = "0.45";
    setTimeout(()=>{
        flash.style.transition = ".2s";
        flash.style.opacity = "0";
    },150);
}

setInterval(rayo, 30000);

document.addEventListener("keydown", (e)=>{
    if(e.ctrlKey && e.shiftKey && e.key.toLowerCase()==="a"){
        activarAdmin();
    }
});

function darLike(id){
    if(!usuarioActual){
        abrirLogin();
        return;
    }
    const articulo = articulos.find(a=>a.id===id);
    if(!articulo) return;
    const index = articulo.likes.indexOf(usuarioActual.correo);
    if(index === -1){
        articulo.likes.push(usuarioActual.correo);
    } else {
        articulo.likes.splice(index, 1);
    }
    logActividad(`${usuarioActual.usuario} ha dado like al artículo ${articulo.titulo}`);
    guardarActividad();
    guardarDatos();
    renderizarArticulos();
}

function guardarFavorito(id){
    if(!usuarioActual){
        abrirLogin();
        return;
    }
    usuarioActual.guardados = usuarioActual.guardados || [];
    const index = usuarioActual.guardados.indexOf(id);
    const articulo = articulos.find(a=>a.id===id);
    if(index === -1){
        usuarioActual.guardados.push(id);
        logActividad(`${usuarioActual.usuario} guardó el artículo ${articulo ? articulo.titulo : id}`);
    } else {
        usuarioActual.guardados.splice(index, 1);
        logActividad(`${usuarioActual.usuario} eliminó el guardado del artículo ${articulo ? articulo.titulo : id}`);
    }
    guardarActividad();
    const userIndex = usuarios.findIndex(u=>u.correo===usuarioActual.correo);
    if(userIndex !== -1) usuarios[userIndex] = usuarioActual;
    localStorage.setItem("green_usuarios", JSON.stringify(usuarios));
    localStorage.setItem("green_usuario_actual", JSON.stringify(usuarioActual));
    guardarDatos();
    renderizarArticulos();
    renderizarGuardadosPerfil();
}

function abrirComentarios(id){
    if(!usuarioActual){
        abrirLogin();
        return;
    }
    const articulo = articulos.find(a=>a.id===id);
    if(!articulo) return;
    document.getElementById("comentarioArticuloId").value = id;
    const lista = document.getElementById("comentariosLista");
    lista.innerHTML = "";
    if(articulo.comentarios.length === 0){
        lista.innerHTML = `<p>No hay comentarios aún.</p>`;
    } else {
        articulo.comentarios.forEach(c=>{
            const div = document.createElement("div");
            div.className = "comentario";
            div.innerHTML = `<strong>${c.usuario}</strong>: ${c.texto}`;
            lista.appendChild(div);
        });
    }
    document.getElementById("comentariosForm").style.display = "block";
    document.getElementById("overlay").style.display = "block";
}

function activarAdmin(){
    const pass = prompt("Contraseña");
    if(pass === PASSWORD){
        adminActivo = true;
        document.getElementById("adminPanel").style.display = "flex";
        document.getElementById("usuarioArea").style.display = "none";
        renderizarArticulos();
        renderizarCategorias();
    }
}

function cerrarAdmin(){
    adminActivo = false;
    document.getElementById("adminPanel").style.display = "none";
    document.getElementById("usuarioArea").style.display = "flex";
    renderizarArticulos();
    renderizarCategorias();
}

function guardarDatos(){
    localStorage.setItem("green_articulos", JSON.stringify(articulos));
    localStorage.setItem("green_categorias", JSON.stringify(categorias));
}

function mostrarFormularioArticulo(){
    actualizarSelect();
    articuloEditando = null;
    document.getElementById("articuloEditando").value = "";
    document.getElementById("titulo").value = "";
    document.getElementById("hashtags").value = "";
    document.getElementById("texto").value = "";
    document.getElementById("imagen").value = "";
    document.getElementById("categoriaSelect").value = "general";
    document.getElementById("formArticulo").style.display = "block";
    document.getElementById("overlay").style.display = "block";
}

function mejorarTextoArticulo(){
    const tituloEl = document.getElementById("titulo");
    const textoEl = document.getElementById("texto");
    const titulo = tituloEl.value.trim();
    const texto = textoEl.value.trim();
    if(!titulo && !texto){
        alert("Escribe título o información para mejorar.");
        return;
    }
    if(titulo) tituloEl.value = formatearTitulo(titulo);
    if(texto) textoEl.value = formatearTexto(texto);
}

function formatearTitulo(titulo){
    let limpio = titulo.replace(/\s+/g, " ").trim();
    return limpio.charAt(0).toUpperCase() + limpio.slice(1);
}

function formatearTexto(texto){
    const parrafos = texto
        .split(/\n{1,}/)
        .map(p=>p.trim())
        .filter(Boolean)
        .map(p=>{
            let linea = p.replace(/\s+/g, " ");
            linea = linea.charAt(0).toUpperCase() + linea.slice(1);
            linea = linea.replace(/\s+([.!?])/g, "$1");
            linea = linea.replace(/([.!?])\s*([a-záéíóúñ])/gi, (m, signo, letra)=> `${signo} ${letra.toUpperCase()}`);
            if(!/[.!?]$/.test(linea)) linea += ".";
            return linea;
        });
    return parrafos.join("\n\n");
}

function normalizarHashtag(text){
    return String(text || "").toLowerCase().replace(/#/g, "").trim();
}

function parseHashtags(text){
    return String(text || "")
        .split(/[\s,]+/)
        .map(normalizarHashtag)
        .filter(Boolean)
        .map(tag => `#${tag}`);
}

function buscarHashtag(tag){
    const buscador = document.getElementById("busqueda");
    if(!buscador) return;
    buscador.value = tag.startsWith("#") ? tag : `#${tag}`;
    mostrarSugerencias();
}

function mostrarFormularioCategoria(){
    document.getElementById("formCategoria").style.display = "block";
    document.getElementById("overlay").style.display = "block";
}

function cerrarFormularios(){
    document.getElementById("formArticulo").style.display = "none";
    document.getElementById("formCategoria").style.display = "none";
    document.getElementById("overlay").style.display = "none";
}

document.addEventListener("click", (e)=>{
    const overlay = document.getElementById("overlay");
    if(overlay && overlay.style.display === "block" && e.target === overlay){
        document.getElementById("formArticulo").style.display = "none";
        document.getElementById("formCategoria").style.display = "none";
        document.getElementById("loginForm").style.display = "none";
        document.getElementById("fotoPerfilForm").style.display = "none";
        document.getElementById("perfilForm").style.display = "none";
        document.getElementById("comentariosForm").style.display = "none";
        document.getElementById("actividadForm").style.display = "none";
        overlay.style.display = "none";
    }
});

document.addEventListener("keydown", (e)=>{
    if(e.key === "Escape") cerrarFormularios();
});

function actualizarSelect(){
    const select = document.getElementById("categoriaSelect");
    select.innerHTML = `<option value="general">General</option>`;
    categorias.forEach(cat=>{
        select.innerHTML += `<option value="${cat.nombre}">${cat.nombre}</option>`;
    });
}

function guardarCategoria(){
    const nombre = document.getElementById("nombreCategoria").value.trim();
    if(nombre === "") return;
    const existe = categorias.find(c=>c.nombre === nombre);
    if(existe){
        alert("Ya existe una categoría");
        return;
    }
    categorias.push({nombre: nombre, imagen: null});
    guardarDatos();
    renderizarCategorias();
    document.getElementById("nombreCategoria").value = "";
    cerrarFormularios();
}

function editarCategoria(nombre){
    const categoria = categorias.find(c=>c.nombre === nombre);
    if(!categoria) return;
    const nuevoNombre = prompt("Nuevo nombre:", categoria.nombre);
    if(nuevoNombre === null || nuevoNombre.trim() === "") return;
    articulos.forEach(a=>{
        if(a.categoria === nombre) a.categoria = nuevoNombre;
    });
    categoria.nombre = nuevoNombre;
    guardarDatos();
    renderizarCategorias();
    renderizarArticulos();
}

function actualizarPortadaCategoria(nombre){
    const categoria = categorias.find(c=>c.nombre === nombre);
    if(!categoria) return;
    const primerArticulo = articulos.find(a=>a.categoria === nombre);
    if(primerArticulo){
        categoria.imagen = primerArticulo.imagen;
    }else{
        categoria.imagen = null;
        articulos.forEach(a=>{
        if(a.categoria === nombre) a.categoria = "general";
    });
    categorias = categorias.filter(c=>c.nombre !== nombre);
    guardarDatos();
    renderizarCategorias();
    renderizarArticulos();
}

function editarArticulo(id){
    const articulo = articulos.find(a=>a.id === id);
    if(!articulo) return;
    articuloEditando = id;
    document.getElementById("articuloEditando").value = id;
    actualizarSelect();
    document.getElementById("titulo").value = articulo.titulo;
    document.getElementById("hashtags").value = articulo.hashtags ? articulo.hashtags.join(" ") : "";
    document.getElementById("texto").value = articulo.texto;
    document.getElementById("categoriaSelect").value = articulo.categoria;
    document.getElementById("formArticulo").style.display = "block";
    document.getElementById("overlay").style.display = "block";
}

function guardarArticulo(){
    const titulo = document.getElementById("titulo").value.trim();
    const texto = document.getElementById("texto").value.trim();
    const categoria = document.getElementById("categoriaSelect").value;
    const archivo = document.getElementById("imagen").files[0];

    if(titulo === "" || texto === "") return;

    const hashtags = parseHashtags(document.getElementById("hashtags").value);
    if(articuloEditando){
        const articulo = articulos.find(a=>a.id === articuloEditando);
        if(!articulo) return;
        const categoriaAnterior = articulo.categoria;
        articulo.titulo = titulo;
        articulo.texto = texto;
        articulo.categoria = categoria;
        articulo.hashtags = hashtags;

        if(archivo){
            const lector = new FileReader();
            lector.onload = function(e){
                articulo.imagen = e.target.result;
                actualizarPortadaCategoria(categoriaAnterior);
                actualizarPortadaCategoria(categoria);
                guardarDatos();
                renderizarArticulos();
                renderizarCategorias();
            };
            lector.readAsDataURL(archivo);
        }else{
            actualizarPortadaCategoria(categoriaAnterior);
            actualizarPortadaCategoria(categoria);
            guardarDatos();
            renderizarArticulos();
            renderizarCategorias();
        }
    }else{
        if(!archivo){
            alert("Selecciona una imagen");
            return;
        }
        const lector = new FileReader();
        lector.onload = function(e){
            const imagen = e.target.result;
            articulos.push({
                id: Date.now(),
                titulo: titulo,
                texto: texto,
                categoria: categoria,
                imagen: imagen,
                likes: [],
                comentarios: [],
                guardados: [],
                hashtags: hashtags
            });
            const cat = categorias.find(c=>c.nombre === categoria);
            if(cat && !cat.imagen) cat.imagen = imagen;
            guardarDatos();
            renderizarArticulos();
            renderizarCategorias();
        };
        lector.readAsDataURL(archivo);
    }

    articuloEditando = null;
    document.getElementById("articuloEditando").value = "";
    cerrarFormularios();
}

function eliminarArticulo(id){
    if(!confirm("¿Eliminar artículo?")) return;
    const articulo = articulos.find(a=>a.id === id);
    if(articulo){
        const categoria = articulo.categoria;
        articulos = articulos.filter(a=>a.id !== id);
        actualizarPortadaCategoria(categoria);
    }
    guardarDatos();
    renderizarArticulos();
    renderizarCategorias();
}

function renderizarArticulos(){
    const contenedor = document.getElementById("contenedor");
    if(!contenedor) return;
    contenedor.innerHTML = "";

    articulos.forEach(a=>{
        const card = document.createElement("div");
        const liked = usuarioActual && a.likes.includes(usuarioActual.correo);
        const saved = usuarioActual && usuarioActual.guardados.includes(a.id);
        const hashtags = a.hashtags || [];

        card.className = "card";
        card.id = "articulo-"+a.id;
        card.innerHTML = `
        <img src="${a.imagen}">
        <div class="card-content">
        <h2>${a.titulo}</h2>
        <p>${a.texto}</p>
        <div class="acciones-articulo">
        <button class="btn-like ${liked ? 'active' : ''}" onclick="darLike(${a.id})">
        🤍 ${a.likes.length ? `<span class="contador">${a.likes.length}</span>` : ''}
        </button>
        <button class="btn-guardar ${saved ? 'active' : ''}" onclick="guardarFavorito(${a.id})">
        🤍⭐
        </button>
        <button class="btn-comentario" onclick="abrirComentarios(${a.id})">
        💬 ${a.comentarios.length ? `<span class="contador">${a.comentarios.length}</span>` : ''}
        </button>
        </div>
        ${hashtags.length ? `
        <div class="hashtags">
        ${hashtags.map(tag=>`<span class="tag" onclick="buscarHashtag('${tag}')">${tag}</span>`).join('')}
        </div>
        ` : ''}
        ${adminActivo ? `
        <div class="admin-acciones">
        <button class="btn-editar" onclick="editarArticulo(${a.id})">Editar</button>
        <button class="btn-eliminar" onclick="eliminarArticulo(${a.id})">Eliminar</button>
        </div>
        ` : ""}
        </div>
        `;
        contenedor.appendChild(card);
    });
}

function renderizarCategorias(){
    const contenedor = document.getElementById("categoriasContainer");
    if(!contenedor) return;
    contenedor.innerHTML = "";

    categorias.forEach(cat=>{
        const div = document.createElement("div");
        div.className = "categoria-card";
        div.innerHTML = `
        ${cat.imagen ? `<img src="${cat.imagen}">` : ""}
        <div class="categoria-nombre">${cat.nombre}</div>
        ${adminActivo ? `
        <div class="admin-acciones">
        <button class="btn-editar" onclick="event.stopPropagation();editarCategoria('${cat.nombre}')">Editar</button>
        <button class="btn-eliminar" onclick="event.stopPropagation();eliminarCategoria('${cat.nombre}')">Eliminar</button>
        </div>
        ` : ""}
        `;

        div.onclick = ()=>{
            window.location.href = "categoria.html?cat="+encodeURIComponent(cat.nombre);
        };

        contenedor.appendChild(div);
    });
}

const buscador = document.getElementById("busqueda");
const sugerencias = document.getElementById("sugerencias");

function mostrarSugerencias(){
    if(!buscador || !sugerencias) return;
    const valor = buscador.value.trim().toLowerCase();
    sugerencias.innerHTML = "";
    const termino = normalizarHashtag(valor);

    const resultados = valor === "" ?
        articulos.slice(0, 5) :
        articulos
            .filter(a => {
                const texto = `${a.titulo} ${a.texto}`.toLowerCase();
                const hashtagMatch = a.hashtags.some(h => normalizarHashtag(h).includes(termino));
                return texto.includes(termino) || hashtagMatch;
            })
            .slice(0, 5);

    resultados.forEach(a => {
        const div = document.createElement("div");
        div.className = "sugerencia";
        div.innerText = a.titulo;
        div.onclick = () => {
            buscador.value = a.titulo;
            const articulo = document.getElementById("articulo-" + a.id);
            if(articulo){
                articulo.scrollIntoView({behavior: "smooth", block: "center"});
            }
            sugerencias.innerHTML = "";
        };
        sugerencias.appendChild(div);
    });
}

if(buscador){
    buscador.addEventListener("input", mostrarSugerencias);
    buscador.addEventListener("focus", mostrarSugerencias);
    buscador.addEventListener("click", mostrarSugerencias);
    buscador.addEventListener("keydown", (e) => {
        if(e.key === "Enter"){
            e.preventDefault();
            const primer = sugerencias.querySelector(".sugerencia");
            if(primer){
                primer.click();
            } else {
                const valor = buscador.value.trim().toLowerCase();
                const termino = normalizarHashtag(valor);
                const articulo = articulos.find(a => {
                    const texto = `${a.titulo} ${a.texto}`.toLowerCase();
                    const hashtagMatch = a.hashtags.some(h => normalizarHashtag(h).includes(termino));
                    return texto.includes(termino) || hashtagMatch;
                });
                if(articulo){
                    const elemento = document.getElementById("articulo-"+articulo.id);
                    if(elemento){
                        elemento.scrollIntoView({behavior:"smooth", block:"center"});
                    }
                }
            }
        }
    });
}

window.addEventListener("click", (evento)=>{
    if(!evento.target.closest(".busqueda-container")){
        if(sugerencias) sugerencias.innerHTML = "";
    }
});

renderizarArticulos();
renderizarCategorias();
registrarIngreso();

function abrirLogin(){
    const errorMessage = document.getElementById("loginErrorMessage");
    if(errorMessage) errorMessage.textContent = "";
    document.getElementById("loginForm").style.display = "block";
    document.getElementById("overlay").style.display = "block";
}

function cerrarLogin(){
    document.getElementById("loginForm").style.display = "none";
    document.getElementById("overlay").style.display = "none";
    document.getElementById("registroCorreeo").value = "";
    document.getElementById("registroUsuario").value = "";
    document.getElementById("registroPassword").value = "";
    document.getElementById("loginCorreo").value = "";
    document.getElementById("loginPassword").value = "";
}

function registrarUsuario(){
    const correo = document.getElementById("registroCorreo").value.trim();
    const usuario = document.getElementById("registroUsuario").value.trim();
    const password = document.getElementById("registroPassword").value;

    if(correo === "" || usuario === "" || password === ""){
        alert("Completa todos los campos");
        return;
    }

    const existe = usuarios.find(u=>u.correo === correo);
    if(existe){
        alert("Ese correo ya existe");
        return;
    }

    usuarios.push({
        correo, usuario, password, foto: null, descripcion: "", guardados: []
    });

    localStorage.setItem("green_usuarios", JSON.stringify(usuarios));

    usuarioActual = usuarios.find(u=>u.correo === correo);
    localStorage.setItem("green_usuario_actual", JSON.stringify(usuarioActual));

    logActividad(`${usuarioActual.usuario} ha ingresado.`);
    guardarActividad();

    cerrarLogin();

    document.getElementById("fotoPerfilForm").style.display = "block";
    document.getElementById("overlay").style.display = "block";
}

function iniciarSesion(){
    const correo = document.getElementById("loginCorreo").value.trim();
    const password = document.getElementById("loginPassword").value;
    const usuario = usuarios.find(u=> u.correo === correo);
    const errorMessage = document.getElementById("loginErrorMessage");
    if(!usuario){
        if(errorMessage) errorMessage.textContent = "Cuenta no encontrada.";
        return;
    }
    if(usuario.password !== password){
        if(errorMessage) errorMessage.textContent = "Contraseña / correo incorrecto.";
        return;
    }

    usuarioActual = usuario;
    usuarioActual.descripcion = usuarioActual.descripcion || "";
    usuarioActual.guardados = usuarioActual.guardados || [];

    localStorage.setItem("green_usuario_actual", JSON.stringify(usuarioActual));

    logActividad(`${usuarioActual.usuario} ha ingresado.`);
    guardarActividad();

    cerrarLogin();
    actualizarUsuarioUI();
}

function guardarFotoPerfil(){
    const archivo = document.getElementById("fotoPerfil").files[0];

    if(!archivo){
        cerrarFotoPerfil();
        actualizarUsuarioUI();
        return;
    }

    const lector = new FileReader();
    lector.onload = function(e){
        usuarioActual.foto = e.target.result;
        const index = usuarios.findIndex(u=> u.correo === usuarioActual.correo);
        usuarios[index] = usuarioActual;
        localStorage.setItem("green_usuarios", JSON.stringify(usuarios));
        localStorage.setItem("green_usuario_actual", JSON.stringify(usuarioActual));
        cerrarFotoPerfil();
        actualizarUsuarioUI();
    };
    lector.readAsDataURL(archivo);
}

function cerrarFotoPerfil(){
    document.getElementById("fotoPerfilForm").style.display = "none";
    document.getElementById("overlay").style.display = "none";
}

function cerrarSesion(){
    usuarioActual = null;
    localStorage.removeItem("green_usuario_actual");
    actualizarUsuarioUI();
}

function actualizarUsuarioUI(){
    const area = document.getElementById("usuarioArea");
    if(!area) return;

    if(!usuarioActual){
        area.innerHTML = `
        <button id="btnLogin" onclick="abrirLogin()">Registrarse / Iniciar sesión</button>
        `;
        return;
    }

    area.innerHTML = `
    <div class="usuario-info" onclick="abrirPerfil()" title="Abrir perfil">
    ${usuarioActual.foto ? `<img src="${usuarioActual.foto}" class="usuario-foto">` : `<div class="usuario-foto"></div>`}
    <span class="usuario-nombre">${usuarioActual.usuario}</span>
    <button onclick="cerrarSesion()">Salir</button>
    </div>
    `;
}

function abrirPerfil(){
    if(!usuarioActual){
        abrirLogin();
        return;
    }

    document.getElementById("perfilUsuario").value = usuarioActual.usuario || "";
    document.getElementById("perfilDescripcion").value = usuarioActual.descripcion || "";
    document.getElementById("perfilFoto").value = "";

    renderizarGuardadosPerfil();

    document.getElementById("perfilForm").style.display = "block";
    document.getElementById("overlay").style.display = "block";
}

function cerrarPerfil(){
    document.getElementById("perfilForm").style.display = "none";
    document.getElementById("overlay").style.display = "none";
}

function guardarPerfil(){
    if(!usuarioActual){
        abrirLogin();
        return;
    }

    const usuario = document.getElementById("perfilUsuario").value.trim();
    const descripcion = document.getElementById("perfilDescripcion").value.trim();

    if(usuario === ""){
        alert("El nombre de usuario no puede quedar vacío.");
        return;
    }

    const archivo = document.getElementById("perfilFoto").files[0];

    const persist = () => {
        usuarioActual.usuario = usuario;
        usuarioActual.descripcion = descripcion;

        const index = usuarios.findIndex(u=>u.correo === usuarioActual.correo);
        if(index !== -1) usuarios[index] = usuarioActual;

        localStorage.setItem("green_usuarios", JSON.stringify(usuarios));
        localStorage.setItem("green_usuario_actual", JSON.stringify(usuarioActual));

        actualizarUsuarioUI();
        cerrarPerfil();
    };

    if(archivo){
        const lector = new FileReader();
        lector.onload = function(e){
            usuarioActual.foto = e.target.result;
            persist();
        };
        lector.readAsDataURL(archivo);
    } else {
        persist();
    }
}

function renderizarGuardadosPerfil(){
    const cont = document.getElementById("guardadosPerfil");
    if(!cont) return;

    cont.innerHTML = "";

    if(!usuarioActual || !usuarioActual.guardados || usuarioActual.guardados.length === 0){
        cont.innerHTML = `<p>No tienes artículos guardados.</p>`;
        return;
    }

    usuarioActual.guardados.forEach(id=>{
        const articulo = articulos.find(a=>a.id === id);
        if(!articulo) return;

        const div = document.createElement("div");
        div.className = "guardado-card";
        div.innerHTML = `
        <img src="${articulo.imagen}" alt="${articulo.titulo}">
        <div class="guardado-info">
        <h4>${articulo.titulo}</h4>
        <p>${articulo.texto.slice(0, 100)}...</p>
        <button onclick="abrirArticuloGuardado(${articulo.id})">Ver artículo</button>
        </div>
        `;
        cont.appendChild(div);
    });
}

function abrirArticuloGuardado(id){
    const articulo = document.getElementById("articulo-"+id);
    if(articulo){
        articulo.scrollIntoView({behavior:"smooth", block:"center"});
    }
    cerrarPerfil();
}

function cerrarComentarios(){
    document.getElementById("comentariosForm").style.display = "none";
    document.getElementById("overlay").style.display = "none";
}

function abrirActividad(){
    renderizarActividad();
    document.getElementById("actividadForm").style.display = "block";
    document.getElementById("overlay").style.display = "block";
}

function cerrarActividad(){
    document.getElementById("actividadForm").style.display = "none";
    document.getElementById("overlay").style.display = "none";
}

function renderizarActividad(){
    const lista = document.getElementById("actividadLista");
    if(!lista) return;

    lista.innerHTML = "";

    if(actividad.length === 0){
        lista.innerHTML = `<p>No hay actividad registrada.</p>`;
        return;
    }

    actividad.forEach(evento=>{
        const div = document.createElement("div");
        div.className = "actividad-item";
        div.innerHTML = `
        <strong>${evento.fecha}</strong>
        <p>${evento.texto}</p>
        `;
        lista.appendChild(div);
    });
}

function agregarComentario(){
    const id = parseInt(document.getElementById("comentarioArticuloId").value, 10);
    const texto = document.getElementById("comentarioTexto").value.trim();

    if(!texto){
        alert("Escribe un comentario antes de enviar.");
        return;
    }

    const articulo = articulos.find(a=>a.id === id);
    if(!articulo) return;

    articulo.comentarios.push({
        usuario: usuarioActual.usuario,
        texto: texto
    });

    logActividad(`${usuarioActual.usuario} comentó en el artículo ${articulo.titulo}`);
    guardarActividad();
    guardarDatos();
    document.getElementById("comentarioTexto").value = "";
    abrirComentarios(id);
    renderizarArticulos();
}

actualizarUsuarioUI();