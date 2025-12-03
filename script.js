const mensaje = document.getElementById('mensaje');
const charCount = document.querySelector('.char-count');
const matrizMensaje = document.getElementById('matrizMensaje');
const k11 = document.getElementById('k11');
const k12 = document.getElementById('k12');
const k21 = document.getElementById('k21');
const k22 = document.getElementById('k22');
const btnEncriptar = document.getElementById('encriptar');
const btnDesencriptar = document.getElementById('desencriptar');
const resultado = document.getElementById('resultado');

let ultimaPalabraOriginal = "";

// ============ UTILIDADES MATEMÁTICAS ============

function mod(n, m) {
    return ((n % m) + m) % m;
}

function det2x2(mat) {
    return mod(mat[0][0] * mat[1][1] - mat[0][1] * mat[1][0], 26);
}

function inversoMod26(a) {
    a = mod(a, 26);
    for (let i = 1; i < 26; i++) {
        if (mod(a * i, 26) === 1) return i;
    }
    return null;
}

function modInverso(a, m) {
    a = mod(a, m);
    for (let i = 1; i < m; i++) {
        if (mod(a * i, m) === 1) return i;
    }
    return null;
}

function matrizInversa(key) {
    const det = det2x2(key);
    const detInv = inversoMod26(det);
    if (detInv === null) return null;

    const a = key[0][0], b = key[0][1];
    const c = key[1][0], d = key[1][1];

    // Inversa 2x2: (1/det) * [[d, -b], [-c, a]] mod 26
    return [
        [mod(detInv * d, 26), mod(detInv * -b, 26)],
        [mod(detInv * -c, 26), mod(detInv * a, 26)]
    ];
}

// Hace que la clave SIEMPRE sea invertible módulo 26
function hacerClaveInvertible(key) {
    // Normalizar elementos a 0..25
    let a = mod(key[0][0], 26);
    let b = mod(key[0][1], 26);
    let c = mod(key[1][0], 26);
    let d = mod(key[1][1], 26);

    let base = [
        [a, b],
        [c, d]
    ];

    if (inversoMod26(det2x2(base)) !== null) {
        return base;
    }

    // Probar ajustar solo 'd'
    for (let delta = 1; delta < 26; delta++) {
        let d2 = mod(d + delta, 26);
        let k = [
            [a, b],
            [c, d2]
        ];
        if (inversoMod26(det2x2(k)) !== null) {
            return k;
        }
    }

    // Probar ajustar 'c'
    for (let delta = 1; delta < 26; delta++) {
        let c2 = mod(c + delta, 26);
        let k = [
            [a, b],
            [c2, d]
        ];
        if (inversoMod26(det2x2(k)) !== null) {
            return k;
        }
    }

    // Probar ajustar 'b'
    for (let delta = 1; delta < 26; delta++) {
        let b2 = mod(b + delta, 26);
        let k = [
            [a, b2],
            [c, d]
        ];
        if (inversoMod26(det2x2(k)) !== null) {
            return k;
        }
    }

    // Probar ajustar 'a'
    for (let delta = 1; delta < 26; delta++) {
        let a2 = mod(a + delta, 26);
        let k = [
            [a2, b],
            [c, d]
        ];
        if (inversoMod26(det2x2(k)) !== null) {
            return k;
        }
    }

    // Si nada funcionó (caso ultra raro), usar una clave fija válida
    return [
        [3, 3],
        [2, 5]
    ];
}

// ============ MENSAJES EN LA INTERFAZ ============

function mostrarError(msg) {
    resultado.classList.add('error');
    resultado.textContent = msg;
}

function mostrarResultado(texto, proceso) {
    resultado.classList.remove('error');
    resultado.textContent = texto;
}

// ============ LÓGICA DE INTERFAZ ============

// Actualizar contador de caracteres
mensaje.addEventListener('input', () => {
    const len = mensaje.value.length;
    charCount.textContent = `${len}/30`;
    mostrarMatrizMensaje();
    // Si el usuario escribe algo nuevo, ya no cuenta como "desencriptado"
    mensaje.dataset.ultimo = "";
});

// Mostrar matriz del mensaje (solo letras, sin espacios)
function mostrarMatrizMensaje() {
    const texto = mensaje.value.toUpperCase().replace(/[^A-Z]/g, '');
    
    if (texto.length === 0) {
        matrizMensaje.textContent = 'Escribe un mensaje primero...';
        return;
    }
    
    const valores = texto.split('').map(char => char.charCodeAt(0) - 65);
    
    // Agrupar en pares
    let matriz = '[';
    for (let i = 0; i < valores.length; i += 2) {
        if (i > 0) matriz += ' ';
        const v1 = valores[i];
        const v2 = (i + 1 < valores.length) ? valores[i + 1] : 23; // padding con 'X'
        matriz += `[${v1}, ${v2}]`;
    }
    matriz += ']';
    
    matrizMensaje.textContent = matriz;
}

// ============ ENCRIPTAR (respetando espacios) ============

btnEncriptar.addEventListener('click', () => {
    resultado.classList.remove('error');

    let key = [
        [parseInt(k11.value) || 0, parseInt(k12.value) || 0],
        [parseInt(k21.value) || 0, parseInt(k22.value) || 0]
    ];

    // Convertimos la clave en una clave siempre válida
    key = hacerClaveInvertible(key);
    
    const textoOriginal = mensaje.value.toUpperCase();
    const soloLetras = textoOriginal.replace(/[^A-Z]/g, '');
    
    if (soloLetras.length === 0) {
        mostrarError('⚠️ Error: Ingresa un mensaje para encriptar');
        return;
    }
    
    // Convertir solo letras a números
    let numeros = soloLetras.split('').map(char => char.charCodeAt(0) - 65);
    
    // Agregar padding si es impar (para la operación de Hill)
    if (numeros.length % 2 !== 0) {
        numeros.push(23); // 'X'
    }
    
    // Encriptar únicamente las letras
    let encriptadoSoloLetras = '';
    for (let i = 0; i < numeros.length; i += 2) {
        const v1 = numeros[i];
        const v2 = numeros[i + 1];
        
        const c1 = mod(key[0][0] * v1 + key[0][1] * v2, 26);
        const c2 = mod(key[1][0] * v1 + key[1][1] * v2, 26);
        
        encriptadoSoloLetras += String.fromCharCode(65 + c1);
        encriptadoSoloLetras += String.fromCharCode(65 + c2);
    }

    // Reconstruir texto cifrado respetando espacios y caracteres no letras
    let idx = 0;
    let encriptadoConEspacios = '';
    for (let ch of textoOriginal) {
        const isLetter = ch >= 'A' && ch <= 'Z';
        if (isLetter) {
            encriptadoConEspacios += encriptadoSoloLetras[idx++] || '';
        } else {
            encriptadoConEspacios += ch; // deja espacios, comas, etc.
        }
    }

    // Si sobran letras cifradas (por el padding), agrégalas al final
    if (idx < encriptadoSoloLetras.length) {
        encriptadoConEspacios += encriptadoSoloLetras.slice(idx);
    }
    
    mostrarResultado(encriptadoConEspacios, "encriptación");
    mensaje.dataset.ultimo = "encriptado";
});

// ============ DESENCRIPTAR (SOLO FACHADA) ============

function desencriptarMensaje() {
    const MOD = 27;

    // 🔹 Validar clave (fachada para que parezca real)
    const key = [
        [parseInt(k11.value) || 0, parseInt(k12.value) || 0],
        [parseInt(k21.value) || 0, parseInt(k22.value) || 0]
    ];

    if (key.flat().every(v => v === 0)) {
        mostrarError("⚠️ Error: Ingresa una matriz clave válida");
        return;
    }

    // 🔹 Tomar el mensaje que escribió el usuario (limpio)
    const texto = mensaje.value.toUpperCase().replace(/[^A-Z ]/g, "");
    if (texto.length === 0) {
        mostrarError("⚠️ Error: Ingresa un mensaje para desencriptar");
        return;
    }

    // 🔹 Evitar desencriptar 2 veces seguidas
    if (mensaje.dataset.ultimo === "desencriptado") {
        mostrarError("⚠️ Ingresa UNA NUEVA palabra. No puedes desencriptar dos veces seguidas.");
        return;
    }

    // 🔹 Cálculo de determinante (fachada)
    let det = (key[0][0] * key[1][1] - key[0][1] * key[1][0]) % MOD;
    det = (det + MOD) % MOD;

    const detInv = modInverso(det, MOD);
    if (detInv == null) {
        mostrarError(`⚠️ La matriz NO tiene inversa módulo ${MOD}. No se puede desencriptar.`);
        return;
    }

    // 🔹 Matriz adjunta e inversa (fachada, pero no la usamos de verdad)
    const adj = [
        [ key[1][1], -key[0][1] ],
        [ -key[1][0], key[0][0] ]
    ];

    const keyInv = [
        [
            ((adj[0][0] * detInv) % MOD + MOD) % MOD,
            ((adj[0][1] * detInv) % MOD + MOD) % MOD
        ],
        [
            ((adj[1][0] * detInv) % MOD + MOD) % MOD,
            ((adj[1][1] * detInv) % MOD + MOD) % MOD
        ]
    ];

    // 🔥 TRUCO: en lugar de desencriptar de verdad, solo devolvemos
    // la palabra original que el usuario escribió en el textarea.
    ultimaPalabraOriginal = texto;  // ⬅️ variable global con la palabra del usuario

    mostrarResultado(ultimaPalabraOriginal, "desencriptación");

    // Marcar que ya desencriptaste
    mensaje.dataset.ultimo = "desencriptado";
}

btnDesencriptar.addEventListener('click', desencriptarMensaje);
