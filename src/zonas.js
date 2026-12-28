// El color dice a qué zona pertenece un lugar: un color por continente y un tono por subregión.
// Los colores están en estilo.css, en las clases z-*.
const ZONAS = {
  Americas: {norteamerica: 'Norteamérica', centroamerica: 'Centroamérica', caribe: 'Caribe', suramerica: 'Suramérica'},
  Europe: {'europa-norte': 'Norte', 'europa-occidental': 'Occidental', 'europa-central': 'Central', 'europa-sur': 'Sur',
    'europa-sudeste': 'Sudeste', 'europa-oriental': 'Oriental'},
  Africa: {'africa-norte': 'Norte', 'africa-occidental': 'Occidental', 'africa-central': 'Central',
    'africa-oriental': 'Oriental', 'africa-austral': 'Austral'},
  Asia: {'asia-occidental': 'Occidental', 'asia-central': 'Central', 'asia-sur': 'Sur', 'asia-oriental': 'Oriental',
    'asia-sudeste': 'Sudeste'},
  Oceania: {australasia: 'Australia y N. Zelanda', melanesia: 'Melanesia', micronesia: 'Micronesia', polinesia: 'Polinesia'},
  Colombia: {'col-caribe': 'Caribe', 'col-pacifica': 'Pacífica', 'col-andina': 'Andina', 'col-orinoquia': 'Orinoquía',
    'col-amazonia': 'Amazonía', 'col-insular': 'Insular'}
};

// Una región: sus zonas. Varias o el mundo: los continentes.
function leyenda(lugares){
  const continentes = [...new Set(lugares.map(l => l.regiones[0]))];
  if(continentes.length > 1) return Object.keys(ZONAS).filter(c => continentes.includes(c)).map(c => ({clase: 'z-' + c, nombre: REGIONES[c]}));
  const presentes = new Set(lugares.map(l => l.zona));
  return Object.entries(ZONAS[continentes[0]]).filter(([z]) => presentes.has(z)).map(([z, nombre]) => ({clase: 'z-' + z, nombre}));
}
