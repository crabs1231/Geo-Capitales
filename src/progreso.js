// Pantalla "Mi progreso".
(() => {
  const $ = id => document.getElementById(id);
  const {lugarPorId, tiempo} = Pantallas;
  const filtros = $('filtros').elements;
  const MODOS = {mapa: 'Mapa', banderas: 'Banderas', lista: 'Lista'};
  const PREGUNTAS = {nombre: 'nombre', capital: 'capital', ambos: 'nombre y capital'};
  const seg = ms => ms === null ? '' : (ms/1000).toLocaleString('es', {maximumFractionDigits: 1}) + ' s';
  const regiones = claves => claves.map(c => REGIONES[c]).join(' + ');
  let paraRepasar = [];

  function filas(){
    const lista = filtros.lugares.value === 'colombia' ? DEPARTAMENTOS : PAISES, campo = filtros.campo.value;
    return lista.map(l => {
      const f = Registro.fichas[l.id] || {};
      const usadas = campo ? (f[campo] ? [f[campo]] : []) : Object.values(f);
      if(!usadas.length) return null;
      const suma = k => usadas.reduce((s, x) => s + x[k], 0), n = suma('n');
      return {
        lugar: l, ok: suma('ok'), err: suma('err'), rev: suma('rev'), prom: n ? suma('ms')/n : null,
        mejor: d3.min(usadas, x => x.mejor) ?? null, bien: usadas.every(x => x.bien)
      };
    }).filter(Boolean);
  }
  const ORDEN = {
    fallas: (a, b) => (b.err + b.rev) - (a.err + a.rev) || a.ok - b.ok,
    lentos: (a, b) => (b.prom ?? -1) - (a.prom ?? -1),
    az: (a, b) => a.lugar.nombre.localeCompare(b.lugar.nombre, 'es')
  };

  function fila(titulo, detalle, valor){
    const li = document.createElement('li'), izq = document.createElement('div'), b = document.createElement('b');
    b.textContent = titulo;
    izq.append(b, document.createElement('br'), detalle);
    const v = document.createElement('span');
    v.textContent = valor;
    li.append(izq, v);
    return li;
  }
  function vacio(ul, texto){
    if(ul.children.length) return;
    const li = document.createElement('li');
    li.textContent = texto;
    ul.append(li);
  }

  function pintar(){
    const datos = filas().sort(ORDEN[filtros.orden.value]);
    $('tabla').hidden = !datos.length;
    $('sinDatos').hidden = !!datos.length;
    $('tabla').tBodies[0].replaceChildren(...datos.map(d => {
      const tr = document.createElement('tr');
      const th = document.createElement('th');
      th.scope = 'row';
      const punto = document.createElement('i');
      if(d.bien) punto.className = 'z-' + d.lugar.zona;
      th.append(punto, d.lugar.nombre);
      tr.append(th, ...[d.ok, d.err, d.rev, seg(d.prom), seg(d.mejor)].map(v => {
        const td = document.createElement('td');
        td.textContent = v;
        return td;
      }));
      return tr;
    }));
    paraRepasar = datos.filter(d => !d.bien).sort(ORDEN.fallas).slice(0, 20).map(d => d.lugar);
    $('repasarFallas').hidden = !paraRepasar.length;
    $('repasarFallas').textContent = paraRepasar.length === 1 ? 'Repasar 1 pendiente' : `Repasar ${paraRepasar.length} pendientes`;

    $('records').replaceChildren(...Object.entries(Registro.records).sort((a, b) => a[1] - b[1]).map(([clave, s]) => {
      const [modo, pregunta, region] = clave.split('|');
      return fila(regiones(region.split('+')), `${MODOS[modo]}, ${PREGUNTAS[pregunta]}`, tiempo(s));
    }));
    vacio($('records'), 'Acierta todos los de una región para marcar el primero.');
    $('partidas').replaceChildren(...Registro.partidas.slice(0, 12).map(p => fila(
      regiones(p.regiones) + (p.repaso ? ', repaso' : ''),
      `${MODOS[p.modo]}, ${new Date(p.ts).toLocaleDateString('es-CO', {day: 'numeric', month: 'short'})}, ${p.aciertos} de ${p.total}`,
      tiempo(p.seg))));
    vacio($('partidas'), 'Aún no terminas ninguna.');
  }

  $('irAProgreso').addEventListener('click', () => {
    $('avisoCopia').textContent = '';
    Pantallas.ver('progreso');
    pintar();
    $('progreso').scrollTop = 0;
  });
  $('cerrarProgreso').addEventListener('click', Pantallas.irAInicio);
  $('filtros').addEventListener('change', pintar);
  $('repasarFallas').addEventListener('click', () => {
    const campo = filtros.campo.value;
    Pantallas.empezar({
      modo: campo === 'bandera' ? 'banderas' : 'mapa',
      pregunta: campo === 'capital' ? 'capital' : campo ? 'nombre' : 'ambos',
      regiones: [filtros.lugares.value === 'colombia' ? 'Colombia' : 'ALL'],
      limiteSeg: 0, lugares: paraRepasar, repaso: true
    });
  });

  // ---------- Copia ----------
  $('guardarCopia').addEventListener('click', async () => {
    const archivo = new File([Registro.exportar()], `geocapitales-${new Date().toISOString().slice(0, 10)}.json`, {type: 'application/json'});
    // En el celular se abre el menú de compartir; en el computador se descarga.
    if(matchMedia('(pointer: coarse)').matches && navigator.canShare && navigator.canShare({files: [archivo]})){
      try{ await navigator.share({files: [archivo]}); }
      catch(e){ if(e.name !== 'AbortError') $('avisoCopia').textContent = 'No se pudo compartir la copia. Intenta de nuevo.'; }
      return;
    }
    const a = document.createElement('a');
    a.href = URL.createObjectURL(archivo);
    a.download = archivo.name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    $('avisoCopia').textContent = `Copia guardada en Descargas: ${archivo.name}`;
  });
  $('cargarCopia').addEventListener('click', () => $('archivoCopia').click());
  $('archivoCopia').addEventListener('change', async e => {
    const archivo = e.target.files[0];
    e.target.value = '';
    if(!archivo || !confirm('La copia reemplaza el avance guardado en este equipo. ¿Continuar?')) return;
    try{
      Registro.importar(await archivo.text());
      pintar();
      $('avisoCopia').textContent = 'Copia cargada.';
    }catch(err){
      $('avisoCopia').textContent = 'Ese archivo no es una copia de GeoCapitales. Elige el .json que guardaste desde aquí.';
    }
  });
})();
