// Dibuja el mapa. Un lugar toma su color cuando se acierta.
const Mapa = (() => {
  // Encuadre de cada región: [oeste, sur, este, norte]
  const MARCOS = {
    Americas: [-128, -54, -34, 60], CentralAmerica: [-93, 6, -58, 28], Europe: [-22, 35, 42, 69],
    Africa: [-19, -35, 52, 37], Asia: [28, -9, 146, 52], Oceania: [114, -46, 190, 14], Colombia: [-82, -4.4, -66.7, 13.6]
  };
  const DEDO = matchMedia('(pointer: coarse)').matches ? 22 : 0;   // alcance del dedo sobre un punto
  const RADIO = 5;          // punto de los países diminutos, en px de pantalla
  const MINIMO = 9;         // por debajo de este tamaño se dibuja el punto
  const LETRA = 14, LETRA_MAR = 12;

  const svg = d3.select('#mapa');
  const g = svg.append('g');
  const gReticula = g.append('path').attr('class', 'reticula');
  const gPaises = g.append('g');
  const gDeptos = g.append('g');
  const gBordes = g.append('path').attr('class', 'bordes');
  const gMares = g.append('g').attr('class', 'mares');
  const gPuntos = g.append('g');
  const gNombres = g.append('g').attr('class', 'nombres');

  const formas = new Map([...FORMAS_PAISES, ...FORMAS_DEPARTAMENTOS].map(f => [f.id, f]));
  const medidas = new Map();     // id -> {ancho, alto, caja, x, y} sin zoom
  let ancho = 0, alto = 0, proyeccion, ruta, vista = ['ALL'];
  let lugares = [], claseDe = () => '', etiquetaDe = () => null, activo = null, conMares = false;
  let alPulsar = () => {};

  const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const zoom = d3.zoom().scaleExtent([1, 90]).on('zoom', e => {
    g.attr('transform', e.transform);
    escalar(e.transform.k);
  }).on('end', detallar);
  svg.call(zoom).on('dblclick.zoom', null);

  // Alto que cubre la escritura durante el juego.
  const tapado = () => document.getElementById('franja').offsetHeight * (ancho > 760 ? .75 : 1);

  // En el celular basta con tocar cerca de un país diminuto.
  svg.on('click', e => {
    if(!DEDO || e.target !== svg.node()) return;
    const [x, y] = d3.pointer(e, svg.node()), t = d3.zoomTransform(svg.node());
    const lejos = v => Math.hypot(t.applyX(v.m.x) - x, t.applyY(v.m.y) - y);
    const v = d3.least(gPuntos.selectAll('circle').data(), lejos);
    if(v && lejos(v) <= DEDO) alPulsar(v.l.id);
  });

  const partes = geo => geo.type === 'Polygon' ? [geo.coordinates] : geo.coordinates;

  function pintarFormas(capa, datos){
    capa.selectAll('path').data(datos, f => f.id).join('path')
      .on('click', (e, f) => alPulsar(f.id));
  }
  pintarFormas(gPaises, FORMAS_PAISES);
  pintarFormas(gDeptos, FORMAS_DEPARTAMENTOS);

  // Los datos traen Rusia, Fiyi y otros cortados en el meridiano 180: ese corte no es una frontera.
  function lineas(datos){
    const coordinates = [];
    datos.forEach(f => partes(f.geometry).forEach(p => p.forEach(anillo => {
      let tramo = [anillo[0]];
      for(let i = 1; i < anillo.length; i++){
        if(Math.abs(anillo[i][0]) > 179.9 && Math.abs(anillo[i-1][0]) > 179.9){
          if(tramo.length > 1) coordinates.push(tramo);
          tramo = [];
        }
        tramo.push(anillo[i]);
      }
      if(tramo.length > 1) coordinates.push(tramo);
    })));
    return {type: 'MultiLineString', coordinates};
  }

  function proyectar(){
    const margen = ancho > 760 ? 24 : 12, zona = [[margen, tapado() ? (ancho > 760 ? 72 : 40) : margen], [ancho - margen, alto - margen - tapado()]];
    const marco = vista.length === 1 && MARCOS[vista[0]];
    if(!marco){
      // Centrado en 11° E: el corte del mapa cae en el estrecho de Bering y no parte Oceanía.
      proyeccion = d3.geoNaturalEarth1().rotate([-11, 0])
        .fitExtent(zona, {type: 'FeatureCollection', features: FORMAS_PAISES});
      return;
    }
    const [o, s, e, n] = marco, puntos = [];
    for(let i = 0; i <= 10; i++) for(let j = 0; j <= 10; j++) puntos.push([o + (e-o)*i/10, s + (n-s)*j/10]);
    // Europa queda lejos del ecuador y necesita una proyección centrada también en latitud.
    proyeccion = (vista[0] === 'Europe'
      ? d3.geoAzimuthalEqualArea().rotate([-(o+e)/2, -(s+n)/2]).clipAngle(150)
      : d3.geoNaturalEarth1().rotate([-(o+e)/2, 0]))
      .fitExtent(zona, {type: 'MultiPoint', coordinates: puntos});
  }

  function medir(f){
    const cajas = partes(f.geometry).map(p => ruta.bounds({type: 'Polygon', coordinates: p}))
      .filter(c => isFinite(c[0][0]));
    if(!cajas.length) return null;
    const area = c => (c[1][0]-c[0][0]) * (c[1][1]-c[0][1]);
    const medio = c => [(c[0][0]+c[1][0])/2, (c[0][1]+c[1][1])/2];
    const mayor = d3.greatest(cajas, area);
    const w = mayor[1][0]-mayor[0][0], h = mayor[1][1]-mayor[0][1], [mx, my] = medio(mayor);
    // Territorios lejanos (Guayana Francesa, Aleutianas) no entran en el encuadre.
    const cerca = cajas.filter(c => { const [x, y] = medio(c); return Math.hypot(x-mx, y-my) < 2.5*Math.max(w, h) + 8; });
    return {ancho: w, alto: h, caja: [
      [d3.min(cerca, c => c[0][0]), d3.min(cerca, c => c[0][1])],
      [d3.max(cerca, c => c[1][0]), d3.max(cerca, c => c[1][1])]
    ]};
  }

  function dibujar(){
    ({clientWidth: ancho, clientHeight: alto} = svg.node());
    if(!ancho || !alto) return;
    proyectar();
    ruta = d3.geoPath(proyeccion);
    zoom.translateExtent([[-ancho*.5, -alto*.5], [ancho*1.5, alto*1.5]]);
    const colombia = vista.includes('Colombia');
    gReticula.attr('d', ruta(d3.geoGraticule().step(vista.length === 1 && MARCOS[vista[0]] ? [10, 10] : [20, 20])()));
    gPaises.selectAll('path').attr('d', ruta);
    gDeptos.style('display', colombia ? null : 'none');
    if(colombia) gDeptos.selectAll('path').attr('d', ruta);
    gBordes.attr('d', ruta(lineas(colombia ? FORMAS_PAISES.filter(f => f.id !== '170').concat(FORMAS_DEPARTAMENTOS) : FORMAS_PAISES)));
    medidas.clear();
    lugares.forEach(l => {
      const m = medir(formas.get(l.id));
      if(m) medidas.set(l.id, {...m, x: proyeccion([l.lng, l.lat])[0], y: proyeccion([l.lng, l.lat])[1]});
    });
    svg.call(zoom.transform, d3.zoomIdentity);
    colorear();
  }

  function clase(id){ return id === activo ? 'activo' : claseDe(id); }
  function colorear(){
    [gPaises, gDeptos].forEach(c => c.selectAll('path').attr('class', f => clase(f.id)));
    detallar();
  }

  function escalar(k){
    gPuntos.selectAll('circle').attr('r', RADIO/k);
    gMares.selectAll('text').attr('font-size', LETRA_MAR/k);
    gNombres.selectAll('text').attr('font-size', LETRA/k).attr('dy', d => d.punto ? -9/k : 0);
  }

  // Puntos para países diminutos y nombres que caben sin encimarse.
  function detallar(){
    const k = d3.zoomTransform(svg.node()).k;
    const visibles = lugares.filter(l => medidas.has(l.id)).map(l => {
      const m = medidas.get(l.id);
      return {l, m, punto: Math.max(m.ancho, m.alto)*k < MINIMO};
    });
    gPuntos.selectAll('circle').data(visibles.filter(v => v.punto), v => v.l.id).join('circle')
      .attr('cx', v => v.m.x).attr('cy', v => v.m.y).attr('class', v => clase(v.l.id))
      .on('click', (e, v) => alPulsar(v.l.id));
    const puestos = [];
    const textos = visibles.map(v => ({...v, id: v.l.id, e: etiquetaDe(v.l)})).filter(v => v.e)
      .sort((a, b) => b.m.ancho*b.m.alto - a.m.ancho*a.m.alto)
      .filter(v => {
        const w = v.e.texto.length * LETRA * .52, x = v.m.x*k, y = v.m.y*k - (v.punto ? 9 : 0);
        if(!v.e.forzar && !v.punto && w > v.m.ancho*k*1.25) return false;
        const libre = puestos.every(p => Math.abs(p.x-x) > (p.w+w)/2 + 3 || Math.abs(p.y-y) > LETRA + 2);
        if(libre) puestos.push({x, y, w});
        return libre;
      });
    gNombres.selectAll('text').data(textos, v => v.id).join('text')
      .attr('x', v => v.m.x).attr('y', v => v.m.y).text(v => v.e.texto);
    nombrarMares(puestos.concat(visibles.filter(v => v.punto).map(v => ({x: v.m.x*k, y: v.m.y*k, w: 2*RADIO}))));
    escalar(k);
  }

  // Cada mar aparece cuando su nombre cabe en él y no pisa el de un país.
  function nombrarMares(ocupado){
    const t = d3.zoomTransform(svg.node()), grado = proyeccion.scale() * Math.PI/180 * t.k, datos = [];
    if(conMares) MARES.forEach(([nombre, grados, ...puntos]) => {
      const w = nombre.length * LETRA_MAR * .5;
      for(const punto of puntos){
        const p = proyeccion(punto), x = p[0]*t.k, y = p[1]*t.k, sx = x + t.x, sy = y + t.y;
        // Los océanos siempre se nombran, aunque el mapa sea pequeño.
        if(grados < 40 && w > grados * grado * Math.cos(punto[1] * Math.PI/180) * 1.25) continue;
        if(sx < w/2 || sx > ancho - w/2 || sy < 12 || sy > alto - 12) continue;
        if(ocupado.some(q => Math.abs(q.x-x) < (q.w+w)/2 + 4 && Math.abs(q.y-y) < LETRA + 2)) continue;
        ocupado.push({x, y, w});
        datos.push({nombre, x: p[0], y: p[1]});
        break;
      }
    });
    gMares.selectAll('text').data(datos, d => d.nombre).join('text')
      .attr('x', d => d.x).attr('y', d => d.y).text(d => d.nombre);
  }

  const mover = () => quieto ? svg : svg.transition().duration(550);
  function enfocar(id){
    const m = medidas.get(id);
    if(!m) return;
    const [[x0, y0], [x1, y1]] = m.caja;
    // Nunca muestra menos de 9° de alto, para no perder el contexto.
    const grado = proyeccion.scale() * Math.PI / 180, tope = Math.max(1, alto / (9 * grado));
    const k = Math.max(1, Math.min(tope, .24 / Math.max((x1-x0)/ancho, (y1-y0)/(alto - tapado()))));
    mover().call(zoom.transform, d3.zoomIdentity.translate(ancho/2 - k*(x0+x1)/2, (alto - tapado())/2 - k*(y0+y1)/2).scale(k));
  }

  let espera;
  new ResizeObserver(() => { clearTimeout(espera); espera = setTimeout(() => {
    const el = svg.node();
    if(el.clientWidth === ancho && el.clientHeight === alto) return;
    dibujar();
    if(activo) enfocar(activo);
  }, 120); }).observe(svg.node());

  return {
    // clase(id) -> clase CSS, etiqueta(lugar) -> {texto, forzar} o null
    mostrar(opciones){
      vista = opciones.regiones; lugares = opciones.lugares; activo = null;
      claseDe = opciones.clase; etiquetaDe = opciones.etiqueta; alPulsar = opciones.alPulsar;
      dibujar();
    },
    activar(id){ activo = id; colorear(); },
    actualizar: colorear,
    ajustar: dibujar,
    enfocar,
    mares(si){ conMares = si; detallar(); },
    acercar: f => mover().call(zoom.scaleBy, f),
    verTodo: () => mover().call(zoom.transform, d3.zoomIdentity)
  };
})();
