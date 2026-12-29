/* Vista previa de la web nueva de Compresores Alfaro.
   Hace en el navegador lo que en la web de verdad hace el servidor: buscar, filtrar, ordenar y llevar el carrito.
   El carrito se guarda solo en este navegador. No se envía ningún pedido, ningún mensaje ni ningún dato. */
(() => {
  const B = document.currentScript.dataset.base, V = document.currentScript.src.split('?')[1] || '';
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = x => String(x).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const raiz = document.documentElement, ENVIO = 8, GRATIS = 100, POR = 24;

  /* ---- datos: se piden una vez y solo cuando hacen falta ---- */
  let D = null, pedido = null;
  const trae = f => fetchReal(B + 'datos/' + f + '.json?' + V).then(r => { if (!r.ok) throw new Error(f + ' ' + r.status); return r.json(); });
  const fetchReal = window.fetch.bind(window);
  const datos = () => pedido ??= trae('productos').then(l => (D = new Map(l.map(p => [p.id, p])))).catch(e => { pedido = null; throw e; });

  /* ---- buscador: las mismas reglas que inc/buscador.php ---- */
  const norma = s => String(s).replace(/ª/g, 'a').replace(/º/g, 'o').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '');
  const FUERA = ['de', 'del', 'para', 'con', 'la', 'el', 'los', 'las', 'un', 'una', 'y'];
  const SIN = { llave: 'pistola', pistola: 'llave', manguito: 'manguera', cv: 'hp', hp: 'cv', tub: 'manguera', racor: 'racordaje' };
  const busca = q => {
    const todo = norma(q);
    if (todo.length < 2) return [];
    const suelto = q.trim().split(/\s+/);
    const pal = suelto.map(w => { w = norma(w); return FUERA.includes(w) ? '' : w.length > 4 && !/\d/.test(w) ? w.replace(/(es|s)$/, '') : w; }).filter(w => w && w !== '0');
    const med = suelto.filter(w => /^(\d{1,2}|\d\/\d|m\d{1,2})$/i.test(w)).map(w => new RegExp('(^|[^\\p{L}\\p{N}_/])' + w + '(?![\\p{L}\\p{N}_/])', 'iu'));
    const r = [];
    for (const p of D.values()) {
      if (!p.b) continue;
      const [n, c, nom] = p.b, x = 5 * med.filter(e => e.test(nom)).length;
      if (n.includes(todo)) { r.push([p.id, 100 - Math.min(40, n.indexOf(todo)) + 10 * x]); continue; }
      let ok = 0;
      for (const w of pal) {
        if (n.includes(w)) ok += 3;
        else if (c.includes(w)) ok += 2;
        else if (SIN[w] && (n + c).includes(SIN[w])) ok += 1;
        else { ok = 0; break; }
      }
      if (ok) r.push([p.id, ok / Math.max(1, pal.length) * 10 + x]);
    }
    return r.sort((a, b) => b[1] - a[1] || a[0] - b[0]).map(x => x[0]);
  };

  /* ---- dinero, como lo escribe la tienda ---- */
  const dos = n => Math.round((n + 1e-9) * 100) / 100;
  const cifra = n => { const [a, b] = dos(n).toFixed(2).split('.'); return a.replace(/\B(?=(\d{3})+(?!\d))/g, '.') + (b === '00' ? '' : ',' + b); };
  const euros = n => '<span class="woocommerce-Price-amount amount"><bdi>' + cifra(n) + '&nbsp;<span class="woocommerce-Price-currencySymbol" translate="no" dir="auto">&euro;</span></bdi></span>';

  /* ---- carrito ---- */
  const K = 'alfaro-vista-cesta';
  let suelta = [], modo = 'gratis';
  const lee = () => { try { return JSON.parse(localStorage.getItem(K)) || []; } catch (e) { return suelta; } };
  const guarda = c => { suelta = c; try { localStorage.setItem(K, JSON.stringify(c)); } catch (e) { /* sin permiso para guardar: dura lo que dure la página */ } };
  const tope = p => p.uno ? 1 : p.max > 0 ? p.max : 9999;
  const cesta = () => lee().map(l => ({ ...l, p: D.get(l.id) })).filter(l => l.p && l.q > 0);
  const mete = (id, n) => { const c = lee(), p = D.get(id), x = c.find(l => l.id === id); if (!p || !p.compra) return; if (x) x.q = Math.min(tope(p), x.q + n); else c.push({ id, q: Math.min(tope(p), n) }); guarda(c); };
  const cambia = (id, n) => { const p = D.get(id); guarda(lee().map(l => l.id === id ? { id, q: Math.min(tope(p), n) } : l).filter(l => l.q > 0)); };
  const suma = c => c.reduce((t, l) => t + dos(l.p.e * l.q), 0);
  const total = c => { const s = suma(c); return s + (s >= GRATIS && modo === 'gratis' ? 0 : ENVIO); };

  let vacia = null;
  const mini = c => !c.length ? vacia : '<ul class="woocommerce-mini-cart cart_list product_list_widget">' + c.map(({ id, q, p }) =>
    '<li class="woocommerce-mini-cart-item mini_cart_item"><a role="button" href="#" class="remove remove_from_cart_button" aria-label="Eliminar ' + esc(p.n) + ' del carrito" data-quita="' + id + '">&times;</a> <a href="' + p.u + '">' + p.mini + esc(p.n) + '</a><span class="quantity">' + q + ' &times; ' + euros(p.e) + '</span></li>').join('') +
    '</ul><p class="woocommerce-mini-cart__total total"><strong>Subtotal:</strong> ' + euros(suma(c)) + '</p><p class="woocommerce-mini-cart__buttons buttons"><a href="' + B + 'carrito/" class="button wc-forward">Ver carrito</a><a href="' + B + 'finalizar-compra/" class="button checkout wc-forward">Finalizar compra</a></p>';

  const envios = c => {
    const pago = '<label for="envio-pago">Envio: ' + euros(ENVIO) + '</label>';
    if (suma(c) < GRATIS) return '<ul id="shipping_method" class="woocommerce-shipping-methods"><li>' + pago.replace(' for="envio-pago"', '') + '</li></ul>';
    return '<ul id="shipping_method" class="woocommerce-shipping-methods"><li><input type="radio" name="envio" id="envio-gratis" value="gratis" class="shipping_method"' + (modo === 'gratis' ? ' checked' : '') + '><label for="envio-gratis">Envío gratis</label></li><li><input type="radio" name="envio" id="envio-pago" value="pago" class="shipping_method"' + (modo === 'pago' ? ' checked' : '') + '>' + pago + '</li></ul>';
  };
  const pagina = (c, aviso) => '<div class="woocommerce-notices-wrapper">' + (aviso ? '<div class="woocommerce-message" role="alert">' + aviso + '</div>' : '') + '</div><form class="woocommerce-cart-form"><table class="shop_table shop_table_responsive cart woocommerce-cart-form__contents" cellspacing="0"><thead><tr><th scope="col" class="product-remove"><span class="screen-reader-text">Eliminar artículo</span></th><th scope="col" class="product-thumbnail"><span class="screen-reader-text">Imagen en miniatura</span></th><th scope="col" class="product-name">Producto</th><th scope="col" class="product-price">Precio</th><th scope="col" class="product-quantity">Cantidad</th><th scope="col" class="product-subtotal">Subtotal</th></tr></thead><tbody>' +
    c.map(({ id, q, p }) => '<tr class="woocommerce-cart-form__cart-item cart_item"><td class="product-remove"><a role="button" href="#" class="remove" aria-label="Eliminar ' + esc(p.n) + ' del carrito" data-quita="' + id + '">&times;</a></td><td class="product-thumbnail"><a href="' + p.u + '">' + p.mini + '</a></td><td role="rowheader" class="product-name" data-title="Producto"><a href="' + p.u + '">' + esc(p.n) + '</a></td><td class="product-price" data-title="Precio">' + euros(p.e) + '</td><td class="product-quantity" data-title="Cantidad"><div class="quantity"><label class="screen-reader-text" for="cant-' + id + '">' + esc(p.n) + ' cantidad</label><input type="number" id="cant-' + id + '" class="input-text qty text" data-cant="' + id + '" value="' + q + '" min="0"' + (tope(p) < 9999 ? ' max="' + tope(p) + '"' : '') + ' step="1" inputmode="numeric" autocomplete="off"></div></td><td class="product-subtotal" data-title="Subtotal">' + euros(dos(p.e * q)) + '</td></tr>').join('') +
    '<tr><td colspan="6" class="actions"><button type="submit" class="button" name="update_cart" disabled>Actualizar carrito</button></td></tr></tbody></table></form><div class="cart-collaterals"><div class="cart_totals"><h2>Totales del carrito</h2><table cellspacing="0" class="shop_table shop_table_responsive"><tr class="cart-subtotal"><th>Subtotal</th><td data-title="Subtotal">' + euros(suma(c)) + '</td></tr><tr class="woocommerce-shipping-totals shipping"><th>Envío</th><td data-title="Envío">' + envios(c) + '</td></tr><tr class="order-total"><th>Total</th><td data-title="Total"><strong>' + euros(total(c)) + '</strong></td></tr></table><div class="wc-proceed-to-checkout"><a href="' + B + 'finalizar-compra/" class="checkout-button button alt wc-forward">Finalizar compra</a></div></div></div>';
  const resumen = c => '<thead><tr><th class="product-name">Producto</th><th class="product-total">Subtotal</th></tr></thead><tbody>' + c.map(({ q, p }) => '<tr class="cart_item"><td class="product-name">' + esc(p.n) + '&nbsp; <strong class="product-quantity">&times;&nbsp;' + q + '</strong></td><td class="product-total">' + euros(dos(p.e * q)) + '</td></tr>').join('') +
    '</tbody><tfoot><tr class="cart-subtotal"><th>Subtotal</th><td>' + euros(suma(c)) + '</td></tr><tr class="woocommerce-shipping-totals shipping"><th>Envío</th><td data-title="Envío">' + envios(c) + '</td></tr><tr class="order-total"><th>Total</th><td><strong>' + euros(total(c)) + '</strong></td></tr></tfoot>';

  let huecoVacio = null;
  const pinta = aviso => {
    const l = lee(), n = l.reduce((t, x) => t + x.q, 0);
    $$('[data-cesta-num]').forEach(x => { x.textContent = n; x.hidden = !n; });
    raiz.classList.toggle('vista-llena', n > 0);
    if (!D) return;
    const c = cesta(), f = GRATIS - suma(c);
    $$('[data-cesta-envio]').forEach(x => { x.hidden = !c.length; x.textContent = f > 0 ? 'Te faltan ' + cifra(f) + '\u00a0€ para el envío gratis.' : 'Tienes el envío gratis.'; });
    $$('#cesta .widget_shopping_cart_content').forEach(x => { x.innerHTML = mini(c); });
    const h = $('[data-vista="carrito"]');
    if (h) h.innerHTML = c.length ? pagina(c, aviso) : (aviso ? '<div class="woocommerce-notices-wrapper"><div class="woocommerce-message" role="alert">' + aviso + '</div></div>' : '') + huecoVacio;
    const o = $('[data-vista="pago"] .woocommerce-checkout-review-order-table');
    if (o) { if (!c.length) return location.replace(B + 'carrito/'); o.innerHTML = resumen(c); }
  };

  /* ---- lo que tienda.js y la tienda piden al servidor, contestado aquí ---- */
  window.fetch = async (u, o) => {
    if (typeof u !== 'string' || !u.startsWith('vista:')) return fetchReal(u, o);
    await datos();
    let r;
    if (u.startsWith('vista:buscar')) {
      const ids = busca((new URLSearchParams(u.split('?')[1]).get('q') || '').slice(0, 60));
      r = { total: ids.length, l: ids.slice(0, 7).map(i => { const p = D.get(i); return { n: p.n, u: p.u, i: p.i, p: p.p }; }) };
    } else { mete(+o.body.get('product_id'), Math.max(1, +o.body.get('quantity') || 1)); pinta(); r = { fragments: {}, cart_hash: 'vista' }; }
    return new Response(JSON.stringify(r), { headers: { 'content-type': 'application/json' } });
  };
  document.addEventListener('click', async e => {
    const a = e.target.closest('.ajax_add_to_cart');
    if (a) {
      if (e.ctrlKey || e.metaKey) return;
      e.preventDefault(); e.stopPropagation();
      a.classList.add('loading');
      try { await datos(); mete(+a.dataset.product_id, 1); pinta(); a.classList.add('added'); if (window.jQuery) jQuery(document.body).trigger('added_to_cart', [{}, 'vista', jQuery(a)]); } catch (x) { location.href = a.href; } finally { a.classList.remove('loading'); }
      return;
    }
    const q = e.target.closest('[data-quita]');
    if (q) {
      e.preventDefault(); e.stopPropagation();
      const id = +q.dataset.quita, n = D.get(id).n, enPagina = !!q.closest('[data-vista="carrito"]');
      cambia(id, 0);
      pinta(enPagina ? '«' + esc(n) + '» eliminado.' : '');
      if (!enPagina) ($('#cesta [data-quita]') || $('#cesta [data-cierra]')).focus({ preventScroll: true });
    }
  }, true);
  document.addEventListener('input', e => { if (e.target.matches('[data-cant]')) $('[name=update_cart]').disabled = false; });
  document.addEventListener('change', e => {
    if (e.target.matches('input[name=envio]')) { modo = e.target.value; const id = e.target.id; pinta(); const x = document.getElementById(id); if (x) x.focus({ preventScroll: true }); }
    if (e.target.matches('.woocommerce-ordering select')) ordena(e.target.value);
    if (e.target.id === 'ship-to-different-address-checkbox') $('.shipping_address').hidden = !e.target.checked;
  });
  document.addEventListener('submit', e => {
    const f = e.target;
    if (f.matches('.woocommerce-cart-form')) { e.preventDefault(); $$('[data-cant]', f).forEach(x => cambia(+x.dataset.cant, Math.max(0, Math.floor(+x.value) || 0))); pinta('Carrito actualizado.'); scrollTo({ top: 0 }); return; }
    if (f.matches('.woocommerce-ordering')) { e.preventDefault(); return; }
    if (f.matches('form.checkout')) { e.preventDefault(); const n = $('[data-vista="pago"] .woocommerce-notices-wrapper'); n.innerHTML = '<div class="woocommerce-info" role="alert" tabindex="-1">Esto es la vista previa: el pedido no se ha enviado y no se ha cobrado nada. En la web de verdad, aquí termina la compra y el pedido te llega por correo.</div>'; n.scrollIntoView({ block: 'center' }); n.firstChild.focus({ preventScroll: true }); return; }
    if (f.matches('.form')) {
      e.preventDefault();
      $$('.form__ok, .form__mal', f).forEach(x => x.remove());
      f.insertAdjacentHTML('afterbegin', '<p class="form__ok" role="status">Vista previa: el mensaje no se ha enviado. En la web de verdad te llegará al correo.</p>');
      f.scrollIntoView({ block: 'start' });
      return;
    }
    if ((f.getAttribute('method') || '').toLowerCase() === 'post' && !f.matches('form.cart')) e.preventDefault(); // nada se envía desde la vista previa
  });

  /* ---- listados con orden, filtros o búsqueda ---- */
  const q = new URLSearchParams(location.search);
  const pide = location.pathname.endsWith('/buscar/') || [...q.keys()].some(k => k === 'orderby' || k === 's' || k.startsWith('filter_'));
  if (pide) raiz.classList.add('vista-espera');
  let base = '';
  const dir = (cambios, pag) => { const p = new URLSearchParams(q); p.delete('pag'); for (const [k, v] of Object.entries(cambios)) v ? p.set(k, v) : p.delete(k); if (pag > 1 && base === 'buscar/') p.set('pag', pag); const t = p.toString().replace(/%2C/g, ','); return B + base + (pag > 1 && base !== 'buscar/' ? 'page/' + pag + '/' : '') + (t ? '?' + t : ''); };
  const ordena = v => { location.href = dir({ orderby: v }); };
  const grupo = p => p.st !== 'instock' ? 2 : !p.may ? 1 : 0;
  const ORDEN = {
    popularity: (a, b) => b.v - a.v || b.id - a.id,
    date: (a, b) => b.f - a.f || b.id - a.id,
    price: (a, b) => (a.min || 0) - (b.min || 0) || a.id - b.id,
    'price-desc': (a, b) => (b.may || 0) - (a.may || 0) || b.id - a.id
  };
  const tramo = (n, pag, tot) => tot === 1 ? 'Mostrando el único resultado' : tot <= POR ? 'Mostrando los ' + tot + ' resultados' : 'Mostrando ' + ((pag - 1) * POR + 1) + '–' + Math.min(tot, pag * POR) + ' de ' + tot + ' resultados';
  const paginas = (pag, n) => {
    if (n < 2) return '';
    const p = i => i === pag ? '<li><span aria-label="Página ' + i + '" aria-current="page" class="page-numbers current">' + i + '</span></li>' : '<li><a aria-label="Página ' + i + '" class="page-numbers" href="' + esc(dir({}, i)) + '">' + i + '</a></li>';
    let h = pag > 1 ? '<li><a class="prev page-numbers" href="' + esc(dir({}, pag - 1)) + '">Anterior</a></li>' : '', hueco = false;
    for (let i = 1; i <= n; i++) { if (i === 1 || i === n || Math.abs(i - pag) <= 1) { h += p(i); hueco = false; } else if (!hueco) { h += '<li><span class="page-numbers dots">&hellip;</span></li>'; hueco = true; } }
    return h + (pag < n ? '<li><a class="next page-numbers" href="' + esc(dir({}, pag + 1)) + '">Siguiente</a></li>' : '');
  };
  async function lista() {
    const c = $('[data-vista-lista]');
    if (!c || !pide) return raiz.classList.remove('vista-espera');
    try {
      const clave = c.dataset.vistaLista, porBusca = clave === 'buscar', texto = (q.get('s') || '').trim();
      base = clave + '/';
      if (porBusca && !texto) return location.replace(B + 'tienda/');
      const [, listas, tarjetas] = await Promise.all([datos(), trae('listas'), trae('tarjetas')]);
      let l = (porBusca ? busca(texto) : listas[clave] || []).map(i => D.get(i)).filter(Boolean);
      const o = ORDEN[q.get('orderby')], ord = l.map((p, i) => [p, i]);
      l = ord.sort((a, b) => grupo(a[0]) - grupo(b[0]) || (o ? o(a[0], b[0]) : a[1] - b[1])).map(x => x[0]);
      /* filtros: dentro de uno vale cualquiera de los marcados; entre uno y otro, todos */
      const F = {};
      for (const [k, v] of q) if (k.startsWith('filter_') && v) F[k.slice(7)] = v.split(',');
      const casa = (p, menos) => Object.entries(F).every(([a, v]) => a === menos || (p.at[a] || []).some(x => v.includes(x)));
      $$('.lateral__filtro').forEach(w => {
        let alguno = false;
        $$('li', w).forEach(li => {
          const a = $('a', li), [k, t] = [...new URL(a.href).searchParams].find(x => x[0].startsWith('filter_')), at = k.slice(7), ya = F[at] || [], puesto = ya.includes(t);
          const n = l.filter(p => casa(p, at) && (p.at[at] || []).includes(t)).length, sel = (puesto ? ya.filter(x => x !== t) : [...ya, t]).sort();
          li.dataset.t = t;
          li.hidden = !n && !puesto;
          alguno ||= !li.hidden;
          li.classList.toggle('chosen', puesto);
          li.classList.toggle('woocommerce-widget-layered-nav-list__item--chosen', puesto);
          $('.count', li).textContent = '(' + n + ')';
          a.dataset.ir = dir({ [k]: sel.join(','), ['query_type_' + at]: sel.length ? 'or' : '' });
        });
        w.hidden = !alguno;
      });
      $$('.lateral__filtro a').forEach(a => { a.href = a.dataset.ir; });
      if (Object.keys(F).length) $$('.filtros[data-lateral]').forEach(d => { d.open = true; });
      l = l.filter(p => casa(p));
      if (porBusca) {
        $$('.tienda__cabeza h1').forEach(h => { h.textContent = 'Resultados de «' + texto + '»'; });
        document.title = 'Resultados de «' + texto + '» - Compresores Alfaro';
        $$('.busca input[type=search]').forEach(i => { i.value = texto; });
        const m = $('.migas'); if (m && m.lastChild) m.lastChild.textContent = 'Resultados de «' + texto + '»';
        $$('a[href*="wa.me"]', c.parentElement).forEach(a => { a.href = a.href.replace(/(busco(?:%3A|:)(?:%20|\s))[^&]*/i, '$1' + encodeURIComponent(texto)); });
        if (l.length === 1 && !q.get('orderby') && !q.get('pag')) return location.replace(l[0].u); // una sola: directo a la ficha, como la tienda
        if (!l.length) { c.replaceChildren($('#vista-nada').content.cloneNode(true)); $$('a[href*="wa.me"]', c).forEach(a => { a.href = a.href.replace(/zzqqxx/g, encodeURIComponent(texto)); }); return; }
      }
      const n = Math.ceil(l.length / POR), pag = Math.min(n, Math.max(1, porBusca ? +q.get('pag') || 1 : +c.dataset.vistaPag || 1)), v = l.slice((pag - 1) * POR, pag * POR), ul = $('ul.products', c);
      ul.className = 'products ' + (v.filter(p => !p.foto).length / v.length > .6 ? 'lista' : 'rejilla');
      ul.innerHTML = v.map(p => tarjetas[p.id]).join('');
      $('.woocommerce-result-count', c).textContent = tramo(v.length, pag, l.length);
      const s = $('.woocommerce-ordering select', c);
      if (s && q.get('orderby')) s.value = q.get('orderby');
      let nav = $('.woocommerce-pagination', c);
      const h = paginas(pag, n);
      if (!h) { if (nav) nav.remove(); } else {
        if (!nav) { ul.insertAdjacentHTML('afterend', '<nav class="woocommerce-pagination" aria-label="Paginación de producto"><ul class="page-numbers"></ul></nav>'); nav = $('.woocommerce-pagination', c); }
        $('ul', nav).innerHTML = h;
      }
    } finally { raiz.classList.remove('vista-espera'); }
  }

  document.addEventListener('DOMContentLoaded', () => {
    const w = $('#cesta .widget_shopping_cart_content');
    vacia = w ? w.innerHTML : '';
    const h = $('[data-vista="carrito"]');
    if (h) huecoVacio = h.innerHTML;
    const d = $('.shipping_address'), m = $('#ship-to-different-address-checkbox');
    if (d && m) d.hidden = !m.checked;
    pinta();
    if (lee().length) datos().then(() => pinta()).catch(() => {});
    else if ($('[data-vista="pago"]')) location.replace(B + 'carrito/');
    lista();
  });
  addEventListener('pageshow', e => { if (e.persisted) pinta(); }); // al volver atrás, el contador al día
})();
