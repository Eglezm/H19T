import { createPortal } from "react-dom";
import { useState, useEffect, useRef, useLayoutEffect, createContext, useContext, Fragment } from "react";
import { initializeApp } from "firebase/app";
import { getDatabase, ref, set, onValue, remove, get, runTransaction } from "firebase/database";
import { getStorage, ref as storageRef, uploadBytesResumable, getDownloadURL, deleteObject, listAll } from "firebase/storage";
import {
  Target, Trophy, Check, Flag, ChevronLeft, ChevronRight, ChevronDown, ChevronUp, Pencil, User, Users,
  Printer, Link2, X, Trash2, Star, ArrowLeftRight, RefreshCw, Eye, MessageCircle,
  Monitor, Ban, Clock, Ruler, Layers, Sparkles, ClipboardList, AlertTriangle,
  Undo2, KeyRound, Tv, Share2, LogOut, Plus, Minus, MapPin, ListChecks, Medal, ListOrdered,
  Image as ImageIcon, Building2, Handshake, Coins,
} from "lucide-react";
import SponsorStrip from "./SponsorStrip";
import { sponsors as catalogoPatrocinadores } from "./sponsors";

// ─── FIREBASE ──────────────────────────────────────
// Usa el mismo proyecto de Firebase que H19 Golf (misma cuenta), pero TODOS
// los datos de H19T viven en nodos propios y separados ("h19tDirectorio",
// "torneos", "torneoHistorial", "codigos") — no comparte jugadores, handicaps
// ni nada con H19 Golf. Si prefieres un proyecto de Firebase 100% distinto,
// solo reemplaza este objeto con el config de tu propio proyecto.
const firebaseConfig = {
  apiKey: "AIzaSyAsWuJRelERz7W2QG3-DPaOprKKT0TJBA4",
  authDomain: "h19golf-4624f.firebaseapp.com",
  databaseURL: "https://h19golf-4624f-default-rtdb.firebaseio.com",
  projectId: "h19golf-4624f",
  storageBucket: "h19golf-4624f.firebasestorage.app",
  messagingSenderId: "476582553669",
  appId: "1:476582553669:web:b01cbb904a8a9a4f1e1b2c"
};
const firebaseApp = initializeApp(firebaseConfig);
const db = getDatabase(firebaseApp);
const storage = getStorage(firebaseApp);

const ADMIN_PIN = "1919";

const CAMPOS = {
  // indice = índice de hoyos (fila "Ventaja" de la tarjeta; 1 = el más difícil). Se usa en Best Ball.
  huerta:    { nombre: "Club de Golf La Huerta",         pares: [4,3,3,3,3,4,3,3,3,4,3,3,3,3,4,3,3,3], nueveHoyos: true, indice: [4,16,6,18,12,2,10,14,8,3,15,5,17,11,1,9,13,7] },
  lavista:   { nombre: "La Vista Country Club",          pares: [4,3,4,5,4,4,3,4,5,5,4,3,4,4,5,4,3,4] },
  campestre: { nombre: "Club Campestre de Puebla",       pares: [4,3,5,4,4,4,4,3,5,4,4,5,3,4,5,4,3,4] },
  soltepec:  { nombre: "Club de Golf Hacienda Soltepec", pares: [4,4,5,3,5,3,4,4,3,4,4,5,3,5,3,4,4,3] },
  elcristo:  { nombre: "El Cristo Golf & Country Club",      pares: [5,3,4,4,4,4,3,4,5,5,3,4,4,4,5,4,3,4] },
  otro:      { nombre: "Otro campo",                     pares: null },
};

const MODALIDADES = {
  individual: { label: "Individual",  size: 1, corto: "IND" },
  pareja:     { label: "Pareja",      size: 2, corto: "2SOME" },
  threesome:  { label: "Threesome",   size: 3, corto: "3SOME" },
  foursome:   { label: "Foursome",    size: 4, corto: "4SOME" },
  fivesome:   { label: "Fivesome",    size: 5, corto: "5SOME" },
};

const D = {
  bg: "#F7F6F2", surface: "#FFFFFF", card: "rgba(255,255,255,0.75)",
  border: "rgba(0,86,63,0.13)", borderGlass: "rgba(255,255,255,0.65)",
  // "gold*" es históricamente el nombre del acento principal en todo el código (botones,
  // pestañas activas, bordes seleccionados). En este diseño editorial el acento de marca
  // es el verde bosque — el dorado real queda aparte, en D.achievement, de uso mínimo.
  gold: "#00563F", goldLight: "#0E7A57", goldDim: "rgba(0,86,63,0.08)",
  achievement: "#C9A227", achievementLight: "#DCC15A", achievementDim: "rgba(201,162,39,0.12)",
  text: "#1A231D", textSub: "#6C7468", textDim: "#A6AC9C",
  success: "#0E6E4E", danger: "#A24732",
  greenBg: "rgba(14,110,78,0.10)", redBg: "rgba(162,71,50,0.10)",
};
D.bogey = "#B4863A";
D.doble = D.danger;
D.triple = "#7A2E1E";

// Serif editorial (Georgia) para nombres, títulos de torneo y números de score protagonistas.
// Sans-serif para datos secundarios, navegación y UI general.
const FONT_DISPLAY = "Georgia, 'Iowan Old Style', 'Times New Roman', serif";
const FONT_SANS = "-apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";
const SHADOW_CARD = "0 8px 32px rgba(0,40,25,0.09), inset 0 1px 0 rgba(255,255,255,0.55)";
const SHADOW_CARD_HEADER = "0 12px 40px rgba(0,40,25,0.12), inset 0 1px 0 rgba(255,255,255,0.6)";
const SHADOW_BTN = "0 6px 18px rgba(0,86,63,0.24)";
const GLASS_BLUR = "blur(12px) saturate(140%)";
const GLASS_BLUR_HEADER = "blur(16px) saturate(150%)";
const GRAD_PRIMARY = "linear-gradient(135deg, #0E7A57 0%, #00563F 100%)";
const GRAD_ACCENT  = "linear-gradient(135deg, #C9A227 0%, #DCC15A 100%)";
const GRAD_TEXT_STYLE = { background:GRAD_PRIMARY, WebkitBackgroundClip:"text", WebkitTextFillColor:"transparent", backgroundClip:"text" };
// Borde de vidrio: solo arriba/izquierda, simulando un reflejo de luz (no uniforme en los 4 lados)
const GLASS_EDGE = { borderTop:`1px solid ${D.borderGlass}`, borderLeft:`1px solid ${D.borderGlass}`, borderRight:"none", borderBottom:"none" };

// SECCIÓN 3: avatares — solo tonos de verde bosque (sin arcoíris pastel).
// Fondo #E8F0EC con iniciales #00563F para todos; 3 variantes de verde para diferenciar equipos.
const COLORS = [
  {bg:"#E8F0EC",fg:"#00563F"},
  {bg:"#DCEBE3",fg:"#0E6E4E"},
  {bg:"#E2EDE6",fg:"#0A5940"},
];

const col = (id) => {
  let n = typeof id === "number" ? id : String(id).split("").reduce((a,c) => a + c.charCodeAt(0), 0);
  return COLORS[Math.abs(n) % COLORS.length];
};

function getBadge(s, par) {
  if (s === null || s === undefined || !par) return null;
  const d = s - par;
  if (d <= -2) return { label:"Eagle",  bg:"rgba(46,155,255,0.16)", fg:"#6FB8FF" };
  if (d === -1) return { label:"Birdie", bg:"rgba(61,220,132,0.16)", fg:D.success };
  if (d === 0)  return { label:"Par",    bg:"rgba(255,255,255,0.06)", fg:D.textSub };
  if (d === 1)  return { label:"Bogey",  bg:"rgba(255,176,32,0.16)", fg:D.bogey };
  if (d === 2)  return { label:"Doble",  bg:"rgba(255,84,112,0.16)", fg:D.doble };
  return { label:"+"+d, bg:"rgba(255,45,85,0.18)", fg:D.triple };
}

// Notación tradicional de golf para la tarjeta: par = número solo, birdie = círculo,
// eagle o mejor = doble círculo, bogey = cuadro, doble bogey = doble cuadro (rojo),
// triple bogey o peor = doble cuadro (rojo oscuro). Además: al cambiar el valor (anotación
// en vivo) hace un flash dorado que se desvanece a verde, y aparece con un leve "pop" escalonado.
function ScoreCell({ s, par, big, index = 0 }) {
  const fs = big ? 30 : 11;
  const prevRef = useRef(s);
  const mountedRef = useRef(false);
  const [flash, setFlash] = useState(false);
  useEffect(() => {
    if (mountedRef.current && prevRef.current !== s && s !== null && s !== undefined) {
      setFlash(true);
      const t = setTimeout(() => setFlash(false), 2400);
      prevRef.current = s;
      return () => clearTimeout(t);
    }
    mountedRef.current = true;
    prevRef.current = s;
  }, [s]);

  let inner;
  if (s === null || s === undefined) inner = <span style={{ fontSize:fs, color:D.textDim }}>—</span>;
  else if (!par) inner = <span style={{ fontSize:fs, fontWeight:700 }}>{s}</span>;
  else {
    const d = s - par;
    const outer = big ? 48 : 21;
    const innerSize = outer - 6;
    const numSt = { fontSize:fs, fontWeight:700, lineHeight:1 };
    const wrapSt = (size, radius, color) => ({ display:"inline-flex", alignItems:"center", justifyContent:"center", width:size, height:size, borderRadius:radius, border:`1.4px solid ${color}` });
    if (d === 0) inner = <span style={{ ...numSt, color:D.text }}>{s}</span>;
    else if (d === -1) inner = <span style={{ ...wrapSt(outer, "50%", D.success), ...numSt, color:D.success }}>{s}</span>;
    else if (d <= -2) inner = (
      <span style={wrapSt(outer+5, "50%", D.gold)}>
        <span style={{ ...wrapSt(innerSize, "50%", D.gold), ...numSt, color:D.gold }}>{s}</span>
      </span>
    );
    else if (d === 1) inner = <span style={{ ...wrapSt(outer, 3, D.bogey), ...numSt, color:D.bogey }}>{s}</span>;
    else if (d === 2) inner = (
      <span style={wrapSt(outer+5, 4, D.doble)}>
        <span style={{ ...wrapSt(innerSize, 2, D.doble), ...numSt, color:D.doble }}>{s}</span>
      </span>
    );
    else inner = (
      <span style={wrapSt(outer+5, 4, D.triple)}>
        <span style={{ ...wrapSt(innerSize, 2, D.triple), ...numSt, color:D.triple }}>{s}</span>
      </span>
    );
  }

  return (
    <span className={`h19-pop ${flash?"h19-flash":""}`} style={{ display:"inline-flex", borderRadius:8, padding:2, animationDelay:`${Math.min(index*25,260)}ms` }}>
      {inner}
    </span>
  );
}

function teeColor(campo, holeIndex) {
  const c = CAMPOS[campo];
  if (!c || !c.nueveHoyos) return null;
  return holeIndex < 9 ? "Blancas" : "Azules";
}
function teeStyle(tee) {
  if (tee === "Blancas") return { bg:"rgba(255,255,255,0.07)", fg:D.textSub, border:"rgba(255,255,255,0.14)" };
  if (tee === "Azules") return { bg:"rgba(46,155,255,0.14)", fg:"#6FB8FF", border:"rgba(46,155,255,0.3)" };
  return null;
}
function genCodigo(usados) {
  let c;
  do { c = Math.random().toString(36).substring(2,7).toUpperCase(); } while (usados.has(c));
  return c;
}

function genPassword() {
  return Math.random().toString(36).substring(2,6).toUpperCase();
}

// ─── LOGOS: compatibilidad entre el formato viejo (string=URL) y el nuevo (objeto con path) ──
function getLogoUrl(value) {
  return typeof value === "string" ? value : (value?.url || "");
}
function getLogoPath(value) {
  return typeof value === "string" ? "" : (value?.path || "");
}
// Normaliza la lista de patrocinadores: convierte strings antiguos a objetos, deja los nuevos igual
function normalizarPatrocinadores(lista) {
  return (lista || []).map((item, index) =>
    typeof item === "string"
      ? { id:`legacy-${index}`, nombre:"", url:item, path:"", name:"", type:"", updatedAt:0 }
      : item
  );
}
// Borra recursivamente todo el contenido de una carpeta de Firebase Storage (usado al
// eliminar un torneo por completo). No debe bloquear la app si algo falla en el camino.
async function deleteStorageFolder(folderPath) {
  try {
    const folderRef = storageRef(storage, folderPath);
    const result = await listAll(folderRef);
    await Promise.allSettled(result.items.map(itemRef => deleteObject(itemRef)));
    await Promise.allSettled(result.prefixes.map(prefixRef => deleteStorageFolder(prefixRef.fullPath)));
  } catch (e) { /* silencioso: si la carpeta no existe o falla, no bloquea la app */ }
}

// Redimensiona/comprime una imagen en el propio navegador y la devuelve como data URI (base64),
// para poder guardarla directo en Realtime Database sin depender de Firebase Storage (que
// requiere el plan Blaze). Los SVG se dejan intactos (son vectores, ya son ligeros y no se
// deben rasterizar). PNG conserva transparencia; JPG/otros se comprimen como JPEG.
function comprimirImagen(file, maxDim = 700, calidad = 0.82) {
  return new Promise((resolve, reject) => {
    if (file.type === "image/svg+xml") {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = () => reject(new Error("No se pudo leer el archivo"));
      reader.readAsDataURL(file);
      return;
    }
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("No se pudo leer el archivo"));
    reader.onload = (e) => {
      const img = new window.Image();
      img.onerror = () => reject(new Error("No se pudo procesar la imagen"));
      img.onload = () => {
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          const scale = maxDim / Math.max(width, height);
          width = Math.round(width * scale);
          height = Math.round(height * scale);
        }
        const canvas = document.createElement("canvas");
        canvas.width = width; canvas.height = height;
        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0, width, height);
        const tipoSalida = file.type === "image/png" ? "image/png" : "image/jpeg";
        resolve(canvas.toDataURL(tipoSalida, calidad));
      };
      img.src = e.target.result;
    };
    reader.readAsDataURL(file);
  });
}

// Lista de "hoyos físicos" disponibles para O'Yes. En campos de 9 hoyos jugados dos
// veces, el hoyo 1 y el hoyo 10 son el mismo hoyo físico, así que se combinan en una
// sola opción para el premio (aunque se anoten por separado como Hoyo 1 y Hoyo 10).
function hoyosFisicos(torneo) {
  const esNueve = CAMPOS[torneo.campo]?.nueveHoyos && torneo.pares.length === 18;
  const n = esNueve ? 9 : torneo.pares.length;
  return Array.from({length:n}, (_,i) => i+1);
}

// El hoyo "físico" (para el premio combinado) a partir del hoyo tal como se juega en campo (1-18)
function hoyoFisicoDesdeJugado(torneo, hoyoJugado) {
  const esNueve = CAMPOS[torneo.campo]?.nueveHoyos && torneo.pares.length === 18;
  if (!esNueve) return hoyoJugado;
  return ((hoyoJugado - 1) % 9) + 1;
}

// Opciones de hoyo que ve quien anota O'Yes: en campos de 9 hoyos jugados dos veces,
// cada hoyo físico con premio genera 2 opciones (ej. Hoyo 1 y Hoyo 10), tal como
// aparecen en el campo — sin necesidad de indicar de qué tee salieron.
// Incluye tanto los hoyos normales de O'Yes como los del Premio Especial 1 (si tiene hoyos
// propios distintos asignados), para poder anotar un Hole in One también ahí.
function opcionesHoyoOyes(torneo) {
  const esNueve = CAMPOS[torneo.campo]?.nueveHoyos && torneo.pares.length === 18;
  const holesOyes = torneo.oyes?.holes || [];
  const holesPE1 = torneo.oyes?.premiosEspeciales?.hoyo118?.activo ? (torneo.oyes.premiosEspeciales.hoyo118.holes || []) : [];
  const holes = Array.from(new Set([...holesOyes, ...holesPE1])).sort((a,b)=>a-b);
  if (!esNueve) return holes.map(h => ({ jugado:h, label:`Hoyo ${h}` }));
  const opts = [];
  holes.forEach(h => { opts.push({ jugado:h, label:`Hoyo ${h}` }); opts.push({ jugado:h+9, label:`Hoyo ${h+9}` }); });
  return opts.sort((a,b) => a.jugado - b.jugado);
}

// Todos los jugadores participantes en el torneo (de todas las unidades), con referencia a su unidad
function todosLosJugadores(torneo) {
  const list = [];
  Object.values(torneo.unidades||{}).forEach(u => {
    (u.jugadores||[]).forEach(j => list.push({ id:j.id, name:j.name, unidadId:u.id, unidadNombre:u.nombre }));
  });
  return list;
}

// Construye la clasificación de O'Yes: agrupa por jugador tomando su MEJOR (menor) distancia,
// ya sea global ("general") o separada por hoyo físico ("hoyo").
// excluirJugadorIds: jugadores que ya ganaron un Premio Especial — un mismo jugador no puede
// llevarse un Premio Especial Y además un lugar premiado de O'Yes, así que se excluyen por
// completo de esta clasificación (en todos los hoyos/grupos) y su lugar lo ocupa el siguiente mejor.
function clasificacionOyes(torneo, excluirJugadorIds = []) {
  // Ahora que el hoyo-selector de anotación también puede ofrecer hoyos exclusivos del Premio
  // Especial 1 (independientes de los hoyos normales de O'Yes), hay que limitar explícitamente
  // la clasificación normal a los hoyos de premio de O'Yes — si no, una anotación hecha solo para
  // el premio especial se filtraría también aquí.
  const holesOyes = torneo.oyes?.holes || [];
  const entradas = Object.values(torneo.oyesEntradas || {})
    .filter(e => !excluirJugadorIds.includes(e.jugadorId))
    .filter(e => holesOyes.includes(e.holeFisico));
  const modo = torneo.oyes?.modo || "general";
  const mejorPorJugador = (lista) => {
    const map = {};
    lista.forEach(e => {
      const cur = map[e.jugadorId];
      if (!cur || e.cm < cur.cm) map[e.jugadorId] = e;
    });
    return Object.values(map).sort((a,b) => a.cm - b.cm || (a.ts||0) - (b.ts||0));
  };
  if (modo === "hoyo") {
    const holes = holesOyes.slice().sort((a,b)=>a-b);
    return holes.map(h => { const propias = entradas.filter(e => e.holeFisico === h); return { hole:h, ranking: mejorPorJugador(propias), intentos: propias.length }; });
  }
  return [{ hole:null, ranking: mejorPorJugador(entradas), intentos: entradas.length }];
}

// ─── PREMIOS ESPECIALES DE HOLE IN ONE (capa adicional, independiente de la clasificación de O'Yes) ──
// Reutiliza exactamente las mismas anotaciones de oyesEntradas (nunca crea un registro paralelo).
// Un Hole in One = anotación con 0.00cm, igual que ya lo detecta el resto de la app.
function esHoleInOneEntrada(e) {
  return Math.round((e?.cm || 0) * 100) === 0;
}

// Dentro de una lista de Hole in One candidatos, determina cuál fue el PRIMERO en registrarse
// (por hora exacta de captura, ts). En caso de empate exacto de ts, se desempata de forma
// determinística con el id del registro (nunca al azar ni por orden de visualización).
function primerHoleInOne(entradasConId, filtroFn) {
  const candidatos = entradasConId.filter(e => esHoleInOneEntrada(e) && filtroFn(e));
  if (candidatos.length === 0) return null;
  return candidatos.slice().sort((a, b) => (a.ts||0) - (b.ts||0) || String(a.id).localeCompare(String(b.id)))[0];
}

// Calcula los ganadores de los Premios Especiales configurados (si están activados), a partir
// de las anotaciones ya existentes de O'Yes. No modifica ni reemplaza la clasificación normal
// de O'Yes: son dos capas de información independientes que conviven con sus propios datos.
// Exclusividad de premios: un mismo jugador nunca puede llevarse dos premios. El Premio Especial 1
// (hoyos elegidos manualmente por el admin, distinto en cada torneo) se calcula primero; si alguien
// ya lo ganó, queda fuera de la carrera por el Premio Especial 2 (Hoyos Participantes), que pasa a
// buscar su ganador entre el resto de anotaciones.
function premiosEspecialesOyes(torneo) {
  const pe = torneo.oyes?.premiosEspeciales || {};
  const entradasConId = Object.entries(torneo.oyesEntradas || {}).map(([id, e]) => ({ ...e, id }));
  const resultado = {};
  let ganadorPE1 = null;
  if (pe.hoyo118?.activo) {
    const holesPE1 = pe.hoyo118.holes || [];
    ganadorPE1 = primerHoleInOne(entradasConId, e => holesPE1.includes(e.holeFisico));
    resultado.hoyo118 = {
      nombre: pe.hoyo118.nombre || "",
      valor: pe.hoyo118.valor || "",
      imagen: pe.hoyo118.imagen || null,
      holes: holesPE1,
      ganador: ganadorPE1,
    };
  }
  if (pe.participantes?.activo) {
    const holesParticipantes = torneo.oyes?.holes || [];
    const candidatosPE2 = ganadorPE1 ? entradasConId.filter(e => e.jugadorId !== ganadorPE1.jugadorId) : entradasConId;
    resultado.participantes = {
      nombre: pe.participantes.nombre || "",
      valor: pe.participantes.valor || "",
      imagen: pe.participantes.imagen || null,
      ganador: primerHoleInOne(candidatosPE2, e => holesParticipantes.includes(e.holeFisico)),
    };
  }
  return resultado;
}

// Reúne los jugadorId de todos los ganadores de Premios Especiales ya asignados — se usa para
// excluirlos de la clasificación normal de O'Yes (un jugador no puede llevarse ambos premios).
function jugadoresGanadoresPremiosEspeciales(especiales) {
  return Object.values(especiales)
    .map(it => it.ganador?.jugadorId)
    .filter(id => id !== undefined && id !== null);
}

// Nombre de la unidad + nombres de los jugadores (si es un equipo de 2+)
function nombreConJugadores(unidad) {
  if (!unidad) return "";
  if (!unidad.jugadores || unidad.jugadores.length <= 1) return unidad.nombre;
  return `${unidad.nombre} (${unidad.jugadores.map(j => j.name).join(", ")})`;
}

// Calcula el HC aplicado de una unidad competidora (jugador o equipo)
// Handicap aplicado: promedio de los HC de la unidad × porcentaje del torneo. A 9 hoyos se aplica
// el 50% (ej. HC 10 a 18 hoyos → 5 a 9 hoyos). nHoles = 18 por omisión (comportamiento anterior).
// Lee un HC escrito por el usuario: acepta decimales (10.5 o 10,5). Devuelve null si no es válido.
function leerHc(txt) {
  const n = parseFloat(String(txt ?? "").replace(",", "."));
  return Number.isFinite(n) ? Math.max(0, Math.round(n * 10) / 10) : null;
}
function calcHcAplicado(jugadores, hcPercent, nHoles = 18) {
  const hcs = jugadores.map(j => j.hc || 0);
  const avg = hcs.reduce((a,b) => a+b, 0) / hcs.length;
  const factorHoyos = nHoles === 9 ? 0.5 : 1;
  // Redondeo normal: el .5 sube — 9.5 a 10.4 → 10, 10.5 a 11.4 → 11.
  const x = avg * (hcPercent/100) * factorHoyos;
  return Math.max(0, Math.floor(x + 0.5 + 1e-9)) + 0;
}

// ─── BEST BALL ─────────────────────────────────────
// En Best Ball cada jugador anota su propio score por hoyo (unidad.scoresJugadores[jugadorId][hoyo]).
// El score de la pareja en cada hoyo es el MEJOR NETO: el menor (score − golpes que recibe en ese hoyo).
// Los golpes de cada jugador = su HC × % del torneo, repartidos en los hoyos según el índice de hoyos
// (torneo.indiceHoyos; 1 = el más difícil). Se calcula al leer el torneo: así `scores` de la unidad ya trae
// el mejor neto por hoyo y toda la app (posiciones, tarjeta, TV, historial) funciona sin cambios.
const esBestBall = (t) => t?.formato === "bestball";
function indiceHoyosEfectivo(t) {
  const n = t.pares.length;
  const valido = (ix) => Array.isArray(ix) && ix.length === n && ix.every(v => Number.isFinite(Number(v)));
  // 1) el que capturó el administrador en este torneo, 2) el índice del campo (si lo tenemos), 3) orden 1..n
  const delCampo = CAMPOS[t.campo]?.indice ? CAMPOS[t.campo].indice.slice(0, n) : null;
  const ix = valido(t.indiceHoyos) ? t.indiceHoyos : (valido(delCampo) ? delCampo : null);
  return Array.from({ length: n }, (_, i) => ix ? Number(ix[i]) : i + 1);
}
// Golpes por hoyo (arreglo de n) para un jugador con hc dado.
function golpesBB(t, hc) {
  const n = t.pares.length;
  const factor = n === 9 ? 0.5 : 1;
  const S = Math.max(0, Math.floor((Number(hc) || 0) * (Number(t.hcPercent) || 0) / 100 * factor + 0.5 + 1e-9));
  const ix = indiceHoyosEfectivo(t);
  const orden = ix.map((v, i) => ({ v, i })).sort((a, b) => a.v - b.v || a.i - b.i); // del más difícil al más fácil
  const rango = new Array(n);
  orden.forEach((o, r) => { rango[o.i] = r + 1; });
  const base = Math.floor(S / n), resto = S % n;
  return rango.map(r => base + (r <= resto ? 1 : 0));
}
function conBestBall(t) {
  if (!t || t.formato !== "bestball" || !t.unidades || !Array.isArray(t.pares)) return t;
  const n = t.pares.length;
  const unidades = {};
  Object.entries(t.unidades).forEach(([k, u]) => {
    const sj = u.scoresJugadores || {};
    const gs = (u.jugadores || []).map(j => ({ id: j.id, g: golpesBB(t, j.hc) }));
    const scores = Array.from({ length: n }, (_, h) => {
      let best = null;
      gs.forEach(({ id, g }) => {
        const v = sj[id] ? sj[id][h] : null;
        if (v !== null && v !== undefined) { const net = v - g[h]; if (best === null || net < best) best = net; }
      });
      return best;
    });
    unidades[k] = { ...u, scores, hcAplicado: 0 };
  });
  return { ...t, unidades, _bb: true };
}
// Siguiente valor al tocar + o − (igual que el score normal: la primera vez arranca en par / par−1)
function nuevoScoreBB(base, delta, par) {
  return base === null || base === undefined ? Math.max(1, delta > 0 ? par : par - 1) : Math.max(1, base + delta);
}

// Construye la cadena de marcaje: cada unidad anota a la siguiente, en círculo
function buildChain(ids) {
  const n = ids.length;
  const chain = {};
  ids.forEach((id, i) => {
    chain[id] = { marcaA: ids[(i+1)%n], marcadoPor: ids[(i-1+n)%n] };
  });
  return chain;
}

// Ventajas manuales (+/- golpes por unidad): independientes del HC oficial. Solo se activan cuando el
// torneo lo permite Y el HC es 0% (así nunca se mezclan ni se aplican dos veces con el hándicap).
function ventajasActivas(torneo) {
  return torneo?.ventajasManuales === true && !(Number(torneo.hcPercent) > 0);
}
// La ventaja se guarda completa y solo admite incrementos de 0.5 (0, ±0.5, ±1, ±1.5...).
function ventajaValida(n) {
  return typeof n === "number" && Number.isFinite(n) && Math.round(n * 2) === n * 2;
}
// Solo la parte ENTERA (truncada, sin redondear) se suma/resta al total: +1.5 → +1, -1.5 → -1, ±0.5 → 0.
function ajusteEntero(n) {
  return ventajaValida(n) ? (Math.trunc(n) || 0) : 0;
}
// ¿La ventaja trae fracción de medio golpe? (+0.5 y -0.5 cuentan igual) — primer criterio de desempate.
function tieneMedioGolpe(n) {
  return ventajaValida(n) && Math.abs(n - Math.trunc(n)) === 0.5;
}
function fmtVentaja(n) {
  const v = ventajaValida(n) ? n : 0;
  return v > 0 ? `+${v}` : v < 0 ? `-${Math.abs(v)}` : "0";
}

function calcTotales(unidad, pares, ventajaOn = false) {
  const scores = unidad.scores || [];
  let jugados = 0, brutoReal = 0, parJugado = 0;
  pares.forEach((par, i) => {
    if (scores[i] !== null && scores[i] !== undefined) {
      jugados++;
      brutoReal += scores[i];
      parJugado += par;
    }
  });
  const hcAplicado = unidad.hcAplicado || 0;
  // Ventaja manual: se suma UNA sola vez al total de la ronda (nunca por hoyo); el bruto no se toca.
  // La ventaja completa (puede traer 0.5) se conserva en `ventaja`; al total solo entra su parte entera.
  const ventaja = (ventajaOn && ventajaValida(unidad.ventaja)) ? unidad.ventaja : 0;
  const ajuste = ajusteEntero(ventaja);
  const medioGolpe = tieneMedioGolpe(ventaja);
  const neto = brutoReal - hcAplicado + ajuste;   // con ventajas activas = TOTAL AJUSTADO (siempre entero)
  const vsPar = brutoReal - parJugado;       // cómo van contra par, sin considerar HP
  const vsParHc = vsPar - hcAplicado + ajuste;        // lo mismo, restando el HP (y aplicando el ajuste entero de la ventaja)
  return { jugados, brutoReal, hcAplicado, neto, parJugado, vsPar, vsParHc, ventaja, medioGolpe };
}

function fmtVsPar(n) {
  if (n === 0) return "E";
  return n > 0 ? `+${n}` : `${n}`;
}
function colorVsPar(n) {
  return n < 0 ? D.success : n > 0 ? D.danger : D.textSub;
}

// Formatea distancias de O'Yes: SIEMPRE exactamente 2 decimales (28 → 28.00, 11.5 → 11.50)
function fmtCm(cm) {
  return (Math.round(cm * 100) / 100).toFixed(2);
}

// Formatea la hora de captura del O'Yes a partir del timestamp real guardado (nunca inventada)
function fmtHora(ts) {
  return new Date(ts).toLocaleTimeString("es-MX", { hour:"numeric", minute:"2-digit", hour12:true });
}

// ─── DESEMPATE (Tie-Break) — lógica única y centralizada ──
// Secuencia oficial de Score: Score Final → Hoyo 10→18 → Acumulado 1-9 → Hoyo 1→9 → Empate oficial.
// No usa alfabético, ID, orden de registro ni ningún criterio aleatorio.
function compararDesempateScore(a, b, pares) {
  const n = pares.length;
  if (n >= 18) {
    // Fase 1: hoyo por hoyo, 10 → 18 (índices 9..17)
    for (let h = 9; h <= 17; h++) {
      const sa = a.scores?.[h], sb = b.scores?.[h];
      if (sa != null && sb != null && sa !== sb) return sa - sb;
    }
    // Fase 2: score acumulado de los hoyos 1-9 (índices 0..8)
    let sumA = 0, sumB = 0;
    for (let h = 0; h <= 8; h++) {
      sumA += a.scores?.[h] ?? 0;
      sumB += b.scores?.[h] ?? 0;
    }
    if (sumA !== sumB) return sumA - sumB;
    // Fase 3: hoyo por hoyo, 1 → 9
    for (let h = 0; h <= 8; h++) {
      const sa = a.scores?.[h], sb = b.scores?.[h];
      if (sa != null && sb != null && sa !== sb) return sa - sb;
    }
  } else {
    // Torneos de menos de 18 hoyos: countback directo hoyo por hoyo, 1 → N
    for (let h = 0; h < n; h++) {
      const sa = a.scores?.[h], sb = b.scores?.[h];
      if (sa != null && sb != null && sa !== sb) return sa - sb;
    }
  }
  return 0; // Empate oficial — se mantiene el empate, sin criterios adicionales
}

function leaderboard(torneo) {
  if (!torneo || !torneo.unidades || !torneo.pares) return [];
  return Object.values(torneo.unidades)
    .map(u => ({ ...u, ...calcTotales(u, torneo.pares, ventajasActivas(torneo)) }))
    // 1) total ajustado, 2) la fracción de 0.5 de la ventaja (la tiene prioridad), 3) desempates existentes
    .sort((a,b) => a.vsParHc - b.vsParHc || (b.medioGolpe ? 1 : 0) - (a.medioGolpe ? 1 : 0) || compararDesempateScore(a, b, torneo.pares));
}

// Hoyo actual de una unidad: el siguiente después del último hoyo con score registrado,
// respetando su orden de salida (rotación). Si ya tiene score en todos los hoyos, null (Finalizado).
function hoyoActualDe(u, totalHoyos) {
  if (!u || !totalHoyos) return null;
  const start = u.hoyoSalida ?? 0;
  for (let i=0; i<totalHoyos; i++) {
    const h = (start+i) % totalHoyos;
    if (u.scores?.[h] === null || u.scores?.[h] === undefined) return h+1;
  }
  return null;
}

// Controla el ciclo automático de páginas de una lista en modo proyección: en vez de saltar
// directo al siguiente grupo, primero marca fase "leaving" (para que el grupo actual se
// desvanezca hacia arriba) y solo después de esa transición cambia de página (que entra con su
// propia animación de aparición). Al terminar la última página (o si solo hay una), avisa una
// sola vez con onComplete — así quien lo use (la pantalla de proyección) sabe exactamente cuándo
// pasar a la siguiente tarjeta, en vez de adivinar cuánto debería tardar.
function usePagedTransition(big, totalPages, showMs = 5000, exitMs = 420, onComplete) {
  const [page, setPage] = useState(0);
  const [phase, setPhase] = useState("showing"); // "showing" | "leaving"
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;
  useEffect(() => {
    setPage(0);
    setPhase("showing");
    // Nota: seguimos incluso cuando !big (fuera de pantalla completa) — ahí totalPages siempre
    // es 1, así que esto solo espera "showMs" y avisa una vez con onComplete, sin paginar nada.
    // Es lo que hace que el ciclo automático de pantallas (Posiciones → Tarjeta → O'Yes) también
    // siga funcionando fuera del modo pantalla completa, no solo dentro de él.
    let cancelled = false;
    let currentPage = 0;
    let t1, t2;
    const tick = () => {
      t1 = setTimeout(() => {
        if (cancelled) return;
        if (currentPage + 1 < totalPages) {
          setPhase("leaving");
          t2 = setTimeout(() => {
            if (cancelled) return;
            currentPage += 1;
            setPage(currentPage);
            setPhase("showing");
            tick();
          }, exitMs);
        } else if (onCompleteRef.current) {
          // Hay otra pantalla a la que pasar (modo Automático): avisamos y paramos aquí, la
          // pantalla que nos contiene se encarga de cambiarnos por la siguiente tarjeta.
          onCompleteRef.current();
        } else {
          // No hay otra pantalla (modo "Solo X" fijo): en vez de quedarnos congelados en el
          // último grupo, reiniciamos el ciclo desde el principio.
          setPhase("leaving");
          t2 = setTimeout(() => {
            if (cancelled) return;
            currentPage = 0;
            setPage(0);
            setPhase("showing");
            tick();
          }, exitMs);
        }
      }, showMs);
    };
    tick();
    return () => { cancelled = true; clearTimeout(t1); clearTimeout(t2); };
  }, [big, totalPages]);
  return { page, phase };
}

// Tiempo que cada página (6 equipos / 6 jugadores) permanece en pantalla en modo pantalla completa.
const PANTALLA_MS = 8000;

// ─── UI PRIMITIVAS (mismo lenguaje visual que H19 Golf) ──
// Número animado: hace count-up desde el valor anterior hasta el nuevo cada vez que cambia
function CountUp({ value, duration = 650, decimals = 0, style = {} }) {
  const [display, setDisplay] = useState(value || 0);
  const prevRef = useRef(value || 0);
  useEffect(() => {
    const from = prevRef.current;
    const to = value || 0;
    if (from === to) { setDisplay(to); return; }
    const start = performance.now();
    let raf;
    const tick = (now) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      const cur = from + (to - from) * eased;
      setDisplay(cur);
      if (t < 1) raf = requestAnimationFrame(tick);
      else { prevRef.current = to; setDisplay(to); }
    };
    raf = requestAnimationFrame(tick);
    return () => raf && cancelAnimationFrame(raf);
  }, [value, duration]);
  const shown = decimals > 0 ? display.toFixed(decimals) : Math.round(display);
  return <span style={style}>{shown}</span>;
}

function Avatar({ name, id, size = 32 }) {
  const c = col(id);
  return (
    <div style={{ width:size, height:size, borderRadius:"50%", background:c.bg, color:c.fg, display:"flex", alignItems:"center", justifyContent:"center", fontSize:size*0.34, fontWeight:700, flexShrink:0, boxShadow:`inset 0 0 0 1.5px ${c.fg}44` }}>
      {name.substring(0,2).toUpperCase()}
    </div>
  );
}

function Card({ children, style = {}, className, tv }) {
  const blur = tv ? "blur(8px) saturate(140%)" : GLASS_BLUR;
  const bg = tv ? "rgba(255,255,255,0.85)" : D.card;
  return (
    <div className={`h19-card card-glass ${className||""}`} style={{ background:bg, backdropFilter:blur, WebkitBackdropFilter:blur, ...GLASS_EDGE, borderRadius:16, padding:16, marginBottom:12, boxShadow:SHADOW_CARD, ...style }}>
      {children}
    </div>
  );
}

// Etiqueta de sección: mayúsculas pequeñas con letter-spacing amplio y gris, estilo editorial
function SLabel({ children, style = {} }) {
  const { fontSize, ...wrapStyle } = style;
  const fs = fontSize || 11;
  return (
    <div style={{ display:"flex", alignItems:"center", gap:7, marginBottom:12, textTransform:"uppercase", letterSpacing:"0.09em", ...wrapStyle }}>
      <span style={{ width:14, height:1.5, background:D.gold, flexShrink:0 }} />
      <span style={{ fontSize:fs, fontWeight:600, color:D.textSub, display:"flex", alignItems:"center", gap:6 }}>{children}</span>
    </div>
  );
}

function Btn({ children, onClick, disabled, outline, danger, style = {} }) {
  return (
    <button
      onClick={onClick} disabled={disabled} className="h19-btn"
      style={{ width:"100%", padding:14, border:outline ? `1.5px solid ${danger?D.danger:D.gold}` : "none", borderRadius:14, fontSize:15, fontWeight:700, cursor:disabled?"default":"pointer", marginTop:6, background:outline ? "transparent" : danger ? D.danger : GRAD_PRIMARY, color:outline ? (danger?D.danger:D.gold) : "#FBFAF6", opacity:disabled?0.4:1, boxShadow:(!outline && !disabled) ? SHADOW_BTN : "none", display:"flex", alignItems:"center", justifyContent:"center", gap:8, ...style }}>
      {children}
    </button>
  );
}

function TabBar({ tabs, active, onChange }) {
  const containerRef = useRef(null);
  const btnRefs = useRef({});
  const [ind, setInd] = useState({ left:0, top:0, width:0, height:0, ready:false });

  useEffect(() => {
    const el = btnRefs.current[active];
    const container = containerRef.current;
    if (el && container) {
      const cRect = container.getBoundingClientRect();
      const r = el.getBoundingClientRect();
      setInd({ left:r.left-cRect.left, top:r.top-cRect.top, width:r.width, height:r.height, ready:true });
    }
  }, [active, tabs.length]);

  return (
    <div ref={containerRef} style={{ position:"relative", display:"flex", gap:6, marginBottom:14, flexWrap:"wrap" }}>
      <div className="h19-tab-indicator" style={{ position:"absolute", left:ind.left, top:ind.top, width:ind.width, height:ind.height, borderRadius:20, background:GRAD_PRIMARY, opacity:ind.ready?1:0, zIndex:0, boxShadow:SHADOW_BTN }} />
      {tabs.map(t => (
        <button key={t.key} ref={el => btnRefs.current[t.key]=el} onClick={() => onChange(t.key)} className="h19-tab-btn" style={{ position:"relative", zIndex:1, flex:"1 1 auto", padding:"9px 6px", border:"none", borderRadius:20, background:"transparent", color:active===t.key?"#FBFAF6":D.textSub, fontSize:11, fontWeight:700, cursor:"pointer", display:"flex", alignItems:"center", justifyContent:"center", gap:5, whiteSpace:"nowrap" }}>
          {t.icon}{t.label}
        </button>
      ))}
    </div>
  );
}

function Pill({ active, danger, onClick, children }) {
  return (
    <div onClick={onClick} className="h19-btn" style={{ display:"flex", alignItems:"center", gap:6, padding:"7px 14px", border:`1.5px solid ${active?D.gold:danger?D.danger:D.border}`, borderRadius:20, background:active?D.goldDim:"transparent", color:active?D.gold:danger?D.danger:D.textSub, fontSize:13, fontWeight:600, cursor:"pointer", userSelect:"none" }}>
      {children}
    </div>
  );
}

// Barra de navegación fija al fondo de la pantalla, con el mismo indicador deslizante que TabBar
function BottomNav({ tabs, active, onChange }) {
  const containerRef = useRef(null);
  const btnRefs = useRef({});
  const [ind, setInd] = useState({ left:0, top:0, width:0, height:0, ready:false });

  useEffect(() => {
    const el = btnRefs.current[active];
    const container = containerRef.current;
    if (el && container) {
      const cRect = container.getBoundingClientRect();
      const r = el.getBoundingClientRect();
      setInd({ left:r.left-cRect.left, top:r.top-cRect.top, width:r.width, height:r.height, ready:true });
    }
  }, [active, tabs.length]);

  return (
    <div style={{ position:"fixed", left:0, right:0, bottom:0, zIndex:50, display:"flex", justifyContent:"center", padding:"10px 12px calc(10px + env(safe-area-inset-bottom))", pointerEvents:"none" }}>
      <div ref={containerRef} style={{ position:"relative", display:"flex", gap:4, width:"100%", maxWidth:420, background:"rgba(255,255,255,0.78)", backdropFilter:GLASS_BLUR_HEADER, WebkitBackdropFilter:GLASS_BLUR_HEADER, ...GLASS_EDGE, borderRadius:22, padding:5, boxShadow:SHADOW_CARD_HEADER, pointerEvents:"auto" }}>
        <div className="h19-tab-indicator" style={{ position:"absolute", left:ind.left, top:ind.top, width:ind.width, height:ind.height, borderRadius:18, background:GRAD_PRIMARY, opacity:ind.ready?1:0, zIndex:0, boxShadow:SHADOW_BTN }} />
        {tabs.map(t => (
          <button key={t.key} ref={el => btnRefs.current[t.key]=el} onClick={() => onChange(t.key)} className="h19-tab-btn" style={{ position:"relative", zIndex:1, flex:"1 1 auto", padding:"10px 4px", border:"none", borderRadius:18, background:"transparent", color:active===t.key?"#FBFAF6":D.textSub, fontSize:10.5, fontWeight:700, cursor:"pointer", display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", gap:3 }}>
          {t.icon}{t.label}
          </button>
        ))}
      </div>
    </div>
  );
}

const appStyle = { fontSize:14, fontFamily:FONT_SANS, color:D.text, background:"transparent", minHeight:"100vh", maxWidth:420, margin:"0 auto" };

function Spinner({ label }) {
  return (
    <div style={{ ...appStyle, display:"flex", alignItems:"center", justifyContent:"center", flexDirection:"column", gap:12 }}>
      <Flag size={32} color={D.gold} className="h19-spin" />
      <div style={{ color:D.gold, fontWeight:700 }}>{label}</div>
    </div>
  );
}

// Logo del campo y/o del torneo. Compatible con el formato viejo (string = URL directa) y el
// nuevo (objeto {url, path, name, type, updatedAt}), vía getLogoUrl(). Si no hay logo configurado
// para un lado, ese espacio simplemente no se renderiza (no rompe el layout de quienes aún no
// hayan subido nada).
//
// Dos modos:
// - Protagonista (sin "height"): pensado para vivir dentro de un contenedor flexible (flex:1) del
//   encabezado principal, que además le da una ALTURA responsive (clamp) — no la imagen misma, sino
//   su contenedor, para que object-fit:contain pueda usar tanto el ancho como el alto disponibles y
//   elegir el eje que corresponda según la proporción de cada logo, sin recortarlo ni deformarlo.
// - Compacto (con "height" fija en px): para espacios muy ajustados como el header de la vista de
//   juego, donde el logo debe mantener un tamaño natural pequeño junto a otros elementos.
// Logo global de la aplicación (no ligado a un torneo específico) — sustituye el wordmark de
// texto "H19T" en todas las pantallas donde aparece, incluyendo el inicio. Si no hay logo
// configurado, o si la imagen falla al cargar, cae de vuelta al texto original sin romper nada.
function AppLogo({ fontSize, style = {} }) {
  const [url, setUrl] = useState(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    const r = ref(db, "appLogo");
    const unsub = onValue(r, snap => { setUrl(snap.exists() ? getLogoUrl(snap.val()) : null); setFailed(false); });
    return () => unsub();
  }, []);
  if (url && !failed) {
    return <img src={url} alt="H19T" style={{ height:fontSize*2.6, width:"auto", maxWidth:fontSize*9, objectFit:"contain", display:"inline-block", verticalAlign:"middle", ...style }} onError={() => setFailed(true)} />;
  }
  return <div style={{ fontFamily:FONT_DISPLAY, fontSize, fontWeight:700, color:D.gold, ...GRAD_TEXT_STYLE, ...style }}>H19T</div>;
}

function EncabezadoLogos({ torneo, big, side, height: heightOverride }) {
  const raw = side === "campo" ? torneo?.logos?.campo : torneo?.logos?.torneo;
  const url = getLogoUrl(raw);
  if (!url) return null;
  const alt = side==="campo" ? "Logo del campo" : "Logo del torneo";
  if (heightOverride) {
    return <img src={url} alt={alt} style={{ height:heightOverride, width:"auto", maxWidth:heightOverride*2.2, objectFit:"contain", display:"block" }} onError={e=>{e.target.style.display="none";}} />;
  }
  return (
    <img src={url} alt={alt} style={{ maxWidth:"100%", maxHeight:"100%", width:"auto", height:"auto", objectFit:"contain", display:"block" }} onError={e=>{e.target.style.display="none";}} />
  );
}

// ─── TARJETA DE POSICIONES (reutilizable) ─────────
// Premios de 1°, 2° y 3° lugar del torneo (opcionales): torneo.premiosPosicion = { "1":{nombre,valor,imagen}, "2":..., "3":... }
function premioPosicion(torneo, pos) {
  const p = torneo?.premiosPosicion?.[pos + 1];
  return p && (p.nombre || p.valor || p.imagen) ? p : null;
}
function PremiosPosicionEditor({ torneo, torneoId, subirImagen, uploadState }) {
  const base = `torneos/${torneoId}/premiosPosicion`;
  const [txt, setTxt] = useState(() => ({ 1:{ nombre:torneo.premiosPosicion?.[1]?.nombre || "", valor:torneo.premiosPosicion?.[1]?.valor || "" }, 2:{ nombre:torneo.premiosPosicion?.[2]?.nombre || "", valor:torneo.premiosPosicion?.[2]?.valor || "" }, 3:{ nombre:torneo.premiosPosicion?.[3]?.nombre || "", valor:torneo.premiosPosicion?.[3]?.valor || "" } }));
  const [msg, setMsg] = useState("");
  const refs = [useRef(null), useRef(null), useRef(null)];
  const guardar = () => {
    [1, 2, 3].forEach(k => {
      set(ref(db, `${base}/${k}/nombre`), txt[k].nombre.trim() || null);
      set(ref(db, `${base}/${k}/valor`), txt[k].valor.trim() || null);
    });
    setMsg("Premios guardados"); setTimeout(() => setMsg(""), 2500);
  };
  const ET = ["1er lugar", "2do lugar", "3er lugar"];
  const inp = { padding:"8px 10px", border:`1px solid ${D.border}`, borderRadius:10, background:D.surface, color:D.text, fontSize:13, boxSizing:"border-box", width:"100%" };
  return (
    <Card>
      <SLabel><Trophy size={14}/> Premios del 1°, 2° y 3° lugar</SLabel>
      <div style={{ fontSize:11, color:D.textSub, marginBottom:10 }}>Opcional. Se muestran junto a cada uno de los 3 primeros lugares en las posiciones en vivo, la pantalla de anotar y el Historial. Si lo dejas vacío no se muestra nada.</div>
      {[1, 2, 3].map(k => {
        const img = torneo.premiosPosicion?.[k]?.imagen || null;
        const st = uploadState["pp_" + k] || {};
        return (
          <div key={k} style={{ border:`1px solid ${D.border}`, borderRadius:12, padding:10, marginBottom:8 }}>
            <div style={{ fontSize:12, fontWeight:800, color:D.gold, marginBottom:6 }}>{ET[k - 1]}</div>
            <div style={{ display:"flex", flexDirection:"column", gap:6 }}>
              <input value={txt[k].nombre} onChange={e => setTxt(t => ({ ...t, [k]: { ...t[k], nombre:e.target.value } }))} placeholder="Nombre del premio" style={inp} />
              <input value={txt[k].valor} onChange={e => setTxt(t => ({ ...t, [k]: { ...t[k], valor:e.target.value } }))} placeholder="Valor o descripción" style={inp} />
              {img && !st.uploading && <img src={getLogoUrl(img)} alt="" style={{ height:60, maxWidth:140, objectFit:"contain", borderRadius:8 }} />}
              {st.uploading && <div style={{ fontSize:11, color:D.textSub }}>Subiendo…</div>}
              {st.error && <div style={{ fontSize:11, color:D.danger }}>{st.error}</div>}
              <input ref={refs[k - 1]} type="file" accept="image/png,image/jpeg,image/svg+xml" style={{ display:"none" }} onChange={e => { const f = e.target.files[0]; if (f) subirImagen(f, "pp_" + k, "", d => set(ref(db, `${base}/${k}/imagen`), d), 400); e.target.value = ""; }} />
              <div style={{ display:"flex", gap:8 }}>
                <button onClick={() => refs[k - 1].current.click()} disabled={st.uploading} style={{ flex:1, padding:8, border:`1px solid ${D.gold}`, borderRadius:8, background:D.goldDim, color:D.gold, fontSize:11, fontWeight:700, cursor:st.uploading ? "default" : "pointer" }}>{img ? "Reemplazar imagen" : "Agregar imagen"}</button>
                {img && !st.uploading && <button onClick={() => remove(ref(db, `${base}/${k}/imagen`))} style={{ padding:"8px 10px", border:`1px solid ${D.danger}44`, borderRadius:8, background:"transparent", color:D.danger, cursor:"pointer" }}><Trash2 size={13}/></button>}
              </div>
            </div>
          </div>
        );
      })}
      <Btn onClick={guardar}>Guardar premios</Btn>
      {msg && <div style={{ textAlign:"center", fontSize:12, color:D.success, fontWeight:700, marginTop:6 }}>✓ {msg}</div>}
    </Card>
  );
}

function TablaPosiciones({ torneo, highlightId, big, onCycleComplete }) {
  const allRowsCompleto = leaderboard(torneo);
  // Pantalla completa (proyección): solo los 6 primeros lugares, una página; fuera de pantalla
  // completa se muestra la lista completa (con scroll), como antes.
  const PAGE_SIZE = 6;
  const totalTeams = allRowsCompleto.length;
  // Pantalla completa: solo se muestran los 6 primeros lugares (una sola página) — ahorra tiempo de ciclo.
  const allRows = big ? allRowsCompleto.slice(0, PAGE_SIZE) : allRowsCompleto;
  const totalPages = big ? Math.max(1, Math.ceil(allRows.length / PAGE_SIZE)) : 1;
  const { page, phase } = usePagedTransition(big, totalPages, PANTALLA_MS, 420, onCycleComplete);
  const startIdx = big ? page*PAGE_SIZE : 0;
  const rows = big ? allRows.slice(startIdx, startIdx+PAGE_SIZE) : allRows;
  const fs = big ? { name:22, sub:14, total:34, small:13, avatar:46, pos:34 } : { name:13, sub:10, total:17, small:9, avatar:30, pos:24 };
  // Leaderboard editorial: la jerarquía surge de tipografía, número y espacio — sin trofeos,
  // medallas ni esquema oro/plata/bronce. Solo el 1er lugar lleva un acento cromático de marca;
  // 2do y 3ro se mantienen neutros, distinguidos únicamente por tamaño y peso tipográfico.
  const RANK = [
    { color:"#C9A227", weight:700, num:big?46:32, label:big?13:11, name:big?24:19, nameW:800, sub:big?12:9.5, score:big?32:22, total:big?22:16, avatar:big?44:32, featured:true },
    { color:"#9AA0A6", weight:300, num:big?32:24, label:big?11:9.5, name:big?19:16, nameW:700, sub:big?11:9, score:big?22:17, total:big?17:13, avatar:big?36:28, featured:false },
    { color:"#B08D57", weight:300, num:big?28:21, label:big?10:9, name:big?17:14.5, nameW:700, sub:big?10.5:8.5, score:big?19:15, total:big?15:12, avatar:big?32:26, featured:false },
  ];
  const LABELS = ["Campeones","Subcampeones","Tercer puesto"];
  // Fondo metálico sutil por posición (oro / plata / bronce) — baja saturación, con un
  // ligero degradado para dar sensación de metal sin llamar la atención del resto de la tabla.
  const TIER_BG = [
    "linear-gradient(135deg, rgba(201,162,39,0.075), rgba(201,162,39,0.02))",
    "linear-gradient(135deg, rgba(154,160,166,0.10), rgba(154,160,166,0.03))",
    "linear-gradient(135deg, rgba(176,141,87,0.09), rgba(176,141,87,0.03))",
  ];
  const TIER_BORDER = ["#C9A227", "#9AA0A6", "#B08D57"];
  const rowRefs = useRef({});
  const prevPositions = useRef({});
  const prevRanks = useRef({});
  const orderKey = rows.map(u=>u.id).join(",");

  // Animación FLIP + franja de cambio de posición (SECCIÓN 6): cuando el orden cambia,
  // cada fila se desliza (FLIP) Y dispara la franja dorado/verde (sube) o gris (baja)
  // — ambas en el mismo paso de este efecto, no una después de la otra.
  useLayoutEffect(() => {
    const newPositions = {};
    const newRanks = {};
    rows.forEach((u, idx) => {
      const el = rowRefs.current[u.id];
      if (el) newPositions[u.id] = el.getBoundingClientRect().top;
      newRanks[u.id] = idx;
    });
    Object.keys(newPositions).forEach(id => {
      const el = rowRefs.current[id];
      const prevTop = prevPositions.current[id];
      const newTop = newPositions[id];
      const prevRank = prevRanks.current[id];
      const newRank = newRanks[id];
      const moved = el && prevTop !== undefined && Math.abs(prevTop-newTop) > 0.5;
      if (moved) {
        const delta = prevTop - newTop;
        el.style.transition = "none";
        el.style.transform = `translateY(${delta}px)`;
        el.getBoundingClientRect();
        const subioDePosicion = prevRank !== undefined && newRank < prevRank;
        el.classList.remove("row-position-change", "row-down");
        void el.offsetWidth; // fuerza reflow para poder re-disparar la animación cada vez
        el.classList.add("row-position-change");
        if (!subioDePosicion) el.classList.add("row-down");
        requestAnimationFrame(() => {
          el.style.transition = "transform 420ms cubic-bezier(0.22,1,0.36,1)";
          el.style.transform = "translateY(0)";
        });
        setTimeout(() => { el.classList.remove("row-position-change", "row-down"); }, 950);
      }
    });
    prevPositions.current = newPositions;
    prevRanks.current = newRanks;
  }, [orderKey]);

  return (
    <Card tv={big} style={big ? { padding:24 } : {}}>
      <SLabel style={big ? { fontSize:16 } : {}}><ListOrdered size={14}/> Clasificación{big && totalTeams>PAGE_SIZE && <span style={{ fontWeight:700, color:"#000", textTransform:"none", letterSpacing:0 }}> : "Compitiendo por los primeros lugares"</span>}</SLabel>
      <div key={page} className={big ? (phase==="leaving"?"h19-page-leave":"h19-page-rise") : undefined}>
      {rows.map((u, localPos) => {
        const pos = startIdx + localPos;
        const top3 = pos < 3;
        const r = top3 ? RANK[pos] : null;
        const isMe = u.id === highlightId;
        const hAct = hoyoActualDe(u, torneo.pares.length);
        const estadoHoyo = hAct === null ? "Finalizado" : `Jugando hoyo ${hAct}`;
        return (
          <div key={u.id} ref={el => rowRefs.current[u.id]=el}
            className="h19-champion-in" style={{
              animationDelay:`${Math.min(localPos*40,400)}ms`,
              display:"flex", alignItems:"center", gap:big?16:11,
              padding: top3 ? (big?"15px 14px":"11px 10px") : (big?"14px 14px":"10px 10px"),
              borderBottom:localPos<rows.length-1?`1px solid ${D.border}`:"none",
              background: top3 ? TIER_BG[pos] : (isMe ? D.goldDim+"40" : "transparent"),
              borderLeft: top3 ? `2px solid ${TIER_BORDER[pos]}` : "2px solid transparent",
              outline: (isMe && top3) ? `2px solid ${D.gold}` : "none", outlineOffset:-2,
              position:"relative",
            }}>
            <div style={{ minWidth:top3?(big?54:38):(big?26:20), textAlign:"center", flexShrink:0 }}>
              <span style={{ fontFamily:FONT_DISPLAY, fontWeight:top3?r.weight:400, fontSize:top3?r.num:(big?18:13), color:top3?r.color:D.textDim, lineHeight:1 }}>
                {top3 ? String(pos+1).padStart(2,"0") : pos+1}
              </span>
            </div>
            <div style={{ flex:1, minWidth:0 }}>
              {top3 && <div style={{ fontSize:r.label, fontWeight:800, letterSpacing:"0.09em", textTransform:"uppercase", color:r.color, marginBottom:1 }}>{LABELS[pos]}{premioPosicion(torneo, pos) && <span style={{ textTransform:"none", letterSpacing:0, fontWeight:700, color:D.text }}> · 🎁 {[premioPosicion(torneo, pos).nombre, premioPosicion(torneo, pos).valor].filter(Boolean).join(" — ")}</span>}</div>}
              {big ? (
                // En pantalla completa: nombre + info en la misma línea (en vez de una debajo de otra)
                // para que cada fila ocupe menos alto y el texto pueda verse más grande.
                <div style={{ display:"flex", alignItems:"baseline", gap:14, minWidth:0 }}>
                  <div style={{ fontFamily:FONT_DISPLAY, fontSize:top3?r.name:20, fontWeight:top3?r.nameW:700, color:D.text, whiteSpace:"nowrap", flexShrink:0 }}>
                    {u.nombre}
                  </div>
                  <div style={{ fontSize:top3?15:13, fontWeight:500, color:"#44503F", whiteSpace:"nowrap", overflow:"hidden", textOverflow:"ellipsis", minWidth:0 }}>
                    {u.jugadores && u.jugadores.length>1 && <span>{u.jugadores.map(j=>j.name).join(", ")}</span>}
                    {u.hoyoSalida!=null && <><span style={{ color:D.textDim, margin:"0 5px" }}>•</span>Salió hoyo {u.hoyoSalida+1}</>}
                    <span style={{ color:D.textDim, margin:"0 5px" }}>•</span>{torneo.pares.length - u.jugados} hoyos por jugar
                    <span style={{ color:D.textDim, margin:"0 5px" }}>•</span>
                    <span style={{ fontWeight:800, color: hAct===null ? D.success : D.gold }}>{estadoHoyo}</span>
                  </div>
                </div>
              ) : (
                <>
                  <div style={{ fontFamily:FONT_DISPLAY, fontSize:top3?r.name:fs.name, fontWeight:top3?r.nameW:700, color:D.text, whiteSpace:"nowrap", overflow:"hidden", textOverflow:"ellipsis" }}>
                    {u.nombre}
                  </div>
                  <div style={{ fontSize:top3?12.5:11, fontWeight:500, color:"#44503F", marginTop:2, lineHeight:1.5 }}>
                    {u.jugadores && u.jugadores.length>1 && <span>{u.jugadores.map(j=>j.name).join(", ")}</span>}
                    {u.hoyoSalida!=null && <><span style={{ color:D.textDim, margin:"0 5px" }}>•</span>Salió hoyo {u.hoyoSalida+1}</>}
                    <span style={{ color:D.textDim, margin:"0 5px" }}>•</span>{torneo.pares.length - u.jugados} hoyos por jugar
                    <span style={{ color:D.textDim, margin:"0 5px" }}>•</span>
                    <span style={{ fontWeight:800, color: hAct===null ? D.success : D.gold }}>{estadoHoyo}</span>
                  </div>
                </>
              )}
            </div>
            {top3 && premioPosicion(torneo, pos)?.imagen && <img src={getLogoUrl(premioPosicion(torneo, pos).imagen)} alt="" style={{ height:big?56:38, maxWidth:big?96:64, objectFit:"contain", borderRadius:6, flexShrink:0 }} />}
            <div style={{ textAlign:"right", flexShrink:0 }}>
              <div style={{ fontSize:top3?r.score:fs.sub+6, fontWeight:900, lineHeight:1, color:colorVsPar(u.vsParHc) }}>{fmtVsPar(u.vsParHc)}</div>
              <div style={{ fontSize:top3?(big?10:8):fs.sub, color:D.textDim, whiteSpace:"nowrap", marginTop:top3?3:0 }}>{ventajasActivas(torneo) ? `${u.brutoReal} · Ventaja ${fmtVentaja(u.ventaja)}` : `${u.brutoReal} − ${u.hcAplicado}`}</div>
              <div style={{ fontFamily:FONT_DISPLAY, fontSize:top3?r.total:fs.total, fontWeight:700, color:D.text, marginTop:2 }}><CountUp value={u.neto} /></div>
              <div style={{ fontSize:top3?(big?9:7.5):fs.small, color:D.textSub, textTransform:top3?"uppercase":"none", letterSpacing:top3?"0.06em":0, fontWeight:top3?600:400 }}>Total</div>
            </div>
          </div>
        );
      })}
      </div>
      {rows.length===0 && <div style={{ textAlign:"center", color:D.textSub, padding:16, fontSize:13 }}>Aún no hay unidades</div>}
      {big && totalPages>1 && (
        <div style={{ display:"flex", justifyContent:"center", gap:8, marginTop:14 }}>
          {Array.from({length:totalPages}).map((_,i) => (
            <div key={i} style={{ width:i===page?18:7, height:7, borderRadius:4, background:i===page?D.gold:D.border, transition:"all 300ms ease" }} />
          ))}
        </div>
      )}
    </Card>
  );
}

// ─── APUESTAS ENTRE JUGADORES DE UNA SALIDA ─────────────────────
// Apuestas externas al torneo (no afectan scores, HC ni premios). Se juegan entre jugadores de la MISMA
// salida, con el score individual de cada jugador. Se guardan en torneos/<id>/apuestas/<grupoId>.
//  · Score: gana el menor neto (golpes − ventajas). Los demás pagan el monto al ganador.
//  · Marcas (acumulativas, SIN ventajas): Hole in one 10, Eagle 6, Birdie 2 salen del score; Hole out 1,
//    Sandy par 2, O'Yes 1 y Regulation 1 se anotan a mano. Se liquida por parejas: $ por punto de diferencia.
//  · Tarjetas (sustituibles): la tiene el último que la cometió; al final paga a cada jugador el monto.
//    Aquaman = 2+ aguas en el mismo hoyo. MP del Hoyo = tarjeta sustituible por un doble par o peor (la tiene el último que lo hizo).
//    MP General = el peor neto (con ventajas) paga a los demás; si empatan en último, los empatados pagan a los demás.
const MARCAS_MANUAL = [
  { k:"holeout", n:"Hole out", pts:1, e:"🕳️" },
  { k:"sandy", n:"Sandy par", pts:2, e:"⛱️" },
  { k:"oyes", n:"O'Yes", pts:1, e:"⛳", soloPar3:true },
  { k:"regulation", n:"Regulation", pts:1, e:"✅", soloPar45:true },
];
const TARJETAS_MANUAL = [
  { k:"ob", n:"Out of Bound", e:"🚫" },
  { k:"water", n:"Water", e:"💧", cuenta:true },
  { k:"sand", n:"Sand", e:"🏖️" },
  { k:"arbol", n:"Árbol", e:"🌳" },
  { k:"culebra", n:"Culebra (3 putts)", e:"🐍" },
  { k:"anaconda", n:"Anaconda (4+ putts)", e:"🐊" },
];
const TARJETAS_NOMBRES = { ob:"Out of Bound", water:"Water", sand:"Sand", aquaman:"Aquaman", arbol:"Árbol", culebra:"Culebra", anaconda:"Anaconda", mphoyo:"MP del Hoyo" };

function scoreBrutoJ(torneo, u, j, h) {
  if (esBestBall(torneo)) { const v = u.scoresJugadores?.[j.id]?.[h]; return v === undefined ? null : v; }
  if ((u.jugadores || []).length === 1) { const v = u.scores?.[h]; return v === undefined ? null : v; }
  return null; // en equipos normales no hay score individual
}
// Jugadores de una salida que pueden apostar (con score individual)
function jugadoresApuesta(torneo, grupoId) {
  const out = [];
  Object.values(torneo.unidades || {}).filter(u => u.grupoId === grupoId).sort((a, b) => (a.ordenGrupo ?? 0) - (b.ordenGrupo ?? 0)).forEach(u => {
    if (esBestBall(torneo) || (u.jugadores || []).length === 1) (u.jugadores || []).forEach(j => out.push({ u, j }));
  });
  return out;
}
function calcApuestas(torneo, grupoId, limOrden) {
  const ap = torneo?.apuestas?.[grupoId];
  if (!ap || !ap.participantes) return null;
  const pares = torneo.pares, N = pares.length;
  const part = ap.participantes;
  const montos = { score: ap.montos?.score ?? 50, marca: ap.montos?.marca ?? 10, tarjeta: ap.montos?.tarjeta ?? 10 };
  const todos = jugadoresApuesta(torneo, grupoId);
  const P = todos.filter(x => part[x.j.id]);
  const start = Object.values(torneo.unidades || {}).find(u => u.grupoId === grupoId)?.hoyoSalida ?? 0;
  const orden = (h) => (h - start + N) % N;
  const ev = ap.ev || {};
  const eventos = Object.entries(ev).map(([k, v]) => {
    const parts = k.split("_"); const tipo = parts.pop(); const h = parseInt(parts.pop(), 10); const jid = parts.join("_");
    return { jid, h, tipo, n: (v && v.n) || 0, ts: (v && v.ts) || 0 };
  }).filter(e => e.n > 0);
  // O'Yes y Regulation: solo UN jugador por hoyo se lo lleva (el que quedó más cerca). Si hubiera varios, cuenta el último anotado.
  const EXCL = ["oyes", "regulation"];
  EXCL.forEach(tp => {
    const porHoyo = {};
    eventos.filter(e => e.tipo === tp).forEach(e => { if (!porHoyo[e.h] || e.ts >= porHoyo[e.h].ts) porHoyo[e.h] = e; });
    for (let i = eventos.length - 1; i >= 0; i--) { if (eventos[i].tipo === tp && porHoyo[eventos[i].h] !== eventos[i]) eventos.splice(i, 1); }
  });
  const lim = limOrden === undefined || limOrden === null ? N - 1 : limOrden; // para saber quién trae cada tarjeta hasta cierto hoyo
  const info = {};
  P.forEach(({ u, j }) => {
    const pj = part[j.id];
    let bruto = 0, jugados = 0, parJ = 0, pts = 0, vsParNeto = 0;
    const auto = { hio:0, eagle:0, birdie:0 };
    const g = esBestBall(torneo) ? golpesBB(torneo, j.hc) : null;
    pares.forEach((par, h) => {
      const v = scoreBrutoJ(torneo, u, j, h);
      if (v === null) return;
      bruto += v; jugados++; parJ += par;
      if (g) vsParNeto += v - par - g[h];
      if (pj.marcas) { // las marcas usan el score real: NO cuentan las ventajas
        if (v === 1) { auto.hio++; pts += 10; } else if (v <= par - 2) { auto.eagle++; pts += 6; } else if (v === par - 1) { auto.birdie++; pts += 2; }
      }
    });
    const manual = {};
    if (pj.marcas) MARCAS_MANUAL.forEach(m => { const c = eventos.filter(e => e.jid === String(j.id) && e.tipo === m.k).length; manual[m.k] = c; pts += c * m.pts; });
    let neto;
    if (g) { neto = bruto - pares.reduce((a, _, h) => a + (scoreBrutoJ(torneo, u, j, h) === null ? 0 : g[h]), 0); }
    else { const t = calcTotales(u, pares, ventajasActivas(torneo)); neto = t.neto; vsParNeto = t.vsParHc; }
    info[j.id] = { j, u, bruto, neto, vsParNeto, jugados, pts, auto, manual };
  });
  const idsScore = P.filter(x => part[x.j.id].score && info[x.j.id].jugados > 0).map(x => x.j.id);
  const idsMarcas = P.filter(x => part[x.j.id].marcas).map(x => x.j.id);
  const idsTarj = P.filter(x => part[x.j.id].tarjetas).map(x => x.j.id);
  const bal = {}; P.forEach(x => { bal[x.j.id] = { score:0, marcas:0, tarjetas:0 }; });
  // Score
  let ganadoresScore = [];
  if (idsScore.length >= 2) {
    const min = Math.min(...idsScore.map(id => info[id].vsParNeto));
    ganadoresScore = idsScore.filter(id => info[id].vsParNeto === min);
    const bote = idsScore.length * montos.score;
    idsScore.forEach(id => { bal[id].score = (ganadoresScore.includes(id) ? bote / ganadoresScore.length : 0) - montos.score; });
  }
  // Marcas: $ por punto, por parejas
  if (idsMarcas.length >= 2) {
    const total = idsMarcas.reduce((a, id) => a + info[id].pts, 0);
    idsMarcas.forEach(id => { bal[id].marcas = montos.marca * (idsMarcas.length * info[id].pts - total); });
  }
  // Tarjetas sustituibles
  const candidatos = [];
  eventos.forEach(e => {
    if (orden(e.h) > lim) return;
    if (!idsTarj.includes(Number(e.jid)) && !idsTarj.includes(e.jid)) return;
    if (e.tipo === "water" && e.n >= 2) candidatos.push({ ...e, tipo:"aquaman" });
    candidatos.push(e);
  });
  const cards = {}, cardsH = {};
  Object.keys(TARJETAS_NOMBRES).forEach(t => {
    if (t === "mphoyo") return;
    const lista = candidatos.filter(e => e.tipo === t).sort((a, b) => orden(a.h) - orden(b.h) || a.ts - b.ts);
    cards[t] = lista.length ? lista[lista.length - 1].jid : null;
    cardsH[t] = lista.length ? lista[lista.length - 1].h : null;
  });
  // MP del Hoyo (tarjeta sustituible): doble par o peor. La tiene el último que lo hizo; en un mismo hoyo, quien hizo más
  // golpes; si empatan, el último en tirar (se elige a mano; si no, el último de la lista de la salida).
  const mpDes = ap.mpDesempate || {};
  const mpEmpates = {};
  cards.mphoyo = null; cardsH.mphoyo = null;
  for (let k = 0; k <= lim && k < N; k++) {
    const h = (start + k) % N;
    const q = idsTarj.map(id => ({ id, v: scoreBrutoJ(torneo, info[id].u, info[id].j, h) })).filter(x => x.v !== null && x.v >= pares[h] + 2);
    if (!q.length) continue;
    const max = Math.max(...q.map(x => x.v));
    const top = q.filter(x => x.v === max).map(x => x.id);
    let elegido = top[top.length - 1];
    if (top.length > 1) {
      mpEmpates[h] = top;
      const pick = mpDes[h];
      if (pick !== undefined && pick !== null) { const m = top.find(id => String(id) === String(pick)); if (m !== undefined) elegido = m; }
    }
    cards.mphoyo = elegido; cardsH.mphoyo = h;
  }
  const pagaTodos = (payerId) => {
    if (idsTarj.length < 2) return;
    bal[payerId].tarjetas -= montos.tarjeta * (idsTarj.length - 1);
    idsTarj.forEach(id => { if (String(id) !== String(payerId)) bal[id].tarjetas += montos.tarjeta; });
  };
  Object.values(cards).forEach(jid => { if (jid !== null && jid !== undefined) { const id = P.find(x => String(x.j.id) === String(jid))?.j.id; if (id !== undefined) pagaTodos(id); } });
  // MP General: el peor neto (con ventajas) paga a los demás. Si empatan en último lugar, los empatados pagan a los demás.
  let mpGeneral = [];
  if (idsTarj.length >= 2 && idsTarj.every(id => info[id].jugados > 0)) {
    const max = Math.max(...idsTarj.map(id => info[id].vsParNeto));
    const peores = idsTarj.filter(id => info[id].vsParNeto === max);
    if (peores.length < idsTarj.length) {
      mpGeneral = peores;
      const receptores = idsTarj.filter(id => !peores.includes(id));
      peores.forEach(pid => { bal[pid].tarjetas -= montos.tarjeta * receptores.length; receptores.forEach(id => { bal[id].tarjetas += montos.tarjeta; }); });
    }
  }
  P.forEach(x => { const b = bal[x.j.id]; b.total = b.score + b.marcas + b.tarjetas; });
  // Quién paga a quién (pocos pagos)
  const deudores = P.map(x => ({ id:x.j.id, m:-bal[x.j.id].total })).filter(x => x.m > 0.001).sort((a, b) => b.m - a.m);
  const acreedores = P.map(x => ({ id:x.j.id, m:bal[x.j.id].total })).filter(x => x.m > 0.001).sort((a, b) => b.m - a.m);
  const pagos = [];
  let di = 0, ai = 0;
  while (di < deudores.length && ai < acreedores.length) {
    const m = Math.min(deudores[di].m, acreedores[ai].m);
    pagos.push({ de: deudores[di].id, a: acreedores[ai].id, monto: Math.round(m * 100) / 100 });
    deudores[di].m -= m; acreedores[ai].m -= m;
    if (deudores[di].m < 0.001) di++;
    if (acreedores[ai].m < 0.001) ai++;
  }
  return { P, info, part, montos, cards, cardsH, mpEmpates, mpGeneral, ganadoresScore, bal, pagos };
}
const fmtMonto = (n) => (n < 0 ? "−" : n > 0 ? "+" : "") + "$" + Math.abs(Math.round(n * 100) / 100);

// Marcador, tarjetas y liquidación de la apuesta de una salida (solo lectura)
function ResumenApuestas({ torneo, grupoId }) {
  const r = calcApuestas(torneo, grupoId);
  if (!r) return <div style={{ fontSize:12, color:D.textSub }}>Aún no se han configurado las apuestas de esta salida.</div>;
  const nom = (id) => r.info[id]?.j.name || String(id);
  const cab = { fontSize:11, fontWeight:800, letterSpacing:0.6, textTransform:"uppercase", color:D.gold, margin:"10px 0 4px" };
  const hayTarj = r.P.some(x => r.part[x.j.id].tarjetas);
  return (
    <div>
      <div style={cab}>Marcador</div>
      <div style={{ overflowX:"auto" }}>
        <table style={{ width:"100%", borderCollapse:"collapse", fontSize:12 }}>
          <thead><tr style={{ color:D.textSub, fontSize:10 }}><th style={{ textAlign:"left", padding:"2px 4px" }}>Jugador</th><th>Neto vs par</th><th>Puntos</th><th>Saldo</th></tr></thead>
          <tbody>
            {r.P.slice().sort((a, b) => r.bal[b.j.id].total - r.bal[a.j.id].total).map(x => {
              const i = r.info[x.j.id], b = r.bal[x.j.id];
              const tarj = Object.entries(r.cards).filter(([, jid]) => String(jid) === String(x.j.id)).map(([t]) => TARJETAS_NOMBRES[t]);
              if (r.mpGeneral.some(id => String(id) === String(x.j.id))) tarj.push("MP General");
              return (
                <tr key={x.j.id} style={{ borderTop:`1px solid ${D.border}` }}>
                  <td style={{ padding:"6px 4px", fontWeight:700 }}>{x.j.name}
                    {tarj.length > 0 && <div style={{ fontSize:10, color:D.danger, fontWeight:600 }}>🃏 {tarj.join(", ")}</div>}
                  </td>
                  <td style={{ textAlign:"center" }}>{i.jugados ? fmtVsPar(i.vsParNeto) : "·"}<div style={{ fontSize:9, color:D.textSub }}>{i.jugados ? `neto ${i.neto}` : ""}</div></td>
                  <td style={{ textAlign:"center", fontWeight:800, color:D.gold }}>{r.part[x.j.id].marcas ? i.pts : "—"}
                    {r.part[x.j.id].marcas && (i.auto.hio + i.auto.eagle + i.auto.birdie + Object.values(i.manual).reduce((a, c) => a + c, 0) > 0) && <div style={{ fontSize:9, color:D.textSub, fontWeight:400 }}>{[i.auto.hio && `HIO×${i.auto.hio}`, i.auto.eagle && `Eagle×${i.auto.eagle}`, i.auto.birdie && `Birdie×${i.auto.birdie}`, ...MARCAS_MANUAL.filter(m => i.manual[m.k]).map(m => `${m.n}×${i.manual[m.k]}`)].filter(Boolean).join(" ")}</div>}
                  </td>
                  <td style={{ textAlign:"right", fontWeight:900, color:b.total > 0 ? D.success : b.total < 0 ? D.danger : D.textSub }}>{fmtMonto(b.total)}
                    <div style={{ fontSize:9, color:D.textSub, fontWeight:400 }}>S {fmtMonto(b.score)} · M {fmtMonto(b.marcas)} · T {fmtMonto(b.tarjetas)}</div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {hayTarj && (
        <>
          <div style={cab}>Tarjetas ahora</div>
          <div style={{ display:"flex", flexWrap:"wrap", gap:6 }}>
            {Object.keys(TARJETAS_NOMBRES).map(t => (
              <span key={t} style={{ padding:"4px 8px", borderRadius:12, fontSize:11, border:`1px solid ${r.cards[t] ? D.danger : D.border}`, color:r.cards[t] ? D.danger : D.textSub }}>{TARJETAS_NOMBRES[t]}: <b>{r.cards[t] ? nom(r.cards[t]) : "—"}</b></span>
            ))}
            <span style={{ padding:"4px 8px", borderRadius:12, fontSize:11, border:`1px solid ${r.mpGeneral.length ? D.danger : D.border}`, color:r.mpGeneral.length ? D.danger : D.textSub }}>MP General: <b>{r.mpGeneral.length ? r.mpGeneral.map(nom).join(" y ") : "—"}</b></span>
          </div>
        </>
      )}
      <div style={cab}>Liquidación al momento</div>
      {r.pagos.length === 0 ? <div style={{ fontSize:12, color:D.textSub }}>Sin pagos pendientes.</div> : r.pagos.map((p, i) => (
        <div key={i} style={{ fontSize:13, padding:"4px 0" }}><b>{nom(p.de)}</b> le paga <b style={{ color:D.gold }}>${p.monto}</b> a <b>{nom(p.a)}</b></div>
      ))}
      <div style={{ fontSize:10, color:D.textDim, marginTop:6 }}>Score ${r.montos.score} por jugador · Marca ${r.montos.marca} por punto · Tarjeta ${r.montos.tarjeta}. Las marcas no cuentan ventajas; el Score y el MP General sí. MP del Hoyo: doble par o peor, la tiene el último que lo hizo.</div>
    </div>
  );
}

// Pestaña "Apuestas" de quien anota a toda la salida: configurar, capturar marcas/tarjetas del hoyo y ver la liquidación
function ApuestasPanel({ torneo, torneoId, grupoId, hole, par, posInOrder, setPosInOrder, nHoyos }) {
  const [config, setConfig] = useState(false);
  const base = `torneos/${torneoId}/apuestas/${grupoId}`;
  const ap = torneo.apuestas?.[grupoId];
  const candidatos = jugadoresApuesta(torneo, grupoId);
  const part = ap?.participantes || {};
  const montos = { score: ap?.montos?.score ?? 50, marca: ap?.montos?.marca ?? 10, tarjeta: ap?.montos?.tarjeta ?? 10 };
  const chip = (on, color) => ({ padding:"7px 10px", borderRadius:16, border:`1px solid ${on ? color : D.border}`, background:on ? color + "22" : "transparent", color:on ? color : D.textSub, fontSize:12, fontWeight:700, cursor:"pointer" });
  const setPart = (jid, k) => { const cur = part[jid] || { score:false, marcas:false, tarjetas:false }; const nuevo = { ...cur, [k]: !cur[k] }; set(ref(db, `${base}/participantes/${jid}`), (nuevo.score || nuevo.marcas || nuevo.tarjetas) ? nuevo : null); };
  const todos = () => candidatos.forEach(({ j }) => set(ref(db, `${base}/participantes/${j.id}`), { score:true, marcas:true, tarjetas:true }));
  const setMonto = (k, d, paso) => set(ref(db, `${base}/montos/${k}`), Math.max(0, montos[k] + d * paso));
  const evN = (jid, tipo) => ap?.ev?.[`${jid}_${hole}_${tipo}`]?.n || 0;
  const setEv = (jid, tipo, n) => set(ref(db, `${base}/ev/${jid}_${hole}_${tipo}`), n > 0 ? { n, ts: Date.now() } : null);
  // Solo un jugador por hoyo se lleva O'Yes / Regulation / cada tarjeta: el último que lo anota. Al anotarlo a uno se le quita a los demás en ese hoyo
  // (la excepción es Water con 2+ en el hoyo, que es Aquaman y no se pierde).
  const quitarOtros = (jid, tipo) => candidatos.forEach(({ j }) => { if (String(j.id) !== String(jid) && evN(j.id, tipo) > 0 && !(tipo === "water" && evN(j.id, tipo) >= 2)) setEv(j.id, tipo, 0); });
  const toggleEv = (jid, tipo) => {
    if (evN(jid, tipo) > 0) { setEv(jid, tipo, 0); return; }
    quitarOtros(jid, tipo);
    if (tipo === "anaconda") setEv(jid, "culebra", 0);
    if (tipo === "culebra") setEv(jid, "anaconda", 0);
    setEv(jid, tipo, 1);
  };
  const sumaWater = (jid) => { const n = evN(jid, "water"); if (n === 0) quitarOtros(jid, "water"); setEv(jid, "water", n + 1); };
  const configurado = ap && ap.participantes && Object.keys(ap.participantes).length > 0;
  const sinIndividual = Object.values(torneo.unidades || {}).filter(u => u.grupoId === grupoId && !esBestBall(torneo) && (u.jugadores || []).length > 1).length;
  const stepper = (label, k, paso) => (
    <div style={{ display:"flex", alignItems:"center", gap:8, padding:"5px 0" }}>
      <div style={{ flex:1, fontSize:13, fontWeight:600 }}>{label}</div>
      <button onClick={() => setMonto(k, -1, paso)} style={{ width:32, height:32, borderRadius:"50%", border:`1px solid ${D.border}`, background:D.surface, color:D.text, fontSize:18, cursor:"pointer" }}>−</button>
      <div style={{ width:56, textAlign:"center", fontSize:16, fontWeight:900, color:D.gold }}>${montos[k]}</div>
      <button onClick={() => setMonto(k, 1, paso)} style={{ width:32, height:32, borderRadius:"50%", border:`1px solid ${D.gold}`, background:D.goldDim, color:D.gold, fontSize:18, cursor:"pointer" }}>+</button>
    </div>
  );
  const configUI = (
    <Card>
      <SLabel>Apuestas de esta salida</SLabel>
      <div style={{ fontSize:11, color:D.textSub, marginBottom:8 }}>Marca en cuáles apuestas entra cada jugador. Son apuestas aparte del torneo. Se ven en la pantalla "Apuestas en vivo" de todos los grupos (la ve quien tenga el enlace del torneo en vivo).</div>
      {sinIndividual > 0 && <div style={{ fontSize:11, color:D.danger, marginBottom:8 }}>Las parejas o equipos normales no tienen score individual, por eso no pueden entrar a estas apuestas.</div>}
      {candidatos.length === 0 && <div style={{ fontSize:12, color:D.textSub }}>No hay jugadores con score individual en esta salida.</div>}
      {candidatos.map(({ j }) => {
        const pj = part[j.id] || {};
        return (
          <div key={j.id} style={{ display:"flex", alignItems:"center", gap:6, padding:"6px 0", borderTop:`1px solid ${D.border}`, flexWrap:"wrap" }}>
            <div style={{ flex:1, minWidth:110, fontSize:13, fontWeight:700 }}>{j.name}</div>
            <button onClick={() => setPart(j.id, "score")} style={chip(!!pj.score, D.gold)}>Score</button>
            <button onClick={() => setPart(j.id, "marcas")} style={chip(!!pj.marcas, D.success)}>Marcas</button>
            <button onClick={() => setPart(j.id, "tarjetas")} style={chip(!!pj.tarjetas, D.danger)}>Tarjetas</button>
          </div>
        );
      })}
      {candidatos.length > 0 && <button onClick={todos} style={{ marginTop:8, padding:"7px 12px", border:`1px solid ${D.border}`, borderRadius:10, background:"transparent", color:D.textSub, fontSize:12, cursor:"pointer" }}>Todos en todas</button>}
      <div style={{ marginTop:10, borderTop:`1px solid ${D.border}`, paddingTop:6 }}>
        {stepper("Score (por jugador)", "score", 10)}
        {stepper("Marcas (por punto)", "marca", 5)}
        {stepper("Tarjetas (cada una)", "tarjeta", 5)}
      </div>
    </Card>
  );
  if (!configurado || config) {
    return (
      <>
        {configUI}
        {configurado && <button onClick={() => setConfig(false)} style={{ width:"100%", padding:12, border:"none", borderRadius:12, background:D.gold, color:"#fff", fontWeight:800, fontSize:14, cursor:"pointer" }}>Listo</button>}
      </>
    );
  }
  const r = calcApuestas(torneo, grupoId);
  const rHoy = calcApuestas(torneo, grupoId, posInOrder);                       // quién trae cada tarjeta en este hoyo
  const rIni = posInOrder > 0 ? calcApuestas(torneo, grupoId, posInOrder - 1) : null; // y al iniciarlo
  const traeTarj = (rr) => rr ? Object.keys(TARJETAS_NOMBRES).filter(t => rr.cards[t] !== null && rr.cards[t] !== undefined).map(t => ({ t, jid: rr.cards[t] })) : [];
  const alIniciar = traeTarj(rIni);
  const hayTarjetas = candidatos.some(({ j }) => part[j.id]?.tarjetas);
  const empateHoyo = r.mpEmpates[hole];
  const conMarcas = candidatos.filter(({ j }) => part[j.id]?.marcas);
  const conTarj = candidatos.filter(({ j }) => part[j.id]?.tarjetas);
  const capturan = candidatos.filter(({ j }) => part[j.id]?.marcas || part[j.id]?.tarjetas);
  return (
    <>
      <Card>
        <div style={{ display:"flex", alignItems:"center", justifyContent:"center", gap:10, marginBottom:6 }}>
          <button onClick={() => setPosInOrder(Math.max(0, posInOrder - 1))} disabled={posInOrder === 0} style={{ width:36, height:36, borderRadius:"50%", border:`1px solid ${D.border}`, background:"transparent", color:D.text, cursor:"pointer", opacity:posInOrder === 0 ? 0.3 : 1 }}><ChevronLeft size={18}/></button>
          <div style={{ textAlign:"center", minWidth:110 }}>
            <div style={{ fontSize:18, fontWeight:900 }}>Hoyo {hole + 1}</div>
            <div style={{ fontSize:12, color:D.gold, fontWeight:700 }}>PAR {par}</div>
          </div>
          <button onClick={() => setPosInOrder(Math.min(nHoyos - 1, posInOrder + 1))} disabled={posInOrder === nHoyos - 1} style={{ width:36, height:36, borderRadius:"50%", border:`1px solid ${D.border}`, background:"transparent", color:D.text, cursor:"pointer", opacity:posInOrder === nHoyos - 1 ? 0.3 : 1 }}><ChevronRight size={18}/></button>
        </div>
        <div style={{ fontSize:10, color:D.textSub, textAlign:"center", marginBottom:6 }}>Hole in one, Eagle, Birdie y MP del hoyo (doble par o peor) salen solos del score. Aquí anota lo demás de este hoyo. Solo un jugador por hoyo se lleva el O'Yes, el Regulation o cada tarjeta (el último que lo anotes); la tarjeta se queda con él en los hoyos siguientes hasta que otro la cometa.</div>
        {hayTarjetas && (
          <div style={{ margin:"4px 0 8px", padding:"8px 10px", borderRadius:10, background:D.redBg, border:`1px solid ${D.danger}33` }}>
            <div style={{ fontSize:10, fontWeight:800, letterSpacing:0.6, textTransform:"uppercase", color:D.danger, marginBottom:4 }}>Tarjetas que trae cada jugador al iniciar este hoyo</div>
            {alIniciar.length === 0 ? <div style={{ fontSize:12, color:D.textSub }}>{posInOrder === 0 ? "Es el primer hoyo: nadie trae tarjetas." : "Nadie trae tarjetas."}</div> : (
              <div style={{ display:"flex", flexWrap:"wrap", gap:6 }}>
                {alIniciar.map(({ t, jid }) => <span key={t} style={{ padding:"3px 8px", borderRadius:12, fontSize:11, border:`1px solid ${D.danger}`, color:D.danger }}>{TARJETAS_NOMBRES[t]}: <b>{r.info[jid]?.j.name || jid}</b></span>)}
              </div>
            )}
          </div>
        )}
        {capturan.map(({ u, j }) => {
          const pj = part[j.id] || {};
          const v = scoreBrutoJ(torneo, u, j, hole);
          const autoTxt = v === null ? null : v === 1 ? "🎯 Hole in one (10)" : v <= par - 2 ? "🦅 Eagle (6)" : v === par - 1 ? "🐦 Birdie (2)" : null;
          return (
            <div key={j.id} style={{ borderTop:`1px solid ${D.border}`, padding:"8px 0" }}>
              <div style={{ display:"flex", alignItems:"baseline", justifyContent:"space-between", gap:8 }}>
                <div style={{ fontSize:14, fontWeight:800 }}>{j.name}</div>
                <div style={{ fontSize:11, color:D.textSub }}>score {v ?? "·"}{pj.marcas && autoTxt ? <b style={{ color:D.success, marginLeft:6 }}>{autoTxt}</b> : null}{pj.tarjetas && v !== null && v >= par + 2 ? <b style={{ color:D.danger, marginLeft:6 }}>💀 MP del hoyo</b> : null}</div>
              </div>
              {pj.marcas && (
                <div style={{ display:"flex", flexWrap:"wrap", gap:6, marginTop:6 }}>
                  {MARCAS_MANUAL.filter(m => !(m.soloPar3 && par !== 3) && !(m.soloPar45 && par < 4)).map(m => (
                    <button key={m.k} onClick={() => toggleEv(j.id, m.k)} style={chip(evN(j.id, m.k) > 0, D.success)}>{m.e} {m.n} +{m.pts}</button>
                  ))}
                </div>
              )}
              {pj.tarjetas && (
                <div style={{ display:"flex", flexWrap:"wrap", gap:6, marginTop:6 }}>
                  {TARJETAS_MANUAL.map(t => {
                    const trae = String(rHoy.cards[t.k]) === String(j.id);               // la trae este jugador (en este hoyo o desde antes)
                    const desde = trae && rHoy.cardsH[t.k] !== hole ? ` · desde H${rHoy.cardsH[t.k] + 1}` : "";
                    return t.cuenta ? (
                      <span key={t.k} style={{ display:"inline-flex", gap:2 }}>
                        <button onClick={() => sumaWater(j.id)} style={chip(trae, D.danger)}>{t.e} {t.n}{evN(j.id, t.k) > 0 ? ` ×${evN(j.id, t.k)}` : ""}{desde}</button>
                        {evN(j.id, t.k) > 0 && <button onClick={() => setEv(j.id, t.k, evN(j.id, t.k) - 1)} style={{ ...chip(false, D.danger), padding:"7px 9px" }}>−</button>}
                      </span>
                    ) : (
                      <button key={t.k} onClick={() => toggleEv(j.id, t.k)} style={chip(trae, D.danger)}>{t.e} {t.n}{desde}</button>
                    );
                  })}
                  {String(rHoy.cards.aquaman) === String(j.id) && <span style={{ ...chip(true, D.danger), cursor:"default" }}>🌊 Aquaman{rHoy.cardsH.aquaman !== hole ? ` · desde H${rHoy.cardsH.aquaman + 1}` : ""}</span>}
                </div>
              )}
            </div>
          );
        })}
        {empateHoyo && (
          <div style={{ marginTop:8, padding:10, borderRadius:10, background:D.redBg, border:`1px solid ${D.danger}55` }}>
            <div style={{ fontSize:12, fontWeight:700, color:D.danger, marginBottom:6 }}>Empate de MP del hoyo: ¿quién tiró al último?</div>
            <div style={{ display:"flex", flexWrap:"wrap", gap:6 }}>
              {empateHoyo.map(id => {
                const sel = String(ap?.mpDesempate?.[hole] ?? empateHoyo[empateHoyo.length - 1]) === String(id);
                return <button key={id} onClick={() => set(ref(db, `${base}/mpDesempate/${hole}`), id)} style={chip(sel, D.danger)}>{r.info[id]?.j.name}</button>;
              })}
            </div>
          </div>
        )}
      </Card>
      <Card>
        <SLabel>Marcador y liquidación</SLabel>
        <ResumenApuestas torneo={torneo} grupoId={grupoId} />
        <button onClick={() => setConfig(true)} style={{ marginTop:10, padding:"8px 12px", border:`1px solid ${D.border}`, borderRadius:10, background:"transparent", color:D.textSub, fontSize:12, cursor:"pointer" }}>Cambiar jugadores o montos</button>
      </Card>
    </>
  );
}

// Pantalla de solo lectura: marcador y liquidación de las apuestas de TODAS las salidas, en vivo
function ApuestasEnVivo({ torneo, big }) {
  const gids = Object.keys(torneo?.apuestas || {}).filter(g => torneo.apuestas[g]?.participantes && Object.keys(torneo.apuestas[g].participantes).length > 0);
  const orden = (g) => { const u = Object.values(torneo.unidades || {}).find(x => x.grupoId === g); return [u?.horaSalida || "99:99", u?.hoyoSalida ?? 99]; };
  gids.sort((a, b) => { const x = orden(a), y = orden(b); return x[0] < y[0] ? -1 : x[0] > y[0] ? 1 : x[1] - y[1]; });
  if (!torneo?.apuestasHabilitadas) return <Card><div style={{ textAlign:"center", color:D.textSub, padding:16, fontSize:13 }}>Las apuestas no están activadas en este torneo.</div></Card>;
  if (gids.length === 0) return <Card><div style={{ textAlign:"center", color:D.textSub, padding:16, fontSize:13 }}>Ninguna salida ha configurado apuestas todavía.</div></Card>;
  return (
    <div style={{ display:"grid", gridTemplateColumns: big ? "repeat(2, minmax(0, 1fr))" : "1fr", gap:12 }}>
      {gids.map(g => {
        const us = Object.values(torneo.unidades || {}).filter(u => u.grupoId === g);
        const titulo = us.length ? `Hoyo ${(us[0].hoyoSalida ?? 0) + 1}${us[0].horaSalida ? ` · ${us[0].horaSalida}` : ""}` : "Salida";
        return (
          <Card key={g}>
            <SLabel>{titulo}</SLabel>
            <ResumenApuestas torneo={torneo} grupoId={g} />
          </Card>
        );
      })}
    </div>
  );
}

// Botón para ver las apuestas de los demás grupos desde la pestaña Apuestas del que anota
function TodasApuestasToggle({ torneo }) {
  const [ver, setVer] = useState(false);
  return (
    <div style={{ marginTop:12 }}>
      <button onClick={() => setVer(v => !v)} style={{ width:"100%", padding:"11px 12px", borderRadius:12, border:`1px solid ${D.gold}`, background:D.goldDim, color:D.gold, fontSize:13, fontWeight:800, cursor:"pointer" }}>{ver ? "Ocultar apuestas de todos los grupos" : "💰 Ver apuestas de todos los grupos"}</button>
      {ver && <div style={{ marginTop:12 }}><ApuestasEnVivo torneo={torneo} /></div>}
    </div>
  );
}

// Vista del administrador: todas las apuestas de todas las salidas
function ApuestasAdmin({ torneo, torneoId }) {
  const [abierta, setAbierta] = useState(null);
  const [confirmar, setConfirmar] = useState(null);
  if (!torneo || !torneo.apuestasHabilitadas) return null;
  const gids = Object.keys(torneo.apuestas || {}).filter(g => torneo.apuestas[g]?.participantes);
  return (
    <Card>
      <SLabel>Apuestas entre jugadores (por salida)</SLabel>
      {gids.length === 0 && <div style={{ fontSize:12, color:D.textSub }}>Ninguna salida ha configurado apuestas todavía.</div>}
      {gids.map(g => {
        const us = Object.values(torneo.unidades || {}).filter(u => u.grupoId === g);
        const titulo = us.length ? `Hoyo ${(us[0].hoyoSalida ?? 0) + 1}${us[0].horaSalida ? ` · ${us[0].horaSalida}` : ""} — ${us.map(u => u.nombre).join(", ")}` : g;
        return (
          <div key={g} style={{ borderTop:`1px solid ${D.border}`, padding:"8px 0" }}>
            <div onClick={() => setAbierta(abierta === g ? null : g)} style={{ display:"flex", alignItems:"center", gap:8, cursor:"pointer" }}>
              <div style={{ flex:1, fontSize:13, fontWeight:700 }}>{titulo}</div>
              <ChevronRight size={16} color={D.textSub} style={{ transform:abierta === g ? "rotate(90deg)" : "none" }} />
            </div>
            {abierta === g && (
              <div style={{ marginTop:8 }}>
                <ResumenApuestas torneo={torneo} grupoId={g} />
                {confirmar === g ? (
                  <div style={{ display:"flex", gap:8, marginTop:10 }}>
                    <button onClick={() => { remove(ref(db, `torneos/${torneoId}/apuestas/${g}`)); setConfirmar(null); }} style={{ flex:1, padding:8, border:"none", borderRadius:8, background:D.danger, color:"#fff", fontSize:12, fontWeight:700, cursor:"pointer" }}>Sí, borrar apuestas de esta salida</button>
                    <button onClick={() => setConfirmar(null)} style={{ flex:1, padding:8, border:`1px solid ${D.border}`, borderRadius:8, background:"transparent", color:D.textSub, fontSize:12, cursor:"pointer" }}>Cancelar</button>
                  </div>
                ) : <button onClick={() => setConfirmar(g)} style={{ marginTop:10, padding:"6px 12px", border:`1px solid ${D.danger}55`, borderRadius:8, background:"transparent", color:D.danger, fontSize:11, cursor:"pointer" }}>Borrar apuestas de esta salida</button>}
              </div>
            )}
          </div>
        );
      })}
    </Card>
  );
}

// Tabla de ventajas de Best Ball: golpes que recibe cada jugador en cada hoyo según su HC, el % del torneo y el índice de hoyos.
function datosVentajasBB(torneo) {
  const n = torneo.pares.length, ix = indiceHoyosEfectivo(torneo);
  const jugadores = [];
  Object.values(torneo.unidades || {}).sort((a, b) => (a.hoyoSalida ?? 99) - (b.hoyoSalida ?? 99) || String(a.horaSalida || "").localeCompare(String(b.horaSalida || "")) || (a.ordenGrupo ?? 0) - (b.ordenGrupo ?? 0)).forEach(u => {
    (u.jugadores || []).forEach(j => { const g = golpesBB(torneo, j.hc); jugadores.push({ equipo:u.nombre, nombre:j.name, hc:j.hc ?? 0, g, total:g.reduce((a, b) => a + b, 0) }); });
  });
  return { n, ix, jugadores };
}
function textoVentajasBB(torneo) {
  const { ix, jugadores } = datosVentajasBB(torneo);
  const lineas = [`*${torneo.nombre} · Ventajas Best Ball* (HC ${torneo.hcPercent}%)`, `Índice de hoyos: ${ix.map((v, h) => `H${h + 1}=${v}`).join(" ")}`, ""];
  let eq = null;
  jugadores.forEach(p => {
    if (p.equipo !== eq) { eq = p.equipo; lineas.push(`*${eq}*`); }
    const hs = p.g.map((v, h) => v > 0 ? `${h + 1}${v > 1 ? `(x${v})` : ""}` : null).filter(Boolean);
    lineas.push(`• ${p.nombre} (HC ${p.hc}) → ${p.total} golpe${p.total === 1 ? "" : "s"}${hs.length ? ": hoyos " + hs.join(", ") : ""}`);
  });
  return lineas.join("\n");
}
function TablaVentajasBB({ torneo, abierta0 }) {
  const [abierta, setAbierta] = useState(!!abierta0);
  const [msg, setMsg] = useState("");
  if (!torneo || !torneo._bb) return null;
  const { n, ix, jugadores } = datosVentajasBB(torneo);
  const pares = torneo.pares;
  const celda = { textAlign:"center", padding:"4px 3px", minWidth:26, fontSize:12 };
  const copiar = () => { try { navigator.clipboard.writeText(textoVentajasBB(torneo)); setMsg("Texto copiado"); } catch (e) { setMsg("No se pudo copiar"); } setTimeout(() => setMsg(""), 2500); };
  const imprimir = () => {
    const w = window.open("", "_blank"); if (!w) return;
    const esc = (x) => String(x).replace(/[&<>]/g, c => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;" }[c]));
    let eq = null, filas = "";
    jugadores.forEach(p => {
      if (p.equipo !== eq) { eq = p.equipo; filas += `<tr><td colspan="${n + 3}" style="background:#eee;font-weight:bold;text-align:left">${esc(eq)}</td></tr>`; }
      filas += `<tr><td style="text-align:left">${esc(p.nombre)}</td><td>${esc(p.hc)}</td>${p.g.map(v => `<td style="${v > 0 ? "background:#f3e3a0;font-weight:bold" : "color:#aaa"}">${v > 0 ? v : "·"}</td>`).join("")}<td><b>${p.total}</b></td></tr>`;
    });
    w.document.write(`<html><head><title>Ventajas Best Ball</title><style>body{font-family:Arial,sans-serif;padding:16px}table{border-collapse:collapse;width:100%;font-size:12px}td,th{border:1px solid #bbb;padding:4px 3px;text-align:center}h2{margin:0 0 4px}</style></head><body><h2>${esc(torneo.nombre)} · Ventajas Best Ball</h2><div style="font-size:12px;margin-bottom:8px">HC ${esc(torneo.hcPercent)}% · golpes que recibe cada jugador en cada hoyo</div><table><tr><th style="text-align:left">Jugador</th><th>HC</th>${pares.map((_, h) => `<th>${h + 1}</th>`).join("")}<th>Total</th></tr><tr><td style="text-align:left">Par</td><td></td>${pares.map(p => `<td>${p}</td>`).join("")}<td>${pares.reduce((a, b) => a + b, 0)}</td></tr><tr><td style="text-align:left">Índice</td><td></td>${ix.map(v => `<td>${v}</td>`).join("")}<td></td></tr>${filas}</table></body></html>`);
    w.document.close(); w.focus(); setTimeout(() => w.print(), 300);
  };
  return (
    <Card>
      <div onClick={() => setAbierta(a => !a)} style={{ display:"flex", alignItems:"center", gap:8, cursor:"pointer" }}>
        <SLabel style={{ margin:0, flex:1 }}><Flag size={14}/> Ventajas por jugador (golpes por hoyo)</SLabel>
        <ChevronRight size={16} color={D.textSub} style={{ transform:abierta ? "rotate(90deg)" : "none", transition:"transform .15s" }} />
      </div>
      {abierta && (
        <div style={{ marginTop:8 }}>
          <div style={{ fontSize:11, color:D.textSub, marginBottom:8 }}>Golpes que recibe cada jugador según su HC, el {torneo.hcPercent}% del torneo y el índice de hoyos (1 = el más difícil). Los hoyos marcados en dorado son donde recibe golpe.</div>
          <div style={{ overflowX:"auto" }}>
            <table style={{ borderCollapse:"collapse", width:"100%", minWidth:n * 28 + 130 }}>
              <thead>
                <tr style={{ color:D.textSub, fontSize:10 }}>
                  <th style={{ textAlign:"left", padding:"3px 4px" }}>Hoyo</th>
                  {pares.map((_, h) => <th key={h} style={{ ...celda, fontWeight:700 }}>{h + 1}</th>)}
                  <th style={{ ...celda, fontWeight:700 }}>Tot</th>
                </tr>
                <tr style={{ color:D.textSub, fontSize:10 }}><td style={{ padding:"2px 4px" }}>Par</td>{pares.map((p, h) => <td key={h} style={celda}>{p}</td>)}<td style={celda}>{pares.reduce((a, b) => a + b, 0)}</td></tr>
                <tr style={{ color:D.textSub, fontSize:10 }}><td style={{ padding:"2px 4px" }}>Índice</td>{ix.map((v, h) => <td key={h} style={celda}>{v}</td>)}<td style={celda}></td></tr>
              </thead>
              <tbody>
                {jugadores.map((p, i) => (
                  <Fragment key={i}>
                    {(i === 0 || jugadores[i - 1].equipo !== p.equipo) && <tr><td colSpan={n + 2} style={{ padding:"8px 4px 2px", fontSize:11, fontWeight:800, color:D.gold }}>{p.equipo}</td></tr>}
                    <tr style={{ borderTop:`1px solid ${D.border}` }}>
                      <td style={{ padding:"4px", fontSize:11, fontWeight:700, whiteSpace:"nowrap" }}>{p.nombre.split(" ")[0]}<div style={{ fontSize:9, color:D.textSub, fontWeight:400 }}>HC {p.hc}</div></td>
                      {p.g.map((v, h) => <td key={h} style={{ ...celda, background:v > 0 ? D.goldDim : "transparent", color:v > 0 ? D.gold : D.textDim, fontWeight:v > 0 ? 900 : 400 }}>{v > 0 ? v : "·"}</td>)}
                      <td style={{ ...celda, fontWeight:900 }}>{p.total}</td>
                    </tr>
                  </Fragment>
                ))}
              </tbody>
            </table>
          </div>
          <div style={{ display:"flex", flexWrap:"wrap", gap:8, marginTop:10 }}>
            <button onClick={() => window.open(`https://wa.me/?text=${encodeURIComponent(textoVentajasBB(torneo))}`, "_blank")} style={{ flex:"1 1 120px", padding:"10px", border:"none", borderRadius:10, background:"#25D366", color:"#fff", fontSize:12, fontWeight:700, cursor:"pointer" }}><MessageCircle size={14}/> WhatsApp</button>
            <button onClick={copiar} style={{ flex:"1 1 120px", padding:"10px", border:`1px solid ${D.border}`, borderRadius:10, background:"transparent", color:D.textSub, fontSize:12, fontWeight:700, cursor:"pointer" }}>Copiar texto</button>
            <button onClick={imprimir} style={{ flex:"1 1 120px", padding:"10px", border:`1px solid ${D.border}`, borderRadius:10, background:"transparent", color:D.textSub, fontSize:12, fontWeight:700, cursor:"pointer" }}><Printer size={14}/> Imprimir / PDF</button>
          </div>
          {msg && <div style={{ textAlign:"center", fontSize:12, color:D.success, fontWeight:700, marginTop:6 }}>✓ {msg}</div>}
        </div>
      )}
    </Card>
  );
}
function TarjetaBestBall({ torneo, todas }) {
  if (!torneo || !torneo._bb) return null;
  return (<><TablaVentajasBB torneo={torneo} /><TarjetaBestBallDetalle torneo={torneo} todas={todas} /></>);
}

// Consulta de Best Ball: por pareja, el score real de cada jugador, los golpes que recibe y el neto,
// marcando cuál contó en cada hoyo. Sirve para cualquier aclaración.
function TarjetaBestBallDetalle({ torneo, todas, big, onCycleComplete }) {
  const [abierta, setAbierta] = useState(null);
  // Pantalla completa: se ven 5 equipos a la vez y se cambia de página solo (como Posiciones y la Tarjeta).
  const PAGE_SIZE = 5;
  const filasAll = torneo && torneo._bb ? leaderboard(torneo) : [];
  const totalPages = big ? Math.max(1, Math.ceil(filasAll.length / PAGE_SIZE)) : 1;
  const { page, phase } = usePagedTransition(big, totalPages, PANTALLA_MS, 420, onCycleComplete);
  if (!torneo || !torneo._bb) return null;
  const pares = torneo.pares;
  const startIdx = big ? page * PAGE_SIZE : 0;
  const filas = big ? filasAll.slice(startIdx, startIdx + PAGE_SIZE) : filasAll;
  const celda = { textAlign:"center", padding:big ? "6px 3px" : "4px 3px", minWidth:big ? 0 : 30, fontSize:big ? 19 : 12 };
  return (
    <Card tv={big} style={big ? { padding:24 } : {}}>
      <SLabel style={big ? { fontSize:16 } : {}}><ClipboardList size={14}/> Best Ball · detalle por jugador{big && totalPages > 1 ? <span style={{ fontWeight:400, textTransform:"none", letterSpacing:0 }}> · Equipos {startIdx + 1}–{Math.min(startIdx + PAGE_SIZE, filasAll.length)} de {filasAll.length}</span> : null}</SLabel>
      <div key={page} className={big ? (phase === "leaving" ? "h19-page-leave" : "h19-page-rise") : undefined}>
      {!big && <div style={{ fontSize:11, color:D.textSub, marginBottom:8 }}>{todas ? "Score real de cada jugador, de la primera pareja a la última. " : "Toca una pareja para ver el score real de cada jugador. "}El número chico dorado es el neto (score − golpes recibidos); el fondo dorado marca el que contó para la pareja en ese hoyo.</div>}
      {filas.map((row, idx) => {
        const u = torneo.unidades[row.id];
        const open = todas || abierta === row.id;
        return (
          <div key={row.id} style={{ borderTop:`1px solid ${D.border}` }}>
            <div onClick={() => !todas && setAbierta(open ? null : row.id)} style={{ display:"flex", alignItems:"center", gap:8, padding:"9px 0", cursor:"pointer" }}>
              <div style={{ width:big ? 34 : 22, fontSize:big ? 22 : 13, fontWeight:900, color:D.textSub }}>{startIdx + idx + 1}</div>
              <div style={{ flex:1, minWidth:0 }}>
                <div style={{ fontSize:big ? 22 : 13, fontWeight:700 }}>{row.nombre}</div>
                <div style={{ fontSize:big ? 14 : 10, color:D.textSub }}>{(u.jugadores||[]).map(j => `${j.name} (HC ${j.hc ?? 0})`).join(" · ")}</div>
              </div>
              <div style={{ textAlign:"right" }}>
                <div style={{ fontSize:big ? 26 : 15, fontWeight:900, color:colorVsPar(row.vsParHc) }}>{fmtVsPar(row.vsParHc)}</div>
                <div style={{ fontSize:big ? 14 : 10, color:D.textSub }}>neto {row.neto}</div>
              </div>
              {!todas && <ChevronRight size={16} color={D.textSub} style={{ transform: open ? "rotate(90deg)" : "none", transition:"transform .15s" }} />}
            </div>
            {open && (
              <div style={{ overflowX:big ? "hidden" : "auto", paddingBottom:10 }}>
                <table style={{ borderCollapse:"collapse", width:"100%", minWidth: big ? 0 : pares.length*32 + 120 }}>
                  <thead>
                    <tr style={{ color:D.textSub, fontSize:big ? 14 : 10 }}>
                      <th style={{ textAlign:"left", padding:"3px 4px", fontWeight:600 }}>Hoyo</th>
                      {pares.map((_, h) => <th key={h} style={{ ...celda, fontWeight:700 }}>{h+1}</th>)}
                      <th style={{ ...celda, fontWeight:700 }}>Tot</th>
                    </tr>
                    <tr style={{ color:D.textSub, fontSize:big ? 14 : 10 }}>
                      <td style={{ padding:"2px 4px" }}>Par</td>
                      {pares.map((p, h) => <td key={h} style={celda}>{p}</td>)}
                      <td style={celda}>{pares.reduce((a,b)=>a+b,0)}</td>
                    </tr>
                  </thead>
                  <tbody>
                    {(u.jugadores||[]).map(j => {
                      const g = golpesBB(torneo, j.hc);
                      let totBruto = 0, totNeto = 0;
                      return (
                        <tr key={j.id} style={{ borderTop:`1px solid ${D.border}` }}>
                          <td style={{ padding:"4px", fontSize:big ? 17 : 11, fontWeight:700, whiteSpace:"nowrap" }}>{j.name.split(" ")[0]}<div style={{ fontSize:big ? 12 : 9, color:D.textSub, fontWeight:400 }}>{g.reduce((a,b)=>a+b,0)} golpes</div></td>
                          {pares.map((_, h) => {
                            const v = u.scoresJugadores?.[j.id]?.[h];
                            const tiene = v !== undefined && v !== null;
                            const neto = tiene ? v - g[h] : null;
                            if (tiene) { totBruto += v; totNeto += neto; }
                            const cuenta = tiene && u.scores?.[h] === neto;
                            return (
                              <td key={h} style={{ ...celda, background: cuenta ? D.goldDim : "transparent", borderRadius:6 }}>
                                <div style={{ fontWeight:800 }}>{tiene ? v : "·"}</div>
                                {tiene && g[h] > 0 && <div style={{ fontSize:big ? 13 : 9, color:D.gold, fontWeight:700 }}>{neto}</div>}
                              </td>
                            );
                          })}
                          <td style={{ ...celda, fontWeight:800 }}><div>{totBruto || "·"}</div><div style={{ fontSize:big ? 13 : 9, color:D.gold }}>{totBruto ? totNeto : ""}</div></td>
                        </tr>
                      );
                    })}
                    <tr style={{ borderTop:`2px solid ${D.border}`, background:D.goldDim }}>
                      <td style={{ padding:"4px", fontSize:big ? 16 : 11, fontWeight:900, color:D.gold, whiteSpace:"nowrap" }}>Mejor neto</td>
                      {pares.map((_, h) => <td key={h} style={{ ...celda, fontWeight:900, color:D.gold }}>{u.scores?.[h] ?? "·"}</td>)}
                      <td style={{ ...celda, fontWeight:900, color:D.gold }}>{row.neto}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            )}
          </div>
        );
      })}
      </div>
      {big && totalPages > 1 && (
        <div style={{ display:"flex", justifyContent:"center", gap:8, marginTop:14 }}>
          {Array.from({ length:totalPages }).map((_, i) => <div key={i} style={{ width:i === page ? 18 : 7, height:7, borderRadius:4, background:i === page ? D.gold : D.border, transition:"all 300ms ease" }} />)}
        </div>
      )}
    </Card>
  );
}

function TarjetaHoyoPorHoyo({ torneo, big, onCycleComplete, fill }) {
  const allRows = leaderboard(torneo);
  // En pantalla completa ciclamos de 6 en 6 equipos cada 5s (igual que Posiciones y O'Yes, para uniformidad).
  const PAGE_SIZE = 6;
  const totalPages = big ? Math.max(1, Math.ceil(allRows.length / PAGE_SIZE)) : 1;
  const { page, phase } = usePagedTransition(big, totalPages, PANTALLA_MS, 420, onCycleComplete);
  const startIdx = big ? page*PAGE_SIZE : 0;
  const rows = big ? allRows.slice(startIdx, startIdx+PAGE_SIZE) : allRows;
  const pares = torneo.pares;
  const sinHc = !(Number(torneo.hcPercent) > 0) || !!torneo._bb; // con HC 0% (o Best Ball, que ya trae el neto por hoyo) no hay columnas de HP ni vs Par −HP
  const conVent = ventajasActivas(torneo); // columnas Total / Ventaja / Total ajustado / vs Par
  const fs = big ? 20 : 11;
  // Pantalla completa con la tarjeta sola: la tarjeta ocupa todo el alto disponible y las filas se
  // reparten ese espacio (en vez de dejar un hueco entre la tarjeta y la franja de patrocinadores).
  const estirar = big && fill;
  return (
    <Card tv={big} style={big ? { padding:24, ...(estirar ? { minHeight:"calc(var(--tv-avail, 0px) - 12px)", display:"flex", flexDirection:"column", boxSizing:"border-box" } : {}) } : {}}>
      <SLabel style={big ? { fontSize:16 } : {}}><ClipboardList size={14}/> Tarjeta hoyo por hoyo {torneo._bb && <span style={{ fontWeight:700, textTransform:"none", letterSpacing:0, color:D.gold }}>· Best Ball (mejor neto)</span>} <span style={{ fontWeight:400, textTransform:"none", letterSpacing:0, display:"inline-flex", alignItems:"center", gap:3 }}>· <Star size={11}/> = hoyo de salida{big && totalPages>1 ? ` · Equipos ${startIdx+1}–${Math.min(startIdx+PAGE_SIZE, allRows.length)} de ${allRows.length}` : ""}</span></SLabel>
      <div key={page} className={big ? (phase==="leaving"?"h19-page-leave":"h19-page-rise") : undefined} style={{ overflowX:big?"hidden":"auto", ...(estirar ? { flex:"1 1 auto", display:"flex", flexDirection:"column" } : {}) }}>
        <table style={{ width:"100%", borderCollapse:"collapse", fontSize:fs, ...(big ? { tableLayout:"fixed" } : { minWidth:pares.length*32+90-(sinHc?40:0)+(conVent?40:0) }), ...(estirar ? { flex:"1 1 auto", height:"100%" } : {}) }}>
          {big && (
            <colgroup>
              <col style={{ width:290 }} />
              {pares.map((_, h) => <col key={h} />)}
              <col style={{ width:100 }} />
              <col style={{ width:100 }} />
              {conVent && <col style={{ width:110 }} />}
              {conVent && <col style={{ width:100 }} />}
              {!sinHc && <col style={{ width:80 }} />}
              {!sinHc && <col style={{ width:120 }} />}
            </colgroup>
          )}
          <thead>
            <tr>
              <th style={{ textAlign:"left", padding:big?"8px 10px":"4px 6px", color:D.textSub, position:"sticky", left:0, background:D.surface }}>Hoyo</th>
              {pares.map((par, h) => {
                const ts = teeStyle(teeColor(torneo.campo, h));
                return <th key={h} style={{ padding:big?"8px 6px":"4px 4px", color:ts?ts.fg:D.text, fontWeight:900, minWidth:big?42:28, background:ts?ts.bg:"transparent" }}>{h+1}</th>;
              })}
              <th style={{ padding:big?"8px 10px":"4px 6px", color:D.gold, fontWeight:700 }}>Total</th>
              {conVent
                ? <>
                    <th style={{ padding:big?"8px 10px":"4px 6px", color:D.gold, fontWeight:700, borderLeft:`1px solid ${D.border}` }}>Ventaja</th>
                    <th style={{ padding:big?"8px 10px":"4px 6px", color:D.gold, fontWeight:700 }}>Total Aj.</th>
                    <th style={{ padding:big?"8px 10px":"4px 6px", color:D.gold, fontWeight:700 }}>vs Par</th>
                  </>
                : <th style={{ padding:big?"8px 10px":"4px 6px", color:D.gold, fontWeight:700, borderLeft:`1px solid ${D.border}` }}>vs Par</th>}
              {!sinHc && <th style={{ padding:big?"8px 10px":"4px 6px", color:D.gold, fontWeight:700 }}>HP</th>}
              {!sinHc && <th style={{ padding:big?"8px 10px":"4px 6px", color:D.gold, fontWeight:700 }}>vs Par −HP</th>}
            </tr>
            <tr>
              <td style={{ padding:big?"4px 10px":"2px 6px", color:D.textDim, fontSize:fs-1, position:"sticky", left:0, background:D.surface }}>Par</td>
              {pares.map((par, h) => {
                const ts = teeStyle(teeColor(torneo.campo, h));
                return <td key={h} style={{ textAlign:"center", padding:big?"4px 6px":"2px 4px", color:ts?ts.fg:D.textDim, fontSize:fs-1, fontWeight:900, background:ts?ts.bg:"transparent" }}>{par}</td>;
              })}
              <td style={{ textAlign:"center", padding:big?"4px 10px":"2px 6px", color:D.textDim, fontSize:fs-1, fontWeight:700 }}>{pares.reduce((a,b)=>a+b,0)}</td>
              <td style={{ borderLeft:`1px solid ${D.border}` }}></td>
              {conVent && <td></td>}
              {conVent && <td></td>}
              {!sinHc && <td></td>}
              {!sinHc && <td></td>}
            </tr>
          </thead>
          <tbody>
            {rows.map((u, localPos) => {
              const pos = startIdx + localPos;
              const medalColor = pos===0 ? "#C9A227" : pos===1 ? "#9AA0A6" : pos===2 ? "#B08D57" : null;
              return (
              <tr key={u.id} style={{ borderTop:`1px solid ${D.border}` }}>
                <td style={{ padding:big?"10px 10px":"5px 6px", fontWeight:600, position:"sticky", left:0, background:D.surface, whiteSpace:"nowrap" }}>
                  <div style={{ display:"flex", alignItems:"center", gap:big?10:6 }}>
                    {medalColor ? (
                      <div style={{ width:big?30:20, height:big?30:20, borderRadius:"50%", flexShrink:0, display:"flex", alignItems:"center", justifyContent:"center", fontFamily:FONT_DISPLAY, fontWeight:900, fontSize:big?15:11, color:"#fff", background:medalColor }}>{pos+1}</div>
                    ) : (
                      <div style={{ width:big?30:20, textAlign:"center", flexShrink:0, fontFamily:FONT_DISPLAY, fontWeight:700, fontSize:big?15:11, color:D.textSub }}>{pos+1}</div>
                    )}
                    <div>
                      <div style={{ fontFamily:big?FONT_DISPLAY:"inherit", fontSize:big?22:"inherit" }}>{u.nombre}</div>
                      <div style={{ fontSize:big?13:9, color:D.textDim, fontWeight:400 }}>{(u.jugadores||[]).map(j=>j.name.split(" ")[0]).join(", ")}</div>
                    </div>
                  </div>
                </td>
                {pares.map((par, h) => {
                  const s = (u.scores||[])[h];
                  const esSalida = u.hoyoSalida === h;
                  return (
                    <td key={h} style={{ textAlign:"center", padding:big?"8px 4px":"5px 2px", position:"relative" }}>
                      {esSalida && <Star size={big?12:9} style={{ position:"absolute", top:1, right:2, color:D.gold }} fill={D.gold}/>}
                      <ScoreCell s={s} par={par} big={big} index={h} />
                    </td>
                  );
                })}
                <td style={{ textAlign:"center", padding:big?"8px 10px":"5px 6px", fontFamily:FONT_DISPLAY, fontSize:big?28:"inherit", fontWeight:700, color:D.gold }}><CountUp value={u.brutoReal} /></td>
                {conVent
                  ? <>
                      <td style={{ textAlign:"center", padding:big?"8px 10px":"5px 6px", fontSize:big?24:"inherit", fontWeight:900, color:D.textSub, borderLeft:`1px solid ${D.border}` }}>{fmtVentaja(u.ventaja)}</td>
                      <td style={{ textAlign:"center", padding:big?"8px 10px":"5px 6px", fontFamily:FONT_DISPLAY, fontSize:big?28:"inherit", fontWeight:700, color:D.text }}><CountUp value={u.neto} /></td>
                      <td style={{ textAlign:"center", padding:big?"8px 10px":"5px 6px", fontSize:big?24:"inherit", fontWeight:900, color:colorVsPar(u.vsParHc) }}>{fmtVsPar(u.vsParHc)}</td>
                    </>
                  : <td style={{ textAlign:"center", padding:big?"8px 10px":"5px 6px", fontSize:big?24:"inherit", fontWeight:900, color:colorVsPar(u.vsPar), borderLeft:`1px solid ${D.border}` }}>{fmtVsPar(u.vsPar)}</td>}
                {!sinHc && <td style={{ textAlign:"center", padding:big?"8px 10px":"5px 6px", fontWeight:700, color:D.textSub }}>{u.hcAplicado}</td>}
                {!sinHc && <td style={{ textAlign:"center", padding:big?"8px 10px":"5px 6px", fontSize:big?24:"inherit", fontWeight:900, color:colorVsPar(u.vsParHc) }}>{fmtVsPar(u.vsParHc)}</td>}
              </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <div style={{ display:"flex", flexWrap:"wrap", gap:big?16:10, justifyContent:"center", marginTop:12, fontSize:big?12:9, color:D.textSub }}>
        <span style={{ display:"flex", alignItems:"center", gap:4 }}><ScoreCell s={2} par={4}/> Eagle+</span>
        <span style={{ display:"flex", alignItems:"center", gap:4 }}><ScoreCell s={3} par={4}/> Birdie</span>
        <span style={{ display:"flex", alignItems:"center", gap:4 }}><ScoreCell s={4} par={4}/> Par</span>
        <span style={{ display:"flex", alignItems:"center", gap:4 }}><ScoreCell s={5} par={4}/> Bogey</span>
        <span style={{ display:"flex", alignItems:"center", gap:4 }}><ScoreCell s={6} par={4}/> Doble bogey</span>
        <span style={{ display:"flex", alignItems:"center", gap:4 }}><ScoreCell s={7} par={4}/> Triple+</span>
      </div>
      {CAMPOS[torneo.campo]?.nueveHoyos && pares.length===18 && (
        <div style={{ display:"flex", gap:14, justifyContent:"center", marginTop:10, fontSize:big?13:10, color:D.textSub }}>
          <span><span style={{ display:"inline-block", width:8, height:8, borderRadius:2, background:teeStyle("Blancas").bg, border:`1px solid ${teeStyle("Blancas").border}`, marginRight:4 }} />Hoyos 1–9: Tee Blancas</span>
          <span><span style={{ display:"inline-block", width:8, height:8, borderRadius:2, background:teeStyle("Azules").bg, border:`1px solid ${teeStyle("Azules").border}`, marginRight:4 }} />Hoyos 10–18: Tee Azules</span>
        </div>
      )}
      {big && totalPages>1 && (
        <div style={{ display:"flex", justifyContent:"center", gap:8, marginTop:14 }}>
          {Array.from({length:totalPages}).map((_,i) => (
            <div key={i} style={{ width:i===page?18:7, height:7, borderRadius:4, background:i===page?D.gold:D.border, transition:"all 300ms ease" }} />
          ))}
        </div>
      )}
    </Card>
  );
}

// Panel de Premios Especiales de Hole in One — se integra visualmente con el estilo de O'Yes
// (misma tarjeta, mismo dorado de logro) pero es una categoría aparte: no toca la clasificación
// normal de O'Yes ni sus premios por lugar.
function PremiosEspecialesPanel({ especiales, big }) {
  const tituloHoyo118 = especiales.hoyo118?.holes?.length ? `Primer Hole in One — Hoyo ${especiales.hoyo118.holes.join(" o ")}` : "Primer Hole in One";
  const items = [
    especiales.hoyo118 ? { key:"hoyo118", titulo:tituloHoyo118, ...especiales.hoyo118 } : null,
    especiales.participantes ? { key:"participantes", titulo:"Primer Hole in One — Hoyos participantes", ...especiales.participantes } : null,
  ].filter(Boolean);
  if (items.length === 0) return null;
  return (
    <Card tv={big} style={big ? { padding:"16px 24px" } : {}}>
      <SLabel style={big ? { fontSize:16 } : {}}><Sparkles size={14}/> Premios Especiales</SLabel>
      <div style={{ display:"flex", flexDirection:"column", gap:big?10:10 }}>
        {items.map(it => {
          const imgUrl = it.imagen ? getLogoUrl(it.imagen) : "";
          return (
          <div key={it.key} className={it.ganador ? "h19-hio-row" : undefined} style={{ display:"flex", alignItems:"flex-start", gap:big?14:10, padding:big?"9px 16px":"10px 12px", borderRadius:12, background:D.achievementDim, border:`1px solid ${D.achievement}` }}>
            {imgUrl && (
              <img src={imgUrl} alt="" style={{ width:big?58:52, height:big?58:52, objectFit:"cover", borderRadius:10, border:`1px solid ${D.achievement}`, background:"#fff", flexShrink:0 }} />
            )}
            <div style={{ flex:1, minWidth:0 }}>
              <div style={{ display:"flex", alignItems:"center", gap:8, fontSize:big?15:12, fontWeight:700, color:D.achievement, textTransform:"uppercase", letterSpacing:"0.04em", marginBottom:it.ganador?8:0 }}>
                <Trophy size={big?18:13}/> {it.titulo}{it.nombre ? ` — ${it.nombre}` : ""}
              </div>
              {it.ganador ? (
                <div style={{ display:"flex", alignItems:"baseline", gap:big?14:8, flexWrap:"wrap" }}>
                  <div style={{ fontFamily:FONT_DISPLAY, fontSize:big?26:16, fontWeight:700, color:D.text }}>{it.ganador.jugadorNombre}</div>
                  <div style={{ fontSize:big?14:11, color:D.textSub }}>{it.ganador.unidadNombre} · Hoyo {it.ganador.holeJugado ?? it.ganador.holeFisico} · {fmtHora(it.ganador.ts)}</div>
                  {it.valor && <div style={{ fontSize:big?13:10, color:D.achievement, fontWeight:600 }}>{it.valor}</div>}
                  <div style={{ flexBasis:"100%", marginTop:big?6:2 }}>
                    {it.nombre ? (
                      <div style={{ position:"relative", minHeight:big?44:26 }}>
                        <div className="h19-hio-flash-a" style={{ fontFamily:FONT_DISPLAY, fontSize:big?34:19, fontWeight:800, color:D.gold, textTransform:"uppercase", letterSpacing:0.6, lineHeight:1.1 }}>{it.nombre}</div>
                        <div className="h19-hio-flash-b" style={{ position:"absolute", left:0, top:0, fontFamily:FONT_DISPLAY, fontSize:big?34:19, fontWeight:900, color:D.achievement, textTransform:"uppercase", letterSpacing:0.6, lineHeight:1.1, display:"flex", alignItems:"center", gap:big?10:6, whiteSpace:"nowrap" }}><Sparkles size={big?30:18}/>Hole in one</div>
                      </div>
                    ) : (
                      <div className="h19-hio-pulse" style={{ fontFamily:FONT_DISPLAY, fontSize:big?34:19, fontWeight:900, color:D.achievement, textTransform:"uppercase", letterSpacing:0.6, display:"flex", alignItems:"center", gap:big?10:6 }}><Sparkles size={big?30:18}/>Hole in one</div>
                    )}
                  </div>
                </div>
              ) : (
                <div style={{ fontSize:big?14:12, color:D.textSub }}>Aún sin ganador{it.valor ? ` · ${it.valor}` : ""}</div>
              )}
            </div>
          </div>
          );
        })}
      </div>
    </Card>
  );
}

// ─── CLASIFICACIÓN DE O'YES (reutilizable) ────────
function OyesLiveView({ torneo, big, onCycleComplete, maxFilas }) {
  const sinOyes = !torneo.oyes || !torneo.oyes.holes || torneo.oyes.holes.length===0;
  const premios = torneo.oyes?.premios || 3;
  const premiosNombres = torneo.oyes?.premiosNombres || [];
  const especiales = premiosEspecialesOyes(torneo);
  const hayEspeciales = Object.keys(especiales).length > 0;
  const excluidosDeOyes = jugadoresGanadoresPremiosEspeciales(especiales);
  const grupos = sinOyes ? [] : clasificacionOyes(torneo, excluidosDeOyes);
  // El O'Yes puede mostrar varias tarjetas a la vez (una por hoyo). Solo avisamos que el ciclo
  // completo terminó (para pasar a la siguiente pantalla) cuando TODAS ya llegaron a su última
  // página, no con que termine la primera. (Los hooks van antes del return condicional de abajo
  // para no violar las reglas de hooks de React.)
  const completedRef = useRef(0);
  useEffect(() => { completedRef.current = 0; }, [grupos.length, big]);
  const handleGroupComplete = () => {
    completedRef.current += 1;
    if (completedRef.current >= grupos.length && onCycleComplete) onCycleComplete();
  };
  if (sinOyes) {
    if (hayEspeciales) {
      // Puede no haber hoyos de O'Yes "normal" configurados y aun así tener Premios Especiales
      // activos (son independientes) — se muestran solos en ese caso.
      return <PremiosEspecialesPanel especiales={especiales} big={big} />;
    }
    return (
      <Card tv={big} style={big ? { padding:24 } : {}}>
        <SLabel style={big ? { fontSize:16 } : {}}><Target size={14}/> O'Yes</SLabel>
        <div style={{ textAlign:"center", color:D.textSub, padding:16, fontSize:big?15:13 }}>Este torneo aún no tiene hoyos de O'Yes configurados.</div>
      </Card>
    );
  }
  // Pantalla completa con una sola tarjeta de O'Yes + Premios Especiales: los especiales van en la
  // primera pantalla junto con la mitad de los lugares, y el resto en la siguiente (reparto parejo).
  const repartir = big && hayEspeciales && grupos.length === 1;
  return (
    <>
      {hayEspeciales && !repartir && <PremiosEspecialesPanel especiales={especiales} big={big} />}
      {grupos.map((g, gi) => (
        <OyesGroupCard key={gi} g={g} premios={premios} premiosNombres={premiosNombres} big={big} onCycleComplete={(big && onCycleComplete) ? handleGroupComplete : undefined} maxFilas={maxFilas}
          encabezado={repartir ? <PremiosEspecialesPanel especiales={especiales} big={big} /> : null} nEncabezado={Object.keys(especiales).length} />
      ))}
    </>
  );
}

// Tarjeta de un grupo de O'Yes (un hoyo, o la clasificación general) — en pantalla completa
// cicla de 6 en 6 jugadores, cambiando cada 5s.
function OyesGroupCard({ g, premios, premiosNombres, big, onCycleComplete, encabezado = null, nEncabezado = 0, maxFilas }) {
  const PAGE_SIZE = 6;
  // Pantalla completa: solo los primeros 12 (2 páginas de 6) — ahorra tiempo de ciclo.
  const rankingVista = big ? g.ranking.slice(0, 12) : (maxFilas ? g.ranking.slice(0, maxFilas) : g.ranking);
  // Lugares premiados que aún no tienen ganador: se muestran como filas vacías con su premio.
  const vacios = Array.from({ length: Math.max(0, Math.min(premios, big ? 12 : premios) - rankingVista.length) }, (_, i) => ({ vacio:true, jugadorId:`vacio-${rankingVista.length+i}` }));
  const filasVista = [...rankingVista, ...vacios];
  // Con Premios Especiales en la misma pantalla, cada especial ocupa un renglón de la primera página
  // (2 especiales + 4 lugares = 6); las siguientes páginas llevan 6 lugares.
  const primera = (big && encabezado) ? Math.max(1, PAGE_SIZE - nEncabezado) : PAGE_SIZE;
  const totalPages = big ? (filasVista.length <= primera ? 1 : 1 + Math.ceil((filasVista.length - primera) / PAGE_SIZE)) : 1;
  const { page, phase } = usePagedTransition(big, totalPages, PANTALLA_MS, 420, onCycleComplete);
  const porPagina = page === 0 ? primera : PAGE_SIZE;
  const startIdx = big ? (page === 0 ? 0 : primera + (page-1)*PAGE_SIZE) : 0;
  const pageRanking = big ? filasVista.slice(startIdx, startIdx+porPagina) : filasVista;
  return (
    <>
    {big && encabezado && page === 0 && (
      <div className={phase==="leaving" ? "h19-page-leave" : "h19-page-rise"}>{encabezado}</div>
    )}
    <Card tv={big} style={big ? { padding:24 } : {}}>
      <SLabel style={big ? { fontSize:16 } : {}}><Target size={14}/> {g.hole ? `O'Yes — Hoyo ${g.hole}` : "O'Yes — Clasificación general"} <span style={{ fontWeight:400, textTransform:"none", letterSpacing:0 }}>· top {premios} premiados · {g.ranking.length} jugador{g.ranking.length!==1?"es":""} ({g.intentos} anotación{g.intentos!==1?"es":""} en total){big && totalPages>1 ? ` · ${startIdx+1}–${Math.min(startIdx+porPagina, filasVista.length)} de ${filasVista.length}` : ""}</span></SLabel>
      <OyesRankList key={page} ranking={pageRanking} startIndex={startIdx} premios={premios} premiosNombres={premiosNombres} big={big} rise={big ? (phase==="leaving"?"leave":"rise") : undefined} />
      {big && totalPages>1 && (
        <div style={{ display:"flex", justifyContent:"center", gap:8, marginTop:14 }}>
          {Array.from({length:totalPages}).map((_,i) => (
            <div key={i} style={{ width:i===page?18:7, height:7, borderRadius:4, background:i===page?D.gold:D.border, transition:"all 300ms ease" }} />
          ))}
        </div>
      )}
    </Card>
    </>
  );
}

// Sección O'Yes + Premios Especiales dentro de un torneo del Historial.
// Usa los datos guardados al finalizar (r.oyes / r.oyesEntradas); en torneos finalizados antes de este
// cambio intenta leerlos de torneos/<id> (si el torneo aún existe).
function HistorialOyes({ r }) {
  const [datos, setDatos] = useState(r.oyes || r.oyesEntradas ? { oyes:r.oyes, oyesEntradas:r.oyesEntradas } : null);
  const [cargando, setCargando] = useState(!datos);
  useEffect(() => {
    if (datos) return;
    let vivo = true;
    get(ref(db, `torneos/${r.id}`)).then(snap => {
      if (!vivo) return;
      const v = snap.exists() ? snap.val() : {};
      setDatos({ oyes:v.oyes, oyesEntradas:v.oyesEntradas });
      setCargando(false);
    }).catch(() => { if (vivo) { setDatos({}); setCargando(false); } });
    return () => { vivo = false; };
  }, [r.id]);
  const titulo = { fontSize:11, fontWeight:800, letterSpacing:0.6, textTransform:"uppercase", color:D.gold, marginBottom:6 };
  const caja = { marginTop:10, background:D.bg, borderRadius:10, padding:10 };
  if (cargando) return <div style={{ ...caja, fontSize:11, color:D.textSub }}>Cargando O'Yes…</div>;
  const t = { oyes: datos?.oyes, oyesEntradas: datos?.oyesEntradas };
  const holes = t.oyes?.holes || [];
  const especiales = premiosEspecialesOyes(t);
  const listaEsp = Object.values(especiales);
  const grupos = holes.length ? clasificacionOyes(t, jugadoresGanadoresPremiosEspeciales(especiales)) : [];
  if (!listaEsp.length && !holes.length) {
    return <div style={{ ...caja, fontSize:11, color:D.textSub }}>Este torneo no tiene información de O'Yes guardada.</div>;
  }
  const premios = t.oyes?.premios || 3;
  const nombres = t.oyes?.premiosNombres || [];
  const fila = (e, pos, premio) => (
    <div key={e.jugadorId+"-"+pos} style={{ display:"flex", alignItems:"center", gap:8, padding:"6px 0", borderBottom:`1px solid ${D.border}` }}>
      <div style={{ width:18, fontSize:11, fontWeight:900, color:pos<premios?D.gold:D.textSub }}>{pos+1}</div>
      <div style={{ flex:1, minWidth:0 }}>
        <div style={{ fontSize:12, fontWeight:600 }}>{e.jugadorNombre}</div>
        <div style={{ fontSize:10, color:D.textSub }}>{e.unidadNombre} · Hoyo {e.holeFisico}{premio ? ` · ${premio}` : ""}</div>
      </div>
      <div style={{ fontSize:13, fontWeight:900, color:D.gold }}>{Number(e.cm||0).toFixed(2)} cm</div>
    </div>
  );
  return (
    <>
      {listaEsp.length > 0 && (
        <div style={caja}>
          <div style={titulo}>Premios especiales</div>
          {listaEsp.map((it, i) => (
            <div key={i} style={{ display:"flex", alignItems:"center", gap:8, padding:"6px 0", borderBottom:i<listaEsp.length-1?`1px solid ${D.border}`:"none" }}>
              <Trophy size={13} color={D.gold}/>
              <div style={{ flex:1, minWidth:0 }}>
                <div style={{ fontSize:12, fontWeight:700 }}>{it.nombre || "Premio especial"}{it.valor ? ` · ${it.valor}` : ""}</div>
                <div style={{ fontSize:10, color:D.textSub }}>{it.ganador ? `${it.ganador.jugadorNombre} · ${it.ganador.unidadNombre} · Hoyo ${it.ganador.holeFisico}` : "Sin ganador"}</div>
              </div>
            </div>
          ))}
        </div>
      )}
      {grupos.map((g, gi) => (
        <div key={gi} style={caja}>
          <div style={titulo}>O'Yes{g.hole ? ` · Hoyo ${g.hole}` : ""}</div>
          {g.ranking.length === 0
            ? <div style={{ fontSize:11, color:D.textSub }}>Sin anotaciones</div>
            : g.ranking.slice(0, Math.max(premios, 10)).map((e, i) => fila(e, i, i<premios ? (nombres[i]||"").trim() : ""))}
        </div>
      ))}
    </>
  );
}

function OyesRankList({ ranking, startIndex = 0, premios, premiosNombres, big, rise }) {
  return (
    <div className={rise==="leave" ? "h19-page-leave" : rise==="rise" ? "h19-page-rise" : undefined}>
      {ranking.length===0 && <div style={{ textAlign:"center", color:D.textSub, padding:big?20:14, fontSize:big?15:13 }}>Aún no hay anotaciones</div>}
      {ranking.map((e, localPos) => {
        const pos = startIndex + localPos;
        const esHoleInOne = Math.round((e.cm||0)*100) === 0; // cualquier jugador con 0.00cm es hole in one, sin importar su posición
        const premioNombre = pos<premios ? (premiosNombres[pos]||"").trim() : "";
        if (e.vacio) return (
          <div key={e.jugadorId} style={{ display:"flex", flexDirection:"column", padding:big?"14px 0":"9px 0", borderBottom:localPos<ranking.length-1?`1px solid ${D.border}`:"none", background:D.goldDim+"33" }}>
            <div style={{ display:"flex", alignItems:"center", gap:big?16:10 }}>
              <div style={{ width:big?36:24, height:big?36:24, borderRadius:"50%", background:D.goldDim, border:`1px solid ${D.gold}`, display:"flex", alignItems:"center", justifyContent:"center", fontSize:big?16:12, fontWeight:900, color:D.gold, flexShrink:0 }}>{pos+1}</div>
              <div style={{ flex:1, minWidth:0, fontSize:big?20:13, fontStyle:"italic", color:D.textDim }}>Premio disponible — sin ganador aún</div>
              <Trophy size={big?18:13} color={D.gold} style={{ marginRight:4, flexShrink:0, opacity:0.6 }}/>
              <div style={{ fontSize:big?32:16, fontFamily:FONT_DISPLAY, fontWeight:700, color:D.textDim, minWidth:big?150:96, textAlign:"right", flexShrink:0 }}>—</div>
            </div>
            {premioNombre && <div style={{ marginLeft:big?(36+16):(24+10), marginTop:big?10:6, fontFamily:FONT_DISPLAY, fontSize:big?24:15, fontWeight:800, color:D.gold, textTransform:"uppercase", letterSpacing:0.5 }}>{premioNombre}</div>}
          </div>
        );
        return (
        <div key={e.jugadorId} className={esHoleInOne ? "h19-hio-row" : undefined} style={{ display:"flex", flexDirection:"column", padding:big?"14px 0":"9px 0", borderBottom:localPos<ranking.length-1?`1px solid ${D.border}`:"none", background:pos<premios?D.goldDim+"55":"transparent", borderRadius:esHoleInOne?10:0 }}>
          <div style={{ display:"flex", alignItems:"center", gap:big?16:10 }}>
            <div style={{ width:big?36:24, height:big?36:24, borderRadius:"50%", background:pos<premios?D.goldDim:D.surface, border:`1px solid ${pos<premios?D.gold:D.border}`, display:"flex", alignItems:"center", justifyContent:"center", fontSize:big?16:12, fontWeight:900, color:pos<premios?D.gold:D.textSub, flexShrink:0 }}>{pos+1}</div>
            <div style={{ flex:1, minWidth:0 }}>
              {big ? (
                // En pantalla completa: nombre + info en la misma línea para que la fila ocupe
                // menos alto y el texto pueda verse más grande.
                <div style={{ display:"flex", alignItems:"baseline", gap:14, minWidth:0 }}>
                  <div style={{ fontFamily:FONT_DISPLAY, fontSize:22, fontWeight:700, whiteSpace:"nowrap", flexShrink:0 }}>{e.jugadorNombre}</div>
                  <div style={{ fontSize:15, fontWeight:500, color:"#44503F", whiteSpace:"nowrap", overflow:"hidden", textOverflow:"ellipsis", minWidth:0 }}>
                    {e.unidadNombre}
                    <span style={{ color:D.textDim, margin:"0 5px" }}>•</span>Hoyo {e.holeFisico}
                    {e.ts && <><span style={{ color:D.textDim, margin:"0 5px" }}>•</span>{fmtHora(e.ts)}</>}
                  </div>
                </div>
              ) : (
                <>
                  <div style={{ fontSize:13, fontWeight:700, whiteSpace:"nowrap", overflow:"hidden", textOverflow:"ellipsis" }}>{e.jugadorNombre}</div>
                  <div style={{ fontSize:12, fontWeight:500, color:"#44503F", marginTop:2 }}>
                    {e.unidadNombre}
                    <span style={{ color:D.textDim, margin:"0 5px" }}>•</span>Hoyo {e.holeFisico}
                    {e.ts && <><span style={{ color:D.textDim, margin:"0 5px" }}>•</span>{fmtHora(e.ts)}</>}
                  </div>
                </>
              )}
            </div>
            {pos<premios && <Trophy size={big?18:13} color={D.gold} style={{ marginRight:4, flexShrink:0 }}/>}
            <div style={{ fontSize:big?32:16, fontFamily:FONT_DISPLAY, fontWeight:700, color:pos<premios?D.gold:D.text, minWidth:big?150:96, textAlign:"right", fontVariantNumeric:"tabular-nums", flexShrink:0 }}><CountUp value={e.cm} decimals={2} /> <span style={{ fontSize:big?15:9, fontWeight:600, color:D.textSub, fontFamily:FONT_SANS }}>cm</span></div>
          </div>
          {(esHoleInOne || premioNombre) && (
            <div style={{ marginLeft:big?(36+16):(24+10), marginTop:big?10:6 }}>
              {esHoleInOne ? (
                premioNombre ? (
                  <div style={{ position:"relative", minHeight:big?44:26 }}>
                    <div className="h19-hio-flash-a" style={{ fontFamily:FONT_DISPLAY, fontSize:big?34:19, fontWeight:800, color:D.gold, textTransform:"uppercase", letterSpacing:0.6, lineHeight:1.1 }}>{premioNombre}</div>
                    <div className="h19-hio-flash-b" style={{ position:"absolute", left:0, top:0, fontFamily:FONT_DISPLAY, fontSize:big?34:19, fontWeight:900, color:D.achievement, textTransform:"uppercase", letterSpacing:0.6, lineHeight:1.1, display:"flex", alignItems:"center", gap:big?10:6, whiteSpace:"nowrap" }}><Sparkles size={big?30:18}/>Hole in one</div>
                  </div>
                ) : (
                  <div className="h19-hio-pulse" style={{ fontFamily:FONT_DISPLAY, fontSize:big?34:19, fontWeight:900, color:D.achievement, textTransform:"uppercase", letterSpacing:0.6, display:"flex", alignItems:"center", gap:big?10:6 }}><Sparkles size={big?30:18}/>Hole in one</div>
                )
              ) : (
                <div style={{ fontFamily:FONT_DISPLAY, fontSize:big?24:15, fontWeight:800, color:D.gold, textTransform:"uppercase", letterSpacing:0.5 }}>{premioNombre}</div>
              )}
            </div>
          )}
        </div>
        );
      })}
    </div>
  );
}
// Ajusta automáticamente el tamaño de su contenido para que quepa por completo en el alto
// disponible, sin necesitar scroll — pensado para la pantalla de un club en modo proyección,
// donde nadie está ahí para desplazar la pantalla. Mide el alto natural del contenido contra
// el alto disponible y, si no cabe, lo reduce con transform:scale. Importante: NO se toca el
// ancho del contenido para compensar el escalado (eso causaba que, en varios celulares, medir
// el ancho cambiado disparara una nueva medición, que a su vez volvía a cambiar el ancho... un
// ciclo que se veía como un temblor constante e ilegible). El pequeño margen en blanco a los
// lados cuando se reduce el tamaño es preferible a esa inestabilidad.
// Lienzo fijo 1920x1080 para el modo pantalla/proyector. Todo el modo TV se maqueta SIEMPRE sobre
// 1920x1080 "px de diseño" y el lienzo completo se escala con transform para ajustarse a la ventana.
// Así la PC (1920x1080, DPR 1) y Amazon Silk en Fire TV (960x540 CSS px, DPR 2) se ven idénticos,
// solo proporcionalmente más chicos: ninguna regla depende de window.innerHeight/innerWidth.
const TV_W = 1920, TV_H = 1080; // tamaño de diseño de referencia (16:9)
const TV_STRIP_H = 80; // alto reservado (px de lienzo) para la banda de patrocinadores al pie del modo TV
const TVInfoContext = createContext(null);
// El lienzo se escala con el mismo factor "ajustar" (min de ancho/alto contra 1920x1080), pero su
// tamaño lógico se estira en la dimensión sobrante para CUBRIR TODA la ventana: sin franjas vacías
// a los lados (pantallas más anchas que 16:9, como Silk con barra de direcciones) ni abajo.
function TVCanvas({ children }) {
  const calc = () => {
    const vw = window.innerWidth || TV_W, vh = window.innerHeight || TV_H;
    const k = Math.min(vw / TV_W, vh / TV_H) || 1;
    return { k, w: vw / k, h: vh / k };
  };
  const [dim, setDim] = useState(calc);
  const [info, setInfo] = useState("");
  useEffect(() => {
    const on = () => setDim(calc());
    on();
    window.addEventListener("resize", on);
    window.addEventListener("orientationchange", on);
    return () => { window.removeEventListener("resize", on); window.removeEventListener("orientationchange", on); };
  }, []);
  const debug = typeof window !== "undefined" && !!new URLSearchParams(window.location.search).get("debug");
  return (
    <div style={{ position:"fixed", left:0, top:0, right:0, bottom:0, overflow:"hidden" }}>
      <div style={{ position:"absolute", left:0, top:0, width:dim.w, height:dim.h, transform:`scale(${dim.k})`, transformOrigin:"top left" }}>
        <TVInfoContext.Provider value={debug ? setInfo : null}>{children}</TVInfoContext.Provider>
      </div>
      {debug && (
        <div style={{ position:"absolute", left:8, top:8, zIndex:9999, background:"#000", color:"#0f0", fontSize:16, fontFamily:"monospace", padding:"6px 10px", borderRadius:6, maxWidth:"92%" }}>
          {`ventana ${window.innerWidth}x${window.innerHeight} · DPR ${window.devicePixelRatio} · screen ${window.screen.width}x${window.screen.height} · lienzo ${Math.round(dim.w)}x${Math.round(dim.h)} · escala TVCanvas ${dim.k.toFixed(3)} · ${info}`}
        </div>
      )}
    </div>
  );
}

function AutoFitScale({ children }) {
  const outerRef = useRef(null);
  const innerRef = useRef(null);
  const [scale, setScale] = useState(1);
  const setInfoTV = useContext(TVInfoContext); // solo con ?debug=1: manda el diagnóstico al overlay de TVCanvas
  useLayoutEffect(() => {
    const outer = outerRef.current, inner = innerRef.current;
    if (!outer || !inner) return;
    let raf = null;
    const measure = () => {
      raf = null;
      const naturalHeight = inner.scrollHeight;
      const availableHeight = outer.clientHeight;
      // Alto disponible del área central, expuesto como variable CSS para que una tarjeta única
      // (p. ej. Tarjeta hoyo por hoyo) pueda estirarse y aprovechar todo el alto de la pantalla.
      inner.style.setProperty("--tv-avail", `${availableHeight}px`);
      if (setInfoTV) setInfoTV(`área central ${outer.clientWidth}x${availableHeight} · alto natural ${naturalHeight} · escala autoajuste ${Math.min(1, availableHeight/Math.max(1,naturalHeight)).toFixed(2)}`);
      if (naturalHeight <= 0 || availableHeight <= 0) return;
      const s = Math.min(1, availableHeight / naturalHeight);
      setScale(prev => (Math.abs(prev - s) > 0.01 ? s : prev));
    };
    const scheduleMeasure = () => { if (raf === null) raf = requestAnimationFrame(measure); };
    scheduleMeasure();
    const ro = new ResizeObserver(scheduleMeasure);
    ro.observe(outer);
    ro.observe(inner);
    return () => { ro.disconnect(); if (raf !== null) cancelAnimationFrame(raf); };
  }, []);
  return (
    <div ref={outerRef} style={{ height:"100%", overflow:"hidden" }}>
      <div ref={innerRef} style={{ transform:`scale(${scale})`, transformOrigin:"top center" }}>
        {children}
      </div>
    </div>
  );
}

function SpectatorTorneoView({ torneoId, vistaInicial = "todo", onExit }) {
  const [torneo, setTorneo] = useState(null);
  const [loading, setLoading] = useState(true);
  const [tvMode, setTvMode] = useState(vistaInicial !== "todo");
  const [vista, setVista] = useState(vistaInicial); // "todo" | "tarjeta" | "posiciones" | "oyes" | "auto"
  const [autoSlide, setAutoSlide] = useState(0); // índice de vista actual en el ciclo automático

  useEffect(() => {
    const r = ref(db, `torneos/${torneoId}`);
    const unsub = onValue(r, snap => { setTorneo(snap.exists() ? conBestBall(snap.val()) : null); setLoading(false); });
    return () => unsub();
  }, [torneoId]);

  const hayOyesFlag = torneo?.oyes?.holes?.length>0;
  const autoViews = hayOyesFlag ? ["posiciones","tarjeta","oyes"] : ["posiciones","tarjeta"];
  const autoViewActual = autoViews[autoSlide % autoViews.length];

  // Modo automático (proyección): cicla Posiciones → Tarjeta → O'Yes. Cada tarjeta avisa
  // (onCycleComplete) exactamente cuándo terminó de mostrar todas sus páginas internas — así no
  // se adivina un tiempo fijo que podría cambiar de pantalla antes de tiempo o quedarse repitiendo
  // el último grupo esperando a que se cumpla un plazo que ya pasó.
  const goToNextAutoView = () => setAutoSlide(s => (s+1) % autoViews.length);

  if (loading) return <Spinner label="Conectando..." />;
  if (!torneo) return <Spinner label="Torneo no encontrado" />;

  const campoNombre = CAMPOS[torneo.campo]?.nombre || torneo.campo;
  const modLabel = MODALIDADES[torneo.modalidad]?.label || torneo.modalidad;
  // 100dvh (alto de viewport "dinámico") en vez de 100vh evita que la barra de direcciones del
  // navegador móvil, al aparecer/ocultarse, dispare mediciones y reajustes de tamaño en cadena.
  const tvStyle = { fontSize:14, fontFamily:FONT_SANS, color:D.text, background:"transparent", position:"absolute", left:0, top:0, right:0, bottom:0, boxSizing:"border-box", display:"flex", flexDirection:"column", overflow:"hidden" };
  const hayOyes = torneo.oyes?.holes?.length>0;
  const hayApu = !!torneo.apuestasHabilitadas;
  const autoViewLabel = { posiciones:"Posiciones", tarjeta:"Tarjeta", oyes:"O'Yes" }[autoViewActual];
  const autoViewIcon = { posiciones:<Trophy size={13}/>, tarjeta:<ClipboardList size={13}/>, oyes:<Target size={13}/> }[autoViewActual];

  const contenido = (
    <div style={tvMode ? tvStyle : appStyle}>
      <div style={{ background:"rgba(255,255,255,0.7)", backdropFilter:GLASS_BLUR_HEADER, WebkitBackdropFilter:GLASS_BLUR_HEADER, borderBottom:`1px solid ${D.border}`, boxShadow:"0 1px 0 rgba(255,255,255,0.5) inset", padding:tvMode?"8px 20px 6px":"20px 16px 14px", textAlign:"center", position:"relative", flexShrink:0 }}>
        {!tvMode && (
          <div style={{ display:"flex", justifyContent:"flex-end", gap:8 }} className="no-print">
            {onExit && (
              <button onClick={onExit} style={{ padding:"6px 12px", border:`1px solid ${D.border}`, borderRadius:14, background:"transparent", color:D.textSub, fontSize:11, fontWeight:700, cursor:"pointer" }}>
                <X size={13}/> Salir
              </button>
            )}
            <button onClick={() => setTvMode(v => { const next = !v; if (next && vista==="todo") setVista("auto"); return next; })} style={{ padding:"6px 12px", border:`1px solid ${D.gold}`, borderRadius:14, background:D.goldDim, color:D.gold, fontSize:11, fontWeight:700, cursor:"pointer" }}>
              <Monitor size={14}/> Modo pantalla completa
            </button>
          </div>
        )}
        <div style={{ display:"flex", alignItems:"center", justifyContent:"center", gap:tvMode ? 22 : "clamp(8px, 2vw, 32px)", width:"100%" }}>
          {getLogoUrl(torneo?.logos?.campo) && (
            <div style={{ flex:"1 1 0", display:"flex", alignItems:"center", justifyContent:"center", minWidth:0, height:tvMode ? 173 : "clamp(130px, 30vw, 220px)" }}>
              <EncabezadoLogos torneo={torneo} big={tvMode} side="campo" />
            </div>
          )}
          <div style={{ textAlign:"center", flexShrink:0 }}>
            <AppLogo fontSize={tvMode?26:32} />
            <div style={{ fontFamily:FONT_DISPLAY, fontSize:tvMode?17:13, fontWeight:700, marginTop:tvMode?3:1 }}>{torneo.nombre}</div>
            <div style={{ fontSize:tvMode?12:11, color:D.textSub, letterSpacing:1, textTransform:"uppercase", marginTop:tvMode?2:1 }}>{campoNombre} · {modLabel} · HC {torneo.hcPercent}%</div>
          </div>
          {getLogoUrl(torneo?.logos?.torneo) && (
            <div style={{ flex:"1 1 0", display:"flex", alignItems:"center", justifyContent:"center", minWidth:0, height:tvMode ? 173 : "clamp(130px, 30vw, 220px)" }}>
              <EncabezadoLogos torneo={torneo} big={tvMode} side="torneo" />
            </div>
          )}
        </div>
        <div style={{ marginTop:3, display:"flex", flexWrap:"wrap", alignItems:"center", justifyContent: tvMode ? "space-between" : "center", gap:6 }}>
          <div style={{ display:"flex", flexWrap:"wrap", alignItems:"center", justifyContent:"center", gap:6 }}>
            <div style={{ display:"inline-flex", alignItems:"center", gap:6, padding:tvMode?"3px 12px":"4px 12px", background:torneo.status==="finalizada"?D.greenBg:D.achievementDim, border:`1px solid ${torneo.status==="finalizada"?D.success:D.achievement}`, borderRadius:20 }}>
              <div className={torneo.status==="finalizada"?"":"h19-live-dot"} style={{ width:6, height:6, borderRadius:"50%", background:torneo.status==="finalizada"?D.success:D.achievement }} />
              <span style={{ fontSize:10, fontWeight:800, letterSpacing:"0.06em", textTransform:"uppercase", color:torneo.status==="finalizada"?D.success:D.achievement }}>{torneo.status==="finalizada" ? "Torneo finalizado" : "En vivo"}</span>
            </div>
            {vista === "auto" && (
              <div style={{ display:"inline-flex", alignItems:"center", gap:6, padding:"3px 10px", background:D.surface, border:`1px solid ${D.border}`, borderRadius:20 }}>
                <span style={{ fontSize:10, fontWeight:700, color:D.textSub, display:"inline-flex", alignItems:"center", gap:5 }}>{autoViewIcon} Mostrando: {autoViewLabel}</span>
              </div>
            )}
          </div>
          {tvMode && (
            <div style={{ display:"flex", alignItems:"center", gap:8 }} className="no-print">
              <select value={vista} onChange={e=>setVista(e.target.value)} style={{ padding:"4px 9px", border:`1px solid ${D.gold}`, borderRadius:14, background:D.goldDim, color:D.gold, fontSize:10, fontWeight:700 }}>
                <option value="todo">Posiciones + Tarjeta{hayOyes?" + O'Yes":""}</option>
                <option value="tarjeta">Solo Tarjeta</option>
                <option value="posiciones">Solo Posiciones</option>
                {hayOyes && <option value="oyes">Solo O'Yes</option>}
                {torneo._bb && <option value="bestball">Solo Best Ball (detalle)</option>}
                {hayApu && <option value="apuestas">Solo Apuestas</option>}
                <option value="auto">Automático (Posiciones → Tarjeta{hayOyes?" → O'Yes":""})</option>
              </select>
              <button onClick={() => setTvMode(v => { const next = !v; if (next && vista==="todo") setVista("auto"); return next; })} style={{ padding:"4px 10px", border:`1px solid ${D.gold}`, borderRadius:14, background:D.goldDim, color:D.gold, fontSize:10, fontWeight:700, cursor:"pointer" }}>
                <X size={11}/> Salir
              </button>
            </div>
          )}
        </div>
      </div>
      <div style={tvMode ? { padding:"12px 24px 6px", width:"100%", boxSizing:"border-box", flex:"1 1 0", minHeight:0, overflow:"hidden", marginBottom:TV_STRIP_H } : { padding:"12px 12px 32px" }}>
        {tvMode ? (
          <AutoFitScale>
            {vista === "auto" ? (
              <div key={autoSlide} className="h19-tab-panel">
                {autoViewActual === "posiciones" && <TablaPosiciones torneo={torneo} big={tvMode} onCycleComplete={goToNextAutoView} />}
                {autoViewActual === "tarjeta" && <TarjetaHoyoPorHoyo torneo={torneo} big={tvMode} fill onCycleComplete={goToNextAutoView} />}
                {autoViewActual === "oyes" && <OyesLiveView torneo={torneo} big={tvMode} onCycleComplete={goToNextAutoView} />}
              </div>
            ) : vista === "oyes" ? (
              <OyesLiveView torneo={torneo} big={tvMode} />
            ) : vista === "apuestas" ? (
              <ApuestasEnVivo torneo={torneo} big={tvMode} />
            ) : vista === "bestball" ? (
              <TarjetaBestBallDetalle torneo={torneo} todas big={tvMode} />
            ) : (
              <div style={{ display:"flex", flexDirection:"column", gap:16 }}>
                {vista !== "tarjeta" && <TablaPosiciones torneo={torneo} big={tvMode} />}
                {vista !== "posiciones" && <TarjetaHoyoPorHoyo torneo={torneo} big={tvMode} fill={vista==="tarjeta"} />}
                {vista === "todo" && hayOyes && <OyesLiveView torneo={torneo} big={tvMode} />}
              </div>
            )}
          </AutoFitScale>
        ) : (
          <>
            {hayApu && (
              <div className="no-print" style={{ display:"flex", gap:8, marginBottom:12 }}>
                {[["todo","Torneo"],["apuestas","Apuestas"]].map(([k, l]) => {
                  const on = k === "apuestas" ? vista === "apuestas" : vista !== "apuestas";
                  return <button key={k} onClick={() => setVista(k)} style={{ flex:1, padding:"10px 12px", borderRadius:12, border:`1px solid ${on ? D.gold : D.border}`, background:on ? D.goldDim : "transparent", color:on ? D.gold : D.textSub, fontSize:13, fontWeight:800, cursor:"pointer" }}>{k === "apuestas" ? "💰 " : "🏆 "}{l}</button>;
                })}
              </div>
            )}
            {vista === "auto" ? (
              <div key={autoSlide} className="h19-tab-panel">
                {autoViewActual === "posiciones" && <TablaPosiciones torneo={torneo} big={tvMode} onCycleComplete={goToNextAutoView} />}
                {autoViewActual === "tarjeta" && <TarjetaHoyoPorHoyo torneo={torneo} big={tvMode} fill onCycleComplete={goToNextAutoView} />}
                {autoViewActual === "oyes" && <OyesLiveView torneo={torneo} big={tvMode} onCycleComplete={goToNextAutoView} />}
              </div>
            ) : vista === "oyes" ? (
              <OyesLiveView torneo={torneo} big={tvMode} />
            ) : vista === "apuestas" ? (
              <ApuestasEnVivo torneo={torneo} big={tvMode} />
            ) : (
              <>
                {vista !== "tarjeta" && <TablaPosiciones torneo={torneo} big={tvMode} />}
                {vista !== "posiciones" && <TarjetaHoyoPorHoyo torneo={torneo} big={tvMode} />}
                {vista !== "posiciones" && <TarjetaBestBall torneo={torneo} todas />}
                {vista === "todo" && hayOyes && <OyesLiveView torneo={torneo} big={tvMode} />}
              </>
            )}
            <div style={{ textAlign:"center", fontSize:11, color:D.textDim, marginTop:8 }}>Vista de solo lectura · Actualización automática</div>
          </>
        )}
      </div>
      {/* Banda de patrocinadores fija al pie: flexShrink:0 en pantalla/proyector (el contenido se
          reajusta en el espacio restante) y sticky al fondo en celular, así nunca queda fuera de vista. */}
      <div style={tvMode
        ? { position:"absolute", left:0, right:0, bottom:0, height:TV_STRIP_H, boxSizing:"border-box", zIndex:20, display:"flex", alignItems:"center", overflow:"hidden", background:"rgba(255,255,255,0.92)", borderTop:`1px solid ${D.border}` }
        : { flexShrink:0, position:"sticky", bottom:0, zIndex:20, background:"rgba(255,255,255,0.92)", backdropFilter:GLASS_BLUR_HEADER, WebkitBackdropFilter:GLASS_BLUR_HEADER, borderTop:`1px solid ${D.border}` }}>
        <SponsorStrip big={tvMode} torneo={torneo} />
      </div>
    </div>
  );
  // Modo pantalla completa: todo sobre el lienzo fijo 1920x1080 escalado a la ventana.
  return tvMode ? <TVCanvas>{contenido}</TVCanvas> : contenido;
}

// ─── VISTA DE EQUIPO (acceso por código) ──────────
// ¿Hay O'Yes o Premios Especiales que mostrarle al jugador en su pantalla de anotación?
function hayOyesJugador(torneo) {
  return !!(torneo?.oyes?.holes?.length) || Object.keys(premiosEspecialesOyes(torneo) || {}).length > 0;
}

// ─── AYUDA / TUTORIAL (solo con el botón, nunca automático) ─────────────────
const TUTORIALES = {
  score: { titulo:"Cómo anotar el score", pasos:[
    { t:"Tu pantalla de anotación", d:"Arriba ves a quién le anotas. Todo lo que captures se guarda al instante y lo ve el torneo en vivo.", m:"Anotas para: Equipo 3" },
    { t:"Hoyo y par", d:"En el centro ves el número de hoyo y su PAR. Empiezas en tu hoyo de salida y la ronda da la vuelta completa.", m:"Hoyo 1 · PAR 4" },
    { t:"Registra los golpes", d:"El marcador empieza en 0. Toca + o − para anotar los golpes (el primer toque pone el par). Si no tocas nada, el hoyo queda SIN anotar.", m:"−   4   +" },
    { t:"Siguiente hoyo", d:"Cuando termines un hoyo toca el botón grande «Siguiente hoyo». Si te equivocas de hoyo, usa la flecha ‹ de arriba para regresar y corregir.", m:"Siguiente hoyo ➜" },
    { t:"Último hoyo: Terminar", d:"En el último hoyo aparece «Último hoyo por jugar» y el botón Terminar. Presiónalo al acabar la ronda. Si falta algún hoyo por anotar, la app te dice cuál.", m:"✓ Terminar" },
  ]},
  oyes: { titulo:"Cómo anotar un O'Yes", pasos:[
    { t:"Busca al jugador", d:"Escribe las primeras letras del nombre, o el número de equipo (1, 2, 10...) para ver solo a ese equipo.", m:"Buscar: 12" },
    { t:"Elige al jugador", d:"Toca su nombre en la lista. Se marca en dorado cuando está seleccionado.", m:"Juan Pérez · #12" },
    { t:"Elige el hoyo", d:"Toca el hoyo donde se hizo la anotación.", m:"Hoyo 5" },
    { t:"Distancia", d:"Escribe la distancia a la bandera en centímetros. Si fue un Hole in One, marca la casilla «Hole in One» (se guarda como 0.00 cm).", m:"245 cm  ·  ☑ Hole in One" },
    { t:"Guarda", d:"Toca «Guardar anotación». Abajo aparece en la lista de todas las anotaciones, donde puedes revisarlas o borrar una si te equivocaste.", m:"Guardar anotación" },
  ]},
};

function AyudaTutorial({ tipo }) {
  // El encabezado de la app usa backdrop-filter, que "atrapa" a los hijos con position:fixed; por eso la
  // ventana se dibuja en document.body (portal) para que cubra toda la pantalla.
  const [abierto, setAbierto] = useState(false);
  const [paso, setPaso] = useState(0);
  const tut = TUTORIALES[tipo];
  if (!tut) return null;
  const n = tut.pasos.length;
  const p = tut.pasos[paso];
  const cerrar = () => { setAbierto(false); setPaso(0); };
  return (
    <>
      <button onClick={() => setAbierto(true)} style={{ fontSize:11, fontWeight:700, color:D.gold, background:D.goldDim, border:`1px solid ${D.gold}`, borderRadius:8, padding:"5px 10px", cursor:"pointer" }}>? Ayuda</button>
      {abierto && createPortal(
        <div onClick={cerrar} style={{ position:"fixed", inset:0, zIndex:1000, background:"rgba(0,0,0,0.45)", display:"flex", alignItems:"center", justifyContent:"center", padding:16 }}>
          <div onClick={e => e.stopPropagation()} style={{ width:"100%", maxWidth:380, background:"#fff", borderRadius:18, padding:20, boxShadow:"0 12px 40px rgba(0,0,0,0.25)" }}>
            <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:10 }}>
              <div style={{ fontSize:12, fontWeight:800, color:D.gold, textTransform:"uppercase", letterSpacing:"0.06em" }}>{tut.titulo}</div>
              <button onClick={cerrar} style={{ border:"none", background:"none", color:D.textSub, fontSize:20, lineHeight:1, cursor:"pointer", padding:2 }}>×</button>
            </div>
            <div style={{ fontSize:11, color:D.textDim, marginBottom:4 }}>Paso {paso+1} de {n}</div>
            <div style={{ fontSize:20, fontWeight:900, marginBottom:8 }}>{p.t}</div>
            <div style={{ padding:"14px 12px", borderRadius:12, background:D.goldDim, border:`1px solid ${D.gold}`, textAlign:"center", fontFamily:FONT_DISPLAY, fontSize:22, fontWeight:700, color:D.gold, marginBottom:10 }}>{p.m}</div>
            <div style={{ fontSize:14, lineHeight:1.45, color:D.text, minHeight:84 }}>{p.d}</div>
            <div style={{ display:"flex", justifyContent:"center", gap:6, margin:"12px 0" }}>
              {tut.pasos.map((_, i) => <div key={i} style={{ width:i===paso?18:7, height:7, borderRadius:4, background:i===paso?D.gold:D.border }} />)}
            </div>
            <div style={{ display:"flex", gap:8 }}>
              <button onClick={() => setPaso(x => Math.max(0, x-1))} disabled={paso===0} style={{ flex:1, padding:12, border:`1px solid ${D.border}`, borderRadius:12, background:"transparent", color:D.textSub, fontSize:14, fontWeight:700, cursor:"pointer", opacity:paso===0?0.35:1 }}>Anterior</button>
              {paso < n-1
                ? <button onClick={() => setPaso(x => x+1)} style={{ flex:1, padding:12, border:"none", borderRadius:12, background:D.gold, color:"#fff", fontSize:14, fontWeight:800, cursor:"pointer" }}>Siguiente</button>
                : <button onClick={cerrar} style={{ flex:1, padding:12, border:"none", borderRadius:12, background:D.success, color:"#fff", fontSize:14, fontWeight:800, cursor:"pointer" }}>Entendido</button>}
            </div>
          </div>
        </div>,
        document.body
      )}
    </>
  );
}

// Último hoyo de la ronda: nota + botón "Terminar". Solo deja terminar si ya hay score en TODOS los
// hoyos; si faltan, avisa cuáles. Guarda la marca en la unidad (terminado) y se puede reabrir.
function BloqueUltimoHoyo({ torneoId, unidadObj, pares, pendingScore, holeOrder }) {
  const [faltan, setFaltan] = useState(null);
  const ruta = `torneos/${torneoId}/unidades/${unidadObj.id}`;
  const scoreDe = (h) => (pendingScore[h] !== undefined ? pendingScore[h] : unidadObj.scores?.[h]);
  if (unidadObj.terminado) {
    return (
      <div style={{ marginTop:14, padding:"16px 12px", borderRadius:14, border:`2px solid ${D.success}`, background:D.greenBg, textAlign:"center" }}>
        <div style={{ fontSize:19, fontWeight:900, color:D.success, display:"flex", alignItems:"center", justifyContent:"center", gap:8 }}><Check size={26} strokeWidth={3}/> Ronda terminada</div>
        <div style={{ fontSize:12, color:D.textSub, marginTop:4 }}>Tus scores quedaron registrados. ¡Gracias!</div>
        <button onClick={() => set(ref(db, `${ruta}/terminado`), null)} style={{ marginTop:10, padding:"6px 14px", border:`1px solid ${D.border}`, borderRadius:20, background:"transparent", color:D.textSub, fontSize:12, cursor:"pointer" }}>Reabrir para corregir</button>
      </div>
    );
  }
  const terminar = () => {
    const sinScore = holeOrder.filter(h => { const v = scoreDe(h); return v === null || v === undefined; }).map(h => h + 1);
    if (sinScore.length > 0) { setFaltan(sinScore); return; }
    setFaltan(null);
    set(ref(db, `${ruta}/terminado`), true);
  };
  return (
    <div style={{ marginTop:14 }}>
      <div style={{ padding:"10px 12px", borderRadius:12, background:D.goldDim, border:`1px solid ${D.gold}`, color:D.gold, fontSize:15, fontWeight:900, textAlign:"center", display:"flex", alignItems:"center", justifyContent:"center", gap:8 }}><Flag size={18}/> Último hoyo por jugar</div>
      {faltan && (
        <div style={{ marginTop:10, padding:"10px 12px", borderRadius:12, background:D.redBg, border:`1px solid ${D.danger}`, color:D.danger, fontSize:13, fontWeight:700, textAlign:"center" }}>
          Aún faltan por anotar: hoyo{faltan.length>1?"s":""} {faltan.join(", ")}. Regresa con la flecha ‹ y anota el score.
        </div>
      )}
      <button onClick={terminar} style={{ width:"100%", marginTop:10, padding:"16px 12px", borderRadius:14, border:"none", background:D.success, color:"#fff", cursor:"pointer", fontSize:19, fontWeight:900, display:"flex", alignItems:"center", justifyContent:"center", gap:8 }}><Check size={26} strokeWidth={3}/> Terminar</button>
    </div>
  );
}

// Último hoyo de una SALIDA con un solo código: "Terminar" marca a todos los jugadores del grupo,
// y solo deja terminar si TODOS tienen score en TODOS los hoyos.
function FilasBestBall({ torneo, unidades, hole, par, pendingScore, onScore }) {
  return (
    <>
      {unidades.map(u => (
        <div key={u.id} style={{ borderTop:`1px solid ${D.border}`, padding:"8px 0 2px" }}>
          <div style={{ display:"flex", alignItems:"baseline", justifyContent:"space-between", gap:8 }}>
            <div style={{ fontSize:13, fontWeight:900, color:D.gold }}>{u.nombre}</div>
            <div style={{ fontSize:11, fontWeight:700, color:D.textSub }}>Mejor neto: <b style={{ color:D.text }}>{u.scores?.[hole] ?? "—"}</b></div>
          </div>
          {(u.jugadores || []).map(j => {
            const k = `${u.id}:${j.id}:${hole}`;
            const raw = u.scoresJugadores?.[j.id]?.[hole];
            const v = pendingScore[k] !== undefined ? pendingScore[k] : (raw === undefined ? null : raw);
            const golpes = golpesBB(torneo, j.hc)[hole] || 0;
            return (
              <div key={j.id} style={{ display:"flex", alignItems:"center", gap:8, padding:"6px 0" }}>
                <div style={{ flex:1, minWidth:0 }}>
                  <div style={{ fontSize:14, fontWeight:700, overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap" }}>{j.name}</div>
                  <div style={{ fontSize:11, fontWeight:700 }}>
                    <span style={{ color: v==null ? D.danger : D.success }}>{v==null ? "Sin anotar" : "✓ Guardado"}</span>
                    {golpes > 0 && <span style={{ marginLeft:8, color:D.gold }}>{"●".repeat(Math.min(golpes,3))} recibe {golpes} golpe{golpes>1?"s":""}</span>}
                  </div>
                </div>
                <button onClick={() => onScore(u.id, j.id, -1)} style={{ width:44,height:44,borderRadius:"50%",border:`1px solid ${D.border}`,background:D.surface,color:D.text,cursor:"pointer",fontSize:24,display:"flex",alignItems:"center",justifyContent:"center" }}>−</button>
                <div key={`bb-${k}-${v}`} style={{ width:44, textAlign:"center", fontSize:30, fontFamily:FONT_DISPLAY, fontWeight:700 }}><CountUp value={v ?? 0} duration={280} /></div>
                <button onClick={() => onScore(u.id, j.id, 1)} style={{ width:44,height:44,borderRadius:"50%",border:`1px solid ${D.gold}`,background:D.goldDim,color:D.gold,cursor:"pointer",fontSize:24,display:"flex",alignItems:"center",justifyContent:"center" }}>+</button>
              </div>
            );
          })}
        </div>
      ))}
    </>
  );
}

function BloqueUltimoHoyoGrupo({ torneoId, unidades, pares, pendingScore, holeOrder, bestBall }) {
  const [faltan, setFaltan] = useState(null);
  const scoreDe = (u, h) => { const k = `${u.id}:${h}`; return pendingScore[k] !== undefined ? pendingScore[k] : u.scores?.[h]; };
  // Best Ball: se revisa el score de CADA jugador en cada hoyo (no solo el mejor neto de la pareja)
  const scoreJ = (u, j, h) => { const k = `${u.id}:${j.id}:${h}`; if (pendingScore[k] !== undefined) return pendingScore[k]; const v = u.scoresJugadores?.[j.id]?.[h]; return v === undefined ? null : v; };
  const todosTerminados = unidades.length > 0 && unidades.every(u => u.terminado);
  if (todosTerminados) {
    return (
      <div style={{ marginTop:14, padding:"16px 12px", borderRadius:14, border:`2px solid ${D.success}`, background:D.greenBg, textAlign:"center" }}>
        <div style={{ fontSize:19, fontWeight:900, color:D.success, display:"flex", alignItems:"center", justifyContent:"center", gap:8 }}><Check size={26} strokeWidth={3}/> Ronda terminada</div>
        <div style={{ fontSize:12, color:D.textSub, marginTop:4 }}>Los scores de la salida quedaron registrados. ¡Gracias!</div>
        <button onClick={() => unidades.forEach(u => set(ref(db, `torneos/${torneoId}/unidades/${u.id}/terminado`), null))} style={{ marginTop:10, padding:"6px 14px", border:`1px solid ${D.border}`, borderRadius:20, background:"transparent", color:D.textSub, fontSize:12, cursor:"pointer" }}>Reabrir para corregir</button>
      </div>
    );
  }
  const terminar = () => {
    const pend = [];
    unidades.forEach(u => {
      if (bestBall) {
        (u.jugadores || []).forEach(j => {
          const sinJ = holeOrder.filter(h => { const v = scoreJ(u, j, h); return v === null || v === undefined; }).map(h => h + 1);
          if (sinJ.length) pend.push(`${j.name}: hoyo${sinJ.length>1?"s":""} ${sinJ.join(", ")}`);
        });
        return;
      }
      const sin = holeOrder.filter(h => { const v = scoreDe(u, h); return v === null || v === undefined; }).map(h => h + 1);
      if (sin.length) pend.push(`${u.nombre}: hoyo${sin.length>1?"s":""} ${sin.join(", ")}`);
    });
    if (pend.length > 0) { setFaltan(pend); return; }
    setFaltan(null);
    unidades.forEach(u => set(ref(db, `torneos/${torneoId}/unidades/${u.id}/terminado`), true));
  };
  return (
    <div style={{ marginTop:14 }}>
      <div style={{ padding:"10px 12px", borderRadius:12, background:D.goldDim, border:`1px solid ${D.gold}`, color:D.gold, fontSize:15, fontWeight:900, textAlign:"center", display:"flex", alignItems:"center", justifyContent:"center", gap:8 }}><Flag size={18}/> Último hoyo por jugar</div>
      {faltan && (
        <div style={{ marginTop:10, padding:"10px 12px", borderRadius:12, background:D.redBg, border:`1px solid ${D.danger}`, color:D.danger, fontSize:13, fontWeight:700, textAlign:"center" }}>
          Aún faltan scores — {faltan.join(" · ")}. Regresa con la flecha ‹ y anótalos.
        </div>
      )}
      <button onClick={terminar} style={{ width:"100%", marginTop:10, padding:"16px 12px", borderRadius:14, border:"none", background:D.success, color:"#fff", cursor:"pointer", fontSize:19, fontWeight:900, display:"flex", alignItems:"center", justifyContent:"center", gap:8 }}><Check size={24} strokeWidth={3}/> Terminar</button>
    </div>
  );
}

function TeamPlayView({ codigo, onExit }) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [torneoId, setTorneoId] = useState(null);
  const [unidadId, setUnidadId] = useState(null);
  const [porSalida, setPorSalida] = useState(false); // código único de la salida: un jugador anota a todo el grupo
  const [torneo, setTorneo] = useState(null);
  const [posInOrder, setPosInOrder] = useState(0);
  const [tab, setTab] = useState("marcar");
  // Score "pendiente" local (mismo motivo que en la captura del admin): evita que un segundo
  // toque de +/- muy seguido calcule sobre el score todavía viejo de `torneo`. Clave: hoyo.
  const [pendingScore, setPendingScore] = useState({});

  useEffect(() => {
    const r = ref(db, `codigos/${codigo}`);
    get(r).then(snap => {
      if (snap.exists()) { const v = snap.val(); setTorneoId(v.torneoId); setUnidadId(v.unidadId); setPorSalida(!!v.porSalida); }
      else { setError("Código no encontrado. Verifica con el organizador."); setLoading(false); }
    }).catch(() => { setError("No se pudo verificar el código."); setLoading(false); });
  }, [codigo]);

  useEffect(() => {
    if (!torneoId) return;
    const r = ref(db, `torneos/${torneoId}`);
    const unsub = onValue(r, snap => { setTorneo(snap.exists() ? conBestBall(snap.val()) : null); setLoading(false); });
    return () => unsub();
  }, [torneoId]);

  if (loading) return <Spinner label="Conectando..." />;
  if (error) return (
    <div style={{ ...appStyle, display:"flex", alignItems:"center", justifyContent:"center", flexDirection:"column", gap:12, padding:24, textAlign:"center" }}>
      <Ban size={32} color={D.danger}/>
      <div style={{ color:D.danger, fontWeight:700 }}>{error}</div>
      <button onClick={onExit} style={{ fontSize:13, color:D.textSub, background:"none", border:"none", cursor:"pointer" }}><ChevronLeft size={14}/> Volver</button>
    </div>
  );
  if (!torneo || !torneo.unidades || !torneo.unidades[unidadId]) return <Spinner label="Torneo no encontrado" />;

  const miUnidad = torneo.unidades[unidadId];
  const grupoUnidades = porSalida
    ? Object.values(torneo.unidades).filter(u => u.grupoId && u.grupoId === miUnidad.grupoId).sort((a,b) => (a.ordenGrupo ?? 0) - (b.ordenGrupo ?? 0))
    : [];
  const marcoA = torneo.unidades[miUnidad.marcaA];        // la unidad a la que YO le anoto
  const meMarca = torneo.unidades[miUnidad.marcadoPor];    // la unidad que ME anota a mí
  const pares = torneo.pares;
  // El orden de juego empieza en el hoyo de salida de la unidad y da la vuelta circularmente
  const startIdx = miUnidad.hoyoSalida ?? 0;
  const holeOrder = pares.map((_, i) => (startIdx + i) % pares.length);
  const hole = holeOrder[posInOrder] ?? startIdx;
  const par = pares[hole];
  const tee = teeColor(torneo.campo, hole);
  const teeSt = teeStyle(tee);
  const campoNombre = CAMPOS[torneo.campo]?.nombre || torneo.campo;

  const setScore = (delta) => {
    if (!marcoA) return;
    setPendingScore(prev => {
      const base = prev[hole] !== undefined ? prev[hole] : (marcoA.scores?.[hole] ?? null);
      const val = base === null ? Math.max(1, delta > 0 ? par : par - 1) : Math.max(1, base + delta);
      set(ref(db, `torneos/${torneoId}/unidades/${miUnidad.marcaA}/scores/${hole}`), val);
      return { ...prev, [hole]: val };
    });
  };

  // Código por salida: cada jugador del grupo tiene su propio +/− en el hoyo actual
  const scoreGrupoDe = (u) => { const k = `${u.id}:${hole}`; return pendingScore[k] !== undefined ? pendingScore[k] : (u.scores || [])[hole]; };
  const setScoreGrupo = (uid, delta) => {
    setPendingScore(prev => {
      const k = `${uid}:${hole}`;
      const u = torneo.unidades[uid];
      const base = prev[k] !== undefined ? prev[k] : (u?.scores?.[hole] ?? null);
      const val = base === null ? Math.max(1, delta > 0 ? par : par - 1) : Math.max(1, base + delta);
      set(ref(db, `torneos/${torneoId}/unidades/${uid}/scores/${hole}`), val);
      return { ...prev, [k]: val };
    });
  };

  // Best Ball: score de un jugador en el hoyo actual (se guarda en scoresJugadores)
  const setScoreJugador = (uid, jid, delta) => {
    setPendingScore(prev => {
      const k = `${uid}:${jid}:${hole}`;
      const raw = torneo.unidades[uid]?.scoresJugadores?.[jid]?.[hole];
      const base = prev[k] !== undefined ? prev[k] : (raw === undefined ? null : raw);
      const val = nuevoScoreBB(base, delta, par);
      set(ref(db, `torneos/${torneoId}/unidades/${uid}/scoresJugadores/${jid}/${hole}`), val);
      return { ...prev, [k]: val };
    });
  };

  const irAHoyo = (nuevaPos) => { setPosInOrder(nuevaPos); }; // saltar un hoyo NO guarda nada
  const cambiarTab = (k) => { setTab(k); };

  const miScore = (miUnidad.scores || [])[hole];
  const suScore = pendingScore[hole] !== undefined ? pendingScore[hole] : (marcoA?.scores || [])[hole];

  return (
    <div style={appStyle}>
      <div style={{ background:"rgba(255,255,255,0.7)", backdropFilter:GLASS_BLUR_HEADER, WebkitBackdropFilter:GLASS_BLUR_HEADER, borderBottom:`1px solid ${D.border}`, boxShadow:"0 1px 0 rgba(255,255,255,0.5) inset", padding:"14px 16px" }}>
        <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between" }}>
          <div style={{ display:"flex", alignItems:"center", gap:8 }}>
            <AppLogo fontSize={23} />
            <EncabezadoLogos torneo={torneo} height={32} side="campo" />
          </div>
          <div style={{ display:"flex", gap:6, alignItems:"center" }}><AyudaTutorial tipo="score" /><button onClick={onExit} style={{ fontSize:11, color:D.textSub, background:"none", border:`1px solid ${D.border}`, borderRadius:8, padding:"5px 10px", cursor:"pointer" }}>Salir</button></div>
        </div>
        <div style={{ fontSize:12, color:D.textSub, marginTop:2 }}>{torneo.nombre} · {campoNombre}</div>
      </div>

      <div style={{ padding:"12px 12px 4px" }}>
        <Card style={{ textAlign:"center" }}>
          {porSalida ? (
            <>
              <div style={{ fontSize:11, color:D.textSub, letterSpacing:1, textTransform:"uppercase" }}>Tu salida</div>
              <div style={{ fontSize:16, fontWeight:900, color:D.gold }}>{grupoUnidades.map(u => u.nombre).join(" · ")}</div>
              <div style={{ fontSize:11, color:D.textSub, marginTop:2 }}>Hoyo de salida {miUnidad.hoyoSalida+1}{miUnidad.horaSalida ? ` · Tee time ${miUnidad.horaSalida}` : ""} · anotas el score de todos{esBestBall(torneo) ? " (Best Ball)" : ""}</div>
            </>
          ) : (
            <>
              <div style={{ fontSize:11, color:D.textSub, letterSpacing:1, textTransform:"uppercase" }}>Tu unidad</div>
              <div style={{ fontSize:18, fontWeight:900, color:D.gold }}>{miUnidad.nombre}</div>
              {miUnidad.jugadores && miUnidad.jugadores.length>1 && <div style={{ fontSize:11, color:D.textSub }}>{miUnidad.jugadores.map(j=>j.name).join(", ")}</div>}
              <div style={{ fontSize:11, color:D.textSub, marginTop:2 }}>Hoyo de salida {miUnidad.hoyoSalida+1}{miUnidad.horaSalida ? ` · Tee time ${miUnidad.horaSalida}` : ""} · HC aplicado {miUnidad.hcAplicado}</div>
            </>
          )}
        </Card>
      </div>

      {torneo.status === "finalizada" ? (
        <div style={{ padding:"0 12px 32px" }}>
          <div style={{ display:"flex", alignItems:"center", justifyContent:"center", gap:6, padding:"8px 0 16px", color:D.success, fontWeight:700 }}><Flag size={16}/> El torneo ha finalizado</div>
          <TablaPosiciones torneo={torneo} highlightId={unidadId} />
          <TarjetaHoyoPorHoyo torneo={torneo} />
<TarjetaBestBall torneo={torneo} />
          {hayOyesJugador(torneo) && <OyesLiveView torneo={torneo} maxFilas={10} />}
        </div>
      ) : (
        <div style={{ padding:"0 12px 96px" }}>
          <BottomNav tabs={porSalida ? [{key:"marcar",icon:<Pencil size={16}/>,label:"Anotar"},...(torneo.apuestasHabilitadas ? [{key:"apu",icon:<Coins size={16}/>,label:"Apuestas"}] : []),{key:"pos",icon:<Trophy size={16}/>,label:"En vivo"}] : [{key:"marcar",icon:<Pencil size={16}/>,label:"Anotar"},{key:"mio",icon:<Eye size={16}/>,label:"Mi score"},{key:"pos",icon:<Trophy size={16}/>,label:"En vivo"}]} active={tab} onChange={cambiarTab} />

          <div key={tab} className="h19-tab-panel">
          {tab === "marcar" && porSalida && (
            <Card>
              <SLabel>Anotas para toda la salida</SLabel>
              <div style={{ display:"flex", alignItems:"center", justifyContent:"center", gap:10, marginBottom:10 }}>
                <button onClick={() => irAHoyo(Math.max(0,posInOrder-1))} disabled={posInOrder===0} style={{ width:36,height:36,borderRadius:"50%",border:`1px solid ${D.border}`,background:"transparent",color:D.text,cursor:"pointer",display:"flex",alignItems:"center",justifyContent:"center",opacity:posInOrder===0?0.3:1 }}><ChevronLeft size={18}/></button>
                <div style={{ textAlign:"center", minWidth:100 }}>
                  <div style={{ fontSize:20, fontWeight:900 }}>Hoyo {hole+1}</div>
                  <div style={{ fontSize:12, color:D.gold, fontWeight:700 }}>PAR {par}</div>
                  <div style={{ fontSize:10, color:D.textDim, marginTop:2 }}>{posInOrder+1}/{pares.length} de la ronda</div>
                  {teeSt && <div style={{ display:"inline-block", marginTop:4, padding:"2px 8px", borderRadius:10, fontSize:9, fontWeight:700, background:teeSt.bg, color:teeSt.fg, border:`1px solid ${teeSt.border}` }}><Flag size={11} style={{display:"inline",verticalAlign:"-2px",marginRight:3}}/>Tee {tee}</div>}
                </div>
                <div style={{ width:36, height:36 }} />
              </div>
              {esBestBall(torneo) && <FilasBestBall torneo={torneo} unidades={grupoUnidades} hole={hole} par={par} pendingScore={pendingScore} onScore={setScoreJugador} />}
              {!esBestBall(torneo) && grupoUnidades.map((u, idx) => {
                const v = scoreGrupoDe(u);
                return (
                  <div key={u.id} style={{ display:"flex", alignItems:"center", gap:8, padding:"10px 0", borderTop:`1px solid ${D.border}` }}>
                    <div style={{ flex:1, minWidth:0 }}>
                      <div style={{ fontSize:14, fontWeight:800, overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap" }}>{u.nombre}</div>
                      <div style={{ fontSize:11, fontWeight:700, color:v==null?D.danger:D.success }}>{v==null ? "Sin anotar" : "✓ Guardado"}</div>
                    </div>
                    <button onClick={() => setScoreGrupo(u.id, -1)} style={{ width:44,height:44,borderRadius:"50%",border:`1px solid ${D.border}`,background:D.surface,color:D.text,cursor:"pointer",fontSize:24,display:"flex",alignItems:"center",justifyContent:"center" }}>−</button>
                    <div key={`g-${u.id}-${hole}-${v}`} style={{ width:44, textAlign:"center", fontSize:30, fontFamily:FONT_DISPLAY, fontWeight:700 }}><CountUp value={v ?? 0} duration={280} /></div>
                    <button onClick={() => setScoreGrupo(u.id, 1)} style={{ width:44,height:44,borderRadius:"50%",border:`1px solid ${D.gold}`,background:D.goldDim,color:D.gold,cursor:"pointer",fontSize:24,display:"flex",alignItems:"center",justifyContent:"center" }}>+</button>
                  </div>
                );
              })}
              {posInOrder===pares.length-1
                ? <BloqueUltimoHoyoGrupo torneoId={torneoId} unidades={grupoUnidades} pares={pares} pendingScore={pendingScore} holeOrder={holeOrder} bestBall={esBestBall(torneo)} />
                : <button onClick={() => irAHoyo(Math.min(pares.length-1,posInOrder+1))} style={{ width:"100%", marginTop:14, padding:"16px 12px", borderRadius:14, border:`2px solid ${D.gold}`, background:D.goldDim, color:D.gold, cursor:"pointer", fontSize:19, fontWeight:900, display:"flex", alignItems:"center", justifyContent:"center", gap:8 }}><>Siguiente hoyo <ChevronRight size={30} strokeWidth={3}/></></button>}
            </Card>
          )}
          {tab === "marcar" && !porSalida && marcoA && (
            <Card>
              <SLabel>Anotas para: {nombreConJugadores(marcoA)}</SLabel>
              <div style={{ display:"flex", alignItems:"center", justifyContent:"center", gap:10, marginBottom:10 }}>
                <button onClick={() => irAHoyo(Math.max(0,posInOrder-1))} disabled={posInOrder===0} style={{ width:36,height:36,borderRadius:"50%",border:`1px solid ${D.border}`,background:"transparent",color:D.text,cursor:"pointer",display:"flex",alignItems:"center",justifyContent:"center",opacity:posInOrder===0?0.3:1 }}><ChevronLeft size={18}/></button>
                <div style={{ textAlign:"center", minWidth:100 }}>
                  <div style={{ fontSize:20, fontWeight:900 }}>Hoyo {hole+1}</div>
                  <div style={{ fontSize:12, color:D.gold, fontWeight:700 }}>PAR {par}</div>
                  <div style={{ fontSize:10, color:D.textDim, marginTop:2 }}>{posInOrder+1}/{pares.length} de la ronda</div>
                  {teeSt && <div style={{ display:"inline-block", marginTop:4, padding:"2px 8px", borderRadius:10, fontSize:9, fontWeight:700, background:teeSt.bg, color:teeSt.fg, border:`1px solid ${teeSt.border}` }}><Flag size={11} style={{display:"inline",verticalAlign:"-2px",marginRight:3}}/>Tee {tee}</div>}
                </div>
                <div style={{ width:36, height:36 }} />
              </div>
              <div style={{ display:"flex", alignItems:"center", justifyContent:"center", gap:20 }}>
                <button onClick={() => setScore(-1)} style={{ width:52,height:52,borderRadius:"50%",border:`1px solid ${D.border}`,background:D.surface,color:D.text,cursor:"pointer",fontSize:28,display:"flex",alignItems:"center",justifyContent:"center" }}>−</button>
                <div key={`suScore-${hole}-${suScore}`} style={{ width:60, textAlign:"center", fontSize:38, fontFamily:FONT_DISPLAY, fontWeight:700 }}><CountUp value={suScore ?? 0} duration={280} /></div>
                <button onClick={() => setScore(1)} style={{ width:52,height:52,borderRadius:"50%",border:`1px solid ${D.gold}`,background:D.goldDim,color:D.gold,cursor:"pointer",fontSize:28,display:"flex",alignItems:"center",justifyContent:"center" }}>+</button>
              </div>
              <div style={{ textAlign:"center", fontSize:13, fontWeight:700, marginTop:12, color:suScore==null?D.danger:D.success }}>{suScore==null ? "Sin anotar — toca + o − para registrar el score" : "✓ Score guardado"}</div>
              {posInOrder===pares.length-1 ? <BloqueUltimoHoyo torneoId={torneoId} unidadObj={marcoA} pares={pares} pendingScore={pendingScore} holeOrder={holeOrder} /> : <button onClick={() => irAHoyo(Math.min(pares.length-1,posInOrder+1))} style={{ width:"100%", marginTop:14, padding:"16px 12px", borderRadius:14, border:`2px solid ${D.gold}`, background:D.goldDim, color:D.gold, cursor:"pointer", fontSize:19, fontWeight:900, display:"flex", alignItems:"center", justifyContent:"center", gap:8, opacity:posInOrder===pares.length-1?0.35:1 }}><>Siguiente hoyo <ChevronRight size={30} strokeWidth={3}/></></button>}
            </Card>
          )}
          {tab === "marcar" && !porSalida && !marcoA && (
            <Card><div style={{ textAlign:"center", color:D.textSub, padding:16, fontSize:13 }}>Aún no se te asignó una unidad para anotar.</div></Card>
          )}

          {tab === "mio" && (
            <Card>
              <SLabel>Tu score {meMarca ? `· anotado por ${nombreConJugadores(meMarca)}` : ""}</SLabel>
              <div style={{ textAlign:"center", padding:"8px 0" }}>
                <div style={{ fontSize:12, color:D.textSub }}>Hoyo {hole+1} · PAR {par}</div>
                {teeSt && <div style={{ display:"inline-block", marginTop:4, padding:"2px 8px", borderRadius:10, fontSize:9, fontWeight:700, background:teeSt.bg, color:teeSt.fg, border:`1px solid ${teeSt.border}` }}><Flag size={11} style={{display:"inline",verticalAlign:"-2px",marginRight:3}}/>Tee {tee}</div>}
                <div style={{ fontSize:44, fontFamily:FONT_DISPLAY, fontWeight:700, color:D.gold, margin:"8px 0" }}>{miScore!=null ? <CountUp value={miScore} /> : "—"}</div>
                <div style={{ fontSize:11, color:D.textDim }}>Solo lectura — lo anota {meMarca?.nombre || "tu equipo compañero"}</div>
              </div>
              <div style={{ display:"flex", justifyContent:"center", gap:10, marginTop:8 }}>
                <button onClick={() => setPosInOrder(p => Math.max(0,p-1))} disabled={posInOrder===0} style={{ padding:"6px 14px", border:`1px solid ${D.border}`, borderRadius:20, background:"transparent", color:D.textSub, fontSize:12, cursor:"pointer", opacity:posInOrder===0?0.3:1, display:"inline-flex", alignItems:"center", gap:2 }}><ChevronLeft size={13}/> Anterior</button>
                <button onClick={() => setPosInOrder(p => Math.min(pares.length-1,p+1))} disabled={posInOrder===pares.length-1} style={{ padding:"6px 14px", border:`1px solid ${D.border}`, borderRadius:20, background:"transparent", color:D.textSub, fontSize:12, cursor:"pointer", opacity:posInOrder===pares.length-1?0.3:1, display:"inline-flex", alignItems:"center", gap:2 }}>Siguiente <ChevronRight size={13}/></button>
              </div>
            </Card>
          )}

          {tab === "apu" && porSalida && torneo.apuestasHabilitadas && (
            <>
              <ApuestasPanel torneo={torneo} torneoId={torneoId} grupoId={miUnidad.grupoId} hole={hole} par={par} posInOrder={posInOrder} setPosInOrder={setPosInOrder} nHoyos={pares.length} />
              <TodasApuestasToggle torneo={torneo} />
            </>
          )}
          {tab === "pos" && (
            <>
              <TablaPosiciones torneo={torneo} highlightId={unidadId} />
              <TarjetaHoyoPorHoyo torneo={torneo} />
<TarjetaBestBall torneo={torneo} />
              {hayOyesJugador(torneo) && <OyesLiveView torneo={torneo} maxFilas={10} />}
            </>
          )}
          </div>
        </div>
      )}
    </div>
  );
}

// ─── REGISTRO DE SCORE (público): elige equipo/jugador y anota su propio score directo,
// sin cadena de marcaje ni código asignado — la "contraseña" es simplemente su propio nombre.
// ── Reserva de unidad al anotar: una sola persona anota a la vez a cada grupo/jugador ──
// Quien elige una unidad la "reserva" (unidades/<id>/anotador = {id del dispositivo, hora del servidor}) y
// mantiene la reserva con un latido cada 20 s. Si el dispositivo se apaga o pierde señal, la reserva
// caduca sola a los 90 s y la unidad vuelve a aparecer en la lista. El administrador no se ve afectado
// (anota desde "Capturar Score", que no usa reservas).
const RESERVA_MS = 90000;
function idDispositivo() {
  try {
    let v = localStorage.getItem("h19t_dispositivo");
    if (!v) { v = Math.random().toString(36).slice(2) + Date.now().toString(36); localStorage.setItem("h19t_dispositivo", v); }
    return v;
  } catch (e) { return "mem-" + Math.random().toString(36).slice(2); }
}

function ScoreRecordView({ torneoId, onExit, onCodigo }) {
  const [loading, setLoading] = useState(true);
  const [torneo, setTorneo] = useState(null);
  const [unidadId, setUnidadId] = useState(null);
  const [busqueda, setBusqueda] = useState("");
  const [autenticado, setAutenticado] = useState(false);
  const [passInput, setPassInput] = useState("");
  const [passError, setPassError] = useState(false);
  const [posInOrder, setPosInOrder] = useState(0);
  const [tab, setTab] = useState("marcar");
  const [pendingScore, setPendingScore] = useState({});
  const [miId] = useState(() => idDispositivo());
  const offsetRef = useRef(0);
  const [aviso, setAviso] = useState("");
  const [codInput, setCodInput] = useState("");
  const [codError, setCodError] = useState("");
  const [codBuscando, setCodBuscando] = useState(false);
  const [, setTick] = useState(0);

  useEffect(() => {
    const r = ref(db, `torneos/${torneoId}`);
    const unsub = onValue(r, snap => { setTorneo(snap.exists() ? conBestBall(snap.val()) : null); setLoading(false); });
    return () => unsub();
  }, [torneoId]);

  // Hora del servidor (para que los relojes de los celulares no afecten la caducidad de las reservas)
  useEffect(() => {
    const u = onValue(ref(db, ".info/serverTimeOffset"), snap => { offsetRef.current = snap.val() || 0; });
    return () => u();
  }, []);
  // Repinta cada 15 s para que una reserva caducada vuelva a aparecer en la lista
  useEffect(() => { const t = setInterval(() => setTick(x => x + 1), 15000); return () => clearInterval(t); }, []);

  const ahoraSrv = () => Date.now() + offsetRef.current;
  const rutaReserva = (id) => ref(db, `torneos/${torneoId}/unidades/${id}/anotador`);
  // Intenta reservar la unidad (atómico): falla si otro dispositivo la tiene reservada y vigente.
  const reservar = (id) => runTransaction(rutaReserva(id), cur => {
    if (cur && cur.id !== miId && ahoraSrv() - (cur.ts || 0) < RESERVA_MS) return; // abortar
    return { id: miId, ts: ahoraSrv() };
  }).then(r => r.committed).catch(() => false);
  const liberar = (id) => runTransaction(rutaReserva(id), cur => (cur && cur.id === miId) ? null : cur).catch(() => {});

  // Mientras hay una unidad elegida: latido cada 20 s y liberación al salir/cambiar de unidad
  useEffect(() => {
    if (!unidadId) return;
    const id = unidadId;
    const latido = setInterval(() => {
      reservar(id).then(ok => { if (!ok) { setAviso("Otra persona tomó este equipo. Elige de nuevo."); setUnidadId(null); setAutenticado(false); } });
    }, 20000);
    const alCerrar = () => { liberar(id); };
    window.addEventListener("pagehide", alCerrar);
    return () => { clearInterval(latido); window.removeEventListener("pagehide", alCerrar); liberar(id); };
  }, [unidadId]);

  if (loading) return <Spinner label="Conectando..." />;
  if (!torneo) return <Spinner label="Torneo no encontrado" />;

  const unidadesList = Object.values(torneo.unidades || {});
  // Entrar con el código de grupo (salida): lleva directo a la pantalla para anotar a todo el grupo
  const entrarConCodigo = () => {
    const c = codInput.trim().toUpperCase();
    if (!c || codBuscando) return;
    setCodBuscando(true); setCodError("");
    get(ref(db, `codigos/${c}`)).then(snap => {
      setCodBuscando(false);
      if (!snap.exists()) { setCodError("Código no encontrado. Verifica con el organizador."); return; }
      if (snap.val().torneoId !== torneoId) { setCodError("Ese código es de otro torneo."); return; }
      if (onCodigo) onCodigo(c);
    }).catch(() => { setCodBuscando(false); setCodError("No se pudo verificar el código."); });
  };
  // Si el torneo usa códigos de grupo, anotar por nombre ya no es válido: solo se entra con el código
  const soloCodigo = unidadesList.some(u => u.codigoGrupo);
  const libreParaMi = (u) => { const a = u.anotador; return !a || a.id === miId || ahoraSrv() - (a.ts || 0) >= RESERVA_MS; };

  // Paso 1: elegir a quién se le va a anotar el score
  if (!unidadId) {
    const disponibles = unidadesList.filter(libreParaMi);
    const ocupadas = unidadesList.length - disponibles.length;
    const filtradas = disponibles.filter(u =>
      u.nombre.toLowerCase().includes(busqueda.toLowerCase()) ||
      (u.jugadores||[]).some(j => j.name.toLowerCase().includes(busqueda.toLowerCase()))
    );
    return (
      <div style={{ ...appStyle, display:"flex", flexDirection:"column", padding:24, gap:14 }}>
        <AppLogo fontSize={38} style={{ textAlign:"center" }} />
        <div style={{ fontSize:13, color:D.textSub, textAlign:"center" }}>{torneo.nombre}</div>
        <div style={{ padding:12, border:`1px solid ${D.gold}`, borderRadius:12, background:D.goldDim, display:"flex", flexDirection:"column", gap:8 }}>
          <div style={{ fontSize:14, fontWeight:800, textAlign:"center", color:D.gold }}>Entrar con el código de tu grupo</div>
          <input value={codInput} onChange={e => { setCodInput(e.target.value.toUpperCase()); setCodError(""); }} onKeyDown={e => { if (e.key === "Enter") entrarConCodigo(); }} placeholder="Código" maxLength={8}
            style={{ width:"100%", padding:12, border:`1px solid ${codError?D.danger:D.border}`, borderRadius:12, background:D.surface, color:D.text, fontSize:20, textAlign:"center", letterSpacing:4, fontWeight:700, boxSizing:"border-box" }} />
          {codError && <div style={{ color:D.danger, fontSize:12, fontWeight:700, textAlign:"center" }}>{codError}</div>}
          <Btn onClick={entrarConCodigo} disabled={!codInput.trim() || codBuscando}>{codBuscando ? "Verificando..." : "Entrar a mi grupo"}</Btn>
        </div>
        {!soloCodigo && <div style={{ fontSize:14, fontWeight:700, textAlign:"center", marginBottom:4 }}>…o elige a quién le vas a anotar el score</div>}
        {!soloCodigo && <input value={busqueda} onChange={e=>setBusqueda(e.target.value)} placeholder="Buscar equipo o jugador..." style={{ width:"100%", padding:"10px 12px", border:`1px solid ${D.border}`, borderRadius:10, background:D.surface, color:D.text, fontSize:14, boxSizing:"border-box" }} />}
        {aviso && <div style={{ padding:"8px 12px", borderRadius:10, background:D.redBg, border:`1px solid ${D.danger}`, color:D.danger, fontSize:12, fontWeight:700, textAlign:"center" }}>{aviso}</div>}
        {!soloCodigo && (<>
        <div style={{ maxHeight:360, overflowY:"auto", border:`1px solid ${D.border}`, borderRadius:12 }}>
          {filtradas.map(u => (
            <div key={u.id} onClick={() => { setAviso(""); reservar(u.id).then(ok => { if (ok) { setUnidadId(u.id); setPassInput(""); setPassError(false); } else setAviso("Alguien más ya está anotando a este equipo. Elige otro."); }); }} style={{ padding:"10px 12px", borderBottom:`1px solid ${D.border}`, cursor:"pointer" }}>
              <div style={{ fontSize:14, fontWeight:700 }}>{u.nombre}</div>
              {u.jugadores && u.jugadores.length>1 && <div style={{ fontSize:11, color:D.textSub }}>{u.jugadores.map(j=>j.name).join(", ")}</div>}
            </div>
          ))}
          {filtradas.length===0 && <div style={{ padding:14, textAlign:"center", color:D.textSub, fontSize:13 }}>Sin resultados</div>}
        </div>
        {ocupadas > 0 && <div style={{ fontSize:11, color:D.textDim, textAlign:"center" }}>{ocupadas} equipo{ocupadas!==1?"s":""} {ocupadas!==1?"ya están":"ya está"} siendo anotado{ocupadas!==1?"s":""} por otra persona y no aparece{ocupadas!==1?"n":""} en la lista.</div>}
        </>)}
        <button onClick={onExit} style={{ fontSize:13, color:D.textSub, background:"none", border:"none", cursor:"pointer", textAlign:"center" }}><ChevronLeft size={14}/> Volver</button>
      </div>
    );
  }

  const unidad = torneo.unidades[unidadId];
  if (!unidad) return <Spinner label="Unidad no encontrada" />;
  const esEquipo = unidad.jugadores && unidad.jugadores.length > 1;

  // Paso 2: confirmar escribiendo el nombre del equipo/jugador — hace de "contraseña",
  // ya no se reparte un código aleatorio por equipo.
  if (!autenticado) {
    const intentar = () => {
      if (passInput.trim().toLowerCase() === unidad.nombre.trim().toLowerCase()) { setAutenticado(true); setPassError(false); }
      else setPassError(true);
    };
    return (
      <div style={{ ...appStyle, display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", padding:24, gap:14 }}>
        <AppLogo fontSize={38} />
        <div style={{ fontSize:19, fontWeight:900, color:D.gold, textAlign:"center" }}>{unidad.nombre}</div>
        {esEquipo && <div style={{ fontSize:12, color:D.textSub, textAlign:"center" }}>{unidad.jugadores.map(j=>j.name).join(", ")}</div>}
        <div style={{ fontSize:13, color:D.textSub, textAlign:"center" }}>Para confirmar, escribe el nombre {esEquipo ? "del equipo" : "del jugador"}</div>
        <input value={passInput} onChange={e=>setPassInput(e.target.value)} placeholder={unidad.nombre} onKeyDown={e=>{ if (e.key==="Enter") intentar(); }}
          style={{ width:"100%", padding:14, border:`1px solid ${passError?D.danger:D.border}`, borderRadius:12, background:D.surface, color:D.text, fontSize:16, textAlign:"center", fontWeight:700, boxSizing:"border-box" }} />
        {passError && <div style={{ color:D.danger, fontSize:13 }}>No coincide, intenta de nuevo</div>}
        <Btn onClick={intentar}>Entrar</Btn>
        <button onClick={() => { setUnidadId(null); setPassInput(""); setPassError(false); }} style={{ fontSize:13, color:D.textSub, background:"none", border:"none", cursor:"pointer" }}><ChevronLeft size={14}/> Elegir otro</button>
      </div>
    );
  }

  // Paso 3: capturar el score, hoyo por hoyo — igual que antes, solo que directo sobre su propia unidad
  const pares = torneo.pares;
  const startIdx = unidad.hoyoSalida ?? 0;
  const holeOrder = pares.map((_, i) => (startIdx + i) % pares.length);
  const hole = holeOrder[posInOrder] ?? startIdx;
  const par = pares[hole];
  const tee = teeColor(torneo.campo, hole);
  const teeSt = teeStyle(tee);
  const campoNombre = CAMPOS[torneo.campo]?.nombre || torneo.campo;

  const setScoreJugador = (uid, jid, delta) => {
    setPendingScore(prev => {
      const k = `${uid}:${jid}:${hole}`;
      const raw = torneo.unidades[uid]?.scoresJugadores?.[jid]?.[hole];
      const base = prev[k] !== undefined ? prev[k] : (raw === undefined ? null : raw);
      const val = nuevoScoreBB(base, delta, par);
      set(ref(db, `torneos/${torneoId}/unidades/${uid}/scoresJugadores/${jid}/${hole}`), val);
      return { ...prev, [k]: val };
    });
  };
  const setScore = (delta) => {
    setPendingScore(prev => {
      const base = prev[hole] !== undefined ? prev[hole] : (unidad.scores?.[hole] ?? null);
      const val = base === null ? Math.max(1, delta > 0 ? par : par - 1) : Math.max(1, base + delta);
      set(ref(db, `torneos/${torneoId}/unidades/${unidadId}/scores/${hole}`), val);
      return { ...prev, [hole]: val };
    });
  };
  const irAHoyo = (nuevaPos) => { setPosInOrder(nuevaPos); }; // saltar un hoyo NO guarda nada
  const cambiarTab = (k) => { setTab(k); };
  const miScore = pendingScore[hole] !== undefined ? pendingScore[hole] : (unidad.scores || [])[hole];

  return (
    <div style={appStyle}>
      <div style={{ background:"rgba(255,255,255,0.7)", backdropFilter:GLASS_BLUR_HEADER, WebkitBackdropFilter:GLASS_BLUR_HEADER, borderBottom:`1px solid ${D.border}`, boxShadow:"0 1px 0 rgba(255,255,255,0.5) inset", padding:"14px 16px" }}>
        <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between" }}>
          <div style={{ display:"flex", alignItems:"center", gap:8 }}>
            <AppLogo fontSize={23} />
            <EncabezadoLogos torneo={torneo} height={32} side="campo" />
          </div>
          <div style={{ display:"flex", gap:6, alignItems:"center" }}><AyudaTutorial tipo="score" /><button onClick={onExit} style={{ fontSize:11, color:D.textSub, background:"none", border:`1px solid ${D.border}`, borderRadius:8, padding:"5px 10px", cursor:"pointer" }}>Salir</button></div>
        </div>
        <div style={{ fontSize:12, color:D.textSub, marginTop:2 }}>{torneo.nombre} · {campoNombre}</div>
      </div>

      <div style={{ padding:"12px 12px 4px" }}>
        <Card style={{ textAlign:"center" }}>
          <div style={{ fontSize:11, color:D.textSub, letterSpacing:1, textTransform:"uppercase" }}>Anotando para</div>
          <div style={{ fontSize:18, fontWeight:900, color:D.gold }}>{unidad.nombre}</div>
          {esEquipo && <div style={{ fontSize:11, color:D.textSub }}>{unidad.jugadores.map(j=>j.name).join(", ")}</div>}
          <div style={{ fontSize:11, color:D.textSub, marginTop:2 }}>Hoyo de salida {unidad.hoyoSalida+1}{unidad.horaSalida ? ` · Tee time ${unidad.horaSalida}` : ""}{esBestBall(torneo) ? " · Best Ball" : ` · HC aplicado ${unidad.hcAplicado}`}</div>
        </Card>
      </div>

      {torneo.status === "finalizada" ? (
        <div style={{ padding:"0 12px 32px" }}>
          <div style={{ display:"flex", alignItems:"center", justifyContent:"center", gap:6, padding:"8px 0 16px", color:D.success, fontWeight:700 }}><Flag size={16}/> El torneo ha finalizado</div>
          <TablaPosiciones torneo={torneo} highlightId={unidadId} />
          <TarjetaHoyoPorHoyo torneo={torneo} />
<TarjetaBestBall torneo={torneo} />
          {hayOyesJugador(torneo) && <OyesLiveView torneo={torneo} maxFilas={10} />}
        </div>
      ) : (
        <div style={{ padding:"0 12px 96px" }}>
          <BottomNav tabs={[{key:"marcar",icon:<Pencil size={16}/>,label:"Anotar"},{key:"pos",icon:<Trophy size={16}/>,label:"En vivo"}]} active={tab} onChange={cambiarTab} />

          <div key={tab} className="h19-tab-panel">
          {tab === "marcar" && (
            <Card>
              <SLabel>Hoyo por hoyo</SLabel>
              <div style={{ display:"flex", alignItems:"center", justifyContent:"center", gap:10, marginBottom:10 }}>
                <button onClick={() => irAHoyo(Math.max(0,posInOrder-1))} disabled={posInOrder===0} style={{ width:36,height:36,borderRadius:"50%",border:`1px solid ${D.border}`,background:"transparent",color:D.text,cursor:"pointer",display:"flex",alignItems:"center",justifyContent:"center",opacity:posInOrder===0?0.3:1 }}><ChevronLeft size={18}/></button>
                <div style={{ textAlign:"center", minWidth:100 }}>
                  <div style={{ fontSize:20, fontWeight:900 }}>Hoyo {hole+1}</div>
                  <div style={{ fontSize:12, color:D.gold, fontWeight:700 }}>PAR {par}</div>
                  <div style={{ fontSize:10, color:D.textDim, marginTop:2 }}>{posInOrder+1}/{pares.length} de la ronda</div>
                  {teeSt && <div style={{ display:"inline-block", marginTop:4, padding:"2px 8px", borderRadius:10, fontSize:9, fontWeight:700, background:teeSt.bg, color:teeSt.fg, border:`1px solid ${teeSt.border}` }}><Flag size={11} style={{display:"inline",verticalAlign:"-2px",marginRight:3}}/>Tee {tee}</div>}
                </div>
                <div style={{ width:36, height:36 }} />
              </div>
              {esBestBall(torneo) ? (
                <>
                  <FilasBestBall torneo={torneo} unidades={[unidad]} hole={hole} par={par} pendingScore={pendingScore} onScore={setScoreJugador} />
                  {posInOrder===pares.length-1
                    ? <BloqueUltimoHoyoGrupo torneoId={torneoId} unidades={[unidad]} pares={pares} pendingScore={pendingScore} holeOrder={holeOrder} bestBall />
                    : <button onClick={() => irAHoyo(Math.min(pares.length-1,posInOrder+1))} style={{ width:"100%", marginTop:14, padding:"16px 12px", borderRadius:14, border:`2px solid ${D.gold}`, background:D.goldDim, color:D.gold, cursor:"pointer", fontSize:19, fontWeight:900, display:"flex", alignItems:"center", justifyContent:"center", gap:8 }}>Siguiente hoyo <ChevronRight size={30} strokeWidth={3}/></button>}
                </>
              ) : (<>
              <div style={{ display:"flex", alignItems:"center", justifyContent:"center", gap:20 }}>
                <button onClick={() => setScore(-1)} style={{ width:52,height:52,borderRadius:"50%",border:`1px solid ${D.border}`,background:D.surface,color:D.text,cursor:"pointer",fontSize:28,display:"flex",alignItems:"center",justifyContent:"center" }}>−</button>
                <div key={`miScore-${hole}-${miScore}`} style={{ width:60, textAlign:"center", fontSize:38, fontFamily:FONT_DISPLAY, fontWeight:700 }}><CountUp value={miScore ?? 0} duration={280} /></div>
                <button onClick={() => setScore(1)} style={{ width:52,height:52,borderRadius:"50%",border:`1px solid ${D.gold}`,background:D.goldDim,color:D.gold,cursor:"pointer",fontSize:28,display:"flex",alignItems:"center",justifyContent:"center" }}>+</button>
              </div>
              <div style={{ textAlign:"center", fontSize:13, fontWeight:700, marginTop:12, color:miScore==null?D.danger:D.success }}>{miScore==null ? "Sin anotar — toca + o − para registrar el score" : "✓ Score guardado"}</div>
              {posInOrder===pares.length-1 ? <BloqueUltimoHoyo torneoId={torneoId} unidadObj={unidad} pares={pares} pendingScore={pendingScore} holeOrder={holeOrder} /> : <button onClick={() => irAHoyo(Math.min(pares.length-1,posInOrder+1))} style={{ width:"100%", marginTop:14, padding:"16px 12px", borderRadius:14, border:`2px solid ${D.gold}`, background:D.goldDim, color:D.gold, cursor:"pointer", fontSize:19, fontWeight:900, display:"flex", alignItems:"center", justifyContent:"center", gap:8, opacity:posInOrder===pares.length-1?0.35:1 }}><>Siguiente hoyo <ChevronRight size={30} strokeWidth={3}/></></button>}
              </>)}
            </Card>
          )}
          {tab === "pos" && (
            <>
              <TablaPosiciones torneo={torneo} highlightId={unidadId} />
              <TarjetaHoyoPorHoyo torneo={torneo} />
<TarjetaBestBall torneo={torneo} />
              {hayOyesJugador(torneo) && <OyesLiveView torneo={torneo} maxFilas={10} />}
            </>
          )}
          </div>
        </div>
      )}
    </div>
  );
}

// ─── ANOTACIÓN DE O'YES (protegida por contraseña) ─
function OyesRecordView({ torneoId, onExit, admin = false }) {
  const [torneo, setTorneo] = useState(null);
  const [loading, setLoading] = useState(true);
  const [autenticado, setAutenticado] = useState(!!admin); // el administrador entra sin contraseña
  const [passInput, setPassInput] = useState("");
  const [passError, setPassError] = useState(false);
  const [jugadorId, setJugadorId] = useState("");
  const [hole, setHole] = useState("");
  const [cm, setCm] = useState("");
  const [holeInOne, setHoleInOne] = useState(false);
  const [busqueda, setBusqueda] = useState("");
  const [confirmDeleteEntry, setConfirmDeleteEntry] = useState(null);
  const [okMsg, setOkMsg] = useState("");
  const [sortBy, setSortBy] = useState("reciente");

  useEffect(() => {
    const r = ref(db, `torneos/${torneoId}`);
    const unsub = onValue(r, snap => { setTorneo(snap.exists() ? conBestBall(snap.val()) : null); setLoading(false); });
    return () => unsub();
  }, [torneoId]);

  if (loading) return <Spinner label="Conectando..." />;
  if (!torneo) return <Spinner label="Torneo no encontrado" />;
  if (!admin && (!torneo.oyes || !torneo.oyes.password)) {
    return (
      <div style={{ ...appStyle, display:"flex", alignItems:"center", justifyContent:"center", flexDirection:"column", gap:12, padding:24, textAlign:"center" }}>
        <Target size={32} color={D.gold}/>
        <div style={{ color:D.textSub }}>Este torneo aún no tiene configurada la anotación de O'Yes.</div>
        <button onClick={onExit} style={{ fontSize:13, color:D.textSub, background:"none", border:"none", cursor:"pointer" }}><ChevronLeft size={14}/> Volver</button>
      </div>
    );
  }

  if (!autenticado) {
    return (
      <div style={{ ...appStyle, display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", padding:24, gap:14 }}>
        <div style={{ fontFamily:FONT_DISPLAY, fontSize:40, fontWeight:700, color:D.gold, display:"flex", alignItems:"center", gap:10, justifyContent:"center" }}><Target size={34}/> O'Yes</div>
        <div style={{ fontSize:14, color:D.textSub, marginBottom:4, textAlign:"center" }}>{torneo.nombre}</div>
        <div style={{ fontSize:13, color:D.textSub, marginBottom:8 }}>Ingresa la contraseña de anotación</div>
        <input type="password" value={passInput} onChange={e=>setPassInput(e.target.value)} placeholder="Contraseña" maxLength={8}
          style={{ width:"100%", padding:14, border:`1px solid ${passError?D.danger:D.border}`, borderRadius:12, background:D.surface, color:D.text, fontSize:20, textAlign:"center", letterSpacing:4, fontWeight:700 }} />
        {passError && <div style={{ color:D.danger, fontSize:13 }}>Contraseña incorrecta</div>}
        <Btn onClick={() => { if (passInput.trim().toUpperCase()===torneo.oyes.password) { setAutenticado(true); setPassError(false); } else setPassError(true); }}>Entrar</Btn>
        <button onClick={onExit} style={{ fontSize:13, color:D.textSub, background:"none", border:"none", cursor:"pointer" }}><ChevronLeft size={14}/> Volver</button>
      </div>
    );
  }

  const opcionesHoyo = opcionesHoyoOyes(torneo);
  // Búsqueda: solo dígitos (1, 2, 10...) = número de equipo exacto; texto = nombre del jugador o del equipo.
  const qBusq = busqueda.trim().toLowerCase();
  const jugadores = todosLosJugadores(torneo).filter(j => {
    if (!qBusq) return true;
    if (/^\d+$/.test(qBusq)) return j.unidadId === `U${parseInt(qBusq, 10)}`;
    return j.name.toLowerCase().includes(qBusq) || (j.unidadNombre||"").toLowerCase().includes(qBusq);
  });
  const entradas = Object.entries(torneo.oyesEntradas || {}).sort((a,b) => {
    if (sortBy==="distancia") return a[1].cm - b[1].cm;
    if (sortBy==="jugador") return a[1].jugadorNombre.localeCompare(b[1].jugadorNombre) || a[1].cm - b[1].cm;
    if (sortBy==="hoyo") return (a[1].holeJugado ?? a[1].holeFisico) - (b[1].holeJugado ?? b[1].holeFisico) || a[1].cm - b[1].cm;
    return (b[1].ts||0)-(a[1].ts||0);
  });

  const anotar = () => {
    const cmFinal = holeInOne ? 0 : parseFloat(cm);
    if (!jugadorId || !hole || isNaN(cmFinal) || cmFinal<0 || (!holeInOne && cm==="")) return;
    const jug = todosLosJugadores(torneo).find(j=>j.id===parseInt(jugadorId) || j.id===jugadorId);
    if (!jug) return;
    const id = `E${Date.now()}`;
    set(ref(db, `torneos/${torneoId}/oyesEntradas/${id}`), {
      jugadorId: jug.id, jugadorNombre: jug.name, unidadNombre: jug.unidadNombre,
      holeFisico: hoyoFisicoDesdeJugado(torneo, parseInt(hole)), holeJugado: parseInt(hole),
      cm: Math.round(cmFinal*100)/100, ts: Date.now(),
    }).then(() => { setOkMsg(`${jug.name} — ${holeInOne ? "Hole in One" : cm+"cm"} en hoyo ${hole}`); setTimeout(()=>setOkMsg(""),2500); setCm(""); setHoleInOne(false); });
  };

  return (
    <div style={appStyle}>
      <div style={{ background:"rgba(255,255,255,0.7)", backdropFilter:GLASS_BLUR_HEADER, WebkitBackdropFilter:GLASS_BLUR_HEADER, borderBottom:`1px solid ${D.border}`, boxShadow:"0 1px 0 rgba(255,255,255,0.5) inset", padding:"14px 16px" }}>
        <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between" }}>
          <div style={{ fontFamily:FONT_DISPLAY, fontSize:21, fontWeight:700, color:D.gold, display:"flex", alignItems:"center", gap:8 }}><Target size={19}/> Anotar O'Yes</div>
          <div style={{ display:"flex", gap:6, alignItems:"center" }}><AyudaTutorial tipo="oyes" /><button onClick={onExit} style={{ fontSize:11, color:D.textSub, background:"none", border:`1px solid ${D.border}`, borderRadius:8, padding:"5px 10px", cursor:"pointer" }}>{admin ? "Volver" : "Salir"}</button></div>
        </div>
        <div style={{ fontSize:12, color:D.textSub, marginTop:2 }}>{torneo.nombre}</div>
      </div>
      <div style={{ padding:"12px 12px 32px" }}>
        {okMsg && <div style={{ display:"flex", alignItems:"center", justifyContent:"center", gap:6, padding:"8px 12px", background:D.greenBg, border:`1px solid ${D.success}`, borderRadius:10, color:D.success, fontSize:12, textAlign:"center", fontWeight:600, marginBottom:10 }}><Check size={14}/>{okMsg}</div>}
        <Card>
          <SLabel>Nueva anotación</SLabel>
          <div style={{ fontSize:11, color:D.textSub, marginBottom:6 }}>Jugador</div>
          <input value={busqueda} onChange={e=>setBusqueda(e.target.value)} placeholder="Buscar por nombre o número de equipo (1, 2, 10...)" style={{ width:"100%", padding:"9px 12px", border:`1px solid ${D.border}`, borderRadius:10, background:D.surface, color:D.text, fontSize:14, boxSizing:"border-box", marginBottom:8 }} />
          <div style={{ maxHeight:210, overflowY:"auto", border:`1px solid ${D.border}`, borderRadius:10, marginBottom:12 }}>
            {jugadores.map(j => (
              <div key={j.id} onClick={() => setJugadorId(String(j.id))} style={{ display:"flex", alignItems:"center", gap:8, padding:"8px 10px", background:String(jugadorId)===String(j.id)?D.goldDim:"transparent", cursor:"pointer", borderBottom:`1px solid ${D.border}` }}>
                <Avatar name={j.name} id={j.id} size={24} />
                <div style={{ flex:1, fontSize:13, fontWeight:600 }}>{j.name}</div>
                <div style={{ fontSize:10, color:D.textSub }}>{/^U\d+$/.test(String(j.unidadId)) ? `#${String(j.unidadId).slice(1)} · ` : ""}{j.unidadNombre}</div>
              </div>
            ))}
            {jugadores.length===0 && <div style={{ padding:12, textAlign:"center", color:D.textSub, fontSize:12 }}>Sin resultados</div>}
          </div>
          <div style={{ fontSize:11, color:D.textSub, marginBottom:6 }}>Hoyo</div>
          <div style={{ display:"flex", flexWrap:"wrap", gap:8, marginBottom:12 }}>
            {opcionesHoyo.map(opt => (
              <button key={opt.jugado} onClick={() => setHole(String(opt.jugado))} style={{ padding:"8px 14px", border:`1px solid ${String(hole)===String(opt.jugado)?D.gold:D.border}`, borderRadius:10, background:String(hole)===String(opt.jugado)?D.goldDim:"transparent", color:String(hole)===String(opt.jugado)?D.gold:D.textSub, fontSize:13, fontWeight:700, cursor:"pointer" }}>{opt.label}</button>
            ))}
          </div>
          <div style={{ fontSize:11, color:D.textSub, marginBottom:6 }}>Distancia</div>
          <button onClick={() => { setHoleInOne(v => !v); setCm(""); }} style={{ display:"flex", alignItems:"center", gap:8, width:"100%", padding:"10px 12px", border:`1px solid ${holeInOne?D.gold:D.border}`, borderRadius:10, background:holeInOne?D.goldDim:"transparent", color:holeInOne?D.gold:D.textSub, fontSize:13, fontWeight:700, cursor:"pointer", marginBottom:10, boxSizing:"border-box" }}>
            <div style={{ width:18,height:18,borderRadius:5,border:`2px solid ${holeInOne?D.gold:D.border}`,background:holeInOne?D.gold:"transparent",display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0 }}>{holeInOne && <Check size={12} color="#fff"/>}</div>
            <Sparkles size={14}/> Hole in One
          </button>
          {holeInOne ? (
            <div style={{ textAlign:"center", padding:"10px 12px", background:D.goldDim, border:`1px solid ${D.gold}`, borderRadius:10, color:D.gold, fontSize:13, fontWeight:700, marginBottom:14 }}>Se guardará como 0.00 cm (Hole in One)</div>
          ) : (
            <input type="number" min="0" step="0.01" value={cm} onChange={e=>setCm(e.target.value)} placeholder="Distancia en centímetros, ej. 245 o 245.5" style={{ width:"100%", padding:"10px 12px", border:`1px solid ${D.border}`, borderRadius:10, background:D.surface, color:D.text, fontSize:18, fontWeight:700, textAlign:"center", boxSizing:"border-box", marginBottom:14 }} />
          )}
          <Btn onClick={anotar} disabled={!jugadorId||!hole||(!holeInOne && cm==="")}><Target size={16}/> Guardar anotación</Btn>
        </Card>

        <Card>
          <SLabel>Todas las anotaciones ({entradas.length})</SLabel>
          <div style={{ display:"flex", flexWrap:"wrap", gap:6, marginBottom:10 }}>
            {[
              {key:"reciente", icon:<Clock size={13}/>, label:"Reciente"},
              {key:"distancia", icon:<Ruler size={13}/>, label:"Distancia"},
              {key:"jugador", icon:<User size={13}/>, label:"Jugador"},
              {key:"hoyo", icon:<Flag size={13}/>, label:"Hoyo"},
            ].map(o => (
              <button key={o.key} onClick={() => setSortBy(o.key)} style={{ padding:"6px 12px", border:`1px solid ${sortBy===o.key?D.gold:D.border}`, borderRadius:20, background:sortBy===o.key?D.goldDim:"transparent", color:sortBy===o.key?D.gold:D.textSub, fontSize:12, fontWeight:700, cursor:"pointer" }}>{o.label}</button>
            ))}
          </div>
          <div style={{ maxHeight:420, overflowY:"auto" }}>
          {entradas.length===0 && <div style={{ textAlign:"center", color:D.textSub, padding:12, fontSize:13 }}>Aún no hay anotaciones</div>}
          {entradas.map(([id, e]) => (
            <div key={id} style={{ display:"flex", alignItems:"center", gap:8, padding:"8px 0", borderBottom:`1px solid ${D.border}` }}>
              <Avatar name={e.jugadorNombre} id={e.jugadorId} size={26} />
              <div style={{ flex:1 }}>
                <div style={{ fontSize:12, fontWeight:600 }}>{e.jugadorNombre}</div>
                <div style={{ fontSize:10, color:D.textSub }}>Hoyo {e.holeJugado ?? e.holeFisico} · {e.unidadNombre}</div>
              </div>
              <div style={{ fontSize:14, fontWeight:900, color:D.gold, marginRight:6 }}>{fmtCm(e.cm)} cm</div>
              {confirmDeleteEntry===id ? (
                <div style={{ display:"flex", gap:4 }}>
                  <button onClick={() => { remove(ref(db, `torneos/${torneoId}/oyesEntradas/${id}`)); setConfirmDeleteEntry(null); }} style={{ padding:"4px 8px", border:`1px solid ${D.danger}`, borderRadius:8, background:D.redBg, color:D.danger, fontSize:10, fontWeight:700, cursor:"pointer" }}>Sí</button>
                  <button onClick={() => setConfirmDeleteEntry(null)} style={{ padding:"4px 8px", border:`1px solid ${D.border}`, borderRadius:8, background:"transparent", color:D.textSub, fontSize:10, cursor:"pointer" }}>No</button>
                </div>
              ) : (
                <button onClick={() => setConfirmDeleteEntry(id)} style={{ padding:"4px 8px", border:`1px solid ${D.danger}44`, borderRadius:8, background:"transparent", color:D.danger, fontSize:11, cursor:"pointer" }}><X size={14}/></button>
              )}
            </div>
          ))}
          </div>
        </Card>
      </div>
    </div>
  );
}
export default function H19T() {
  const [mode, setMode] = useState(null);
  const [pinInput, setPinInput] = useState("");
  const [pinError, setPinError] = useState(false);
  const [codigoInput, setCodigoInput] = useState("");
  const [torneoInput, setTorneoInput] = useState("");
  const [activeCodigo, setActiveCodigo] = useState(null);
  const [activeTorneoId, setActiveTorneoId] = useState(null);
  const [activeVista, setActiveVista] = useState("todo");
  const [activeOyesTorneo, setActiveOyesTorneo] = useState(null);
  const [torneosActivos, setTorneosActivos] = useState([]);
  const [pickFor, setPickFor] = useState(null); // "spectator" | "score" | "oyes" — qué hacer tras elegir el torneo
  const [scoreTorneoId, setScoreTorneoId] = useState(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const eq = params.get("equipo");
    const tr = params.get("torneo");
    const vt = params.get("vista");
    const oy = params.get("oyes");
    if (eq) { setActiveCodigo(eq.toUpperCase()); setMode("team"); }
    else if (oy) { setActiveOyesTorneo(oy.trim().toUpperCase()); setMode("oyes"); }
    else if (tr) { setActiveTorneoId(tr.trim().toUpperCase()); if (vt) setActiveVista(vt); setMode("spectator"); }
    else setMode("home");
  }, []);

  // Torneos "en juego" ahora mismo — permite elegir desde la propia app en lugar de
  // tener que compartir un link o código por torneo.
  useEffect(() => {
    const tRef = ref(db, "torneos");
    const unsub = onValue(tRef, snap => {
      if (snap.exists()) {
        const data = snap.val();
        setTorneosActivos(Object.entries(data).filter(([,t]) => t.status === "en_juego").map(([id,t]) => ({ id, nombre:t.nombre, campo:t.campo, createdAt:t.createdAt||0 })).sort((a,b) => b.createdAt - a.createdAt));
      } else setTorneosActivos([]);
    });
    return () => unsub();
  }, []);

  // Encamina según el botón presionado: si hay un solo torneo en juego entra directo;
  // si hay varios, muestra la lista para elegir; si no hay ninguno, deja elegir manualmente.
  const iniciarFlujo = (tipo) => {
    // Ver torneo en vivo siempre muestra la lista (para elegir cuál), aunque haya uno solo
    if (tipo !== "spectator" && torneosActivos.length === 1) { seleccionarTorneoPara(tipo, torneosActivos[0].id); return; }
    setPickFor(tipo);
    setMode("torneo-pick");
  };
  const seleccionarTorneoPara = (tipo, tId) => {
    if (tipo === "spectator") { window.history.replaceState({},"",`${window.location.pathname}?torneo=${tId}`); setActiveTorneoId(tId); setActiveVista("todo"); setMode("spectator"); }
    else if (tipo === "score") { setScoreTorneoId(tId); setMode("score"); }
    else if (tipo === "oyes") { window.history.replaceState({},"",`${window.location.pathname}?oyes=${tId}`); setActiveOyesTorneo(tId); setMode("oyes"); }
  };

  if (mode === null) return <Spinner label="Cargando H19T..." />;
  if (mode === "team" && activeCodigo) return <TeamPlayView codigo={activeCodigo} onExit={() => { setMode("home"); window.history.replaceState({},"",window.location.pathname); }} />;
  if (mode === "spectator" && activeTorneoId) return <SpectatorTorneoView torneoId={activeTorneoId} vistaInicial={activeVista} onExit={() => { setMode("home"); window.history.replaceState({},"",window.location.pathname); }} />;
  if (mode === "oyes" && activeOyesTorneo) return <OyesRecordView torneoId={activeOyesTorneo} onExit={() => { setMode("home"); window.history.replaceState({},"",window.location.pathname); }} />;
  if (mode === "score" && scoreTorneoId) return <ScoreRecordView torneoId={scoreTorneoId} onExit={() => { setMode("home"); setScoreTorneoId(null); }} onCodigo={(c) => { window.history.replaceState({},"",`${window.location.pathname}?equipo=${c}`); setActiveCodigo(c); setScoreTorneoId(null); setMode("team"); }} />;

  if (mode === "torneo-pick") {
    const titulo = pickFor==="spectator" ? "Ver torneo en vivo" : pickFor==="score" ? "Registro de Score" : "Registro de O'Yes";
    const icono = pickFor==="spectator" ? <Eye size={32} color={D.gold}/> : pickFor==="score" ? <Pencil size={32} color={D.gold}/> : <Target size={32} color={D.gold}/>;
    return (
      <div style={{ ...appStyle, display:"flex", flexDirection:"column", padding:24, gap:14 }}>
        <div style={{ textAlign:"center" }}>{icono}</div>
        <div style={{ fontSize:18, fontWeight:900, textAlign:"center" }}>{titulo}</div>
        <div style={{ fontSize:13, color:D.textSub, textAlign:"center", marginBottom:4 }}>{torneosActivos.length>0 ? "Elige el torneo" : "No hay torneos activos en este momento"}</div>
        {torneosActivos.length>0 && (
          <div style={{ display:"flex", flexDirection:"column", gap:8 }}>
            {torneosActivos.map(t => (
              <button key={t.id} onClick={() => seleccionarTorneoPara(pickFor, t.id)} style={{ width:"100%", padding:"14px 16px", border:`1px solid ${D.border}`, borderRadius:12, background:D.surface, color:D.text, fontSize:14, fontWeight:700, cursor:"pointer", textAlign:"left" }}>
                {t.nombre}
                <div style={{ fontSize:11, fontWeight:400, color:D.textSub, marginTop:2 }}>{CAMPOS[t.campo]?.nombre || t.campo}</div>
              </button>
            ))}
          </div>
        )}
        <div style={{ textAlign:"center", marginTop:torneosActivos.length>0?4:0 }}>
          <button onClick={() => { setMode(pickFor==="spectator" ? "torneo-input" : pickFor==="score" ? "codigo-input" : "home"); }} style={{ fontSize:12, color:D.textSub, background:"none", border:"none", cursor:"pointer", textDecoration:"underline" }}>
            {pickFor==="oyes" ? "Volver" : "¿Prefieres ingresar el código manualmente?"}
          </button>
        </div>
        <button onClick={() => setMode("home")} style={{ fontSize:13, color:D.textSub, background:"none", border:"none", cursor:"pointer", textAlign:"center" }}><ChevronLeft size={14}/> Volver al inicio</button>
      </div>
    );
  }

  if (mode === "home") {
    return (
      <div style={{ ...appStyle, display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", padding:24, gap:16 }}>
        <AppLogo fontSize={68} style={{ letterSpacing:-2, textAlign:"center" }} />
        <div style={{ fontSize:12, color:D.textSub, letterSpacing:3, textTransform:"uppercase", marginBottom:16 }}>Club de Golf</div>
        <Btn onClick={() => setMode("pin")}><User size={16}/> Entrar como Admin</Btn>
        <Btn outline onClick={() => iniciarFlujo("score")}><Pencil size={16}/> Registro de Score</Btn>
        <Btn outline onClick={() => iniciarFlujo("oyes")}><Target size={16}/> Registro de O'Yes</Btn>
        <Btn outline onClick={() => iniciarFlujo("spectator")}><Eye size={16}/> Ver torneo en vivo</Btn>
      </div>
    );
  }

  if (mode === "pin") {
    return (
      <div style={{ ...appStyle, display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", padding:24, gap:14 }}>
        <AppLogo fontSize={38} style={{ textAlign:"center" }} />
        <div style={{ fontSize:14, color:D.textSub, marginBottom:8 }}>Ingresa tu PIN de administrador</div>
        <input type="password" value={pinInput} onChange={e => setPinInput(e.target.value)} placeholder="PIN" maxLength={6}
          style={{ width:"100%", padding:14, border:`1px solid ${pinError?D.danger:D.border}`, borderRadius:12, background:D.surface, color:D.text, fontSize:22, textAlign:"center", letterSpacing:8, fontWeight:700 }} />
        {pinError && <div style={{ color:D.danger, fontSize:13 }}>PIN incorrecto</div>}
        <Btn onClick={() => { if (pinInput===ADMIN_PIN) { setMode("admin"); setPinError(false); } else setPinError(true); }}>Entrar</Btn>
        <button onClick={() => { setMode("home"); setPinInput(""); setPinError(false); }} style={{ fontSize:13, color:D.textSub, background:"none", border:"none", cursor:"pointer" }}><ChevronLeft size={14}/> Volver</button>
      </div>
    );
  }

  if (mode === "codigo-input") {
    return (
      <div style={{ ...appStyle, display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", padding:24, gap:14 }}>
        <AppLogo fontSize={38} />
        <div style={{ fontSize:14, color:D.textSub, marginBottom:8, textAlign:"center" }}>Ingresa el código de tu equipo</div>
        <input value={codigoInput} onChange={e => setCodigoInput(e.target.value.toUpperCase())} placeholder="Código" maxLength={8}
          style={{ width:"100%", padding:14, border:`1px solid ${D.border}`, borderRadius:12, background:D.surface, color:D.text, fontSize:20, textAlign:"center", letterSpacing:4, fontWeight:700 }} />
        <Btn onClick={() => { if (codigoInput.trim()) { const c = codigoInput.trim(); window.history.replaceState({},"",`${window.location.pathname}?equipo=${c}`); setActiveCodigo(c); setMode("team"); } }}>Entrar</Btn>
        <button onClick={() => setMode("home")} style={{ fontSize:13, color:D.textSub, background:"none", border:"none", cursor:"pointer" }}><ChevronLeft size={14}/> Volver</button>
      </div>
    );
  }

  if (mode === "torneo-input") {
    return (
      <div style={{ ...appStyle, display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", padding:24, gap:14 }}>
        <AppLogo fontSize={38} />
        <div style={{ fontSize:14, color:D.textSub, marginBottom:8, textAlign:"center" }}>Ingresa el código del torneo</div>
        <input value={torneoInput} onChange={e => setTorneoInput(e.target.value.toUpperCase())} placeholder="Código de torneo" maxLength={8}
          style={{ width:"100%", padding:14, border:`1px solid ${D.border}`, borderRadius:12, background:D.surface, color:D.text, fontSize:20, textAlign:"center", letterSpacing:4, fontWeight:700 }} />
        <Btn onClick={() => { if (torneoInput.trim()) { const t = torneoInput.trim(); window.history.replaceState({},"",`${window.location.pathname}?torneo=${t}`); setActiveTorneoId(t); setMode("spectator"); } }}>Ver torneo</Btn>
        <button onClick={() => setMode("home")} style={{ fontSize:13, color:D.textSub, background:"none", border:"none", cursor:"pointer" }}><ChevronLeft size={14}/> Volver</button>
      </div>
    );
  }

  if (mode === "admin") return <AdminTorneoApp onExit={() => setMode("home")} />;

  return null;
}

// ─── ADMIN APP ─────────────────────────────────────
function AdminTorneoApp({ onExit }) {
  const [screen, setScreen] = useState("dir");

  // Directorio compartido (mismo que H19 Golf)
  const [dir, setDir] = useState([]);
  const [nid, setNid] = useState(6);
  const [newName, setNewName] = useState("");
  const [newHC, setNewHC] = useState("");
  const [editingHC, setEditingHC] = useState(null);
  const [confirmDelete, setConfirmDelete] = useState(null);

  // Torneo activo en construcción / en curso
  const [torneoId, setTorneoId] = useState(null);
  const [torneo, setTorneo] = useState(null);
  const [nombreTorneo, setNombreTorneo] = useState("");
  const [campo, setCampo] = useState("huerta");
  const [nHoles, setNHoles] = useState(18);
  const [modalidad, setModalidad] = useState("individual");
  const [hcPercent, setHcPercent] = useState(80);

  // Constructor de unidades
  const [formato, setFormato] = useState("normal"); // formato de juego al crear el torneo (normal | bestball)
  const [selJugadores, setSelJugadores] = useState(new Set());
  const [busqJug, setBusqJug] = useState(""); // búsqueda en la lista de jugadores disponibles
  const [nombreEquipo, setNombreEquipo] = useState("");
  const [editandoUnidadId, setEditandoUnidadId] = useState(null);
  const [editHcs, setEditHcs] = useState({}); // HC propio de este torneo por jugador (id -> texto), al editar una unidad
  const [hcPctEdit, setHcPctEdit] = useState(null); // % de HC en edición (texto) en la pantalla Unidades
  const [confirmCampo, setConfirmCampo] = useState(null); // clave del campo pendiente de confirmar
  const [editSelJugadores, setEditSelJugadores] = useState(new Set());
  const [editNombre, setEditNombre] = useState("");
  const [confirmDisolver, setConfirmDisolver] = useState(null);
  const [guardadoOk, setGuardadoOk] = useState("");
  const [confirmDeleteTorneo, setConfirmDeleteTorneo] = useState(null);
  const [confirmDeleteHist, setConfirmDeleteHist] = useState(null);
  const [oyesModo, setOyesModo] = useState("general");
  const [oyesHoles, setOyesHoles] = useState([]);
  const [oyesPremios, setOyesPremios] = useState(3);
  const [oyesPremiosNombres, setOyesPremiosNombres] = useState([]); // nombre del premio por lugar, ej. "Viaje a Cancún"
  const [peHoyo118Activo, setPeHoyo118Activo] = useState(false);
  const [peHoyo118Nombre, setPeHoyo118Nombre] = useState("");
  const [peHoyo118Valor, setPeHoyo118Valor] = useState("");
  const [peHoyo118Holes, setPeHoyo118Holes] = useState([]); // hoyos asignados a este premio especial — varía por torneo, ya no es fijo 1/18
  const [pePartActivo, setPePartActivo] = useState(false);
  const [pePartNombre, setPePartNombre] = useState("");
  const [pePartValor, setPePartValor] = useState("");
  const [oyesSyncedFor, setOyesSyncedFor] = useState(null);
  const [adminOyesBusqueda, setAdminOyesBusqueda] = useState("");
  const [adminOyesJugadorId, setAdminOyesJugadorId] = useState("");
  const [adminOyesHole, setAdminOyesHole] = useState("");
  const [adminOyesCm, setAdminOyesCm] = useState("");
  const [adminOyesHoleInOne, setAdminOyesHoleInOne] = useState(false);
  const [adminOyesOkMsg, setAdminOyesOkMsg] = useState("");
  const [logoCampoObj, setLogoCampoObj] = useState(null);
  const [logoTorneoObj, setLogoTorneoObj] = useState(null);
  const [patrocinadoresList, setPatrocinadoresList] = useState([]);
  const [logosSyncedFor, setLogosSyncedFor] = useState(null);
  const [uploadState, setUploadState] = useState({}); // { [slotKey]: {uploading, progress, error, preview} }
  const [nombreNuevoPatrocinador, setNombreNuevoPatrocinador] = useState("");
  const [confirmEliminarLogo, setConfirmEliminarLogo] = useState(null); // "campo" | "torneo" | sponsorId
  const [pendingSponsorTarget, setPendingSponsorTarget] = useState(null); // "new" | sponsorId
  const inputCampoRef = useRef(null);
  const inputTorneoRef = useRef(null);
  const sponsorFileInputRef = useRef(null);
  const inputPeHoyo118Ref = useRef(null);
  const inputPePartRef = useRef(null);
  const [appLogoObj, setAppLogoObj] = useState(null);
  const inputAppLogoRef = useRef(null);

  // Elimina una ronda del historial, y de paso limpia el torneo original y sus códigos si aún existen
  const eliminarHistorialEntry = (r) => {
    get(ref(db, `torneos/${r.id}`)).then(snap => {
      const codigosDelTorneo = snap.exists() ? Object.values(snap.val().unidades||{}).filter(u=>u.codigo).map(u=>u.codigo) : [];
      Promise.allSettled([
        ...codigosDelTorneo.map(c => remove(ref(db, `codigos/${c}`))),
        remove(ref(db, `torneos/${r.id}`)),
        remove(ref(db, `torneoHistorial/${r.id}`)),
        deleteStorageFolder(`torneos/${r.id}`),
      ]);
    });
    setConfirmDeleteHist(null);
  };

  // Constructor de grupos de salida
  const [hoyoSel, setHoyoSel] = useState(1);
  const [horaSel, setHoraSel] = useState(""); // Tee time (HH:MM) del grupo que se está armando; opcional
  const [capturaUnidadId, setCapturaUnidadId] = useState(null);
  // Valores de score "optimistas" (recién enviados a Firebase, antes de que el listener los confirme).
  // Sin esto, tocar +/- muy seguido usaba el score todavía viejo de `torneo` como base y el segundo
  // toque no se reflejaba. Clave: `${unidadId}:${holeIdx}`.
  const [pendingScoresAdmin, setPendingScoresAdmin] = useState({});
  const [selUnidades, setSelUnidades] = useState([]); // orden importa (cadena)
  const [confirmHoyos, setConfirmHoyos] = useState(null); // nuevo nº de hoyos pendiente de confirmar (9 | 18 | null)
  const [nombreTorneoEdit, setNombreTorneoEdit] = useState(null); // null = sin editar (muestra torneo.nombre)
  const [codigoSalida, setCodigoSalida] = useState(false); // un solo código por salida (útil en individual)
  const [grupoMax, setGrupoMax] = useState(4); // límite de unidades por grupo — el admin lo decide (en individual pueden salir más de 4 de un hoyo)

  const [codigosUsados, setCodigosUsados] = useState(new Set());
  const [historial, setHistorial] = useState([]);
  const [expandedHist, setExpandedHist] = useState(null);
  const [shareMsg, setShareMsg] = useState("");
  const [listaTorneos, setListaTorneos] = useState([]);

  useEffect(() => {
    const dirRef = ref(db, "h19tDirectorio");
    const unsub = onValue(dirRef, snap => {
      if (snap.exists()) { const data = snap.val(); setDir(data.players || []); setNid(data.nextId || 1); }
      else {
        set(ref(db, "h19tDirectorio"), { nextId:1, players:[] });
      }
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    const cRef = ref(db, "codigos");
    const unsub = onValue(cRef, snap => setCodigosUsados(new Set(snap.exists() ? Object.keys(snap.val()) : [])));
    return () => unsub();
  }, []);

  useEffect(() => {
    const hRef = ref(db, "torneoHistorial");
    const unsub = onValue(hRef, snap => {
      if (snap.exists()) {
        const data = snap.val();
        setHistorial(Object.entries(data).map(([id,r]) => ({id,...r})).sort((a,b) => (b.fechaTs||0)-(a.fechaTs||0)));
      } else setHistorial([]);
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    const tRef = ref(db, "torneos");
    const unsub = onValue(tRef, snap => {
      if (snap.exists()) {
        const data = snap.val();
        // Solo estados que H19T reconoce como "en curso" — cualquier otro valor (incluido
        // dato ajeno con un status distinto, como "finalizado" en vez de "finalizada") no se muestra
        setListaTorneos(Object.entries(data).filter(([,t]) => t.status === "armado" || t.status === "en_juego").map(([id,t]) => ({id,...t})));
      } else setListaTorneos([]);
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    if (!torneoId) return;
    const r = ref(db, `torneos/${torneoId}`);
    const unsub = onValue(r, snap => setTorneo(snap.exists() ? conBestBall(snap.val()) : null));
    return () => unsub();
  }, [torneoId]);

  // Sincroniza el formulario de O'Yes con lo guardado en el torneo, solo la primera vez que se carga
  useEffect(() => {
    if (torneo && torneoId && oyesSyncedFor !== torneoId) {
      if (torneo.oyes) {
        setOyesModo(torneo.oyes.modo || "general");
        setOyesHoles(torneo.oyes.holes || []);
        setOyesPremios(torneo.oyes.premios || 3);
        setOyesPremiosNombres(torneo.oyes.premiosNombres || []);
        const pe = torneo.oyes.premiosEspeciales || {};
        setPeHoyo118Activo(!!pe.hoyo118?.activo);
        setPeHoyo118Nombre(pe.hoyo118?.nombre || "");
        setPeHoyo118Valor(pe.hoyo118?.valor || "");
        setPeHoyo118Holes(pe.hoyo118?.holes || []);
        setPePartActivo(!!pe.participantes?.activo);
        setPePartNombre(pe.participantes?.nombre || "");
        setPePartValor(pe.participantes?.valor || "");
      }
      setOyesSyncedFor(torneoId);
    }
  }, [torneo, torneoId, oyesSyncedFor]);

  // Sincroniza el formulario de logos con lo guardado en el torneo, solo la primera vez que se carga.
  // Funciona tanto con el formato viejo (string=URL) como el nuevo (objeto con path).
  useEffect(() => {
    if (torneo && torneoId && logosSyncedFor !== torneoId) {
      if (torneo.logos) {
        setLogoCampoObj(torneo.logos.campo || null);
        setLogoTorneoObj(torneo.logos.torneo || null);
        setPatrocinadoresList(normalizarPatrocinadores(torneo.logos.patrocinadores));
      }
      setLogosSyncedFor(torneoId);
    }
  }, [torneo, torneoId, logosSyncedFor]);

  // Suscripción en vivo al logo global de la app (no depende de qué torneo esté seleccionado)
  useEffect(() => {
    const r = ref(db, "appLogo");
    const unsub = onValue(r, snap => setAppLogoObj(snap.exists() ? snap.val() : null));
    return () => unsub();
  }, []);

  const saveDir = (newPlayers, newNidVal) => set(ref(db, "h19tDirectorio"), { players:newPlayers, nextId:newNidVal||nid });
  const addPlayer = () => {
    const name = newName.trim(); if (!name) return;
    const hc = leerHc(newHC) ?? 0;
    saveDir([...dir, {id:nid, name, hc}], nid+1); setNid(nid+1); setNewName(""); setNewHC("");
  };
  const removePlayer = (id) => saveDir(dir.filter(p=>p.id!==id));

  const tamañoModalidad = MODALIDADES[torneo?.modalidad || modalidad].size;

  const crearTorneo = () => {
    const bp = CAMPOS[campo].pares || Array(18).fill(4);
    const pares = bp.slice(0, nHoles);
    const tid = Math.random().toString(36).substring(2,8).toUpperCase();
    const hcPercentFinal = Math.max(0, Math.min(100, parseInt(hcPercent, 10) || 0));
    const nuevo = {
      nombre: nombreTorneo.trim() || `Torneo ${new Date().toLocaleDateString('es-MX')}`,
      campo, nHoles, pares, modalidad, hcPercent: hcPercentFinal,
      ...(MODALIDADES[modalidad].size > 1 && formato === "bestball" ? { formato: "bestball" } : {}),
      status: "armado", createdAt: Date.now(), updatedAt: Date.now(),
      unidades: {},
      logos: { campo:null, torneo:null, patrocinadores:[] },
    };
    set(ref(db, `torneos/${tid}`), nuevo);
    setTorneoId(tid); setTorneo(nuevo);
    setScreen("unidades");
  };

  const abrirTorneoExistente = (t) => { setTorneoId(t.id); setScreen(t.status === "armado" ? "unidades" : "live"); };

  // Elimina un torneo por completo (útil para pruebas). Limpia también sus códigos de acceso.
  const eliminarTorneo = (t) => {
    const codigosDelTorneo = Object.values(t.unidades||{}).filter(u=>u.codigo).map(u=>u.codigo);
    Promise.allSettled([
      ...codigosDelTorneo.map(c => remove(ref(db, `codigos/${c}`))),
      remove(ref(db, `torneos/${t.id}`)),
      deleteStorageFolder(`torneos/${t.id}`),
    ]).then(() => {
      if (torneoId === t.id) { setTorneoId(null); setTorneo(null); setScreen("dir"); }
    });
    setConfirmDeleteTorneo(null);
  };

  const toggleJugadorSel = (id) => {
    const s = new Set(selJugadores);
    s.has(id) ? s.delete(id) : s.add(id);
    if (tamañoModalidad > 1 && s.size > tamañoModalidad) return; // en equipos no exceder el tamaño; en individual se pueden marcar varios
    setSelJugadores(s);
  };

  // Siguiente número libre para el id de unidad (U1, U2…), aunque se hayan eliminado unidades
  const siguienteNumUnidad = () => Math.max(0, ...Object.keys(torneo.unidades||{}).map(k => parseInt(String(k).replace(/\D/g, ""), 10) || 0)) + 1;

  const crearUnidad = () => {
    if (!torneo) return;
    if (tamañoModalidad === 1) {
      // Individual: crea una unidad por cada jugador marcado (de una sola vez)
      const elegidos = dir.filter(p => selJugadores.has(p.id));
      if (elegidos.length === 0) return;
      let n = siguienteNumUnidad();
      elegidos.forEach(pl => {
        const jug = [{ id:pl.id, name:pl.name, hc:pl.hc }];
        const uidI = `U${n++}`;
        set(ref(db, `torneos/${torneoId}/unidades/${uidI}`), { id:uidI, nombre:pl.name, jugadores:jug, hcAplicado:calcHcAplicado(jug, torneo.hcPercent, torneo.pares.length), hoyoSalida:null, grupoId:null, marcaA:null, marcadoPor:null, codigo:null, scores:Array(torneo.nHoles).fill(null) });
      });
      setSelJugadores(new Set()); setBusqJug("");
      return;
    }
    if (selJugadores.size !== tamañoModalidad) return;
    const jugadores = dir.filter(p => selJugadores.has(p.id)).map(p => ({ id:p.id, name:p.name, hc:p.hc }));
    const hcAplicado = calcHcAplicado(jugadores, torneo.hcPercent, torneo.pares.length);
    const existentes = Object.keys(torneo.unidades||{}).length;
    const uid = `U${siguienteNumUnidad()}`;
    const nombre = tamañoModalidad===1 ? jugadores[0].name : (nombreEquipo.trim() || `Equipo ${existentes+1}`);
    const unidad = { id:uid, nombre, jugadores, hcAplicado, hoyoSalida:null, grupoId:null, marcaA:null, marcadoPor:null, codigo:null, scores:Array(torneo.nHoles).fill(null) };
    set(ref(db, `torneos/${torneoId}/unidades/${uid}`), unidad);
    setSelJugadores(new Set()); setNombreEquipo(""); setBusqJug("");
  };

  const eliminarUnidad = (uid) => remove(ref(db, `torneos/${torneoId}/unidades/${uid}`));

  const iniciarEdicionUnidad = (u) => {
    setEditandoUnidadId(u.id);
    setEditSelJugadores(new Set(u.jugadores.map(j=>j.id)));
    setEditNombre(u.nombre);
    setEditHcs(Object.fromEntries(u.jugadores.map(j => [j.id, String(j.hc ?? 0)])));
  };
  const cancelarEdicionUnidad = () => { setEditandoUnidadId(null); setEditSelJugadores(new Set()); setEditNombre(""); setEditHcs({}); };
  const guardarEdicionUnidad = () => {
    if (!torneo || !editandoUnidadId) return;
    // El HC puede ajustarse solo para este torneo (según el campo); el directorio de jugadores no cambia.
    const jugadores = dir.filter(p => editSelJugadores.has(p.id)).map(p => {
      const txt = editHcs[p.id];
      const hcEd = txt !== undefined && txt !== "" && leerHc(txt) !== null ? leerHc(txt) : p.hc;
      return { id:p.id, name:p.name, hc:hcEd };
    });
    if (jugadores.length !== tamañoModalidad) return;
    const hcAplicado = calcHcAplicado(jugadores, torneo.hcPercent, torneo.pares.length);
    const nombre = tamañoModalidad===1 ? jugadores[0].name : (editNombre.trim() || torneo.unidades[editandoUnidadId].nombre);
    Promise.all([
      set(ref(db, `torneos/${torneoId}/unidades/${editandoUnidadId}/jugadores`), jugadores),
      set(ref(db, `torneos/${torneoId}/unidades/${editandoUnidadId}/hcAplicado`), hcAplicado),
      set(ref(db, `torneos/${torneoId}/unidades/${editandoUnidadId}/nombre`), nombre),
    ]).then(() => { setGuardadoOk("Cambios guardados"); setTimeout(()=>setGuardadoOk(""), 2000); });
    cancelarEdicionUnidad();
  };

  // Deshace un grupo de salida completo, regresando sus unidades a "sin grupo" para poder reasignarlas
  const disolverGrupo = (us) => {
    const updates = {};
    us.forEach(u => {
      updates[`torneos/${torneoId}/unidades/${u.id}/grupoId`] = null;
      updates[`torneos/${torneoId}/unidades/${u.id}/hoyoSalida`] = null;
      updates[`torneos/${torneoId}/unidades/${u.id}/horaSalida`] = null;
      updates[`torneos/${torneoId}/unidades/${u.id}/marcaA`] = null;
      updates[`torneos/${torneoId}/unidades/${u.id}/marcadoPor`] = null;
      if (u.codigoGrupo) {
        // El código de la salida deja de servir al deshacer el grupo
        updates[`torneos/${torneoId}/unidades/${u.id}/codigo`] = null;
        updates[`torneos/${torneoId}/unidades/${u.id}/codigoGrupo`] = null;
        updates[`torneos/${torneoId}/unidades/${u.id}/ordenGrupo`] = null;
        if (u.codigo) updates[`codigos/${u.codigo}`] = null;
      }
    });
    Promise.all(Object.entries(updates).map(([path,val]) => set(ref(db, path), val)));
    setConfirmDisolver(null);
  };

  // Cambia el número de hoyos (9 ↔ 18) de un torneo ya armado o en curso.
  // Al pasar de 18 a 9 hay datos que dejan de tener sentido (scores de los hoyos 10-18, grupos que
  // salían de un hoyo > 9, hoyos de O'Yes fuera de rango); se calculan aparte para pedir confirmación.
  const efectosCambioHoyos = (n) => {
    if (!torneo) return { scores:0, grupos:0 };
    let scores = 0; const gruposSet = new Set();
    Object.values(torneo.unidades||{}).forEach(u => {
      for (let i = n; i < torneo.pares.length; i++) { if (u.scores?.[i] !== null && u.scores?.[i] !== undefined) scores++; }
      if (u.grupoId && (u.hoyoSalida ?? 0) >= n) gruposSet.add(u.grupoId);
    });
    return { scores, grupos: gruposSet.size };
  };
  const aplicarCambioHoyos = (n) => {
    if (!torneo || n === torneo.pares.length) { setConfirmHoyos(null); return; }
    const bp = CAMPOS[torneo.campo]?.pares || Array(18).fill(4);
    const paresNuevos = n <= torneo.pares.length ? torneo.pares.slice(0, n) : [...torneo.pares, ...bp.slice(torneo.pares.length, n), ...Array(Math.max(0, n - Math.max(bp.length, torneo.pares.length))).fill(4)].slice(0, n);
    const base = `torneos/${torneoId}`;
    const updates = {};
    updates[`${base}/nHoles`] = n;
    updates[`${base}/pares`] = paresNuevos;
    // El HC aplicado depende del nº de hoyos (a 9 hoyos es el 50%): se recalcula para todas las unidades.
    Object.values(torneo.unidades||{}).forEach(u => {
      if (u.jugadores?.length) updates[`${base}/unidades/${u.id}/hcAplicado`] = calcHcAplicado(u.jugadores, torneo.hcPercent, n);
    });
    const gruposAfectados = new Set();
    Object.values(torneo.unidades||{}).forEach(u => {
      for (let i = n; i < torneo.pares.length; i++) updates[`${base}/unidades/${u.id}/scores/${i}`] = null;
      if (u.grupoId && (u.hoyoSalida ?? 0) >= n) gruposAfectados.add(u.grupoId);
    });
    // Un grupo cuyo hoyo de salida ya no existe se deshace completo (la cadena de marcaje queda igual de válida
    // al reasignarlo); las unidades vuelven a "sin grupo".
    Object.values(torneo.unidades||{}).filter(u => gruposAfectados.has(u.grupoId)).forEach(u => {
      updates[`${base}/unidades/${u.id}/grupoId`] = null;
      updates[`${base}/unidades/${u.id}/hoyoSalida`] = null;
      updates[`${base}/unidades/${u.id}/marcaA`] = null;
      updates[`${base}/unidades/${u.id}/marcadoPor`] = null;
    });
    // O'Yes: los hoyos con premio no pueden exceder los hoyos físicos del nuevo formato.
    const maxFisico = (CAMPOS[torneo.campo]?.nueveHoyos && n === 18) ? 9 : n;
    if (torneo.oyes?.holes) {
      const hs = torneo.oyes.holes.filter(h => h <= maxFisico);
      if (hs.length !== torneo.oyes.holes.length) updates[`${base}/oyes/holes`] = hs.length ? hs : null;
    }
    const pe = torneo.oyes?.premiosEspeciales?.hoyo118?.holes;
    if (pe) {
      const hs = pe.filter(h => h <= maxFisico);
      if (hs.length !== pe.length) updates[`${base}/oyes/premiosEspeciales/hoyo118/holes`] = hs.length ? hs : null;
    }
    Promise.all(Object.entries(updates).map(([path,val]) => set(ref(db, path), val)))
      .then(() => { setGuardadoOk(`Torneo ahora de ${n} hoyos`); setTimeout(()=>setGuardadoOk(""), 2500); });
    setConfirmHoyos(null);
  };

  // Cambia el campo del torneo (útil cuando se arma con anticipación y el campo se define al final).
  // Reemplaza los pares por los del campo nuevo (respetando el nº de hoyos). Los scores, grupos y
  // códigos no se tocan; los pares editados a mano en este torneo se pierden.
  const aplicarCambioCampo = (key) => {
    if (!torneo || !CAMPOS[key] || key === torneo.campo) { setConfirmCampo(null); return; }
    const n = torneo.pares.length;
    const bp = CAMPOS[key].pares || Array(18).fill(4);
    const paresNuevos = Array.from({ length: n }, (_, i) => bp[i] ?? 4);
    const base = `torneos/${torneoId}`;
    const updates = { [`${base}/campo`]: key, [`${base}/pares`]: paresNuevos, [`${base}/indiceHoyos`]: null }; // el índice vuelve al del campo nuevo
    // O'Yes: los hoyos con premio no pueden exceder los hoyos físicos del campo nuevo.
    const maxFisico = (CAMPOS[key]?.nueveHoyos && n === 18) ? 9 : n;
    if (torneo.oyes?.holes) {
      const hs = torneo.oyes.holes.filter(h => h <= maxFisico);
      if (hs.length !== torneo.oyes.holes.length) updates[`${base}/oyes/holes`] = hs.length ? hs : null;
    }
    const pe = torneo.oyes?.premiosEspeciales?.hoyo118?.holes;
    if (pe) {
      const hs = pe.filter(h => h <= maxFisico);
      if (hs.length !== pe.length) updates[`${base}/oyes/premiosEspeciales/hoyo118/holes`] = hs.length ? hs : null;
    }
    Promise.all(Object.entries(updates).map(([path,val]) => set(ref(db, path), val)))
      .then(() => { setGuardadoOk(`Campo cambiado a ${CAMPOS[key].nombre}`); setTimeout(()=>setGuardadoOk(""), 2500); });
    setConfirmCampo(null);
  };

  // Cambia el % de HC del torneo y recalcula el HC aplicado de todas las unidades (scores intactos).
  const aplicarHcPercent = (pct, forzar = false) => {
    if (!torneo) return;
    const v = Math.max(0, Math.min(100, Math.round(Number(pct))));
    if (!Number.isFinite(v) || (!forzar && v === Number(torneo.hcPercent))) { setHcPctEdit(null); return; }
    const base = `torneos/${torneoId}`;
    const updates = { [`${base}/hcPercent`]: v };
    Object.values(torneo.unidades||{}).forEach(u => {
      if (u.jugadores?.length) updates[`${base}/unidades/${u.id}/hcAplicado`] = calcHcAplicado(u.jugadores, v, torneo.pares.length);
    });
    Promise.all(Object.entries(updates).map(([path,val]) => set(ref(db, path), val)))
      .then(() => { setGuardadoOk(`HC del torneo ahora al ${v}%`); setTimeout(()=>setGuardadoOk(""), 2500); });
    setHcPctEdit(null);
  };

  const toggleUnidadGrupo = (uid) => {
    setSelUnidades(prev => prev.includes(uid) ? prev.filter(x=>x!==uid) : (prev.length>=grupoMax ? prev : [...prev, uid]));
  };

  const crearGrupo = () => {
    if (!torneo || selUnidades.length < 2) return;
    if (codigoSalida || esBestBall(torneo)) {
      // Un solo código para toda la salida: un jugador anota a todos (sin cadena de marcaje)
      const grupoIdS = `G${Date.now()}`;
      const usadosS = new Set(codigosUsados);
      const codigoS = genCodigo(usadosS);
      const upd = {};
      selUnidades.forEach((uid, i) => {
        upd[`torneos/${torneoId}/unidades/${uid}/hoyoSalida`] = hoyoSel - 1;
        upd[`torneos/${torneoId}/unidades/${uid}/horaSalida`] = horaSel || null;
        upd[`torneos/${torneoId}/unidades/${uid}/grupoId`] = grupoIdS;
        upd[`torneos/${torneoId}/unidades/${uid}/marcaA`] = null;
        upd[`torneos/${torneoId}/unidades/${uid}/marcadoPor`] = null;
        upd[`torneos/${torneoId}/unidades/${uid}/codigo`] = codigoS;
        upd[`torneos/${torneoId}/unidades/${uid}/codigoGrupo`] = true;
        upd[`torneos/${torneoId}/unidades/${uid}/ordenGrupo`] = i;
      });
      upd[`codigos/${codigoS}`] = { torneoId, unidadId: selUnidades[0], porSalida: true };
      Promise.all(Object.entries(upd).map(([path,val]) => set(ref(db, path), val)));
      setSelUnidades([]);
      if (torneo.pares && !horaSel) {
        const usadosH = new Set(Object.values(torneo.unidades||{}).filter(u=>u.grupoId).map(u=>u.hoyoSalida));
        usadosH.add(hoyoSel - 1);
        for (let i=0; i<torneo.pares.length; i++) { if (!usadosH.has(i)) { setHoyoSel(i+1); break; } }
      }
      return;
    }
    const chain = buildChain(selUnidades);
    const grupoId = `G${Date.now()}`;
    const usados = new Set(codigosUsados);
    const updates = {};
    selUnidades.forEach(uid => {
      const yaTieneCodigo = torneo.unidades[uid]?.codigo;
      const codigo = yaTieneCodigo || genCodigo(usados); usados.add(codigo);
      updates[`torneos/${torneoId}/unidades/${uid}/hoyoSalida`] = hoyoSel - 1;
      updates[`torneos/${torneoId}/unidades/${uid}/horaSalida`] = horaSel || null;
      updates[`torneos/${torneoId}/unidades/${uid}/grupoId`] = grupoId;
      updates[`torneos/${torneoId}/unidades/${uid}/marcaA`] = chain[uid].marcaA;
      updates[`torneos/${torneoId}/unidades/${uid}/marcadoPor`] = chain[uid].marcadoPor;
      updates[`torneos/${torneoId}/unidades/${uid}/codigo`] = codigo;
      updates[`codigos/${codigo}`] = { torneoId, unidadId: uid };
    });
    Promise.all(Object.entries(updates).map(([path,val]) => set(ref(db, path), val)));
    setSelUnidades([]);
    // Avanza automáticamente al siguiente hoyo libre, para no repetir por accidente
    if (torneo.pares && !horaSel) {
      const usadosHoyos = new Set(Object.values(torneo.unidades||{}).filter(u=>u.grupoId).map(u=>u.hoyoSalida));
      usadosHoyos.add(hoyoSel - 1);
      let siguiente = null;
      for (let i=0; i<torneo.pares.length; i++) { if (!usadosHoyos.has(i)) { siguiente = i+1; break; } }
      if (siguiente) setHoyoSel(siguiente);
    }
  };

  const cambiarHoraGrupo = (unidadesDelGrupo, hora) => {
    unidadesDelGrupo.forEach(u => set(ref(db, `torneos/${torneoId}/unidades/${u.id}/horaSalida`), hora || null));
  };

  // Corrige el hoyo de salida de un grupo ya creado (por si se asignó mal)
  const cambiarHoyoGrupo = (unidadesDelGrupo, nuevoHoyo) => {
    const updates = {};
    unidadesDelGrupo.forEach(u => { updates[`torneos/${torneoId}/unidades/${u.id}/hoyoSalida`] = nuevoHoyo - 1; });
    Promise.all(Object.entries(updates).map(([path,val]) => set(ref(db, path), val)));
  };

  // ── O'YES ──
  const toggleOyesHole = (h) => setOyesHoles(prev => prev.includes(h) ? prev.filter(x=>x!==h) : [...prev, h].sort((a,b)=>a-b));
  const togglePeHoyo118Hole = (h) => setPeHoyo118Holes(prev => prev.includes(h) ? prev.filter(x=>x!==h) : [...prev, h].sort((a,b)=>a-b));
  const generarPasswordOyes = () => set(ref(db, `torneos/${torneoId}/oyes/password`), genPassword());
  const guardarConfigOyes = () => {
    const premiosFinal = Math.max(1, Math.min(10, parseInt(oyesPremios, 10) || 1));
    const premiosNombresFinal = Array.from({ length: premiosFinal }, (_, i) => (oyesPremiosNombres[i] || "").trim());
    const premiosEspecialesFinal = {
      hoyo118: { activo: !!peHoyo118Activo, nombre: peHoyo118Nombre.trim(), valor: peHoyo118Valor.trim(), holes: peHoyo118Holes, imagen: torneo?.oyes?.premiosEspeciales?.hoyo118?.imagen || null },
      participantes: { activo: !!pePartActivo, nombre: pePartNombre.trim(), valor: pePartValor.trim(), imagen: torneo?.oyes?.premiosEspeciales?.participantes?.imagen || null },
    };
    set(ref(db, `torneos/${torneoId}/oyes`), {
      modo: oyesModo, holes: oyesHoles, premios: premiosFinal, premiosNombres: premiosNombresFinal,
      premiosEspeciales: premiosEspecialesFinal,
      password: torneo?.oyes?.password || genPassword(),
    });
  };
  const setOyesPremioNombre = (i, valor) => setOyesPremiosNombres(prev => {
    const next = prev.slice();
    next[i] = valor;
    return next;
  });
  // El admin puede anotar O'Yes de cualquier jugador directamente, igual que ya puede capturar
  // el score de cualquier equipo — sin necesitar la contraseña de anotación.
  const anotarOyesAdmin = () => {
    const cmFinal = adminOyesHoleInOne ? 0 : parseFloat(adminOyesCm);
    if (!adminOyesJugadorId || !adminOyesHole || isNaN(cmFinal) || cmFinal<0 || (!adminOyesHoleInOne && adminOyesCm==="")) return;
    const jug = todosLosJugadores(torneo).find(j => j.id===parseInt(adminOyesJugadorId) || j.id===adminOyesJugadorId);
    if (!jug) return;
    const id = `E${Date.now()}`;
    set(ref(db, `torneos/${torneoId}/oyesEntradas/${id}`), {
      jugadorId: jug.id, jugadorNombre: jug.name, unidadNombre: jug.unidadNombre,
      holeFisico: hoyoFisicoDesdeJugado(torneo, parseInt(adminOyesHole)), holeJugado: parseInt(adminOyesHole),
      cm: Math.round(cmFinal*100)/100, ts: Date.now(),
    }).then(() => {
      setAdminOyesOkMsg(`${jug.name} — ${adminOyesHoleInOne ? "Hole in One" : adminOyesCm+"cm"} en hoyo ${adminOyesHole}`);
      setTimeout(() => setAdminOyesOkMsg(""), 2500);
      setAdminOyesCm(""); setAdminOyesHoleInOne(false);
    });
  };
  const compartirOyesWhatsapp = () => {
    const urlAnotar = `${window.location.origin}${window.location.pathname}?oyes=${torneoId}`;
    const urlVer = `${window.location.origin}${window.location.pathname}?torneo=${torneoId}&vista=oyes`;
    const lines = [
      `🎯 *H19T — ${torneo.nombre} — O'Yes*`, ``,
      `Para anotar distancias, entra aquí:`, urlAnotar,
      `Contraseña: *${torneo.oyes.password}*`, ``,
      `Para ver la clasificación en vivo:`, urlVer,
    ].join("\n");
    window.open(`https://wa.me/?text=${encodeURIComponent(lines)}`, "_blank");
  };

  // ── LOGOS (procesadas en el navegador y guardadas directo en Realtime Database — sin Storage/Blaze) ──
  const TIPOS_PERMITIDOS = ["image/png", "image/jpeg", "image/svg+xml"];
  const MAX_TAMANO_ENTRADA = 10 * 1024 * 1024; // 10 MB de archivo original permitido
  const MAX_TAMANO_FINAL = 450 * 1024; // ~450 KB tras comprimir: se guarda dentro del torneo, hay que mantenerlo ligero

  // Procesa (comprime) la imagen en el propio navegador y la guarda directo en Realtime Database.
  // slotKey identifica el elemento en uploadState ("campo", "torneo", o el id del patrocinador).
  // "path" se conserva vacío (ya no hay archivo en Storage que borrar al reemplazar/eliminar).
  const subirImagen = (file, slotKey, path, onDone, maxDim) => {
    if (!file) return;
    if (!TIPOS_PERMITIDOS.includes(file.type)) {
      setUploadState(s => ({ ...s, [slotKey]: { uploading:false, progress:0, error:"Formato no permitido. Usa PNG, JPG o SVG.", preview:null } }));
      return;
    }
    if (file.size > MAX_TAMANO_ENTRADA) {
      setUploadState(s => ({ ...s, [slotKey]: { uploading:false, progress:0, error:"El archivo pesa más de 10 MB.", preview:null } }));
      return;
    }
    const localPreview = URL.createObjectURL(file);
    setUploadState(s => ({ ...s, [slotKey]: { uploading:true, progress:30, error:"", preview:localPreview } }));
    comprimirImagen(file, maxDim || 700)
      .then(dataUri => {
        if (dataUri.length > MAX_TAMANO_FINAL) {
          setUploadState(s => ({ ...s, [slotKey]: { uploading:false, progress:0, error:"La imagen sigue siendo muy pesada incluso comprimida. Prueba con una más simple o de menor resolución.", preview:null } }));
          URL.revokeObjectURL(localPreview);
          return;
        }
        setUploadState(s => ({ ...s, [slotKey]: { ...s[slotKey], progress:80 } }));
        onDone({ url:dataUri, path:"", name:file.name, type:file.type, updatedAt:Date.now() });
        setUploadState(s => ({ ...s, [slotKey]: { uploading:false, progress:100, error:"", preview:null } }));
        URL.revokeObjectURL(localPreview);
      })
      .catch(() => {
        setUploadState(s => ({ ...s, [slotKey]: { uploading:false, progress:0, error:"No fue posible procesar la imagen. Inténtalo de nuevo con otro archivo.", preview:null } }));
        URL.revokeObjectURL(localPreview);
      });
  };

  const subirLogoCampo = (file) => {
    const oldPath = getLogoPath(logoCampoObj);
    const newPath = `torneos/${torneoId}/logo-campo`;
    subirImagen(file, "campo", newPath, (data) => {
      set(ref(db, `torneos/${torneoId}/logos/campo`), data);
      setLogoCampoObj(data);
      if (oldPath && oldPath !== newPath) deleteObject(storageRef(storage, oldPath)).catch(()=>{});
    });
  };
  const subirLogoTorneo = (file) => {
    const oldPath = getLogoPath(logoTorneoObj);
    const newPath = `torneos/${torneoId}/logo-torneo`;
    subirImagen(file, "torneo", newPath, (data) => {
      set(ref(db, `torneos/${torneoId}/logos/torneo`), data);
      setLogoTorneoObj(data);
      if (oldPath && oldPath !== newPath) deleteObject(storageRef(storage, oldPath)).catch(()=>{});
    });
  };
  // Imagen ilustrativa del premio especial (opcional) — se guarda junto a su configuración,
  // sin tocar nada del resto de O'Yes.
  const subirImagenPremioEspecial = (slot, file) => {
    subirImagen(file, `pe_${slot}`, "", (data) => {
      set(ref(db, `torneos/${torneoId}/oyes/premiosEspeciales/${slot}/imagen`), data);
    });
  };
  const eliminarImagenPremioEspecial = (slot) => {
    remove(ref(db, `torneos/${torneoId}/oyes/premiosEspeciales/${slot}/imagen`));
    setConfirmEliminarLogo(null);
  };
  const eliminarLogoCampo = () => {
    const path = getLogoPath(logoCampoObj);
    if (path) deleteObject(storageRef(storage, path)).catch(()=>{});
    remove(ref(db, `torneos/${torneoId}/logos/campo`));
    setLogoCampoObj(null); setConfirmEliminarLogo(null);
  };
  const eliminarLogoTorneo = () => {
    const path = getLogoPath(logoTorneoObj);
    if (path) deleteObject(storageRef(storage, path)).catch(()=>{});
    remove(ref(db, `torneos/${torneoId}/logos/torneo`));
    setLogoTorneoObj(null); setConfirmEliminarLogo(null);
  };
  const subirAppLogo = (file) => {
    subirImagen(file, "applogo", "appLogo", (data) => {
      set(ref(db, "appLogo"), data);
      setAppLogoObj(data);
    });
  };
  const eliminarAppLogo = () => {
    const path = getLogoPath(appLogoObj);
    if (path) deleteObject(storageRef(storage, path)).catch(()=>{});
    remove(ref(db, "appLogo"));
    setAppLogoObj(null); setConfirmEliminarLogo(null);
  };

  const guardarPatrocinadores = (nuevaLista) => {
    setPatrocinadoresList(nuevaLista);
    set(ref(db, `torneos/${torneoId}/logos/patrocinadores`), nuevaLista);
  };
  const agregarPatrocinadorArchivo = (file) => {
    const sponsorId = `sponsor_${Date.now()}_${Math.random().toString(36).slice(2,8)}`;
    const path = `torneos/${torneoId}/patrocinadores/${sponsorId}`;
    const nombre = nombreNuevoPatrocinador.trim();
    subirImagen(file, sponsorId, path, (data) => {
      const nuevo = { id:sponsorId, nombre, ...data };
      guardarPatrocinadores([...patrocinadoresList, nuevo]);
      setNombreNuevoPatrocinador("");
    });
  };
  const reemplazarPatrocinador = (id, file) => {
    const actual = patrocinadoresList.find(p => p.id === id);
    const path = getLogoPath(actual) || `torneos/${torneoId}/patrocinadores/${id}`;
    subirImagen(file, id, path, (data) => {
      guardarPatrocinadores(patrocinadoresList.map(p => p.id === id ? { ...p, ...data } : p));
    });
  };
  const eliminarPatrocinador = (id) => {
    const actual = patrocinadoresList.find(p => p.id === id);
    const path = getLogoPath(actual);
    if (path) deleteObject(storageRef(storage, path)).catch(()=>{});
    guardarPatrocinadores(patrocinadoresList.filter(p => p.id !== id));
    setConfirmEliminarLogo(null);
  };

  // Patrocinadores del catálogo (public/logos + sponsors.js) que usa ESTE torneo.
  // Sin personalizar (patrocinadoresPers vacío) se muestran todos, igual que antes.
  const patrocinadoresActivos = () => new Set(torneo?.patrocinadoresPers ? Object.keys(torneo.patrocinadoresSel || {}) : catalogoPatrocinadores.map(s => s.id));
  const guardarPatrocinadoresCatalogo = (ids) => {
    set(ref(db, `torneos/${torneoId}/patrocinadoresPers`), true);
    set(ref(db, `torneos/${torneoId}/patrocinadoresSel`), ids.size ? Object.fromEntries([...ids].map(i => [i, true])) : null);
  };
  const toggleCatalogoPatrocinador = (id) => {
    const ids = patrocinadoresActivos();
    if (ids.has(id)) ids.delete(id); else ids.add(id);
    guardarPatrocinadoresCatalogo(ids);
  };

  const iniciarTorneo = () => { set(ref(db, `torneos/${torneoId}/status`), "en_juego"); };

  // El admin puede corregir/capturar el score de CUALQUIER unidad, en cualquier hoyo.
  // Usa un valor "pendiente" local como base de cada toque en vez de `torneo` (que solo se
  // actualiza cuando Firebase confirma el cambio anterior) — así varios toques seguidos de +/-
  // siempre suman sobre el último valor que el admin realmente pidió, sin depender de la
  // velocidad de la conexión.
  const ajustarScoreAdmin = (uid, holeIdx, delta) => {
    if (!torneo) return;
    const key = `${uid}:${holeIdx}`;
    const par = torneo.pares[holeIdx];
    setPendingScoresAdmin(prev => {
      const base = prev[key] !== undefined ? prev[key] : (torneo.unidades[uid]?.scores?.[holeIdx] ?? par);
      const val = Math.max(1, base + delta);
      set(ref(db, `torneos/${torneoId}/unidades/${uid}/scores/${holeIdx}`), val);
      return { ...prev, [key]: val };
    });
  };
  const borrarScoreAdmin = (uid, holeIdx) => {
    const key = `${uid}:${holeIdx}`;
    setPendingScoresAdmin(prev => {
      if (!(key in prev)) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
    set(ref(db, `torneos/${torneoId}/unidades/${uid}/scores/${holeIdx}`), null);
  };

  const finalizarTorneo = () => {
    if (!torneo) return;
    const rows = leaderboard(torneo);
    const fecha = new Date();
    const fechaStr = `${fecha.getDate().toString().padStart(2,'0')}/${(fecha.getMonth()+1).toString().padStart(2,'0')}`;
    const histData = {
      nombre: torneo.nombre, campo: torneo.campo, nHoles: torneo.nHoles, modalidad: torneo.modalidad,
      hcPercent: torneo.hcPercent, fechaTs: Date.now(), fecha: fechaStr,
      pares: torneo.pares,
      ganador: rows[0]?.nombre || "—", netoGanador: rows[0]?.neto ?? null,
      ventajasManuales: ventajasActivas(torneo),
      ...(esBestBall(torneo) ? { formato: "bestball" } : {}),
      ...(torneo.premiosPosicion ? { premiosPosicion: torneo.premiosPosicion } : {}),
      ...(torneo.oyes ? { oyes: torneo.oyes } : {}),
      ...(torneo.oyesEntradas ? { oyesEntradas: torneo.oyesEntradas } : {}),
      unidades: rows.map(u => ({ id:u.id, nombre:u.nombre, jugadores:u.jugadores, hcAplicado:u.hcAplicado, neto:u.neto, brutoReal:u.brutoReal, ventaja:u.ventaja || 0, medioGolpe:!!u.medioGolpe, scores:u.scores })),
    };
    set(ref(db, `torneoHistorial/${torneoId}`), histData);
    set(ref(db, `torneos/${torneoId}/status`), "finalizada");
    setScreen("resultados");
  };

  const verEnVivo = () => {
    const url = `${window.location.origin}${window.location.pathname}?torneo=${torneoId}`;
    const nueva = window.open(url, "_blank", "noopener,noreferrer");
    try { if (navigator.clipboard) navigator.clipboard.writeText(url); } catch(e) {}
    if (nueva) { setShareMsg("Vista en vivo abierta ✓ (link también copiado)"); }
    else { setShareMsg("El navegador bloqueó la ventana — copia el link manualmente"); }
    setTimeout(()=>setShareMsg(""), 3500);
  };

  const compartirCodigoSalida = (us) => {
    const codigo = us[0].codigo;
    const url = `${window.location.origin}${window.location.pathname}?equipo=${codigo}`;
    const lines = [
      `⛳ *H19T — ${torneo.nombre}*`,
      `Salida del hoyo *${us[0].hoyoSalida+1}*${us[0].horaSalida ? ` · Tee time *${us[0].horaSalida}*` : ""}`,
      `Jugadores: ${us.map(u => u.nombre).join(", ")}`,
      ``,
      `Uno de ustedes anota el score de todos con este código: *${codigo}*`,
      url,
    ].join("\n");
    window.open(`https://wa.me/?text=${encodeURIComponent(lines)}`, "_blank");
  };

  const compartirCodigoIndividual = (u) => {
    const url = `${window.location.origin}${window.location.pathname}?equipo=${u.codigo}`;
    const marcaA = torneo.unidades?.[u.marcaA];
    const lines = [
      `⛳ *H19T — ${torneo.nombre}*`,
      `Hola equipo *${u.nombre}* 👋`,
      `Integrantes: ${u.jugadores.map(j=>j.name).join(", ")}`,
      `Salen del hoyo *${u.hoyoSalida+1}*${u.horaSalida ? ` · Tee time *${u.horaSalida}*` : ""}`,
      ``,
      marcaA ? `A ustedes les toca anotar el score de: *${marcaA.nombre}*` : "",
      marcaA ? `Desde la app, entren a "Registro de Score", elijan a *${marcaA.nombre}* y escriban ese mismo nombre para confirmar.` : "",
      ``,
      `También pueden entrar directo con su código: *${u.codigo}*`,
      url,
    ].filter(l => l !== "").join("\n");
    window.open(`https://wa.me/?text=${encodeURIComponent(lines)}`, "_blank");
  };

  const appSt = { fontSize:14, fontFamily:FONT_SANS, color:D.text, background:"transparent", minHeight:"100vh", maxWidth:420, margin:"0 auto", paddingBottom:32 };
  const tog = (a) => ({ flex:1, padding:9, border:`1px solid ${a?D.gold:D.border}`, borderRadius:10, background:a?D.goldDim:"transparent", color:a?D.gold:D.textSub, fontSize:13, fontWeight:700, cursor:"pointer" });

  const Header = ({ title }) => (
    <div style={{ background:"rgba(255,255,255,0.7)", backdropFilter:GLASS_BLUR_HEADER, WebkitBackdropFilter:GLASS_BLUR_HEADER, borderBottom:`1px solid ${D.border}`, boxShadow:"0 1px 0 rgba(255,255,255,0.5) inset", padding:"20px 16px 14px" }}>
      <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between" }}>
        <AppLogo fontSize={25} />
        <button onClick={onExit} style={{ fontSize:12, color:D.textSub, background:"none", border:`1px solid ${D.border}`, borderRadius:8, padding:"5px 10px", cursor:"pointer" }}>Salir</button>
      </div>
      {title && <div style={{ fontSize:12.5, color:D.textSub, marginTop:3 }}>{title}</div>}
    </div>
  );

  const mainTabs = [
    {key:"dir",icon:<Users size={14}/>,label:"Jugadores"},
    {key:"nuevo",icon:<Sparkles size={14}/>,label:"Nuevo torneo"},
    {key:"hist",icon:<ClipboardList size={14}/>,label:"Historial"},
    {key:"applogo",icon:<ImageIcon size={14}/>,label:"Logo App"},
  ];
  const adminTabs = [
    {key:"unidades",icon:<User size={14}/>,label:"Unidades"},
    {key:"grupos",icon:<Link2 size={14}/>,label:"Grupos y códigos"},
    {key:"captura",icon:<Pencil size={14}/>,label:"Capturar Score"},
    {key:"capoyes",icon:<Target size={14}/>,label:"Capturar Oyes"},
    {key:"oyes",icon:<Target size={14}/>,label:"O'Yes"},
    {key:"logos",icon:<ImageIcon size={14}/>,label:"Logos"},
    {key:"imprimir",icon:<Printer size={14}/>,label:"Imprimir"},
    {key:"live",icon:<Trophy size={14}/>,label:"En vivo"},
  ];

  // ── DIRECTORIO ──
  if (screen==="dir") return (
    <div style={appSt}>
      <Header title="Admin" />
      <div style={{ padding:"12px 12px" }}>
        <TabBar tabs={mainTabs} active="dir" onChange={k => setScreen(k)} />
        {listaTorneos.length > 0 && (
          <Card>
            <SLabel><Flag size={14}/> Torneos en curso</SLabel>
            {listaTorneos.map(t => (
              <div key={t.id} style={{ padding:"10px 0", borderBottom:`1px solid ${D.border}` }}>
                <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", gap:8 }}>
                  <div onClick={() => abrirTorneoExistente(t)} style={{ flex:1, cursor:"pointer" }}>
                    <div style={{ fontSize:13, fontWeight:700 }}>{t.nombre}</div>
                    <div style={{ fontSize:11, color:D.textSub }}>{CAMPOS[t.campo]?.nombre} · {MODALIDADES[t.modalidad]?.label} · {t.status}</div>
                  </div>
                  {confirmDeleteTorneo!==t.id && (
                    <>
                      <button onClick={() => setConfirmDeleteTorneo(t.id)} style={{ padding:"5px 8px", border:`1px solid ${D.danger}44`, borderRadius:8, background:"transparent", color:D.danger, fontSize:12, cursor:"pointer" }}><Trash2 size={14}/></button>
                      <div onClick={() => abrirTorneoExistente(t)} style={{ color:D.gold, cursor:"pointer", display:"flex", alignItems:"center" }}><ChevronRight size={18}/></div>
                    </>
                  )}
                </div>
                {confirmDeleteTorneo===t.id && (
                  <div style={{ display:"flex", alignItems:"center", gap:8, marginTop:8 }}>
                    <span style={{ fontSize:11, color:D.danger, flex:1 }}>¿Eliminar "{t.nombre}" por completo? Esta acción no se puede deshacer.</span>
                    <button onClick={() => eliminarTorneo(t)} style={{ padding:"6px 12px", border:`1px solid ${D.danger}`, borderRadius:8, background:D.redBg, color:D.danger, fontSize:11, fontWeight:700, cursor:"pointer" }}>Sí, eliminar</button>
                    <button onClick={() => setConfirmDeleteTorneo(null)} style={{ padding:"6px 12px", border:`1px solid ${D.border}`, borderRadius:8, background:"transparent", color:D.textSub, fontSize:11, cursor:"pointer" }}>Cancelar</button>
                  </div>
                )}
              </div>
            ))}
          </Card>
        )}
        <Card>
          <SLabel>Miembros del grupo</SLabel>
          {dir.length===0 && <div style={{ textAlign:"center", color:D.textSub, padding:24, fontSize:13 }}>No hay jugadores aún</div>}
          {dir.map((p, idx) => (
            <div key={p.id} style={{ display:"flex", alignItems:"center", gap:10, padding:"10px 0", borderBottom:idx<dir.length-1?`1px solid ${D.border}`:"none" }}>
              <Avatar name={p.name} id={p.id} size={36} />
              <div style={{ flex:1 }}>
                <div style={{ fontSize:14, fontWeight:600 }}>{p.name}</div>
                {editingHC===p.id ? (
                  <div style={{ display:"flex", alignItems:"center", gap:6, marginTop:4 }}>
                    <span style={{ fontSize:11, color:D.gold }}>HC</span>
                    <input type="number" inputMode="decimal" step="0.1" min="0" max="54" defaultValue={p.hc} autoFocus
                      onBlur={e => { const v=leerHc(e.target.value) ?? 0; saveDir(dir.map(d=>d.id===p.id?{...d,hc:v}:d)); setEditingHC(null); }}
                      style={{ width:56, padding:"4px 8px", border:`1px solid ${D.gold}`, borderRadius:8, background:D.surface, color:D.gold, fontSize:13, fontWeight:700, textAlign:"center" }} />
                  </div>
                ) : (
                  <div style={{ fontSize:11, color:D.gold, marginTop:1, cursor:"pointer" }} onClick={() => setEditingHC(p.id)}>Handicap {p.hc} <span style={{ color:D.textDim, fontSize:10 }}>· toca para editar</span></div>
                )}
              </div>
              {confirmDelete===p.id ? (
                <div style={{ display:"flex", alignItems:"center", gap:6 }}>
                  <button onClick={() => { removePlayer(p.id); setConfirmDelete(null); }} style={{ padding:"5px 10px", border:`1px solid ${D.danger}`, borderRadius:8, background:D.redBg, color:D.danger, fontSize:11, fontWeight:700, cursor:"pointer" }}>Sí</button>
                  <button onClick={() => setConfirmDelete(null)} style={{ padding:"5px 10px", border:`1px solid ${D.border}`, borderRadius:8, background:"transparent", color:D.textSub, fontSize:11, cursor:"pointer" }}>No</button>
                </div>
              ) : (
                <button onClick={() => setConfirmDelete(p.id)} style={{ padding:"5px 8px", border:`1px solid ${D.danger}44`, borderRadius:8, background:"transparent", color:D.danger, fontSize:11, cursor:"pointer" }}><X size={14}/></button>
              )}
            </div>
          ))}
        </Card>
        <Card>
          <SLabel>Agregar jugador</SLabel>
          <div style={{ display:"flex", gap:8 }}>
            <input value={newName} onChange={e=>setNewName(e.target.value)} placeholder="Nombre" style={{ flex:1, padding:"10px 12px", border:`1px solid ${D.border}`, borderRadius:10, background:D.surface, color:D.text, fontSize:14 }} />
            <input value={newHC} onChange={e=>setNewHC(e.target.value)} type="number" inputMode="decimal" step="0.1" min="0" max="54" placeholder="HC" style={{ width:56, padding:"10px 8px", border:`1px solid ${D.border}`, borderRadius:10, background:D.surface, color:D.text, fontSize:14, textAlign:"center" }} />
            <button onClick={addPlayer} style={{ padding:"10px 14px", border:`1px solid ${D.gold}`, borderRadius:10, background:D.goldDim, color:D.gold, fontSize:13, fontWeight:700, cursor:"pointer" }}>+ Agregar</button>
          </div>
        </Card>
        <Btn onClick={() => setScreen("nuevo")}><Flag size={16}/> Crear nuevo torneo</Btn>
      </div>
    </div>
  );

  // ── LOGO GLOBAL DE LA APP (sustituye el wordmark "H19T" en toda la aplicación) ──
  if (screen==="applogo") {
    const stApp = uploadState.applogo || {};
    return (
      <div style={appSt}>
        <Header title="Admin" />
        <div style={{ padding:"12px 12px" }}>
          <TabBar tabs={mainTabs} active="applogo" onChange={k => setScreen(k)} />

          <input ref={inputAppLogoRef} type="file" accept="image/png,image/jpeg,image/svg+xml" style={{ display:"none" }} onChange={e => { const f=e.target.files[0]; if (f) subirAppLogo(f); e.target.value=""; }} />

          <Card>
            <div style={{ fontSize:11, color:D.textSub, lineHeight:1.5 }}>Este logo sustituye el texto "H19T" en toda la aplicación — pantalla de inicio, PIN de administrador, código de equipo, código de torneo, y el encabezado de cada torneo. Aplica a todos los torneos, no solo al que tengas abierto.</div>
          </Card>

          <Card>
            <SLabel><ImageIcon size={13}/> Logo de la aplicación</SLabel>
            {appLogoObj && !stApp.uploading && (
              <img src={getLogoUrl(appLogoObj)} alt="Logo de la app" style={{ height:56, maxWidth:220, objectFit:"contain", marginBottom:10, display:"block" }} />
            )}
            {stApp.uploading && (
              <div style={{ marginBottom:10 }}>
                {stApp.preview && <img src={stApp.preview} alt="" style={{ height:56, maxWidth:220, objectFit:"contain", opacity:0.55, marginBottom:6, display:"block" }} />}
                <div style={{ fontSize:11, color:D.textSub, marginBottom:4 }}>Procesando…</div>
              </div>
            )}
            {stApp.error && <div style={{ fontSize:11, color:D.danger, marginBottom:8 }}>{stApp.error}</div>}
            {!appLogoObj && !stApp.uploading && !stApp.error && <div style={{ fontSize:11, color:D.textDim, marginBottom:10 }}>Aún no hay logo — se sigue mostrando el texto "H19T"</div>}
            <div style={{ display:"flex", gap:8 }}>
              <button onClick={() => inputAppLogoRef.current.click()} disabled={stApp.uploading} style={{ flex:1, padding:10, border:`1px solid ${D.gold}`, borderRadius:10, background:D.goldDim, color:D.gold, fontSize:12, fontWeight:700, cursor:stApp.uploading?"default":"pointer", opacity:stApp.uploading?0.5:1 }}>{appLogoObj ? "Reemplazar imagen" : "Seleccionar imagen"}</button>
              {appLogoObj && !stApp.uploading && (confirmEliminarLogo==="applogo" ? (
                <>
                  <button onClick={eliminarAppLogo} style={{ padding:"10px 12px", border:`1px solid ${D.danger}`, borderRadius:10, background:D.redBg, color:D.danger, fontSize:12, fontWeight:700, cursor:"pointer" }}>Confirmar</button>
                  <button onClick={() => setConfirmEliminarLogo(null)} style={{ padding:"10px 12px", border:`1px solid ${D.border}`, borderRadius:10, background:"transparent", color:D.textSub, fontSize:12, cursor:"pointer" }}>Cancelar</button>
                </>
              ) : (
                <button onClick={() => setConfirmEliminarLogo("applogo")} style={{ padding:"10px 12px", border:`1px solid ${D.danger}44`, borderRadius:10, background:"transparent", color:D.danger, cursor:"pointer" }}><Trash2 size={14}/></button>
              ))}
            </div>
          </Card>
        </div>
      </div>
    );
  }

  // ── NUEVO TORNEO (config) ──
  if (screen==="nuevo") return (
    <div style={appSt}>
      <Header title="Nuevo torneo" />
      <div style={{ padding:"12px 12px" }}>
        <TabBar tabs={mainTabs} active="nuevo" onChange={k => setScreen(k)} />
        <Card>
          <SLabel>Nombre del torneo</SLabel>
          <input value={nombreTorneo} onChange={e=>setNombreTorneo(e.target.value)} placeholder={`Torneo ${new Date().toLocaleDateString('es-MX')}`}
            style={{ width:"100%", padding:"10px 12px", border:`1px solid ${D.border}`, borderRadius:10, background:D.surface, color:D.text, fontSize:14, boxSizing:"border-box" }} />
        </Card>
        <Card>
          <SLabel>Campo</SLabel>
          <div style={{ display:"flex", flexDirection:"column", gap:8 }}>
            {Object.entries(CAMPOS).map(([key,c]) => (
              <button key={key} onClick={() => setCampo(key)} style={{ width:"100%", padding:"10px 14px", border:`1px solid ${campo===key?D.gold:D.border}`, borderRadius:10, background:campo===key?D.goldDim:"transparent", color:campo===key?D.gold:D.textSub, fontSize:13, fontWeight:700, cursor:"pointer", textAlign:"left" }}>
                {campo===key && <Check size={13} style={{marginRight:4}}/>}{c.nombre}
              </button>
            ))}
          </div>
        </Card>
        <Card>
          <SLabel>Hoyos</SLabel>
          <div style={{ display:"flex", gap:8 }}>
            {[9,18].map(h => <button key={h} onClick={() => setNHoles(h)} style={tog(nHoles===h)}>{h} hoyos</button>)}
          </div>
        </Card>
        <Card>
          <SLabel>Modalidad</SLabel>
          <div style={{ display:"flex", flexDirection:"column", gap:8 }}>
            {Object.entries(MODALIDADES).map(([key,m]) => (
              <button key={key} onClick={() => setModalidad(key)} style={{ width:"100%", padding:"10px 14px", border:`1px solid ${modalidad===key?D.gold:D.border}`, borderRadius:10, background:modalidad===key?D.goldDim:"transparent", color:modalidad===key?D.gold:D.textSub, fontSize:13, fontWeight:700, cursor:"pointer", textAlign:"left" }}>
                {modalidad===key && <Check size={13} style={{marginRight:4}}/>}{m.label} {m.size>1?`(${m.size} jugadores, scramble)`:"(1 jugador)"}
              </button>
            ))}
          </div>
        </Card>
        {MODALIDADES[modalidad].size > 1 && (
          <Card>
            <SLabel>Formato de juego</SLabel>
            <div style={{ display:"flex", gap:8 }}>
              <button onClick={() => setFormato("normal")} style={tog(formato!=="bestball")}>Normal (un score por equipo)</button>
              <button onClick={() => setFormato("bestball")} style={tog(formato==="bestball")}>Best Ball</button>
            </div>
            {formato==="bestball" && <div style={{ fontSize:11, color:D.textSub, marginTop:8 }}>Cada jugador anota su score; el equipo cuenta el mejor neto de cada hoyo. El HC se reparte por hoyo según el índice de hoyos del campo (lo capturas en la pantalla de Unidades). Los grupos de salida usan un solo código.</div>}
          </Card>
        )}
        <Card>
          <SLabel>% de Handicap aplicado</SLabel>
          <div style={{ display:"flex", alignItems:"center", gap:10 }}>
            <button onClick={() => setHcPercent(v => Math.max(0,(Number(v)||0)-5))} style={{ width:34,height:34,borderRadius:"50%",border:`1px solid ${D.border}`,background:"transparent",color:D.text,cursor:"pointer",fontSize:18,flexShrink:0 }}>−</button>
            <div style={{ flex:1, display:"flex", alignItems:"center", justifyContent:"center", gap:4 }}>
              <input
                type="number"
                min={0}
                max={100}
                step={1}
                value={hcPercent}
                onChange={e => {
                  const raw = e.target.value;
                  if (raw === "") { setHcPercent(""); return; }
                  const n = parseInt(raw, 10);
                  if (!isNaN(n)) setHcPercent(Math.max(0, Math.min(100, n)));
                }}
                onBlur={e => {
                  const n = parseInt(e.target.value, 10);
                  setHcPercent(isNaN(n) ? 0 : Math.max(0, Math.min(100, n)));
                }}
                style={{ width:70, textAlign:"center", fontSize:20, fontWeight:900, color:D.gold, border:`1px solid ${D.border}`, borderRadius:10, padding:"6px 4px", background:D.surface, boxSizing:"border-box" }}
              />
              <span style={{ fontSize:20, fontWeight:900, color:D.gold }}>%</span>
            </div>
            <button onClick={() => setHcPercent(v => Math.min(100,(Number(v)||0)+5))} style={{ width:34,height:34,borderRadius:"50%",border:`1px solid ${D.gold}`,background:D.goldDim,color:D.gold,cursor:"pointer",fontSize:18,flexShrink:0 }}>+</button>
          </div>
          <div style={{ fontSize:11, color:D.textSub, marginTop:8 }}>
            {modalidad==="individual" ? "Se aplica a cada jugador: HC × %" : "Se aplica al promedio de HC del equipo: (suma HC / integrantes) × %"}
          </div>
        </Card>
        <Btn onClick={crearTorneo}>Crear torneo y armar unidades</Btn>
        <Btn outline onClick={() => setScreen("dir")} style={{ marginTop:8 }}><ChevronLeft size={14}/> Volver</Btn>
      </div>
    </div>
  );

  // ── UNIDADES (equipos/jugadores competidores) ──
  if (screen==="unidades" && torneo) {
    const asignados = new Set(Object.values(torneo.unidades||{}).flatMap(u => u.jugadores.map(j=>j.id)));
    const disponibles = dir.filter(p => !asignados.has(p.id));
    const unidadesList = Object.values(torneo.unidades||{});
    const asignadosOtros = new Set(Object.values(torneo.unidades||{}).filter(u=>u.id!==editandoUnidadId).flatMap(u => u.jugadores.map(j=>j.id)));
    const disponiblesEdit = dir.filter(p => !asignadosOtros.has(p.id));
    return (
      <div style={appSt}>
        <Header title={torneo.nombre} />
        <div style={{ padding:"12px 12px" }}>
          <TabBar tabs={adminTabs} active="unidades" onChange={setScreen} />
          <Card>
            <SLabel>Nombre del torneo</SLabel>
            <div style={{ display:"flex", gap:8 }}>
              <input value={nombreTorneoEdit ?? torneo.nombre} onChange={e=>setNombreTorneoEdit(e.target.value)} placeholder="Nombre del torneo"
                style={{ flex:1, minWidth:0, padding:"10px 12px", border:`1px solid ${D.border}`, borderRadius:10, background:D.surface, color:D.text, fontSize:14, boxSizing:"border-box" }} />
              <button disabled={nombreTorneoEdit===null || !nombreTorneoEdit.trim() || nombreTorneoEdit.trim()===torneo.nombre}
                onClick={() => { const n = nombreTorneoEdit.trim(); set(ref(db, `torneos/${torneoId}/nombre`), n).then(() => { setNombreTorneoEdit(null); setGuardadoOk("Nombre del torneo actualizado"); setTimeout(()=>setGuardadoOk(""), 2000); }); }}
                style={{ padding:"0 14px", border:"none", borderRadius:10, background:(nombreTorneoEdit===null || !nombreTorneoEdit.trim() || nombreTorneoEdit.trim()===torneo.nombre)?D.border:D.gold, color:(nombreTorneoEdit===null || !nombreTorneoEdit.trim() || nombreTorneoEdit.trim()===torneo.nombre)?D.textDim:"#fff", fontSize:12, fontWeight:700, cursor:"pointer" }}>Guardar</button>
            </div>
            <div style={{ fontSize:10, color:D.textDim, marginTop:6 }}>Se puede cambiar en cualquier momento, incluso con el torneo en curso.</div>
          </Card>
          <Card>
            <SLabel>Número de hoyos</SLabel>
            <div style={{ display:"flex", gap:8 }}>
              {[9,18].map(h => {
                const act = torneo.pares.length === h;
                return (
                  <button key={h} onClick={() => {
                    if (act) return;
                    const ef = efectosCambioHoyos(h);
                    if (ef.scores > 0 || ef.grupos > 0) setConfirmHoyos(h); else aplicarCambioHoyos(h);
                  }} style={{ flex:1, padding:"10px 12px", border:`1px solid ${act?D.gold:D.border}`, borderRadius:10, background:act?D.goldDim:"transparent", color:act?D.gold:D.textSub, fontSize:13, fontWeight:700, cursor:act?"default":"pointer" }}>{act && <Check size={13} style={{marginRight:4}}/>}{h} hoyos</button>
                );
              })}
            </div>
            {confirmHoyos && (() => {
              const ef = efectosCambioHoyos(confirmHoyos);
              return (
                <div style={{ marginTop:10, padding:10, background:D.redBg, border:`1px solid ${D.danger}`, borderRadius:10 }}>
                  <div style={{ fontSize:12, color:D.danger, fontWeight:700, marginBottom:6 }}><AlertTriangle size={13} style={{ display:"inline", verticalAlign:"-2px", marginRight:4 }}/>Pasar a {confirmHoyos} hoyos</div>
                  <div style={{ fontSize:11, color:D.text, marginBottom:8 }}>
                    {ef.scores > 0 && <div>• Se borrarán {ef.scores} score{ef.scores!==1?"s":""} capturado{ef.scores!==1?"s":""} en los hoyos {confirmHoyos+1} en adelante.</div>}
                    {ef.grupos > 0 && <div>• Se desharán {ef.grupos} grupo{ef.grupos!==1?"s":""} que salía{ef.grupos!==1?"n":""} de un hoyo mayor a {confirmHoyos} (sus unidades quedan "sin grupo" para reasignarlas).</div>}
                  </div>
                  <div style={{ display:"flex", gap:8 }}>
                    <button onClick={() => aplicarCambioHoyos(confirmHoyos)} style={{ flex:1, padding:8, border:`1px solid ${D.danger}`, borderRadius:8, background:D.redBg, color:D.danger, fontSize:12, fontWeight:700, cursor:"pointer" }}>Sí, cambiar</button>
                    <button onClick={() => setConfirmHoyos(null)} style={{ flex:1, padding:8, border:`1px solid ${D.border}`, borderRadius:8, background:"transparent", color:D.textSub, fontSize:12, cursor:"pointer" }}>Cancelar</button>
                  </div>
                </div>
              );
            })()}
            <div style={{ fontSize:10, color:D.textDim, marginTop:6 }}>Se puede cambiar en cualquier momento. El HC aplicado se recalcula solo: a 9 hoyos es el 50% (HC 10 → 5). Al pasar de 18 a 9 se pide confirmación si hay scores o grupos que se verían afectados.</div>
          </Card>
          <Card>
            <SLabel>Apuestas entre jugadores</SLabel>
            <div style={{ display:"flex", gap:8 }}>
              <button onClick={() => set(ref(db, `torneos/${torneoId}/apuestasHabilitadas`), null)} style={tog(!torneo.apuestasHabilitadas)}>Desactivadas</button>
              <button onClick={() => set(ref(db, `torneos/${torneoId}/apuestasHabilitadas`), true)} style={tog(!!torneo.apuestasHabilitadas)}>Activadas</button>
            </div>
            <div style={{ fontSize:10, color:D.textDim, marginTop:6 }}>Apuestas externas (Score, Marcas y Tarjetas) entre jugadores de la misma salida. Quien anota a toda la salida ve una pestaña "Apuestas". No afectan scores, HC ni premios, y no se ven en la pantalla de TV.</div>
          </Card>
          {tamañoModalidad > 1 && (
            <Card>
              <SLabel>Formato de juego</SLabel>
              <div style={{ display:"flex", gap:8 }}>
                <button onClick={() => set(ref(db, `torneos/${torneoId}/formato`), null)} style={tog(!esBestBall(torneo))}>Normal</button>
                <button onClick={() => set(ref(db, `torneos/${torneoId}/formato`), "bestball")} style={tog(esBestBall(torneo))}>Best Ball</button>
              </div>
              {esBestBall(torneo) && (() => {
                const n = torneo.pares.length;
                const ix = indiceHoyosEfectivo(torneo);
                const dup = new Set(ix.filter((v, i) => ix.indexOf(v) !== i));
                const guardarIx = (i, txt) => {
                  const v = Math.max(1, Math.min(n, parseInt(txt, 10) || 0));
                  const nuevo = ix.slice(); nuevo[i] = txt === "" ? "" : v;
                  set(ref(db, `torneos/${torneoId}/indiceHoyos`), nuevo.map((x, k) => x === "" ? k + 1 : x));
                };
                return (
                  <>
                    <div style={{ fontSize:11, color:D.textSub, margin:"10px 0 6px" }}>Índice de hoyos (handicap del hoyo, 1 = el más difícil): es el número de la tarjeta del campo. Define en qué hoyos recibe golpes cada jugador. Si el campo ya trae su índice (como La Huerta) se carga solo; si no, se reparte en orden 1 a {n} hasta que lo captures.</div>
                    <div style={{ display:"grid", gridTemplateColumns:"repeat(6, 1fr)", gap:6 }}>
                      {ix.map((v, i) => (
                        <div key={i} style={{ textAlign:"center" }}>
                          <div style={{ fontSize:9, color:D.textSub }}>H{i+1}</div>
                          <input type="number" inputMode="numeric" min={1} max={n} value={v} onChange={e => guardarIx(i, e.target.value)}
                            style={{ width:"100%", padding:"6px 2px", textAlign:"center", fontSize:14, fontWeight:700, border:`1px solid ${dup.has(v)?D.danger:D.border}`, borderRadius:8, background:D.surface, color:dup.has(v)?D.danger:D.text, boxSizing:"border-box" }} />
                        </div>
                      ))}
                    </div>
                    {dup.size > 0 && <div style={{ fontSize:11, color:D.danger, marginTop:6 }}>Hay índices repetidos ({[...dup].join(", ")}). Cada hoyo debe tener un número distinto del 1 al {n}.</div>}
                    <button onClick={() => set(ref(db, `torneos/${torneoId}/indiceHoyos`), null)} style={{ marginTop:8, padding:"6px 12px", border:`1px solid ${D.border}`, borderRadius:8, background:"transparent", color:D.textSub, fontSize:11, cursor:"pointer" }}>Restablecer (índice del campo, u orden 1 a {n})</button>
                  </>
                );
              })()}
            </Card>
          )}
          <Card>
            <SLabel>% de HC del torneo</SLabel>
            <div style={{ display:"flex", alignItems:"center", gap:8 }}>
              <input type="number" inputMode="numeric" min={0} max={100} step={1} value={hcPctEdit ?? String(torneo.hcPercent)} onChange={e => setHcPctEdit(e.target.value)}
                style={{ width:80, textAlign:"center", fontSize:20, fontWeight:900, color:D.gold, border:`1px solid ${D.border}`, borderRadius:10, padding:"6px 4px", background:D.surface, boxSizing:"border-box" }} />
              <span style={{ fontSize:20, fontWeight:900, color:D.gold }}>%</span>
              <button disabled={hcPctEdit===null || hcPctEdit==="" || Number(hcPctEdit)===Number(torneo.hcPercent)} onClick={() => aplicarHcPercent(hcPctEdit)}
                style={{ marginLeft:"auto", padding:"9px 16px", border:"none", borderRadius:10, background:(hcPctEdit===null || hcPctEdit==="" || Number(hcPctEdit)===Number(torneo.hcPercent))?D.border:D.gold, color:"#fff", fontSize:13, fontWeight:700, cursor:"pointer" }}>Aplicar</button>
            </div>
            <button onClick={() => aplicarHcPercent(torneo.hcPercent, true)} style={{ marginTop:8, padding:"7px 12px", border:`1px solid ${D.border}`, borderRadius:10, background:"transparent", color:D.textSub, fontSize:12, cursor:"pointer" }}>Recalcular HC aplicado de todas las unidades</button>
            <div style={{ fontSize:10, color:D.textDim, marginTop:6 }}>El HC aplicado se redondea así: de 9.5 a 10.4 queda en 10, de 10.5 a 11.4 queda en 11 (el .5 sube). Se puede cambiar en cualquier momento: el HC aplicado de todas las unidades se recalcula solo y los scores no se tocan. Con 0% se pueden usar las ventajas manuales.</div>
          </Card>
          {esBestBall(torneo) && <TablaVentajasBB torneo={torneo} abierta0 />}
          <PremiosPosicionEditor torneo={torneo} torneoId={torneoId} subirImagen={subirImagen} uploadState={uploadState} />
          <Card>
            <SLabel>Ventajas manuales por jugador o equipo</SLabel>
            {Number(torneo.hcPercent) > 0 ? (
              <div style={{ fontSize:12, color:D.textSub }}>Solo disponible en torneos con HC 0%. Este torneo usa HC {torneo.hcPercent}%, así que las ventajas manuales no se pueden combinar con el hándicap oficial.</div>
            ) : (
              <>
                <button onClick={() => set(ref(db, `torneos/${torneoId}/ventajasManuales`), !torneo.ventajasManuales)}
                  style={{ display:"flex", alignItems:"center", gap:8, width:"100%", padding:"10px 12px", border:`1px solid ${torneo.ventajasManuales?D.gold:D.border}`, borderRadius:10, background:torneo.ventajasManuales?D.goldDim:"transparent", color:torneo.ventajasManuales?D.gold:D.textSub, fontSize:13, fontWeight:700, cursor:"pointer", textAlign:"left" }}>
                  <div style={{ width:18, height:18, borderRadius:5, border:`2px solid ${torneo.ventajasManuales?D.gold:D.border}`, background:torneo.ventajasManuales?D.gold:"transparent", display:"flex", alignItems:"center", justifyContent:"center", flexShrink:0 }}>{torneo.ventajasManuales && <Check size={12} color="#fff"/>}</div>
                  Permitir ventajas manuales por jugador o equipo
                </button>
                {torneo.ventajasManuales && (
                  <div style={{ marginTop:10 }}>
                    <div style={{ fontSize:11, color:D.textSub, marginBottom:8 }}>Total ajustado = golpes brutos + ventaja. Un valor <b>−1</b> resta un golpe (recibe ventaja); <b>+1</b> suma un golpe (da ventaja). Se aplica una sola vez al total de la ronda. Admite medios golpes (±0.5, ±1.5…): solo la parte entera cuenta en el total y el .5 sirve como primer desempate.</div>
                    {Object.values(torneo.unidades||{}).length === 0 && <div style={{ fontSize:12, color:D.textDim }}>Aún no hay unidades.</div>}
                    {Object.values(torneo.unidades||{}).map(u => {
                      const v = ventajaValida(u.ventaja) ? u.ventaja : 0;
                      const cambiar = (d) => { const nv = Math.max(-10, Math.min(10, v + d)); if (nv !== v) set(ref(db, `torneos/${torneoId}/unidades/${u.id}/ventaja`), nv); };
                      return (
                        <div key={u.id} style={{ display:"flex", alignItems:"center", gap:8, padding:"7px 0", borderBottom:`1px solid ${D.border}` }}>
                          <div style={{ flex:1, minWidth:0, fontSize:13, fontWeight:600, whiteSpace:"nowrap", overflow:"hidden", textOverflow:"ellipsis" }}>{u.nombre}</div>
                          <button onClick={() => cambiar(-0.5)} style={{ width:30, height:30, borderRadius:"50%", border:`1px solid ${D.border}`, background:D.surface, color:D.text, cursor:"pointer", fontSize:17, lineHeight:1, padding:0 }}>−</button>
                          <div style={{ width:48, textAlign:"center", fontSize:16, fontWeight:900, color:v===0?D.textSub:D.gold }}>{fmtVentaja(v)}</div>
                          <button onClick={() => cambiar(0.5)} style={{ width:30, height:30, borderRadius:"50%", border:`1px solid ${D.gold}`, background:D.goldDim, color:D.gold, cursor:"pointer", fontSize:17, lineHeight:1, padding:0 }}>+</button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </>
            )}
          </Card>
          <Card>
            <SLabel>Pares de campo (solo este torneo)</SLabel>
            <div style={{ display:"grid", gridTemplateColumns:"repeat(3, 1fr)", gap:6 }}>
              {torneo.pares.map((p, i) => {
                const base = CAMPOS[torneo.campo]?.pares?.[i];
                const cambiado = base !== undefined && base !== p;
                const cambiarPar = (d) => { const v = Math.max(3, Math.min(6, p + d)); if (v !== p) set(ref(db, `torneos/${torneoId}/pares/${i}`), v); };
                return (
                  <div key={i} style={{ display:"flex", alignItems:"center", justifyContent:"space-between", gap:4, padding:"6px 6px", border:`1px solid ${cambiado?D.gold:D.border}`, borderRadius:10, background:cambiado?D.goldDim:"transparent" }}>
                    <button onClick={() => cambiarPar(-1)} style={{ width:26, height:26, borderRadius:"50%", border:`1px solid ${D.border}`, background:D.surface, color:D.text, cursor:"pointer", fontSize:15, lineHeight:1, padding:0 }}>−</button>
                    <div style={{ textAlign:"center" }}>
                      <div style={{ fontSize:9, color:D.textSub }}>Hoyo {i+1}</div>
                      <div style={{ fontSize:16, fontWeight:900, color:cambiado?D.gold:D.text }}>{p}</div>
                    </div>
                    <button onClick={() => cambiarPar(1)} style={{ width:26, height:26, borderRadius:"50%", border:`1px solid ${D.gold}`, background:D.goldDim, color:D.gold, cursor:"pointer", fontSize:15, lineHeight:1, padding:0 }}>+</button>
                  </div>
                );
              })}
            </div>
            <div style={{ fontSize:10, color:D.textDim, marginTop:6 }}>Cambia el par solo en este torneo (el campo no se modifica). Los hoyos distintos al par original del campo se marcan en dorado. El vs Par se recalcula al instante.</div>
          </Card>
          <Card>
            <SLabel>{MODALIDADES[torneo.modalidad].label} · {torneo.pares.length} hoyos · HC {torneo.hcPercent}%</SLabel>
            <div style={{ fontSize:12, color:D.textSub }}>Selecciona {tamañoModalidad} jugador{tamañoModalidad>1?"es":""} para formar {tamañoModalidad>1?"un equipo":"una unidad individual"}.</div>
          </Card>
          <Card>
            <SLabel>Jugadores disponibles ({disponibles.length})</SLabel>
            {(() => {
              const norm = (t) => String(t||"").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
              const q = norm(busqJug.trim());
              const ordenados = disponibles.slice().sort((a,b) => a.name.localeCompare(b.name, "es"));
              const visibles = q ? ordenados.filter(p => norm(p.name).includes(q)) : ordenados;
              const elegidos = dir.filter(p => selJugadores.has(p.id));
              return (
                <>
                  <div style={{ position:"relative", marginBottom:8 }}>
                    <input value={busqJug} onChange={e=>setBusqJug(e.target.value)} placeholder="Buscar jugador por nombre…"
                      style={{ width:"100%", padding:"10px 34px 10px 12px", border:`1px solid ${D.border}`, borderRadius:10, background:D.surface, color:D.text, fontSize:14, boxSizing:"border-box" }} />
                    {busqJug && <button onClick={() => setBusqJug("")} style={{ position:"absolute", right:6, top:"50%", transform:"translateY(-50%)", border:"none", background:"transparent", color:D.textSub, cursor:"pointer", padding:6 }}><X size={16}/></button>}
                  </div>
                  {elegidos.length > 0 && (
                    <div style={{ display:"flex", flexWrap:"wrap", gap:6, marginBottom:8, padding:8, borderRadius:10, background:D.goldDim, border:`1px solid ${D.gold}55` }}>
                      {elegidos.map(p => (
                        <span key={p.id} onClick={() => toggleJugadorSel(p.id)} style={{ display:"inline-flex", alignItems:"center", gap:4, padding:"4px 8px", borderRadius:14, background:D.gold, color:"#fff", fontSize:12, fontWeight:700, cursor:"pointer" }}>{p.name} <X size={12}/></span>
                      ))}
                      <button onClick={() => setSelJugadores(new Set())} style={{ marginLeft:"auto", padding:"4px 8px", border:"none", background:"transparent", color:D.textSub, fontSize:11, textDecoration:"underline", cursor:"pointer" }}>Limpiar</button>
                    </div>
                  )}
                  {tamañoModalidad===1 && visibles.length>0 && (
                    <div style={{ display:"flex", gap:8, marginBottom:6 }}>
                      <button onClick={() => { const s2 = new Set(selJugadores); visibles.forEach(p => s2.add(p.id)); setSelJugadores(s2); }} style={{ padding:"6px 10px", border:`1px solid ${D.border}`, borderRadius:8, background:"transparent", color:D.textSub, fontSize:11, cursor:"pointer" }}>Marcar {q ? "los que se ven" : "todos"} ({visibles.length})</button>
                    </div>
                  )}
                  {disponibles.length===0 && <div style={{ textAlign:"center", color:D.textSub, padding:16, fontSize:13 }}>Todos los jugadores del directorio ya están asignados</div>}
                  {disponibles.length>0 && visibles.length===0 && <div style={{ textAlign:"center", color:D.textSub, padding:16, fontSize:13 }}>Sin resultados para “{busqJug}”</div>}
                  <div style={{ maxHeight:"46vh", overflowY:"auto", WebkitOverflowScrolling:"touch", border:`1px solid ${D.border}`, borderRadius:10, display:visibles.length?"block":"none" }}>
                    {visibles.map((p, idx) => {
                      const on = selJugadores.has(p.id);
                      return (
                        <div key={p.id} onClick={() => toggleJugadorSel(p.id)} style={{ display:"flex", alignItems:"center", gap:10, padding:"9px 10px", borderBottom:idx<visibles.length-1?`1px solid ${D.border}`:"none", cursor:"pointer", background:on?D.goldDim:"transparent" }}>
                          <div style={{ width:20,height:20,borderRadius:5,border:`2px solid ${on?D.gold:D.border}`,background:on?D.gold:"transparent",color:"#fff",display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0 }}>{on && <Check size={13} strokeWidth={3}/>}</div>
                          <div style={{ flex:1, fontSize:13, fontWeight:600 }}>{p.name}</div>
                          <div style={{ fontSize:11, color:D.gold }}>HC {p.hc}</div>
                        </div>
                      );
                    })}
                  </div>
                </>
              );
            })()}
          </Card>
          {tamañoModalidad>1 && (
            <Card>
              <SLabel>Nombre del equipo (opcional)</SLabel>
              <input value={nombreEquipo} onChange={e=>setNombreEquipo(e.target.value)} placeholder={`Equipo ${unidadesList.length+1}`}
                style={{ width:"100%", padding:"10px 12px", border:`1px solid ${D.border}`, borderRadius:10, background:D.surface, color:D.text, fontSize:14, boxSizing:"border-box" }} />
            </Card>
          )}
          <Btn onClick={crearUnidad} disabled={tamañoModalidad===1 ? selJugadores.size===0 : selJugadores.size!==tamañoModalidad}>
            {tamañoModalidad===1 ? `${selJugadores.size} seleccionado${selJugadores.size===1?"":"s"} — Crear ${selJugadores.size===1?"1 unidad":selJugadores.size+" unidades"}` : `${selJugadores.size}/${tamañoModalidad} seleccionados — Crear unidad`}
          </Btn>

          <Card style={{ marginTop:16 }}>
            <SLabel>Unidades creadas ({unidadesList.length})</SLabel>
            {guardadoOk && <div style={{ display:"flex", alignItems:"center", justifyContent:"center", gap:6, color:D.success, fontSize:12, fontWeight:600, marginBottom:8 }}><Check size={14}/>{guardadoOk}</div>}
            {unidadesList.length===0 && <div style={{ textAlign:"center", color:D.textSub, padding:16, fontSize:13 }}>Aún no hay unidades</div>}
            {unidadesList.map((u, idx) => (
              <div key={u.id} style={{ padding:"9px 0", borderBottom:idx<unidadesList.length-1?`1px solid ${D.border}`:"none" }}>
                <div style={{ display:"flex", alignItems:"center", gap:10 }}>
                  <Avatar name={u.nombre} id={u.id} size={28} />
                  <div style={{ flex:1 }}>
                    <div style={{ fontSize:13, fontWeight:600 }}>{u.nombre}</div>
                    <div style={{ fontSize:10, color:D.textSub }}>{u.jugadores.map(j=>j.name).join(", ")} · HC aplicado {u.hcAplicado}</div>
                  </div>
                  {u.grupoId && <div style={{ fontSize:10, color:D.success, fontWeight:700 }}>Hoyo {u.hoyoSalida+1}{u.horaSalida ? ` · ${u.horaSalida}` : ""}</div>}
                  <button onClick={() => editandoUnidadId===u.id ? cancelarEdicionUnidad() : iniciarEdicionUnidad(u)} style={{ padding:"4px 8px", border:`1px solid ${editandoUnidadId===u.id?D.gold:D.border}`, borderRadius:8, background:editandoUnidadId===u.id?D.goldDim:"transparent", color:editandoUnidadId===u.id?D.gold:D.textSub, fontSize:11, cursor:"pointer" }}>{editandoUnidadId===u.id ? <X size={13}/> : "Editar"}</button>
                  {!u.grupoId && <button onClick={() => eliminarUnidad(u.id)} style={{ padding:"4px 8px", border:`1px solid ${D.danger}44`, borderRadius:8, background:"transparent", color:D.danger, fontSize:11, cursor:"pointer" }}><Trash2 size={14}/></button>}
                </div>

                {editandoUnidadId===u.id && (
                  <div style={{ marginTop:10, padding:12, background:D.bg, borderRadius:10 }}>
                    {tamañoModalidad>1 && (
                      <input value={editNombre} onChange={e=>setEditNombre(e.target.value)} placeholder="Nombre del equipo"
                        style={{ width:"100%", padding:"8px 10px", border:`1px solid ${D.border}`, borderRadius:8, background:D.surface, color:D.text, fontSize:13, boxSizing:"border-box", marginBottom:10 }} />
                    )}
                    <div style={{ fontSize:11, color:D.textSub, marginBottom:8 }}>Selecciona {tamañoModalidad} jugador{tamañoModalidad>1?"es":""} ({editSelJugadores.size}/{tamañoModalidad})</div>
                    {disponiblesEdit.map((p, i) => (
                      <div key={p.id} onClick={() => { const s=new Set(editSelJugadores); if (s.has(p.id)) s.delete(p.id); else { if (s.size>=tamañoModalidad) return; s.add(p.id); } setEditSelJugadores(s); }}
                        style={{ display:"flex", alignItems:"center", gap:8, padding:"6px 0", borderBottom:i<disponiblesEdit.length-1?`1px solid ${D.border}`:"none", cursor:"pointer" }}>
                        <div style={{ width:18,height:18,borderRadius:5,border:`2px solid ${editSelJugadores.has(p.id)?D.gold:D.border}`,background:editSelJugadores.has(p.id)?D.goldDim:"transparent",color:D.gold,display:"flex",alignItems:"center",justifyContent:"center",fontSize:11,fontWeight:700 }}>{editSelJugadores.has(p.id) && <Check size={13}/>}</div>
                        <Avatar name={p.name} id={p.id} size={24} />
                        <div style={{ flex:1, fontSize:12, fontWeight:600 }}>{p.name}</div>
                        {editSelJugadores.has(p.id) ? (
                          <div onClick={e=>e.stopPropagation()} style={{ display:"flex", alignItems:"center", gap:4 }}>
                            <span style={{ fontSize:10, color:D.gold, fontWeight:700 }}>HC</span>
                            <input type="number" inputMode="decimal" step="0.1" min="0" value={editHcs[p.id] !== undefined ? editHcs[p.id] : String(p.hc)} onChange={e=>setEditHcs(h => ({ ...h, [p.id]: e.target.value }))}
                              style={{ width:52, padding:"4px 6px", border:`1px solid ${D.gold}`, borderRadius:8, background:D.surface, color:D.gold, fontSize:13, fontWeight:700, textAlign:"center", boxSizing:"border-box" }} />
                          </div>
                        ) : <div style={{ fontSize:10, color:D.gold }}>HC {p.hc}</div>}
                      </div>
                    ))}
                    <div style={{ fontSize:10, color:D.textDim, marginTop:8 }}>El HC editado aplica solo a este torneo (no cambia el directorio de jugadores).</div>
                    <div style={{ display:"flex", gap:8, marginTop:10 }}>
                      <button onClick={guardarEdicionUnidad} disabled={editSelJugadores.size!==tamañoModalidad} style={{ flex:1, padding:8, border:"none", borderRadius:8, background:editSelJugadores.size!==tamañoModalidad?D.border:D.gold, color:editSelJugadores.size!==tamañoModalidad?D.textDim:"#0A0E14", fontSize:12, fontWeight:700, cursor:editSelJugadores.size!==tamañoModalidad?"default":"pointer" }}>Guardar cambios</button>
                      <button onClick={cancelarEdicionUnidad} style={{ flex:1, padding:8, border:`1px solid ${D.border}`, borderRadius:8, background:"transparent", color:D.textSub, fontSize:12, cursor:"pointer" }}>Cancelar</button>
                    </div>
                    {u.grupoId && <div style={{ fontSize:10, color:D.textDim, marginTop:8 }}>Esta unidad ya está en un grupo de salida — cambiar sus integrantes no afecta su hoyo ni su código.</div>}
                  </div>
                )}
              </div>
            ))}
          </Card>
          <Btn outline onClick={() => setScreen("grupos")}>Siguiente: grupos de salida <ChevronRight size={16}/></Btn>
        </div>
      </div>
    );
  }

  // ── GRUPOS DE SALIDA Y CÓDIGOS ──
  if (screen==="grupos" && torneo) {
    const unidadesList = Object.values(torneo.unidades||{});
    const sinGrupo = unidadesList.filter(u => !u.grupoId);
    const gruposMap = {};
    unidadesList.filter(u=>u.grupoId).forEach(u => { (gruposMap[u.grupoId] = gruposMap[u.grupoId]||[]).push(u); });
    const todasAsignadas = sinGrupo.length===0 && unidadesList.length>0;
    const hoyosUsados = new Set(unidadesList.filter(u=>u.grupoId).map(u=>u.hoyoSalida+1));
    const salidaRepetida = unidadesList.some(u => u.grupoId && u.hoyoSalida+1 === hoyoSel && (u.horaSalida||"") === horaSel);

    return (
      <div style={appSt}>
        <Header title={torneo.nombre} />
        <div style={{ padding:"12px 12px" }}>
          <TabBar tabs={adminTabs} active="grupos" onChange={setScreen} />

          <Card>
            <SLabel>Campo de golf</SLabel>
            <select value={confirmCampo || torneo.campo} onChange={e => setConfirmCampo(e.target.value === torneo.campo ? null : e.target.value)} style={{ width:"100%", padding:"9px 10px", border:`1px solid ${D.border}`, borderRadius:10, background:D.surface, color:D.text, fontSize:14, fontWeight:600 }}>
              {Object.entries(CAMPOS).map(([k, c]) => <option key={k} value={k}>{c.nombre}</option>)}
            </select>
            {guardadoOk && <div style={{ display:"flex", alignItems:"center", gap:6, color:D.success, fontSize:12, fontWeight:700, marginTop:8 }}><Check size={14}/> {guardadoOk}</div>}
            {confirmCampo && (() => {
              const hayScores = Object.values(torneo.unidades||{}).some(u => (u.scores||[]).some(v => v !== null && v !== undefined));
              return (
                <div style={{ marginTop:10, padding:10, borderRadius:10, background:D.redBg, border:`1px solid ${D.danger}55` }}>
                  <div style={{ fontSize:12, color:D.danger, fontWeight:700, marginBottom:8 }}>
                    ¿Cambiar a {CAMPOS[confirmCampo].nombre}? Se reemplazan los pares por los de ese campo (los pares editados a mano se pierden). Grupos, códigos y HC no cambian.{hayScores ? " Ya hay scores capturados: se conservan, pero el vs par cambiará según los nuevos pares." : ""}
                  </div>
                  <div style={{ display:"flex", gap:8 }}>
                    <button onClick={() => aplicarCambioCampo(confirmCampo)} style={{ flex:1, padding:8, border:"none", borderRadius:8, background:D.danger, color:"#fff", fontSize:12, fontWeight:700, cursor:"pointer" }}>Sí, cambiar campo</button>
                    <button onClick={() => setConfirmCampo(null)} style={{ flex:1, padding:8, border:`1px solid ${D.border}`, borderRadius:8, background:"transparent", color:D.textSub, fontSize:12, cursor:"pointer" }}>Cancelar</button>
                  </div>
                </div>
              );
            })()}
          </Card>

          {sinGrupo.length>0 && (
            <Card>
              <SLabel>Armar grupo de salida</SLabel>
              <div style={{ fontSize:12, color:D.textSub, marginBottom:10 }}>{`Selecciona de 2 a ${grupoMax} unidades (el orden en que las toques define la cadena de marcaje: la 1ª anota a la 2ª, la 2ª a la 3ª... y la última anota a la 1ª).`}</div>
              <div style={{ display:"flex", alignItems:"center", gap:8, marginBottom:10 }}>
                <span style={{ fontSize:12, color:D.textSub }}>Máximo de unidades por grupo</span>
                <button onClick={() => setGrupoMax(m => Math.max(2, m-1))} style={{ width:26, height:26, borderRadius:"50%", border:`1px solid ${D.border}`, background:D.surface, color:D.text, fontWeight:900, cursor:"pointer" }}>−</button>
                <span style={{ minWidth:20, textAlign:"center", fontWeight:700, color:D.gold }}>{grupoMax}</span>
                <button onClick={() => setGrupoMax(m => Math.min(16, m+1))} style={{ width:26, height:26, borderRadius:"50%", border:`1px solid ${D.border}`, background:D.surface, color:D.text, fontWeight:900, cursor:"pointer" }}>+</button>
                <span style={{ fontSize:11, color:D.textDim }}>(en modalidad individual pueden salir más de 4 de un mismo hoyo)</span>
              </div>
              <div onClick={() => { if (!esBestBall(torneo)) setCodigoSalida(v => !v); }} style={{ display:"flex", alignItems:"center", gap:10, marginBottom:10, padding:"8px 10px", border:`1px solid ${(codigoSalida||esBestBall(torneo))?D.gold:D.border}`, borderRadius:10, background:(codigoSalida||esBestBall(torneo))?D.goldDim:"transparent", cursor:"pointer" }}>
                <div style={{ width:22,height:22,borderRadius:6,border:`2px solid ${(codigoSalida||esBestBall(torneo))?D.gold:D.border}`,background:(codigoSalida||esBestBall(torneo))?D.gold:"transparent",color:"#fff",display:"flex",alignItems:"center",justifyContent:"center" }}>{(codigoSalida||esBestBall(torneo)) && <Check size={14} strokeWidth={3}/>}</div>
                <div style={{ flex:1 }}>
                  <div style={{ fontSize:13, fontWeight:700 }}>Un solo código para toda la salida</div>
                  <div style={{ fontSize:11, color:D.textSub }}>Un jugador del grupo anota el score de todos. Sin cadena de marcaje.</div>
                </div>
              </div>
              <div style={{ marginBottom:10 }}>
                <span style={{ fontSize:12, color:D.textSub, marginRight:8 }}>Hoyo de salida</span>
                <select value={hoyoSel} onChange={e=>setHoyoSel(parseInt(e.target.value))} style={{ padding:"6px 10px", border:`1px solid ${salidaRepetida?D.danger:D.border}`, borderRadius:8, background:D.surface, color:D.text, fontSize:13 }}>
                  {torneo.pares.map((_,i) => <option key={i} value={i+1}>Hoyo {i+1}{hoyosUsados.has(i+1)?" (ya hay grupos)":""}</option>)}
                </select>
                <span style={{ fontSize:12, color:D.textSub, margin:"0 8px 0 12px" }}>Tee time</span>
                <input type="time" value={horaSel} onChange={e=>setHoraSel(e.target.value)} style={{ padding:"5px 8px", border:`1px solid ${salidaRepetida?D.danger:D.border}`, borderRadius:8, background:D.surface, color:D.text, fontSize:13 }} />
                {horaSel && <button onClick={() => setHoraSel("")} style={{ marginLeft:6, fontSize:11, color:D.textSub, background:"none", border:"none", cursor:"pointer" }}>quitar</button>}
                {salidaRepetida && <div style={{ display:"flex", alignItems:"center", gap:5, fontSize:11, color:D.danger, marginTop:6 }}><AlertTriangle size={13}/> Ya hay un grupo saliendo del hoyo {hoyoSel}{horaSel ? ` a las ${horaSel}` : ""}. Verifica que sea correcto antes de continuar.</div>}
              </div>
              {sinGrupo.map((u, idx) => {
                const pos = selUnidades.indexOf(u.id);
                return (
                  <div key={u.id} onClick={() => toggleUnidadGrupo(u.id)} style={{ display:"flex", alignItems:"center", gap:10, padding:"8px 0", borderBottom:idx<sinGrupo.length-1?`1px solid ${D.border}`:"none", cursor:"pointer" }}>
                    <div style={{ width:22,height:22,borderRadius:"50%",border:`2px solid ${pos>=0?D.gold:D.border}`,background:pos>=0?D.goldDim:"transparent",color:D.gold,display:"flex",alignItems:"center",justifyContent:"center",fontSize:11,fontWeight:900 }}>{pos>=0?pos+1:""}</div>
                    <Avatar name={u.nombre} id={u.id} size={26} />
                    <div style={{ flex:1, fontSize:13, fontWeight:600 }}>{u.nombre}</div>
                  </div>
                );
              })}
              <Btn onClick={crearGrupo} disabled={selUnidades.length<2}>Crear grupo ({selUnidades.length} unidades) <ChevronRight size={16}/></Btn>
            </Card>
          )}

          <Card>
            <SLabel>Grupos armados</SLabel>
            {Object.keys(gruposMap).length===0 && <div style={{ textAlign:"center", color:D.textSub, padding:16, fontSize:13 }}>Aún no hay grupos</div>}
            {Object.entries(gruposMap).map(([gid, us]) => (
              <div key={gid} style={{ padding:"10px 0", borderBottom:`1px solid ${D.border}` }}>
                <div style={{ display:"flex", alignItems:"center", gap:8, marginBottom:6 }}>
                  <span style={{ fontSize:11, color:D.gold, fontWeight:700 }}>Hoyo de salida:</span>
                  <select value={us[0].hoyoSalida+1} onChange={e=>cambiarHoyoGrupo(us, parseInt(e.target.value))} style={{ padding:"3px 8px", border:`1px solid ${D.border}`, borderRadius:8, background:D.surface, color:D.gold, fontSize:12, fontWeight:700 }}>
                    {torneo.pares.map((_,i) => <option key={i} value={i+1}>Hoyo {i+1}</option>)}
                  </select>
                  <span style={{ fontSize:11, color:D.gold, fontWeight:700, marginLeft:6 }}>Tee time:</span>
                  <input type="time" value={us[0].horaSalida || ""} onChange={e=>cambiarHoraGrupo(us, e.target.value)} style={{ padding:"2px 6px", border:`1px solid ${D.border}`, borderRadius:8, background:D.surface, color:D.gold, fontSize:12, fontWeight:700 }} />
                </div>
                <div style={{ display:"flex", flexWrap:"wrap", alignItems:"center", gap:6 }}>
                  {us.map((u,i) => (
                    <div key={u.id} style={{ display:"flex", alignItems:"center", gap:4 }}>
                      <div style={{ padding:"4px 10px", background:D.goldDim, border:`1px solid ${D.gold}33`, borderRadius:14, fontSize:12, fontWeight:600 }}>{u.nombre}</div>
                      {i<us.length-1 && <ChevronRight size={13} color={D.textDim}/>}
                    </div>
                  ))}
                  <span style={{ color:D.textDim, display:"inline-flex", alignItems:"center", gap:3 }}><ChevronRight size={13}/> ({us[0].nombre})</span>
                </div>
                {us[0].codigoGrupo && (
                  <div style={{ marginTop:6, padding:"8px 10px", border:`1px solid ${D.gold}55`, borderRadius:10, background:D.goldDim }}>
                    <div style={{ display:"flex", alignItems:"center", gap:8 }}>
                      <div style={{ flex:1 }}>
                        <div style={{ fontSize:11, color:D.textSub }}>Código de la salida (un jugador anota a todos)</div>
                        <div style={{ fontSize:20, fontWeight:900, color:D.gold, letterSpacing:2 }}>{us[0].codigo}</div>
                      </div>
                      <button onClick={() => compartirCodigoSalida(us)} style={{ padding:"6px 12px", border:"none", borderRadius:8, background:"#25D366", color:"#fff", fontSize:11, fontWeight:700, cursor:"pointer", flexShrink:0 }}><MessageCircle size={13}/> Enviar</button>
                    </div>
                  </div>
                )}
                <div style={{ marginTop:6, display:"flex", flexDirection:"column", gap:8 }}>
                  {us.map(u => {
                    const marcaA = torneo.unidades?.[u.marcaA];
                    return (
                      <div key={u.id} style={{ padding:"6px 0", borderBottom:`1px solid ${D.border}` }}>
                        <div style={{ display:"flex", alignItems:"center", gap:8 }}>
                          <div style={{ flex:1 }}>
                            <div style={{ fontSize:12, fontWeight:700 }}>{u.nombre}</div>
                            {u.jugadores && u.jugadores.length>0 && <div style={{ fontSize:10, color:D.textSub }}>{u.jugadores.map(j=>j.name).join(", ")}</div>}
                          </div>
                          <button onClick={() => { iniciarEdicionUnidad(u); setScreen("unidades"); }} style={{ padding:"4px 10px", border:`1px solid ${D.border}`, borderRadius:8, background:"transparent", color:D.textSub, fontSize:11, cursor:"pointer", flexShrink:0 }}><Pencil size={12}/> Cambiar jugadores</button>
                          {!u.codigoGrupo && <button onClick={() => compartirCodigoIndividual(u)} style={{ padding:"4px 10px", border:"none", borderRadius:8, background:"#25D366", color:"#fff", fontSize:11, fontWeight:700, cursor:"pointer", flexShrink:0 }}><MessageCircle size={13}/> Enviar</button>}
                        </div>
                        {!u.codigoGrupo && <div style={{ fontSize:11, color:D.textSub, marginTop:4 }}>Código (link): <b style={{ color:D.gold }}>{u.codigo}</b></div>}
                        {marcaA && <div style={{ fontSize:11, color:D.textSub }}>Código App (Registro de Score): anota a <b style={{ color:D.gold }}>{marcaA.nombre}</b></div>}
                      </div>
                    );
                  })}
                </div>
                <div style={{ marginTop:8 }}>
                  {confirmDisolver===gid ? (
                    <div style={{ display:"flex", alignItems:"center", gap:8 }}>
                      <span style={{ fontSize:11, color:D.danger, flex:1 }}>¿Deshacer este grupo? Las unidades vuelven a "sin grupo" para reasignarlas.</span>
                      <button onClick={() => disolverGrupo(us)} style={{ padding:"5px 10px", border:`1px solid ${D.danger}`, borderRadius:8, background:D.redBg, color:D.danger, fontSize:11, fontWeight:700, cursor:"pointer" }}>Sí</button>
                      <button onClick={() => setConfirmDisolver(null)} style={{ padding:"5px 10px", border:`1px solid ${D.border}`, borderRadius:8, background:"transparent", color:D.textSub, fontSize:11, cursor:"pointer" }}>No</button>
                    </div>
                  ) : (
                    <button onClick={() => setConfirmDisolver(gid)} style={{ padding:"5px 10px", border:`1px solid ${D.danger}44`, borderRadius:8, background:"transparent", color:D.danger, fontSize:11, cursor:"pointer" }}><Undo2 size={13}/> Deshacer grupo (mover equipos)</button>
                  )}
                </div>
              </div>
            ))}
          </Card>

          {torneo.status !== "en_juego" && torneo.status !== "finalizada" && (
            <Btn onClick={iniciarTorneo} disabled={!todasAsignadas}>{todasAsignadas ? <><Flag size={16}/> Iniciar torneo</> : `Faltan ${sinGrupo.length} unidades por agrupar`}</Btn>
          )}
          {torneo.status === "en_juego" && (
            <div style={{ padding:"10px 12px", background:D.greenBg, border:`1px solid ${D.success}`, borderRadius:10, color:D.success, fontSize:12, fontWeight:600, textAlign:"center", marginBottom:10 }}><Check size={14} style={{display:"inline",verticalAlign:"-2px",marginRight:5}}/>Torneo en curso — los equipos ya pueden anotar</div>
          )}
        </div>
      </div>
    );
  }

  // ── O'YES: CONFIGURACIÓN ──
  if (screen==="oyes" && torneo) {
    const holesDisponibles = hoyosFisicos(torneo);
    const yaConfigurado = !!torneo.oyes?.password;
    return (
      <div style={appSt}>
        <Header title={torneo.nombre} />
        <div style={{ padding:"12px 12px" }}>
          <TabBar tabs={adminTabs} active="oyes" onChange={setScreen} />
          <input ref={inputPeHoyo118Ref} type="file" accept="image/png,image/jpeg,image/svg+xml" style={{ display:"none" }} onChange={e => { const f=e.target.files[0]; if (f) subirImagenPremioEspecial("hoyo118", f); e.target.value=""; }} />
          <input ref={inputPePartRef} type="file" accept="image/png,image/jpeg,image/svg+xml" style={{ display:"none" }} onChange={e => { const f=e.target.files[0]; if (f) subirImagenPremioEspecial("participantes", f); e.target.value=""; }} />

          <Card>
            <SLabel>Modalidad de premiación</SLabel>
            {[
              {key:"general", label:"O'Yes General", desc:"Un solo premio (o varios lugares) sin importar en qué hoyo se hizo, entre todos los hoyos seleccionados."},
              {key:"hoyo", label:"O'Yes por Hoyo", desc:"Premios independientes en cada hoyo seleccionado."},
            ].map(o => (
              <button key={o.key} onClick={() => setOyesModo(o.key)} style={{ width:"100%", padding:"10px 14px", border:`1px solid ${oyesModo===o.key?D.gold:D.border}`, borderRadius:10, background:oyesModo===o.key?D.goldDim:"transparent", color:oyesModo===o.key?D.gold:D.textSub, fontSize:13, fontWeight:700, cursor:"pointer", textAlign:"left", marginBottom:8 }}>
                {oyesModo===o.key && <Check size={13} style={{marginRight:4}}/>}{o.label}
                <div style={{ fontSize:11, fontWeight:400, color:D.textDim, marginTop:2 }}>{o.desc}</div>
              </button>
            ))}
          </Card>

          <Card>
            <SLabel>Hoyos con premio de O'Yes</SLabel>
            {CAMPOS[torneo.campo]?.nueveHoyos && torneo.pares.length===18 && (
              <div style={{ fontSize:11, color:D.textSub, marginBottom:10 }}>Como este campo es de 9 hoyos jugados dos veces, cada hoyo combina automáticamente sus dos vueltas (ej. Hoyo 1 incluye lo anotado tanto en la salida de Blancas como en la de Azules).</div>
            )}
            <div style={{ display:"flex", flexWrap:"wrap", gap:8 }}>
              {holesDisponibles.map(h => (
                <button key={h} onClick={() => toggleOyesHole(h)} style={{ padding:"8px 14px", border:`1px solid ${oyesHoles.includes(h)?D.gold:D.border}`, borderRadius:10, background:oyesHoles.includes(h)?D.goldDim:"transparent", color:oyesHoles.includes(h)?D.gold:D.textSub, fontSize:13, fontWeight:700, cursor:"pointer" }}>
                  {oyesHoles.includes(h) && <Check size={13} style={{marginRight:4}}/>}Hoyo {h}
                </button>
              ))}
            </div>
          </Card>

          <Card>
            <SLabel>Número de premios (lugares) {oyesModo==="hoyo" ? "por hoyo" : ""}</SLabel>
            <div style={{ display:"flex", alignItems:"center", gap:10 }}>
              <button onClick={() => setOyesPremios(v => Math.max(1,(Number(v)||0)-1))} style={{ width:34,height:34,borderRadius:"50%",border:`1px solid ${D.border}`,background:"transparent",color:D.text,cursor:"pointer",fontSize:18,flexShrink:0 }}>−</button>
              <input
                type="number"
                min={1}
                max={10}
                step={1}
                value={oyesPremios}
                onChange={e => {
                  const raw = e.target.value;
                  if (raw === "") { setOyesPremios(""); return; }
                  const n = parseInt(raw, 10);
                  if (!isNaN(n)) setOyesPremios(Math.max(1, Math.min(10, n)));
                }}
                onBlur={e => {
                  const n = parseInt(e.target.value, 10);
                  setOyesPremios(isNaN(n) ? 1 : Math.max(1, Math.min(10, n)));
                }}
                style={{ flex:1, textAlign:"center", fontSize:20, fontWeight:900, color:D.gold, border:`1px solid ${D.border}`, borderRadius:10, padding:"6px 4px", background:D.surface, boxSizing:"border-box" }}
              />
              <button onClick={() => setOyesPremios(v => Math.min(10,(Number(v)||0)+1))} style={{ width:34,height:34,borderRadius:"50%",border:`1px solid ${D.gold}`,background:D.goldDim,color:D.gold,cursor:"pointer",fontSize:18,flexShrink:0 }}>+</button>
            </div>
          </Card>

          <Card>
            <SLabel>Premio por lugar (opcional)</SLabel>
            <div style={{ fontSize:11, color:D.textSub, marginBottom:10 }}>Ej. "Premio en efectivo", "Bolsa de golf", "Palos de golf", "Viaje a Cancún". Aparecerá en la pantalla de O'Yes junto a cada lugar premiado.</div>
            <div style={{ display:"flex", flexDirection:"column", gap:8 }}>
              {Array.from({ length: Math.max(1, Math.min(10, parseInt(oyesPremios,10)||1)) }).map((_, i) => (
                <div key={i} style={{ display:"flex", alignItems:"center", gap:8 }}>
                  <div style={{ width:26, height:26, borderRadius:"50%", background:D.goldDim, border:`1px solid ${D.gold}`, display:"flex", alignItems:"center", justifyContent:"center", fontSize:12, fontWeight:900, color:D.gold, flexShrink:0 }}>{i+1}</div>
                  <input
                    value={oyesPremiosNombres[i] || ""}
                    onChange={e => setOyesPremioNombre(i, e.target.value)}
                    placeholder={`Premio para el lugar ${i+1}`}
                    style={{ flex:1, padding:"8px 10px", border:`1px solid ${D.border}`, borderRadius:10, background:D.surface, color:D.text, fontSize:13, boxSizing:"border-box" }}
                  />
                </div>
              ))}
            </div>
          </Card>

          <Card>
            <SLabel><Sparkles size={14}/> Premios Especiales</SLabel>
            <div style={{ fontSize:11, color:D.textSub, marginBottom:12 }}>Premios adicionales e independientes del O'Yes normal, para el primer Hole in One del torneo. Puedes activar uno, ambos o ninguno.</div>

            <div style={{ border:`1px solid ${peHoyo118Activo?D.gold:D.border}`, borderRadius:12, padding:12, marginBottom:10, background:peHoyo118Activo?D.goldDim:"transparent" }}>
              <button onClick={() => setPeHoyo118Activo(v => !v)} style={{ display:"flex", alignItems:"center", gap:8, width:"100%", padding:0, border:"none", background:"transparent", color:peHoyo118Activo?D.gold:D.textSub, fontSize:13, fontWeight:700, cursor:"pointer", textAlign:"left", marginBottom:peHoyo118Activo?10:0 }}>
                <div style={{ width:18,height:18,borderRadius:5,border:`2px solid ${peHoyo118Activo?D.gold:D.border}`,background:peHoyo118Activo?D.gold:"transparent",display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0 }}>{peHoyo118Activo && <Check size={12} color="#fff"/>}</div>
                Primer Hole in One en hoyos seleccionados
              </button>
              {peHoyo118Activo && (
                <div style={{ display:"flex", flexDirection:"column", gap:8 }}>
                  <div style={{ fontSize:11, color:D.textSub }}>Elige los hoyos de este premio — varía de torneo a torneo (tradicionalmente el 1 y el 18, pero puede ser cualquiera).</div>
                  <div style={{ display:"flex", flexWrap:"wrap", gap:8 }}>
                    {holesDisponibles.map(h => (
                      <button key={h} onClick={() => togglePeHoyo118Hole(h)} style={{ padding:"7px 12px", border:`1px solid ${peHoyo118Holes.includes(h)?D.gold:D.border}`, borderRadius:10, background:peHoyo118Holes.includes(h)?D.goldDim:"transparent", color:peHoyo118Holes.includes(h)?D.gold:D.textSub, fontSize:12, fontWeight:700, cursor:"pointer" }}>
                        {peHoyo118Holes.includes(h) && <Check size={12} style={{marginRight:4}}/>}Hoyo {h}
                      </button>
                    ))}
                  </div>
                  <input value={peHoyo118Nombre} onChange={e=>setPeHoyo118Nombre(e.target.value)} placeholder="Nombre del premio (opcional)" style={{ padding:"8px 10px", border:`1px solid ${D.border}`, borderRadius:10, background:D.surface, color:D.text, fontSize:13, boxSizing:"border-box" }} />
                  <input value={peHoyo118Valor} onChange={e=>setPeHoyo118Valor(e.target.value)} placeholder="Valor o descripción del premio (opcional)" style={{ padding:"8px 10px", border:`1px solid ${D.border}`, borderRadius:10, background:D.surface, color:D.text, fontSize:13, boxSizing:"border-box" }} />
                  {(() => {
                    const st = uploadState.pe_hoyo118 || {};
                    const img = torneo.oyes?.premiosEspeciales?.hoyo118?.imagen || null;
                    return (
                      <div>
                        <div style={{ fontSize:11, color:D.textSub, marginBottom:6 }}>Imagen del premio (opcional)</div>
                        {img && !st.uploading && <img src={getLogoUrl(img)} alt="" style={{ height:70, maxWidth:160, objectFit:"contain", borderRadius:8, marginBottom:8, display:"block" }} />}
                        {st.uploading && <div style={{ fontSize:11, color:D.textSub, marginBottom:8 }}>Subiendo…</div>}
                        {st.error && <div style={{ fontSize:11, color:D.danger, marginBottom:8 }}>{st.error}</div>}
                        <div style={{ display:"flex", gap:8 }}>
                          <button onClick={() => inputPeHoyo118Ref.current.click()} disabled={st.uploading} style={{ flex:1, padding:8, border:`1px solid ${D.gold}`, borderRadius:8, background:D.goldDim, color:D.gold, fontSize:11, fontWeight:700, cursor:st.uploading?"default":"pointer" }}>{img ? "Reemplazar imagen" : "Agregar imagen"}</button>
                          {img && !st.uploading && <button onClick={() => eliminarImagenPremioEspecial("hoyo118")} style={{ padding:"8px 10px", border:`1px solid ${D.danger}44`, borderRadius:8, background:"transparent", color:D.danger, cursor:"pointer" }}><Trash2 size={13}/></button>}
                        </div>
                      </div>
                    );
                  })()}
                </div>
              )}
            </div>

            <div style={{ border:`1px solid ${pePartActivo?D.gold:D.border}`, borderRadius:12, padding:12, background:pePartActivo?D.goldDim:"transparent" }}>
              <button onClick={() => setPePartActivo(v => !v)} style={{ display:"flex", alignItems:"center", gap:8, width:"100%", padding:0, border:"none", background:"transparent", color:pePartActivo?D.gold:D.textSub, fontSize:13, fontWeight:700, cursor:"pointer", textAlign:"left", marginBottom:pePartActivo?10:0 }}>
                <div style={{ width:18,height:18,borderRadius:5,border:`2px solid ${pePartActivo?D.gold:D.border}`,background:pePartActivo?D.gold:"transparent",display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0 }}>{pePartActivo && <Check size={12} color="#fff"/>}</div>
                Primer Hole in One en Hoyos Participantes
              </button>
              {pePartActivo && (
                <div style={{ display:"flex", flexDirection:"column", gap:8 }}>
                  <div style={{ fontSize:11, color:D.textSub }}>Usa los mismos hoyos participantes seleccionados arriba{oyesHoles.length>0 ? ` (Hoyo ${oyesHoles.join(", ")})` : ""}.</div>
                  <input value={pePartNombre} onChange={e=>setPePartNombre(e.target.value)} placeholder="Nombre del premio (opcional)" style={{ padding:"8px 10px", border:`1px solid ${D.border}`, borderRadius:10, background:D.surface, color:D.text, fontSize:13, boxSizing:"border-box" }} />
                  <input value={pePartValor} onChange={e=>setPePartValor(e.target.value)} placeholder="Valor o descripción del premio (opcional)" style={{ padding:"8px 10px", border:`1px solid ${D.border}`, borderRadius:10, background:D.surface, color:D.text, fontSize:13, boxSizing:"border-box" }} />
                  {(() => {
                    const st = uploadState.pe_participantes || {};
                    const img = torneo.oyes?.premiosEspeciales?.participantes?.imagen || null;
                    return (
                      <div>
                        <div style={{ fontSize:11, color:D.textSub, marginBottom:6 }}>Imagen del premio (opcional)</div>
                        {img && !st.uploading && <img src={getLogoUrl(img)} alt="" style={{ height:70, maxWidth:160, objectFit:"contain", borderRadius:8, marginBottom:8, display:"block" }} />}
                        {st.uploading && <div style={{ fontSize:11, color:D.textSub, marginBottom:8 }}>Subiendo…</div>}
                        {st.error && <div style={{ fontSize:11, color:D.danger, marginBottom:8 }}>{st.error}</div>}
                        <div style={{ display:"flex", gap:8 }}>
                          <button onClick={() => inputPePartRef.current.click()} disabled={st.uploading} style={{ flex:1, padding:8, border:`1px solid ${D.gold}`, borderRadius:8, background:D.goldDim, color:D.gold, fontSize:11, fontWeight:700, cursor:st.uploading?"default":"pointer" }}>{img ? "Reemplazar imagen" : "Agregar imagen"}</button>
                          {img && !st.uploading && <button onClick={() => eliminarImagenPremioEspecial("participantes")} style={{ padding:"8px 10px", border:`1px solid ${D.danger}44`, borderRadius:8, background:"transparent", color:D.danger, cursor:"pointer" }}><Trash2 size={13}/></button>}
                        </div>
                      </div>
                    );
                  })()}
                </div>
              )}
            </div>
          </Card>

          <Btn onClick={guardarConfigOyes} disabled={oyesHoles.length===0}>{yaConfigurado ? "Guardar cambios" : "Activar O'Yes en este torneo"}</Btn>

          {yaConfigurado && (
            <>
              <Card style={{ marginTop:16 }}>
                <SLabel><KeyRound size={14}/> Acceso para anotar</SLabel>
                <div style={{ fontSize:12, color:D.textSub, marginBottom:10 }}>Comparte este link y la contraseña con quien vaya a anotar distancias en el campo (puede ser más de una persona, todos usan la misma contraseña).</div>
                <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", padding:"10px 12px", background:D.goldDim, borderRadius:10, marginBottom:10 }}>
                  <span style={{ fontSize:12, color:D.textSub }}>Contraseña</span>
                  <div style={{ display:"flex", alignItems:"center", gap:10 }}>
                    <span style={{ fontSize:18, fontWeight:900, color:D.gold, letterSpacing:2 }}>{torneo.oyes.password}</span>
                    <button onClick={generarPasswordOyes} style={{ padding:"4px 8px", border:`1px solid ${D.border}`, borderRadius:8, background:"transparent", color:D.textSub, fontSize:10, cursor:"pointer" }}><RefreshCw size={12}/> Regenerar</button>
                  </div>
                </div>
                <button onClick={compartirOyesWhatsapp} style={{ width:"100%", padding:"12px", border:"none", borderRadius:12, background:"#25D366", color:"#fff", fontSize:13, fontWeight:700, cursor:"pointer" }}><MessageCircle size={15}/> Compartir por WhatsApp (link + contraseña)</button>
              </Card>

              <Card>
                <SLabel><Tv size={14}/> Ver clasificación en vivo</SLabel>
                <div style={{ fontSize:12, color:D.textSub, marginBottom:8 }}>Este link es público, sin contraseña — ideal para proyectar.</div>
                <div style={{ fontSize:11, color:D.gold, wordBreak:"break-all" }}>{window.location.origin}{window.location.pathname}?torneo={torneoId}&vista=oyes</div>
              </Card>

              <Card>
                <SLabel><Target size={14}/> Anotar O'Yes (como admin)</SLabel>
                <div style={{ fontSize:12, color:D.textSub, marginBottom:10 }}>Como admin puedes anotar el O'Yes de cualquier jugador directamente, sin necesitar la contraseña de anotación — útil para capturarlo tú mismo en el momento.</div>
                {adminOyesOkMsg && <div style={{ display:"flex", alignItems:"center", justifyContent:"center", gap:6, padding:"8px 12px", background:D.greenBg, border:`1px solid ${D.success}`, borderRadius:10, color:D.success, fontSize:12, textAlign:"center", fontWeight:600, marginBottom:10 }}><Check size={14}/>{adminOyesOkMsg}</div>}
                <div style={{ fontSize:11, color:D.textSub, marginBottom:6 }}>Jugador</div>
                <input value={adminOyesBusqueda} onChange={e=>setAdminOyesBusqueda(e.target.value)} placeholder="Buscar jugador..." style={{ width:"100%", padding:"9px 12px", border:`1px solid ${D.border}`, borderRadius:10, background:D.surface, color:D.text, fontSize:14, boxSizing:"border-box", marginBottom:8 }} />
                <div style={{ maxHeight:160, overflowY:"auto", border:`1px solid ${D.border}`, borderRadius:10, marginBottom:12 }}>
                  {todosLosJugadores(torneo).filter(j => j.name.toLowerCase().includes(adminOyesBusqueda.toLowerCase())).map(j => (
                    <div key={j.id} onClick={() => setAdminOyesJugadorId(String(j.id))} style={{ display:"flex", alignItems:"center", gap:8, padding:"8px 10px", background:String(adminOyesJugadorId)===String(j.id)?D.goldDim:"transparent", cursor:"pointer", borderBottom:`1px solid ${D.border}` }}>
                      <Avatar name={j.name} id={j.id} size={24} />
                      <div style={{ flex:1, fontSize:13, fontWeight:600 }}>{j.name}</div>
                      <div style={{ fontSize:10, color:D.textSub }}>{j.unidadNombre}</div>
                    </div>
                  ))}
                  {todosLosJugadores(torneo).filter(j => j.name.toLowerCase().includes(adminOyesBusqueda.toLowerCase())).length===0 && <div style={{ padding:12, textAlign:"center", color:D.textSub, fontSize:12 }}>Sin resultados</div>}
                </div>
                <div style={{ fontSize:11, color:D.textSub, marginBottom:6 }}>Hoyo</div>
                <div style={{ display:"flex", flexWrap:"wrap", gap:8, marginBottom:12 }}>
                  {opcionesHoyoOyes(torneo).map(opt => (
                    <button key={opt.jugado} onClick={() => setAdminOyesHole(String(opt.jugado))} style={{ padding:"8px 14px", border:`1px solid ${String(adminOyesHole)===String(opt.jugado)?D.gold:D.border}`, borderRadius:10, background:String(adminOyesHole)===String(opt.jugado)?D.goldDim:"transparent", color:String(adminOyesHole)===String(opt.jugado)?D.gold:D.textSub, fontSize:13, fontWeight:700, cursor:"pointer" }}>{opt.label}</button>
                  ))}
                </div>
                <div style={{ fontSize:11, color:D.textSub, marginBottom:6 }}>Distancia</div>
                <button onClick={() => { setAdminOyesHoleInOne(v => !v); setAdminOyesCm(""); }} style={{ display:"flex", alignItems:"center", gap:8, width:"100%", padding:"10px 12px", border:`1px solid ${adminOyesHoleInOne?D.gold:D.border}`, borderRadius:10, background:adminOyesHoleInOne?D.goldDim:"transparent", color:adminOyesHoleInOne?D.gold:D.textSub, fontSize:13, fontWeight:700, cursor:"pointer", marginBottom:10, boxSizing:"border-box" }}>
                  <div style={{ width:18,height:18,borderRadius:5,border:`2px solid ${adminOyesHoleInOne?D.gold:D.border}`,background:adminOyesHoleInOne?D.gold:"transparent",display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0 }}>{adminOyesHoleInOne && <Check size={12} color="#fff"/>}</div>
                  <Sparkles size={14}/> Hole in One
                </button>
                {adminOyesHoleInOne ? (
                  <div style={{ textAlign:"center", padding:"10px 12px", background:D.goldDim, border:`1px solid ${D.gold}`, borderRadius:10, color:D.gold, fontSize:13, fontWeight:700, marginBottom:14 }}>Se guardará como 0.00 cm (Hole in One)</div>
                ) : (
                  <input type="number" min="0" step="0.01" value={adminOyesCm} onChange={e=>setAdminOyesCm(e.target.value)} placeholder="Distancia en centímetros, ej. 245 o 245.5" style={{ width:"100%", padding:"10px 12px", border:`1px solid ${D.border}`, borderRadius:10, background:D.surface, color:D.text, fontSize:18, fontWeight:700, textAlign:"center", boxSizing:"border-box", marginBottom:14 }} />
                )}
                <Btn onClick={anotarOyesAdmin} disabled={!adminOyesJugadorId||!adminOyesHole||(!adminOyesHoleInOne && adminOyesCm==="")}><Target size={16}/> Guardar anotación</Btn>
              </Card>

              <OyesLiveView torneo={torneo} />
            </>
          )}
        </div>
      </div>
    );
  }

  // ── LOGOS ──
  if (screen==="logos" && torneo) {
    const stCampo = uploadState.campo || {};
    const stTorneo = uploadState.torneo || {};
    const stNew = uploadState.new || {};
    return (
      <div style={appSt}>
        <Header title={torneo.nombre} />
        <div style={{ padding:"12px 12px" }}>
          <TabBar tabs={adminTabs} active="logos" onChange={setScreen} />

          <input ref={inputCampoRef} type="file" accept="image/png,image/jpeg,image/svg+xml" style={{ display:"none" }} onChange={e => { const f=e.target.files[0]; if (f) subirLogoCampo(f); e.target.value=""; }} />
          <input ref={inputTorneoRef} type="file" accept="image/png,image/jpeg,image/svg+xml" style={{ display:"none" }} onChange={e => { const f=e.target.files[0]; if (f) subirLogoTorneo(f); e.target.value=""; }} />
          <input ref={sponsorFileInputRef} type="file" accept="image/png,image/jpeg,image/svg+xml" style={{ display:"none" }} onChange={e => {
            const f = e.target.files[0];
            if (f) { if (pendingSponsorTarget === "new") agregarPatrocinadorArchivo(f); else if (pendingSponsorTarget) reemplazarPatrocinador(pendingSponsorTarget, f); }
            e.target.value = ""; setPendingSponsorTarget(null);
          }} />

          <Card>
            <div style={{ fontSize:11, color:D.textSub, lineHeight:1.5 }}>Elige la imagen desde tu galería o archivos — se comprime automáticamente y se guarda al instante, sin necesidad de subirla a ningún otro lado. Para mejores resultados, usa imágenes simples (logos, no fotos) — funcionan mejor cuanto más ligeras sean.</div>
          </Card>

          {/* Logo del campo */}
          <Card>
            <SLabel><Building2 size={13}/> Logo del campo</SLabel>
            {logoCampoObj && !stCampo.uploading && (
              <img src={getLogoUrl(logoCampoObj)} alt="Logo del campo" style={{ height:56, maxWidth:180, objectFit:"contain", marginBottom:10, display:"block" }} />
            )}
            {stCampo.uploading && (
              <div style={{ marginBottom:10 }}>
                {stCampo.preview && <img src={stCampo.preview} alt="" style={{ height:56, maxWidth:180, objectFit:"contain", opacity:0.55, marginBottom:6, display:"block" }} />}
                <div style={{ fontSize:11, color:D.textSub, marginBottom:4 }}>Subiendo… {stCampo.progress}%</div>
                <div style={{ height:6, background:D.border, borderRadius:3, overflow:"hidden" }}><div style={{ height:"100%", width:`${stCampo.progress}%`, background:GRAD_PRIMARY, transition:"width 200ms" }} /></div>
              </div>
            )}
            {stCampo.error && <div style={{ fontSize:11, color:D.danger, marginBottom:8 }}>{stCampo.error}</div>}
            {!logoCampoObj && !stCampo.uploading && !stCampo.error && <div style={{ fontSize:11, color:D.textDim, marginBottom:10 }}>Aún no hay logo del campo</div>}
            <div style={{ display:"flex", gap:8 }}>
              <button onClick={() => inputCampoRef.current.click()} disabled={stCampo.uploading} style={{ flex:1, padding:10, border:`1px solid ${D.gold}`, borderRadius:10, background:D.goldDim, color:D.gold, fontSize:12, fontWeight:700, cursor:stCampo.uploading?"default":"pointer", opacity:stCampo.uploading?0.5:1 }}>{logoCampoObj ? "Reemplazar imagen" : "Seleccionar imagen"}</button>
              {logoCampoObj && !stCampo.uploading && (confirmEliminarLogo==="campo" ? (
                <>
                  <button onClick={eliminarLogoCampo} style={{ padding:"10px 12px", border:`1px solid ${D.danger}`, borderRadius:10, background:D.redBg, color:D.danger, fontSize:12, fontWeight:700, cursor:"pointer" }}>Confirmar</button>
                  <button onClick={() => setConfirmEliminarLogo(null)} style={{ padding:"10px 12px", border:`1px solid ${D.border}`, borderRadius:10, background:"transparent", color:D.textSub, fontSize:12, cursor:"pointer" }}>Cancelar</button>
                </>
              ) : (
                <button onClick={() => setConfirmEliminarLogo("campo")} style={{ padding:"10px 12px", border:`1px solid ${D.danger}44`, borderRadius:10, background:"transparent", color:D.danger, cursor:"pointer" }}><Trash2 size={14}/></button>
              ))}
            </div>
          </Card>

          {/* Logo del torneo */}
          <Card>
            <SLabel><Flag size={13}/> Logo del torneo</SLabel>
            {logoTorneoObj && !stTorneo.uploading && (
              <img src={getLogoUrl(logoTorneoObj)} alt="Logo del torneo" style={{ height:56, maxWidth:180, objectFit:"contain", marginBottom:10, display:"block" }} />
            )}
            {stTorneo.uploading && (
              <div style={{ marginBottom:10 }}>
                {stTorneo.preview && <img src={stTorneo.preview} alt="" style={{ height:56, maxWidth:180, objectFit:"contain", opacity:0.55, marginBottom:6, display:"block" }} />}
                <div style={{ fontSize:11, color:D.textSub, marginBottom:4 }}>Subiendo… {stTorneo.progress}%</div>
                <div style={{ height:6, background:D.border, borderRadius:3, overflow:"hidden" }}><div style={{ height:"100%", width:`${stTorneo.progress}%`, background:GRAD_PRIMARY, transition:"width 200ms" }} /></div>
              </div>
            )}
            {stTorneo.error && <div style={{ fontSize:11, color:D.danger, marginBottom:8 }}>{stTorneo.error}</div>}
            {!logoTorneoObj && !stTorneo.uploading && !stTorneo.error && <div style={{ fontSize:11, color:D.textDim, marginBottom:10 }}>Aún no hay logo del torneo</div>}
            <div style={{ display:"flex", gap:8 }}>
              <button onClick={() => inputTorneoRef.current.click()} disabled={stTorneo.uploading} style={{ flex:1, padding:10, border:`1px solid ${D.gold}`, borderRadius:10, background:D.goldDim, color:D.gold, fontSize:12, fontWeight:700, cursor:stTorneo.uploading?"default":"pointer", opacity:stTorneo.uploading?0.5:1 }}>{logoTorneoObj ? "Reemplazar imagen" : "Seleccionar imagen"}</button>
              {logoTorneoObj && !stTorneo.uploading && (confirmEliminarLogo==="torneo" ? (
                <>
                  <button onClick={eliminarLogoTorneo} style={{ padding:"10px 12px", border:`1px solid ${D.danger}`, borderRadius:10, background:D.redBg, color:D.danger, fontSize:12, fontWeight:700, cursor:"pointer" }}>Confirmar</button>
                  <button onClick={() => setConfirmEliminarLogo(null)} style={{ padding:"10px 12px", border:`1px solid ${D.border}`, borderRadius:10, background:"transparent", color:D.textSub, fontSize:12, cursor:"pointer" }}>Cancelar</button>
                </>
              ) : (
                <button onClick={() => setConfirmEliminarLogo("torneo")} style={{ padding:"10px 12px", border:`1px solid ${D.danger}44`, borderRadius:10, background:"transparent", color:D.danger, cursor:"pointer" }}><Trash2 size={14}/></button>
              ))}
            </div>
          </Card>

          {/* Patrocinadores del catálogo */}
          <Card>
            <SLabel><Handshake size={13}/> Patrocinadores de este torneo</SLabel>
            <div style={{ fontSize:11, color:D.textSub, marginBottom:10 }}>Marca los logos que se mostrarán en la franja de este torneo. Cada torneo guarda su propia selección.</div>
            {(() => {
              const activos = patrocinadoresActivos();
              const bonito = (id) => id.replace(/-/g, " ").replace(/\b\w/g, c => c.toUpperCase());
              return (
                <>
                  <div style={{ display:"flex", gap:8, marginBottom:8 }}>
                    <button onClick={() => guardarPatrocinadoresCatalogo(new Set(catalogoPatrocinadores.map(s => s.id)))} style={{ flex:1, padding:"7px 8px", border:`1px solid ${D.border}`, borderRadius:8, background:"transparent", color:D.textSub, fontSize:11, cursor:"pointer" }}>Marcar todos</button>
                    <button onClick={() => guardarPatrocinadoresCatalogo(new Set())} style={{ flex:1, padding:"7px 8px", border:`1px solid ${D.border}`, borderRadius:8, background:"transparent", color:D.textSub, fontSize:11, cursor:"pointer" }}>Quitar todos</button>
                  </div>
                  <div style={{ fontSize:11, color:D.gold, fontWeight:700, marginBottom:4 }}>{activos.size} de {catalogoPatrocinadores.length} seleccionados</div>
                  {catalogoPatrocinadores.map(sp => {
                    const on = activos.has(sp.id);
                    return (
                      <div key={sp.id} onClick={() => toggleCatalogoPatrocinador(sp.id)} style={{ display:"flex", alignItems:"center", gap:10, padding:"7px 0", borderBottom:`1px solid ${D.border}`, cursor:"pointer" }}>
                        <div style={{ width:20, height:20, borderRadius:6, border:`2px solid ${on?D.gold:D.border}`, background:on?D.gold:"transparent", color:"#fff", display:"flex", alignItems:"center", justifyContent:"center", flexShrink:0 }}>{on && <Check size={13} strokeWidth={3}/>}</div>
                        <img src={sp.src} alt={sp.id} style={{ height:28, width:84, objectFit:"contain", flexShrink:0, opacity:on?1:0.4 }} onError={e => { e.target.style.visibility = "hidden"; }} />
                        <div style={{ flex:1, minWidth:0, fontSize:12, fontWeight:600, color:on?D.text:D.textSub, whiteSpace:"nowrap", overflow:"hidden", textOverflow:"ellipsis" }}>{bonito(sp.id)}</div>
                      </div>
                    );
                  })}
                </>
              );
            })()}
          </Card>

          {/* Patrocinadores subidos desde la app (solo este torneo) */}
          <Card>
            <SLabel><Handshake size={13}/> Logos propios de este torneo</SLabel>
            <div style={{ fontSize:11, color:D.textSub, marginBottom:10 }}>Sube aquí logos nuevos solo para este torneo (se agregan a la franja junto con los marcados arriba).</div>
            {patrocinadoresList.map(p => {
              const st = uploadState[p.id] || {};
              return (
                <div key={p.id} style={{ display:"flex", alignItems:"center", gap:10, padding:"8px 0", borderBottom:`1px solid ${D.border}` }}>
                  <img src={st.preview || getLogoUrl(p)} alt={p.nombre||""} style={{ height:32, maxWidth:70, objectFit:"contain", opacity:st.uploading?0.5:1, flexShrink:0 }} />
                  <div style={{ flex:1, minWidth:0 }}>
                    <div style={{ fontSize:12, fontWeight:600, whiteSpace:"nowrap", overflow:"hidden", textOverflow:"ellipsis" }}>{p.nombre || "Sin nombre"}</div>
                    {st.uploading && <div style={{ fontSize:10, color:D.textSub }}>Subiendo… {st.progress}%</div>}
                    {st.error && <div style={{ fontSize:10, color:D.danger }}>{st.error}</div>}
                  </div>
                  <button onClick={() => { setPendingSponsorTarget(p.id); sponsorFileInputRef.current.click(); }} disabled={st.uploading} style={{ padding:"5px 8px", border:`1px solid ${D.border}`, borderRadius:8, background:"transparent", color:D.textSub, fontSize:10, cursor:"pointer", flexShrink:0 }}>Reemplazar</button>
                  {confirmEliminarLogo===p.id ? (
                    <>
                      <button onClick={() => eliminarPatrocinador(p.id)} style={{ padding:"5px 8px", border:`1px solid ${D.danger}`, borderRadius:8, background:D.redBg, color:D.danger, fontSize:10, fontWeight:700, cursor:"pointer" }}>Sí</button>
                      <button onClick={() => setConfirmEliminarLogo(null)} style={{ padding:"5px 8px", border:`1px solid ${D.border}`, borderRadius:8, background:"transparent", color:D.textSub, fontSize:10, cursor:"pointer" }}>No</button>
                    </>
                  ) : (
                    <button onClick={() => setConfirmEliminarLogo(p.id)} style={{ padding:"5px 8px", border:`1px solid ${D.danger}44`, borderRadius:8, background:"transparent", color:D.danger, cursor:"pointer" }}><X size={12}/></button>
                  )}
                </div>
              );
            })}
            {patrocinadoresList.length===0 && <div style={{ fontSize:11, color:D.textDim, padding:"8px 0" }}>Aún no hay patrocinadores</div>}

            <div style={{ marginTop:12, paddingTop:12, borderTop:`1px solid ${D.border}` }}>
              <div style={{ fontSize:11, color:D.textSub, marginBottom:6 }}>Agregar nuevo patrocinador</div>
              <input value={nombreNuevoPatrocinador} onChange={e=>setNombreNuevoPatrocinador(e.target.value)} placeholder="Nombre (opcional)" style={{ width:"100%", padding:"9px 12px", border:`1px solid ${D.border}`, borderRadius:10, background:D.surface, color:D.text, fontSize:13, boxSizing:"border-box", marginBottom:8 }} />
              {stNew.uploading && (
                <div style={{ marginBottom:8 }}>
                  <div style={{ fontSize:11, color:D.textSub, marginBottom:4 }}>Subiendo… {stNew.progress}%</div>
                  <div style={{ height:6, background:D.border, borderRadius:3, overflow:"hidden" }}><div style={{ height:"100%", width:`${stNew.progress}%`, background:GRAD_PRIMARY }} /></div>
                </div>
              )}
              {stNew.error && <div style={{ fontSize:11, color:D.danger, marginBottom:8 }}>{stNew.error}</div>}
              <button onClick={() => { setPendingSponsorTarget("new"); sponsorFileInputRef.current.click(); }} disabled={stNew.uploading} style={{ width:"100%", padding:10, border:`1px solid ${D.gold}`, borderRadius:10, background:D.goldDim, color:D.gold, fontSize:12, fontWeight:700, cursor:stNew.uploading?"default":"pointer", opacity:stNew.uploading?0.5:1, display:"flex", alignItems:"center", justifyContent:"center", gap:6 }}><Plus size={14}/> Seleccionar imagen</button>
            </div>
          </Card>
        </div>
      </div>
    );
  }

  // ── LISTA IMPRIMIBLE DE EQUIPOS Y CÓDIGOS ──
  if (screen==="imprimir" && torneo) {
    const unidadesList = Object.values(torneo.unidades||{}).slice().sort((a,b) => {
      const ha = a.hoyoSalida ?? 999, hb = b.hoyoSalida ?? 999;
      return ha - hb || a.nombre.localeCompare(b.nombre);
    });
    return (
      <div style={appSt}>
        <style>{`@media print { .no-print { display:none !important; } .print-card { border:1px solid #ccc !important; box-shadow:none !important; } }`}</style>
        <div className="no-print">
          <Header title={torneo.nombre} />
        </div>
        <div style={{ padding:"12px 12px" }} className="no-print">
          <TabBar tabs={adminTabs} active="imprimir" onChange={setScreen} />
          <button onClick={() => window.print()} style={{ width:"100%", padding:"12px", border:"none", borderRadius:12, background:`linear-gradient(135deg,${D.gold},${D.goldLight})`, color:"#fff", fontSize:14, fontWeight:700, cursor:"pointer", marginBottom:12 }}><Printer size={15}/> Imprimir esta lista</button>
        </div>
        <div style={{ padding:"0 12px 32px" }}>
          {(() => {
            // Agrupa por salida (mismo grupoId): hoyo + tee time, jugadores y código(s). Sin grupo al final.
            const todas = Object.values(torneo.unidades||{});
            const mapa = {};
            todas.filter(u => u.grupoId).forEach(u => { (mapa[u.grupoId] = mapa[u.grupoId] || []).push(u); });
            const grupos = Object.values(mapa).map(us => us.slice().sort((a,b) => (a.ordenGrupo ?? 0) - (b.ordenGrupo ?? 0)))
              .sort((a,b) => (a[0].hoyoSalida ?? 999) - (b[0].hoyoSalida ?? 999) || String(a[0].horaSalida || "99:99").localeCompare(String(b[0].horaSalida || "99:99")));
            const sinGrupo = todas.filter(u => !u.grupoId).sort((a,b) => a.nombre.localeCompare(b.nombre));
            const cajaSt = { border:`1px solid ${D.border}`, borderRadius:12, padding:"10px 12px", marginBottom:10, background:D.card || "#fff", breakInside:"avoid", pageBreakInside:"avoid" };
            return (
              <>
                <div style={{ fontSize:15, fontWeight:900, textAlign:"center", margin:"4px 0 10px" }}>{torneo.nombre}</div>
                {todas.length===0 && <div style={{ textAlign:"center", color:D.textSub, padding:16, fontSize:13 }}>Aún no hay unidades</div>}
                {grupos.map((us, gi) => {
                  const codigoSalida = us[0].codigoGrupo;
                  return (
                    <div key={us[0].grupoId} className="print-card" style={cajaSt}>
                      <div style={{ display:"flex", alignItems:"baseline", justifyContent:"space-between", gap:8, borderBottom:`1px solid ${D.border}`, paddingBottom:6, marginBottom:6 }}>
                        <div style={{ fontSize:14, fontWeight:900 }}>Salida {gi+1} · Hoyo {us[0].hoyoSalida != null ? us[0].hoyoSalida+1 : "—"}</div>
                        {us[0].horaSalida && <div style={{ fontSize:14, fontWeight:900, color:D.gold }}>Tee time {us[0].horaSalida}</div>}
                      </div>
                      {codigoSalida && (
                        <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", gap:10, padding:"6px 10px", borderRadius:10, background:D.goldDim, border:`1px solid ${D.gold}55`, marginBottom:6 }}>
                          <div style={{ fontSize:11, color:D.textSub }}>Código de la salida<br/>(un jugador anota a todos)</div>
                          <div style={{ fontSize:26, fontWeight:900, color:D.gold, letterSpacing:3 }}>{us[0].codigo}</div>
                        </div>
                      )}
                      {us.map(u => {
                        const marcaA = torneo.unidades?.[u.marcaA];
                        return (
                          <div key={u.id} style={{ display:"flex", alignItems:"center", gap:10, padding:"6px 0", borderTop:`1px dashed ${D.border}` }}>
                            <div style={{ flex:1, minWidth:0 }}>
                              <div style={{ fontSize:13, fontWeight:700 }}>{u.nombre}</div>
                              {u.jugadores.length>1 || u.jugadores[0]?.name !== u.nombre ? <div style={{ fontSize:11, color:D.textSub }}>{u.jugadores.map(j=>j.name).join(", ")}</div> : null}
                              {marcaA && <div style={{ fontSize:10, color:D.textSub }}>Anota a: <b style={{ color:D.gold }}>{marcaA.nombre}</b></div>}
                            </div>
                            {!codigoSalida && (
                              <div style={{ textAlign:"right" }}>
                                <div style={{ fontSize:17, fontWeight:900, color:D.gold, letterSpacing:1.5 }}>{u.codigo || "— sin código —"}</div>
                                <div style={{ fontSize:9, color:D.textDim }}>código</div>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  );
                })}
                {sinGrupo.length>0 && (
                  <div className="print-card" style={cajaSt}>
                    <div style={{ fontSize:14, fontWeight:900, borderBottom:`1px solid ${D.border}`, paddingBottom:6, marginBottom:6 }}>Sin grupo de salida</div>
                    {sinGrupo.map(u => (
                      <div key={u.id} style={{ display:"flex", alignItems:"center", gap:10, padding:"6px 0", borderTop:`1px dashed ${D.border}` }}>
                        <div style={{ flex:1 }}><div style={{ fontSize:13, fontWeight:700 }}>{u.nombre}</div></div>
                        <div style={{ fontSize:17, fontWeight:900, color:D.gold, letterSpacing:1.5 }}>{u.codigo || "— sin código —"}</div>
                      </div>
                    ))}
                  </div>
                )}
              </>
            );
          })()}
          <div style={{ fontSize:11, color:D.textDim, textAlign:"center" }} className="no-print">Cada equipo debe usar únicamente su propio código, o entrar a "Registro de Score" desde la app y escribir el nombre correcto, para evitar que anoten scores que no les corresponden.</div>
        </div>
      </div>
    );
  }
  if ((screen==="live" || screen==="resultados") && torneo) {
    return (
      <div style={appSt}>
        <Header title={torneo.nombre} />
        <div style={{ padding:"12px 12px" }}>
          <TabBar tabs={adminTabs} active="live" onChange={setScreen} />
          <div style={{ display:"flex", gap:8, marginBottom:10 }}>
            <button onClick={verEnVivo} style={{ flex:1, padding:"10px", border:`1px solid ${D.gold}`, borderRadius:12, background:D.goldDim, color:D.gold, fontSize:12, fontWeight:700, cursor:"pointer" }}><Share2 size={13}/> Ver en vivo / Compartir link</button>
          </div>
          {shareMsg && <div style={{ textAlign:"center", color:D.success, fontSize:12, marginBottom:8 }}>{shareMsg}</div>}
          <div style={{ textAlign:"center", fontSize:11, color:D.textSub, marginBottom:10 }}>Código de torneo: <b style={{ color:D.gold }}>{torneoId}</b></div>
          <TablaPosiciones torneo={torneo} />
          <TarjetaHoyoPorHoyo torneo={torneo} />
<TarjetaBestBall torneo={torneo} />
          <ApuestasAdmin torneo={torneo} torneoId={torneoId} />
          {torneo.status !== "finalizada" ? (
            <Btn danger onClick={finalizarTorneo}><Flag size={16}/> Finalizar torneo</Btn>
          ) : (
            <div style={{ display:"flex", alignItems:"center", justifyContent:"center", gap:6, padding:12, color:D.success, fontWeight:700 }}><Trophy size={16}/> Torneo finalizado</div>
          )}
        </div>
      </div>
    );
  }

  // ── CAPTURA / CORRECCIÓN DE SCORES (admin) ──
  // Capturar Oyes (admin): solo anotar distancias — sin acceso a la configuración de O'Yes.
  if (screen==="capoyes" && torneo) return <OyesRecordView torneoId={torneoId} admin onExit={() => setScreen("captura")} />;

  if (screen==="captura" && torneo) {
    const unidadesList = Object.values(torneo.unidades||{});
    const u = capturaUnidadId ? torneo.unidades[capturaUnidadId] : null;
    return (
      <div style={appSt}>
        <Header title={torneo.nombre} />
        <div style={{ padding:"12px 12px" }}>
          <TabBar tabs={adminTabs} active="captura" onChange={setScreen} />
          <Card>
            <SLabel>Elige la unidad a capturar o corregir</SLabel>
            <div style={{ fontSize:12, color:D.textSub, marginBottom:10 }}>Como admin puedes anotar o corregir el score de cualquier equipo, sin necesitar su código — útil para errores o para ayudar con la captura.</div>
            <select value={capturaUnidadId||""} onChange={e=>setCapturaUnidadId(e.target.value||null)} style={{ width:"100%", padding:"10px 12px", border:`1px solid ${D.border}`, borderRadius:10, background:D.surface, color:D.text, fontSize:14 }}>
              <option value="">— Selecciona una unidad —</option>
              {unidadesList.map(un => <option key={un.id} value={un.id}>{un.nombre}{un.jugadores?.length>1?` (${un.jugadores.map(j=>j.name).join(", ")})`:""}</option>)}
            </select>
          </Card>

          {u && (
            <Card>
              <SLabel>{u.nombre} — hoyo por hoyo</SLabel>
              {torneo.pares.map((_, i) => (u.hoyoSalida??0) + i).map(h0 => h0 % torneo.pares.length).map(h => {
                const par = torneo.pares[h];
                const pendingKey = `${u.id}:${h}`;
                const s = pendingScoresAdmin[pendingKey] !== undefined ? pendingScoresAdmin[pendingKey] : u.scores?.[h];
                const b = getBadge(s, par);
                const tee = teeColor(torneo.campo, h);
                const ts = teeStyle(tee);
                return (
                  <div key={h} style={{ display:"flex", alignItems:"center", gap:8, padding:"8px 0", borderBottom:h<torneo.pares.length-1?`1px solid ${D.border}`:"none" }}>
                    <div style={{ width:50 }}>
                      <div style={{ fontSize:12, fontWeight:700 }}>Hoyo {h+1}</div>
                      <div style={{ fontSize:10, color:D.textSub }}>Par {par}</div>
                    </div>
                    {ts && <span style={{ fontSize:8, padding:"2px 5px", borderRadius:6, fontWeight:700, background:ts.bg, color:ts.fg, border:`1px solid ${ts.border}` }}>{tee}</span>}
                    {b && <span style={{ fontSize:9, padding:"2px 6px", borderRadius:8, fontWeight:700, background:b.bg, color:b.fg }}>{b.label}</span>}
                    <div style={{ flex:1 }} />
                    <button onClick={() => ajustarScoreAdmin(u.id, h, -1)} style={{ width:30,height:30,borderRadius:"50%",border:`1px solid ${D.border}`,background:D.surface,color:D.text,cursor:"pointer",fontSize:16,display:"flex",alignItems:"center",justifyContent:"center" }}>−</button>
                    <div key={`score-${pendingKey}-${s}`} style={{ width:28, textAlign:"center", fontSize:16, fontWeight:900 }}>{s ?? "—"}</div>
                    <button onClick={() => ajustarScoreAdmin(u.id, h, 1)} style={{ width:30,height:30,borderRadius:"50%",border:`1px solid ${D.gold}`,background:D.goldDim,color:D.gold,cursor:"pointer",fontSize:16,display:"flex",alignItems:"center",justifyContent:"center" }}>+</button>
                    {s !== null && s !== undefined && (
                      <button onClick={() => borrarScoreAdmin(u.id, h)} style={{ padding:"5px 8px", border:`1px solid ${D.danger}44`, borderRadius:8, background:"transparent", color:D.danger, fontSize:11, cursor:"pointer" }}><X size={14}/></button>
                    )}
                  </div>
                );
              })}
              <div style={{ fontSize:11, color:D.textDim, marginTop:10, textAlign:"center" }}>Los cambios se guardan al instante y se reflejan en vivo para todos.</div>
            </Card>
          )}
        </div>
      </div>
    );
  }

  // ── HISTORIAL ──
  if (screen==="hist") return (
    <div style={appSt}>
      <Header title="Historial de torneos" />
      <div style={{ padding:"12px 12px" }}>
        <TabBar tabs={mainTabs} active="hist" onChange={setScreen} />
        <Card>
          <SLabel>Torneos jugados</SLabel>
          {historial.length===0 && <div style={{ textAlign:"center", color:D.textSub, padding:24, fontSize:13 }}>No hay torneos guardados aún</div>}
          {historial.map((r, idx) => {
            const isOpen = expandedHist === r.id;
            return (
              <div key={r.id} style={{ padding:"12px 0", borderBottom:idx<historial.length-1?`1px solid ${D.border}`:"none" }}>
                <div onClick={() => setExpandedHist(isOpen?null:r.id)} style={{ cursor:"pointer" }}>
                  <div style={{ display:"flex", justifyContent:"space-between", marginBottom:4 }}>
                    <div style={{ fontSize:14, fontWeight:700 }}>{r.nombre}</div>
                    <div style={{ fontSize:11, color:D.textSub }}>{r.fecha}</div>
                  </div>
                  <div style={{ fontSize:12, color:D.textSub, marginBottom:6 }}>{CAMPOS[r.campo]?.nombre} · {MODALIDADES[r.modalidad]?.label} · HC {r.hcPercent}%</div>
                  <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center" }}>
                    <div style={{ display:"flex", alignItems:"center", gap:5, fontSize:12, background:D.goldDim, color:D.gold, padding:"2px 10px", borderRadius:10, fontWeight:700 }}><Trophy size={12}/> {r.ganador} ({r.netoGanador} neto)</div>
                    <div style={{ fontSize:11, color:D.textSub }}>{isOpen?<ChevronUp size={14}/>:<ChevronDown size={14}/>}</div>
                  </div>
                </div>
                {isOpen && r.unidades && (
                  <div style={{ marginTop:10, background:D.bg, borderRadius:10, padding:10 }}>
                    {r.unidades.slice().sort((a,b)=>a.neto-b.neto || (b.medioGolpe?1:0)-(a.medioGolpe?1:0)).map((u,pos) => (
                      <div key={u.id} style={{ display:"flex", alignItems:"center", gap:8, padding:"7px 0", borderBottom:pos<r.unidades.length-1?`1px solid ${D.border}`:"none" }}>
                        <div style={{ width:18, fontSize:11, fontWeight:900, color:pos===0?D.gold:D.textSub }}>{pos+1}</div>
                        <div style={{ flex:1 }}>
                          <div style={{ fontSize:12, fontWeight:600 }}>{u.nombre}</div>
                          <div style={{ fontSize:10, color:D.textSub }}>{u.jugadores.map(j=>j.name).join(", ")}</div>
                          {pos < 3 && premioPosicion(r, pos) && <div style={{ fontSize:10, color:D.gold, fontWeight:700, marginTop:2 }}>🎁 {[premioPosicion(r, pos).nombre, premioPosicion(r, pos).valor].filter(Boolean).join(" — ")}</div>}
                        </div>
                        {pos < 3 && premioPosicion(r, pos)?.imagen && <img src={getLogoUrl(premioPosicion(r, pos).imagen)} alt="" style={{ height:34, maxWidth:56, objectFit:"contain", borderRadius:6 }} />}
                        <div style={{ textAlign:"right" }}>
                          <div style={{ fontSize:13, fontWeight:900, color:D.gold }}>{u.neto}</div>
                          {r.ventajasManuales && <div style={{ fontSize:9, color:D.textSub }}>{u.brutoReal} · Ventaja {fmtVentaja(u.ventaja)}</div>}
                        </div>
                      </div>
                    ))}
                    <HistorialOyes r={r} />
                    <div style={{ marginTop:10, paddingTop:10, borderTop:`1px solid ${D.border}` }}>
                      {confirmDeleteHist === r.id ? (
                        <div style={{ display:"flex", alignItems:"center", gap:8 }}>
                          <span style={{ fontSize:11, color:D.danger, flex:1 }}>¿Eliminar este torneo del historial?</span>
                          <button onClick={() => eliminarHistorialEntry(r)} style={{ padding:"6px 12px", border:`1px solid ${D.danger}`, borderRadius:8, background:D.redBg, color:D.danger, fontSize:11, fontWeight:700, cursor:"pointer" }}>Sí, eliminar</button>
                          <button onClick={() => setConfirmDeleteHist(null)} style={{ padding:"6px 12px", border:`1px solid ${D.border}`, borderRadius:8, background:"transparent", color:D.textSub, fontSize:11, cursor:"pointer" }}>Cancelar</button>
                        </div>
                      ) : (
                        <button onClick={() => setConfirmDeleteHist(r.id)} style={{ width:"100%", padding:"8px", border:`1px solid ${D.danger}44`, borderRadius:8, background:"transparent", color:D.danger, fontSize:12, cursor:"pointer" }}><Trash2 size={13}/> Eliminar torneo</button>
                      )}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </Card>
      </div>
    </div>
  );

  return null;
}
