// Une las pantallas, el mapa y las reglas.
const Pantallas = (() => {
  const $ = id => document.getElementById(id);
  const lugarPorId = new Map([...PAISES, ...DEPARTAMENTOS].map(l => [l.id, l]));
  const colorDe = l => 'hecho z-' + l.zona;
  const enOrden = lugares => [...lugares].sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
  const tiempo = seg => String(Math.floor(seg/60)).padStart(2, '0') + ':' + String(seg % 60).padStart(2, '0');

  let juego = null, reloj = null, corre = false, antes = 0;
  let ayudas = new Set(), banderaVisible = false, trasRevelar = null;

  function ver(id){
    const jugando = id === 'juego';
    document.body.dataset.modo = jugando ? juego.modo : '';
    document.body.classList.toggle('jugando', jugando);
    document.querySelector('.panel').hidden = jugando || id === 'progreso';
    document.querySelector('main').hidden = id === 'progreso';
    $('progreso').hidden = id !== 'progreso';
    $('cabecera').hidden = $('franja').hidden = $('ayudas').hidden = !jugando;
    $('inicio').hidden = id !== 'inicio';
    $('resultado').hidden = id !== 'resultado';
    $('consulta').hidden = true;
  }

  function pintarLeyenda(lugares){
    $('leyenda').replaceChildren(...leyenda(lugares).map(z => {
      const li = document.createElement('li');
      li.className = z.clase;
      li.textContent = z.nombre;
      return li;
    }));
  }

  // ---------- Inicio ----------
  const formulario = $('inicio');
  for(const [clave, nombre] of Object.entries(REGIONES)){
    const op = document.createElement('label');
    op.innerHTML = `<input type="checkbox" name="region" value="${clave}"><span>${nombre}</span>`;
    $('regiones').append(op);
  }
  const casillas = [...formulario.elements.region];
  const elegidas = () => casillas.filter(c => c.checked).map(c => c.value);

  function elegirRegion(clave, activa){
    // Mundo y Colombia se juegan solas; las demás se combinan.
    casillas.forEach(c => {
      if(c.value === clave) c.checked = activa;
      else if(['ALL', 'Colombia'].includes(clave) || ['ALL', 'Colombia'].includes(c.value)) c.checked = false;
    });
    if(!elegidas().length) casillas[0].checked = true;
    Mapa.actualizar();
  }
  casillas.forEach(c => c.addEventListener('change', () => elegirRegion(c.value, c.checked)));

  function enSeleccion(id){
    const r = elegidas(), l = lugarPorId.get(id);
    if(r.includes('Colombia')) return id === '170';
    return !!l && (r.includes('ALL') || l.regiones.some(x => r.includes(x)));
  }

  function irAInicio(){
    detener();
    juego = null;
    ver('inicio');
    Mapa.mostrar({
      regiones: ['ALL'], lugares: [],
      clase: id => {
        const l = lugarPorId.get(id);
        if(!enSeleccion(id)) return 'fuera';
        return Registro.sabido(id) ? colorDe(l) : '';
      },
      etiqueta: () => null,
      alPulsar: id => {
        const l = lugarPorId.get(id);
        if(!l) return;
        const r = l.regiones[0];
        elegirRegion(r, !elegidas().includes(r));
      }
    });
    pintarLeyenda(PAISES);
    const sabidos = PAISES.filter(p => Registro.sabido(p.id)).length;
    const fallados = PAISES.filter(p => !Registro.sabido(p.id) && Registro.fallos(p.id))
      .sort((a, b) => Registro.fallos(b.id) - Registro.fallos(a.id));
    $('avance').textContent = !sabidos && !fallados.length
      ? 'Cada país toma su color cuando lo aciertas.'
      : `${sabidos} de ${PAISES.length} países con color.` +
        (fallados.length ? ` Los que más fallas: ${fallados.slice(0, 3).map(p => p.nombre).join(', ')}.` : '');
  }

  // La lista solo pide nombres.
  function ajustarModo(){ $('preguntar').hidden = formulario.elements.modo.value === 'lista'; }
  formulario.addEventListener('change', ajustarModo);

  formulario.addEventListener('submit', e => {
    e.preventDefault();
    const f = formulario.elements;
    const opciones = {pregunta: f.pregunta.value, regiones: elegidas(), limite: f.limite.value, modo: f.modo.value};
    Registro.opciones = opciones;
    empezar({modo: opciones.modo, pregunta: opciones.modo === 'lista' ? 'nombre' : opciones.pregunta, regiones: opciones.regiones, limiteSeg: opciones.limite * 60});
  });

  // ---------- Reloj ----------
  function latido(){
    const ahora = performance.now();
    if(corre && !document.hidden) juego.ms += ahora - antes;
    antes = ahora;
    if(juego.agotado){ juego.ms = juego.limiteSeg * 1000; terminar(); return; }
    pintarTiempo();
  }
  function detener(){ clearInterval(reloj); corre = false; }
  // El tiempo con la ventana oculta no cuenta.
  document.addEventListener('visibilitychange', () => {
    if(!juego || juego.terminado) return;
    if(document.hidden && corre) juego.ms += performance.now() - antes;
    antes = performance.now();
  });
  function pintarTiempo(){
    const seg = juego.limiteSeg ? Math.ceil(juego.limiteSeg - juego.ms/1000) : Math.floor(juego.ms/1000);
    $('mTiempo').textContent = tiempo(seg);
    $('mTiempo').classList.toggle('alerta', juego.limiteSeg > 0 && seg <= 30);
  }

  // ---------- Partida ----------
  const deColombia = () => juego.regiones.includes('Colombia');
  const sustantivo = () => deColombia() ? 'departamento' : 'país';

  function empezar(opciones){
    juego = new Juego(opciones);
    ayudas = new Set();
    banderaVisible = false;
    trasRevelar = null;
    document.querySelectorAll('[data-ayuda]').forEach(b => {
      b.setAttribute('aria-pressed', 'false');
      b.hidden = juego.modo === 'banderas' || (b.dataset.ayuda === 'banderas') !== (juego.modo === 'lista');
    });
    $('mensaje').textContent = '';
    ver('juego');
    abrirOpciones(false);
    Mapa.mostrar({
      regiones: juego.regiones, lugares: juego.lugares,
      clase: id => {
        const l = lugarPorId.get(id), e = juego.estado.get(id);
        if(!l || !juego.lugares.includes(l)) return 'fuera';
        return e === 'bien' ? colorDe(l) : e || (juego.modo === 'mapa' ? 'jugable' : '');
      },
      etiqueta: l => {
        const partes = [];
        const hecho = juego.estado.has(l.id);
        if(ayudas.has('nombre') || hecho && !ayudas.has('capital')) partes.push(l.nombre);
        if(ayudas.has('capital')) partes.push(l.capital);
        return partes.length ? {texto: partes.join(', '), forzar: ayudas.size > 0} : null;
      },
      alPulsar: pulsar
    });
    pintarLeyenda(juego.lugares);
    antes = performance.now();
    clearInterval(reloj);
    reloj = setInterval(latido, 250);
    corre = true;
    pintarMarcador();
    if(juego.modo === 'mapa') sinPregunta();
    else if(juego.modo === 'banderas') preguntar(juego.siguiente());
    else abrirLista();
  }

  function pintarMarcador(){
    $('mHechos').textContent = `${juego.hechos} de ${juego.total}`;
    $('mTipo').textContent = deColombia() ? 'Departamentos' : 'Países';
    $('mRacha').textContent = juego.racha;
    $('mPuntos').textContent = juego.puntos;
    $('barra').style.width = juego.hechos / juego.total * 100 + '%';
    pintarTiempo();
  }
  function parte(id){ ['elegir', 'pregunta', 'respuesta', 'escribirLista'].forEach(p => $(p).hidden = p !== id); }

  function sinPregunta(){
    parte('elegir');
    $('tituloElegir').textContent = `Elige un ${sustantivo()} en el mapa`;
    pintarMarcador();
  }

  function pulsar(id){
    if(trasRevelar || !juego || juego.terminado || juego.modo !== 'mapa') return;
    const l = lugarPorId.get(id);
    if(!l || !juego.lugares.includes(l)) return;
    if(juego.estado.has(id)){
      decir(`Ya está: ${l.nombre}, capital ${l.capital}.`);
      return;
    }
    if(juego.actual && juego.actual.lugar === l) return;
    $('mensaje').textContent = '';
    preguntar(l);
  }

  function preguntar(l){
    juego.abrir(l);
    aplicarAyudas();
    if(juego.modo === 'mapa') Mapa.activar(l.id);
    parte('pregunta');
    const pideNombre = juego.campos.includes('nombre'), pideCapital = juego.campos.includes('capital');
    $('etiquetaNombre').textContent = deColombia() ? 'Departamento' : 'País';
    $('etiquetaCapital').textContent = pideNombre ? 'Capital'
      : juego.modo === 'banderas' ? `Capital de este ${sustantivo()}` : `Capital de ${l.nombre}`;
    $('campoNombre').hidden = !pideNombre;
    $('campoCapital').hidden = !pideCapital;
    $('pregunta').classList.toggle('ancha', pideCapital);
    juego.campos.forEach(c => { const i = $(c); i.value = ''; i.readOnly = false; i.className = ''; });
    // En el celular la etiqueta va dentro del campo para no quitarle espacio al mapa.
    $('nombre').placeholder = $('etiquetaNombre').textContent;
    $('capital').placeholder = 'Capital';
    $('pregunta').classList.toggle('soloCapital', pideCapital && !pideNombre);
    pintarBandera();
    pintarMarcador();
    $(juego.campos[0]).focus({preventScroll: true});
  }

  function pintarBandera(){
    const visible = banderaVisible || juego.modo === 'banderas';
    if(visible) $('bandera').src = BANDERAS[juego.actual.lugar.id];
    $('bandera').hidden = !visible;
    $('verBandera').hidden = juego.modo === 'banderas';
    $('verBandera').setAttribute('aria-pressed', banderaVisible);
  }

  function decir(texto, tipo = ''){
    $('mensaje').textContent = texto;
    $('mensaje').className = tipo;
  }
  function pista(l, campo){
    const palabra = campo === 'nombre' ? l.nombre : l.capital;
    return ` Pista: empieza por ${palabra[0]} y tiene ${palabra.replace(/[^\p{L}]/gu, '').length} letras.`;
  }

  $('pregunta').addEventListener('submit', e => {
    e.preventDefault();
    latido();
    if(juego.terminado) return;
    const a = juego.actual, l = a.lugar;
    let foco = null, mal = null;
    for(const campo of juego.campos){
      if(a.resueltos.has(campo)) continue;
      const entrada = $(campo), r = juego.responder(campo, entrada.value);
      if(r === 'bien'){
        entrada.readOnly = true;
        entrada.className = 'bien';
        entrada.value = campo === 'nombre' ? l.nombre : l.capital;
        continue;
      }
      foco = foco || entrada;
      if(r === 'mal'){
        mal = mal || campo;
        entrada.className = '';
        void entrada.offsetWidth;   // reinicia la animación
        entrada.className = 'mal';
      }
    }
    if(juego.resuelto){
      const puntos = juego.cerrar();
      decir(`${l.nombre}, capital ${l.capital}. +${puntos}`, 'bien');
      avanzar(l);
      return;
    }
    if(mal) decir('No es correcto. Intenta de nuevo.' + (a.erroresCampo[mal] >= 3 ? pista(l, mal) : ''), 'mal');
    else decir('');
    pintarMarcador();
    foco.focus();
    foco.select();
  });

  function avanzar(desde){
    if(juego.completo){ terminar(); return; }
    const l = juego.siguiente(desde);
    preguntar(l);
    if(juego.modo === 'mapa') Mapa.enfocar(l.id);
    else Mapa.actualizar();
  }

  // Muestra la respuesta con el reloj detenido hasta que el jugador continúe.
  $('revelar').addEventListener('click', () => {
    latido();
    if(juego.terminado) return;
    const l = juego.actual.lugar;
    juego.revelar();
    corre = false;
    trasRevelar = l;
    decir('');
    $('respuestaNombre').textContent = l.nombre;
    $('respuestaCapital').textContent = 'Capital: ' + l.capital;
    $('respuestaBandera').src = BANDERAS[l.id];
    parte('respuesta');
    pintarMarcador();
    $('continuar').focus();
  });
  $('continuar').addEventListener('click', () => {
    const l = trasRevelar;
    trasRevelar = null;
    antes = performance.now();
    corre = true;
    avanzar(l);
  });

  $('azar').addEventListener('click', () => {
    const p = juego.pendientes, l = p[Math.floor(Math.random() * p.length)];
    preguntar(l);
    Mapa.enfocar(l.id);
  });
  $('verBandera').addEventListener('click', () => {
    banderaVisible = !banderaVisible;
    pintarBandera();
    const pendiente = juego.campos.find(c => !juego.actual.resueltos.has(c));
    $(pendiente).focus();
  });
  $('salir').addEventListener('click', irAInicio);

  // ---------- Lista ----------
  let esperaLista = null;
  function abrirLista(){
    parte('escribirLista');
    $('etiquetaLista').textContent = `Escribe un ${sustantivo()}`;
    $('enLista').placeholder = $('etiquetaLista').textContent;
    $('enLista').value = '';
    $('consulta').hidden = false;
    pintarLista();
    $('enLista').focus({preventScroll: true});
  }
  function pintarLista(){
    const pistas = ayudas.has('banderas');
    $('consulta').replaceChildren(...enOrden(juego.lugares).map(l => {
      const li = document.createElement('li'), hecho = juego.estado.has(l.id);
      if(hecho || pistas){
        const img = document.createElement('img');
        img.src = BANDERAS[l.id];
        img.alt = '';
        li.append(img);
      }
      if(hecho){
        const b = document.createElement('b');
        b.textContent = l.nombre;
        li.append(b);
        li.className = 'hallado z-' + l.zona;
        li.dataset.id = l.id;
      }
      return li;
    }));
  }
  function probarLista(yaMismo){
    clearTimeout(esperaLista);
    if(!juego || juego.modo !== 'lista' || juego.terminado) return;
    const r = juego.buscarEnLista($('enLista').value);
    if(!r){
      if(yaMismo && $('enLista').value.trim()) decir('No está entre los que faltan.', 'mal');
      return;
    }
    if(r.espera && !yaMismo){ esperaLista = setTimeout(() => probarLista(true), 900); return; }
    juego.anotar(r.lugar);
    $('enLista').value = '';
    decir(`${r.lugar.nombre}, capital ${r.lugar.capital}. +10`, 'bien');
    pintarLista();
    pintarMarcador();
    document.querySelector(`#consulta [data-id="${r.lugar.id}"]`).scrollIntoView({block: 'nearest'});
    if(juego.completo) terminar();
  }
  $('enLista').addEventListener('input', () => probarLista(false));
  $('escribirLista').addEventListener('submit', e => { e.preventDefault(); probarLista(true); });
  $('cerrarLista').addEventListener('click', () => { latido(); if(!juego.terminado) terminar(); });

  // ---------- Ayudas ----------
  function aplicarAyudas(){
    if(!$('consulta').hidden) juego.marcarAyuda(['nombre', 'capital']);
    else juego.marcarAyuda([...ayudas]);
  }
  $('ayudas').addEventListener('click', e => {
    const boton = e.target.closest('[data-ayuda]');
    if(!boton) return;
    const tipo = boton.dataset.ayuda, activa = boton.getAttribute('aria-pressed') !== 'true';
    boton.setAttribute('aria-pressed', activa);
    if(tipo === 'banderas'){
      ayudas[activa ? 'add' : 'delete'](tipo);
      juego.usoAyuda = true;
      pintarLista();
      $('enLista').focus();
      return;
    }
    if(tipo === 'lista'){
      $('consulta').hidden = !activa;
      $('consulta').replaceChildren(...enOrden(juego.lugares).map(l => {
        const li = document.createElement('li');
        const b = document.createElement('b');
        b.textContent = l.nombre;
        li.append(b, l.capital);
        return li;
      }));
    } else {
      ayudas[activa ? 'add' : 'delete'](tipo);
      Mapa.actualizar();
    }
    aplicarAyudas();
  });
  function abrirOpciones(si){
    document.querySelector('main').classList.toggle('abierto', si);
    $('opciones').setAttribute('aria-expanded', si);
  }
  $('opciones').addEventListener('click', () => abrirOpciones($('opciones').getAttribute('aria-expanded') !== 'true'));
  $('mapa').addEventListener('pointerdown', () => abrirOpciones(false));
  $('acercar').addEventListener('click', () => Mapa.acercar(1.6));
  $('alejar').addEventListener('click', () => Mapa.acercar(.625));
  function pintarMares(){
    $('mares').setAttribute('aria-pressed', Registro.mares);
    Mapa.mares(Registro.mares);
  }
  $('mares').addEventListener('click', () => { Registro.mares = !Registro.mares; pintarMares(); });
  $('encuadrar').addEventListener('click', Mapa.verTodo);

  // ---------- Resultado ----------
  function terminar(){
    detener();
    trasRevelar = null;
    clearTimeout(esperaLista);
    const acabado = !juego.agotado;
    if(juego.modo === 'lista') juego.cerrarLista();
    const {seg, record, repasar} = juego.terminar();
    ver('resultado');
    Mapa.activar(null);
    Mapa.ajustar();
    const pct = Math.round(juego.aciertos / juego.total * 100);
    $('rTitulo').textContent = !acabado ? 'Se acabó el tiempo'
      : juego.aciertos === juego.total ? 'Sin un solo hueco' : 'Partida terminada';
    $('rResumen').textContent = `${juego.aciertos} de ${juego.total} aciertos (${pct} %) en ${tiempo(seg)}. ` +
      `${juego.puntos} puntos y mejor racha de ${juego.mejorRacha}.`;
    $('rRecord').textContent = record ? 'Nuevo récord de tiempo.'
      : juego.usoAyuda ? 'Usaste ayudas, así que no cuenta para récords.' : '';
    $('rRepasoTitulo').hidden = $('rRepaso').hidden = $('repasar').hidden = !repasar.length;
    $('rRepaso').replaceChildren(...repasar.map(l => {
      const li = document.createElement('li');
      const b = document.createElement('b');
      b.textContent = l.nombre;
      li.append(b, l.capital);
      return li;
    }));
    $('repasar').textContent = `Repasar ${repasar.length}`;
    $('repasar').onclick = () => empezar({...base(), lugares: repasar, repaso: true});
    (repasar.length ? $('repasar') : $('otraVez')).focus();
  }
  const base = () => ({modo: juego.modo, pregunta: juego.pregunta, regiones: juego.regiones, limiteSeg: juego.limiteSeg});
  $('otraVez').addEventListener('click', () => empezar(base()));
  $('alInicio').addEventListener('click', irAInicio);

  // ---------- Arranque ----------
  const previas = Registro.opciones;
  casillas.forEach(c => c.checked = previas ? previas.regiones.includes(c.value) : c.value === 'ALL');
  if(previas){
    formulario.elements.pregunta.value = previas.pregunta;
    formulario.elements.limite.value = previas.limite;
    formulario.elements.modo.value = previas.modo || 'mapa';
  }
  ajustarModo();
  irAInicio();
  pintarMares();
  return {empezar, irAInicio, ver, lugarPorId, tiempo};
})();
