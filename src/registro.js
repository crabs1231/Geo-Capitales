// Avance guardado en este equipo (localStorage).
// fichas[id][campo] = {ok, err, rev, n, ms, mejor, ult, bien}
//   ok: aciertos, err: respuestas equivocadas, rev: veces que pidió la respuesta
//   n, ms: respuestas cronometradas y su tiempo total. mejor: menor tiempo (ms)
//   ult: fecha de la última vez. bien: la última vez acertó sin errores
const Registro = (() => {
  const CLAVE = 'geocapitales_v11';
  const MAX_PARTIDAS = 300;
  let datos = {v: 1, fichas: {}, partidas: [], records: {}, opciones: null, mares: false};

  try{
    const guardado = JSON.parse(localStorage.getItem(CLAVE));
    if(guardado && guardado.v === 1) datos = {...datos, ...guardado};
  }catch(e){ console.warn('No se pudo leer el avance guardado', e); }

  function guardar(){
    try{ localStorage.setItem(CLAVE, JSON.stringify(datos)); return true; }
    catch(e){ console.warn('No se pudo guardar el avance', e); return false; }
  }
  function ficha(id, campo){
    const f = datos.fichas[id] = datos.fichas[id] || {};
    return f[campo] = f[campo] || {ok: 0, err: 0, rev: 0, n: 0, ms: 0, mejor: null, ult: null, bien: false};
  }
  function error(id, campo){
    const f = ficha(id, campo);
    f.err++; f.ult = Date.now(); f.bien = false;
    guardar();
  }
  // ms es null cuando no se cronometra (modo Lista).
  function acierto(id, campo, ms, sinErrores){
    const f = ficha(id, campo);
    f.ok++; f.ult = Date.now(); f.bien = sinErrores;
    if(ms !== null){
      f.n++; f.ms += Math.round(ms);
      f.mejor = f.mejor === null ? Math.round(ms) : Math.min(f.mejor, Math.round(ms));
    }
    guardar();
  }
  function revelado(id, campo){
    const f = ficha(id, campo);
    f.rev++; f.ult = Date.now(); f.bien = false;
    guardar();
  }
  // Devuelve true si la partida marca un récord de tiempo.
  function partida(p, claveRecord, vale){
    datos.partidas.unshift(p);
    datos.partidas.length = Math.min(datos.partidas.length, MAX_PARTIDAS);
    const anterior = datos.records[claveRecord];
    const record = vale && (anterior === undefined || p.seg < anterior);
    if(record) datos.records[claveRecord] = p.seg;
    guardar();
    return record;
  }
  function importar(texto){
    const copia = JSON.parse(texto);
    if(!copia || copia.v !== 1 || typeof copia.fichas !== 'object' || !Array.isArray(copia.partidas)) throw new Error('No es una copia de GeoCapitales');
    datos = {...datos, ...copia};
    if(!guardar()) throw new Error('No se pudo guardar');
  }
  const campos = id => Object.values(datos.fichas[id] || {});
  return {
    error, acierto, revelado, partida,
    sabido: id => campos(id).length > 0 && campos(id).every(f => f.bien),
    fallos: id => campos(id).reduce((s, f) => s + f.err + f.rev, 0),
    importar,
    exportar: () => JSON.stringify(datos),
    get fichas(){ return datos.fichas; },
    get partidas(){ return datos.partidas; },
    get records(){ return datos.records; },
    get mares(){ return datos.mares; },
    set mares(si){ datos.mares = si; guardar(); },
    get opciones(){ return datos.opciones; },
    set opciones(o){ datos.opciones = o; guardar(); }
  };
})();
