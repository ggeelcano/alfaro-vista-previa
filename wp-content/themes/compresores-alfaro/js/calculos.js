/* Las calculadoras de las páginas de servicio y de provincia.
   Legalización: reglas para aire comprimido del RD 809/2021 (artículos 4 a 6, anexos II y III) y del RD 709/2015 (artículo 4.3 y cuadro 2 del anexo II).
   Fugas: con la fábrica parada, minutos en carga entre minutos totales del ciclo.
   Agua: aire que aspira el compresor por los gramos de agua que lleva cada metro cúbico en esa provincia (inc/zonas.php). */
(() => {
  const num = v => {
    v = String(v).replace(/\s/g, '');
    if (/^\d{1,3}(\.\d{3})+(,\d+)?$/.test(v)) v = v.replace(/\./g, '');
    v = v.replace(',', '.');
    return /^\d+(\.\d+)?$/.test(v) ? parseFloat(v) : NaN;
  };
  const esp = (x, d = 0) => { const [e, f] = x.toFixed(d).split('.'); return e.replace(/\B(?=(\d{3})+$)/g, '.') + (f && +f ? ',' + f.replace(/0+$/, '') : ''); };
  const redondo = x => Math.round(x * 100) / 100;

  /** Qué le toca a un calderín de aire: litros, presión máxima en bar y si está fijo. */
  const legal = (litros, bar, fijo) => {
    const pv = redondo(litros * bar);
    if (bar <= .5) return { pv, caso: 'fuera' };
    if (pv <= 50) return { pv, caso: 'pequeno' };
    const g = pv > 1000;
    return { pv, caso: fijo ? 'registro' : 'suelto', proyecto: fijo && pv > 25000, A: g ? 3 : 4, B: g ? 6 : 8, C: g ? 12 : 0, control: pv >= 5000 };
  };
  /** Parte del aire que se pierde, en tanto por ciento. */
  const fugas = (carga, parado) => 100 * carga / (carga + parado);
  /** Litros de agua al día: litros de aire por minuto, horas en marcha y gramos de agua por metro cúbico. */
  const agua = (lmin, horas, g) => lmin * 60 * horas / 1000 * g / 1000;
  if (typeof document === 'undefined') { module.exports = { num, esp, legal, fugas, agua }; return; }

  const c1 = document.querySelector('[data-calc=legal]');
  if (c1) {
    const L = c1.querySelector('#c-litros'), B = c1.querySelector('#c-bar'), sale = c1.querySelector('[data-sale]'), P = JSON.parse(c1.dataset.precios);
    let datos = '';
    const fila = (n, q, a, p) => '<tr><th scope="row">Nivel ' + n + '<small>' + q + '</small></th><td>cada ' + a + ' años<small>' + p + '</small></td></tr>';
    const pinta = () => {
      const l = num(L.value), b = num(B.value), fijo = c1.querySelector('[name=uso]:checked').value === 'fijo';
      if (!(l > 0) || !(b > 0)) { datos = ''; sale.innerHTML = '<p class="calc__falta">Escribe los litros y la presión máxima.</p>'; return; }
      const r = legal(l, b, fijo), cuenta = '<p class="calc__cuenta">' + esp(l, 1) + ' litros × ' + esp(b, 1) + ' bar = <b>' + esp(r.pv, 1) + '</b></p>';
      datos = 'Compresor ' + (fijo ? 'fijo' : 'portátil') + ': calderín de ' + esp(l, 1) + ' litros y presión máxima de ' + esp(b, 1) + ' bar.';
      let h = '';
      if (r.caso === 'fuera') h = '<h3>Este reglamento no le afecta</h3><p>Solo se aplica por encima de 0,5 bar.</p>';
      else if (r.caso === 'pequeno') h = '<h3>No hace falta registrarlo</h3><p>Hasta 50 tampoco pasa inspecciones periódicas. Basta con usarlo según las instrucciones del fabricante y revisarlo una vez al año.</p>';
      else {
        h = r.caso === 'suelto' ? '<h3>No hay que registrarlo, pero sí inspeccionarlo</h3><p>Si un día lo conectas a una red fija, pasa a ser una instalación y se registra.</p>'
          : '<h3>Sí, hay que registrarlo en Industria</h3><p>' + (r.proyecto ? 'Hace falta proyecto técnico: <b>' + P.proyecto + '</b>, y ' + P.compleja + ' en instalaciones complejas.' : 'Va con memoria técnica, <b>' + P.memoria + '</b>. El proyecto solo se pide si entre todos los equipos conectados pasas de 25.000.') + '</p>';
        h += '<table><caption>Inspecciones que le tocan</caption><tbody>' + fila('A', 'Papeles y repaso visual', r.A, P.A) + fila('B', 'Parado, con medida de espesores', r.B, P.B) + (r.C ? fila('C', 'Con prueba de presión', r.C, P.C) : '') + '</tbody></table>';
        h += '<p class="calc__nota">' + (r.control ? 'Por su tamaño, la B y la C las hace un organismo de control.' : 'Por su tamaño, ' + (r.C ? 'las tres las puede hacer' : 'las dos las puede hacer') + ' una empresa instaladora.') + ' Los plazos cuentan desde que se fabricó o desde la última inspección.</p>';
      }
      sale.innerHTML = cuenta + h + '<p class="calc__pide"><a class="btn btn--lleno" href="#formulario">' + (r.caso === 'registro' || r.caso === 'suelto' ? 'Pedir presupuesto con estos datos' : 'Preguntar por este equipo') + '</a></p>';
    };
    c1.addEventListener('input', pinta);
    c1.addEventListener('submit', e => e.preventDefault());
    c1.addEventListener('click', e => {
      const a = e.target.closest('a[href="#formulario"]'), m = document.querySelector('#f-msg'), n = document.querySelector('#f-nombre');
      if (!a || !m || !n) return;
      e.preventDefault();
      /* cambia solo lo que puso la calculadora, no lo que haya escrito la persona */
      m.value = m.value.trim() && m.dataset.puesto && m.value.includes(m.dataset.puesto) ? m.value.replace(m.dataset.puesto, datos) : (m.value.trim() ? m.value.trim() + '\n' + datos : datos);
      m.dataset.puesto = datos;
      document.querySelector('#h-form').scrollIntoView();
      n.focus({ preventScroll: true });
    });
    pinta();
  }

  const c2 = document.querySelector('[data-calc=fugas]');
  if (c2) {
    const C = c2.querySelector('#g-carga'), O = c2.querySelector('#g-para'), sale = c2.querySelector('[data-sale]');
    const pinta = () => {
      const c = num(C.value), o = num(O.value);
      if (!(c >= 0) || !(o >= 0) || !(c + o > 0)) { sale.innerHTML = '<p class="calc__falta">Escribe los minutos de las dos casillas.</p>'; return; }
      const f = Math.round(fugas(c, o));
      sale.innerHTML = '<p class="calc__cuenta">' + esp(c, 1) + ' de cada ' + esp(c + o, 1) + ' minutos cargando con todo cerrado</p><h3>' + (f ? 'Pierdes un ' + f + ' % del aire' : 'No se aprecian fugas') + '</h3><p>' + (f > 10 ? 'Es el aire que da el compresor y no llega a ninguna máquina. En una red cuidada no debería pasar del 10 %.' : 'En una red cuidada no debería pasar del 10 %, así que vas bien.') + '</p>';
    };
    c2.addEventListener('input', pinta);
    c2.addEventListener('submit', e => e.preventDefault());
    pinta();
  }

  const c3 = document.querySelector('[data-calc=agua]');
  if (c3) {
    const L = c3.querySelector('#a-lmin'), H = c3.querySelector('#a-horas'), sale = c3.querySelector('[data-sale]'), G = JSON.parse(c3.dataset.g), barras = [...c3.querySelectorAll('.meses b')], tope = Math.max(...G);
    const corto = x => esp(x, x < 10 ? 1 : 0);
    const pinta = () => {
      const l = num(L.value), h = num(H.value), bien = l > 0 && h > 0 && h <= 24;
      barras.forEach((b, i) => { b.textContent = bien ? corto(agua(l, h, G[i])) : ''; });
      const t = document.createElement(bien ? 'h3' : 'p');
      t.textContent = bien ? 'En agosto entran unos ' + corto(agua(l, h, tope)) + ' litros de agua al día' : h > 24 ? 'El día tiene 24 horas.' : 'Escribe los litros por minuto y las horas.';
      if (!bien) t.className = 'calc__falta';
      sale.replaceChildren(t);
    };
    c3.addEventListener('input', pinta);
    c3.addEventListener('submit', e => e.preventDefault());
    pinta();
  }
})();
