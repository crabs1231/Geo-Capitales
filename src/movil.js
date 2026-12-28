// Celular: la pantalla se ajusta al espacio que deja el teclado, y el juego queda disponible sin internet.
(() => {
  const vv = window.visualViewport;
  if(vv && matchMedia('(pointer: coarse)').matches){
    let mayor = 0, ancho = 0;
    const ajustar = () => {
      if(vv.scale > 1.01) return;
      document.body.style.setProperty('--alto', vv.height + 'px');
      document.body.style.setProperty('--arriba', vv.offsetTop + 'px');
      // Safari cambia innerHeight con el teclado, así que se compara con la mayor altura vista.
      if(vv.width !== ancho){ ancho = vv.width; mayor = 0; }
      mayor = Math.max(mayor, vv.height);
      document.body.classList.toggle('teclado', mayor - vv.height > 150);
    };
    vv.addEventListener('resize', ajustar);
    vv.addEventListener('scroll', ajustar);
    ajustar();
  }
  if('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => {});
})();
