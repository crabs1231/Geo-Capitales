// Compara lo que escribe el jugador con las formas aceptadas en datos.js.
const Nombres = (() => {
  const RELLENO = new Set(['el','la','los','las','un','una','de','del','y','e','the','of','and','ciudad','city']);
  // "República de Colombia" vale como "Colombia". República de China es Taiwán, por eso se excluye.
  const FORMA_OFICIAL = /^(republica|reino|estado|principado|sultanato|mancomunidad|federacion|union) (de |del )/;
  const EXCLUIDOS = new Set(['republica de china']);

  function limpiar(texto){
    return texto.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
      .replace(/\b([a-z])\.\s?(?=[a-z]\b)/g, '$1')   // "U.S.A." y "EE. UU." como siglas
      .replace(/[^a-z0-9]+/g, ' ').trim();
  }
  // El orden de las palabras y los artículos no cuentan.
  function clave(limpio){
    return limpio.split(' ').filter(p => p && !RELLENO.has(p)).sort().join(' ');
  }
  function coincide(texto, aceptadas){
    const limpio = limpiar(texto);
    if(!clave(limpio) || EXCLUIDOS.has(limpio)) return false;
    const claves = new Set(aceptadas.map(a => clave(limpiar(a))));
    return claves.has(clave(limpio)) || claves.has(clave(limpio.replace(FORMA_OFICIAL, '')));
  }
  return {limpiar, coincide};
})();
