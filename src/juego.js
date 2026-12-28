// Reglas de la partida. No toca la pantalla.
const REGIONES = {
  ALL: 'Mundo', Americas: 'América', CentralAmerica: 'Centroamérica y Caribe', Europe: 'Europa',
  Africa: 'África', Asia: 'Asia', Oceania: 'Oceanía', Colombia: 'Colombia'
};

function lugaresDe(regiones){
  if(regiones.includes('Colombia')) return DEPARTAMENTOS;
  if(regiones.includes('ALL')) return PAISES;
  return PAISES.filter(p => p.regiones.some(r => regiones.includes(r)));
}

class Juego {
  constructor({modo, pregunta, regiones, limiteSeg, lugares, repaso = false}){
    Object.assign(this, {modo, pregunta, regiones, limiteSeg, repaso});
    this.lugares = lugares || lugaresDe(regiones);
    this.campos = pregunta === 'ambos' ? ['nombre', 'capital'] : [pregunta];
    this.estado = new Map();        // id -> 'bien' | 'revelado'
    this.puntos = 0;
    this.racha = 0;
    this.mejorRacha = 0;
    this.usoAyuda = false;
    this.ms = 0;
    this.actual = null;             // {lugar, resueltos, errores, erroresCampo, ayuda, desde}
    this.terminado = false;
  }
  get total(){ return this.lugares.length; }
  get hechos(){ return this.estado.size; }
  get aciertos(){ return [...this.estado.values()].filter(e => e === 'bien').length; }
  get pendientes(){ return this.lugares.filter(l => !this.estado.has(l.id)); }
  get completo(){ return this.hechos === this.total; }
  get agotado(){ return this.limiteSeg > 0 && this.ms >= this.limiteSeg * 1000; }

  abrir(lugar){
    this.actual = {lugar, resueltos: new Set(), errores: 0, erroresCampo: {}, ayuda: new Set(), desde: this.ms};
  }
  // La ayuda visible en un campo impide que ese campo cuente en el avance.
  marcarAyuda(campos){
    const utiles = campos.filter(c => this.campos.includes(c));
    if(!utiles.length || !this.actual) return;
    this.usoAyuda = true;
    utiles.forEach(c => this.actual.ayuda.add(c));
  }
  // En el registro, reconocer una bandera se cuenta aparte de ubicar el país.
  enRegistro(campo){ return this.modo === 'banderas' && campo === 'nombre' ? 'bandera' : campo; }

  // Devuelve 'vacio' | 'mal' | 'bien'
  responder(campo, texto){
    const a = this.actual;
    if(!Nombres.limpiar(texto)) return 'vacio';
    const formas = campo === 'nombre' ? a.lugar.nombres : a.lugar.capitales;
    const registrar = !a.ayuda.has(campo);
    if(!Nombres.coincide(texto, formas)){
      a.errores++;
      a.erroresCampo[campo] = (a.erroresCampo[campo] || 0) + 1;
      this.racha = 0;
      if(registrar) Registro.error(a.lugar.id, this.enRegistro(campo));
      return 'mal';
    }
    a.resueltos.add(campo);
    if(registrar) Registro.acierto(a.lugar.id, this.enRegistro(campo), this.ms - a.desde, !a.erroresCampo[campo]);
    a.desde = this.ms;
    return 'bien';
  }
  get resuelto(){ return this.campos.every(c => this.actual.resueltos.has(c)); }

  // Cierra el lugar actual como acertado y devuelve los puntos.
  cerrar(){
    const puntos = this.actual.errores ? 5 : 10;
    this.sumar(this.actual.lugar, puntos);
    this.actual = null;
    return puntos;
  }
  sumar(lugar, puntos){
    this.estado.set(lugar.id, 'bien');
    this.puntos += puntos;
    this.racha++;
    this.mejorRacha = Math.max(this.mejorRacha, this.racha);
  }
  revelar(){
    const a = this.actual;
    this.campos.filter(c => !a.resueltos.has(c) && !a.ayuda.has(c))
      .forEach(c => Registro.revelado(a.lugar.id, this.enRegistro(c)));
    this.estado.set(a.lugar.id, 'revelado');
    this.racha = 0;
    this.actual = null;
  }
  // Modo Lista. "Níger" espera mientras se pueda estar escribiendo "Nigeria": devuelve {lugar, espera}.
  buscarEnLista(texto){
    const limpio = Nombres.limpiar(texto);
    const lugar = this.pendientes.find(l => Nombres.coincide(texto, l.nombres));
    if(!lugar) return null;
    const espera = this.pendientes.some(l => l.nombres.some(n => {
      const forma = Nombres.limpiar(n);
      return forma.length > limpio.length && forma.startsWith(limpio);
    }));
    return {lugar, espera};
  }
  anotar(lugar){
    this.sumar(lugar, 10);
    if(!this.usoAyuda) Registro.acierto(lugar.id, 'lista', null, true);
  }
  // Lo que faltó en la lista queda como no sabido.
  cerrarLista(){
    this.pendientes.forEach(l => {
      if(!this.usoAyuda) Registro.revelado(l.id, 'lista');
      this.estado.set(l.id, 'revelado');
    });
  }

  // Banderas: al azar. Mapa: el pendiente más cercano sobre la esfera.
  siguiente(desde){
    if(this.modo === 'banderas') return d3.shuffle(this.pendientes)[0];
    return d3.least(this.pendientes, l => d3.geoDistance([l.lng, l.lat], [desde.lng, desde.lat]));
  }
  terminar(){
    this.terminado = true;
    this.actual = null;
    const seg = Math.round(this.ms / 1000);
    const region = [...this.regiones].sort().join('+');
    // Un récord exige todo acertado, sin ayudas y sin ser un repaso.
    const vale = this.aciertos === this.total && !this.usoAyuda && !this.repaso;
    const record = Registro.partida({
      ts: Date.now(), modo: this.modo, pregunta: this.pregunta, regiones: this.regiones, seg,
      limiteSeg: this.limiteSeg, puntos: this.puntos, aciertos: this.aciertos, total: this.total,
      racha: this.mejorRacha, repaso: this.repaso, ayuda: this.usoAyuda
    }, [this.modo, this.pregunta, region].join('|'), vale);
    return {seg, record, repasar: this.lugares.filter(l => this.estado.get(l.id) !== 'bien')};
  }
}
