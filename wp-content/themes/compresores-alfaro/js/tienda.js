/* Compresores Alfaro: menú, buscador con sugerencias y carrito lateral. Sin librerías; con jQuery solo se escucha a WooCommerce. */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const velo = $('.velo'), menu = $('#menu'), cesta = $('#cesta'), raiz = document.documentElement;
  let volver = null;

  /* ---- paneles ---- */
  const abierto = () => $('.menu.abierto, .cesta.abierto');
  const abre = (p, desde) => {
    if (!p) return;
    volver = desde || document.activeElement;
    p.hidden = false;
    velo.hidden = false;
    void p.offsetWidth;
    p.classList.add('abierto');
    velo.classList.add('abierto');
    raiz.classList.add('quieto');
    raiz.classList.toggle('con-menu', p === menu);
    if (desde && desde.hasAttribute('aria-expanded')) desde.setAttribute('aria-expanded', 'true');
    ($('[data-cierra]', p) || p).focus({ preventScroll: true });
  };
  const cierra = () => {
    const p = abierto();
    if (!p) return;
    p.classList.remove('abierto');
    velo.classList.remove('abierto');
    raiz.classList.remove('quieto');
    $$('[data-abre][aria-expanded="true"]').forEach(b => b.setAttribute('aria-expanded', 'false'));
    setTimeout(() => {
      if (!abierto()) { velo.hidden = true; raiz.classList.remove('con-menu'); }
      if (p === cesta && !p.classList.contains('abierto')) p.hidden = true;
    }, 220);
    if (volver && volver.focus) volver.focus({ preventScroll: true });
  };
  document.addEventListener('click', e => {
    const a = e.target.closest('[data-abre]');
    if (a) {
      const p = a.dataset.abre === 'cesta' ? cesta : menu;
      if (p && !e.ctrlKey && !e.metaKey) { e.preventDefault(); abre(p, a); }
      return;
    }
    if (e.target.closest('[data-cierra]') || (abierto() && !e.target.closest('.menu, .cesta'))) cierra();
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') cierra();
    if (e.key !== 'Tab') return;
    const p = abierto();
    if (!p) return;
    const f = $$('a[href], button, input, select, textarea', p).filter(x => x.offsetParent !== null && !x.disabled);
    if (!f.length) return;
    if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
    else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
  });

  /* en el móvil, las familias con hijas tienen un botón para desplegarlas */
  $$('.menu .menu-item-has-children > a').forEach(a => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'menu__mas';
    b.setAttribute('aria-expanded', 'false');
    b.setAttribute('aria-label', 'Ver más de ' + a.textContent);
    b.innerHTML = '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>';
    a.after(b);
    b.addEventListener('click', () => b.setAttribute('aria-expanded', b.parentElement.classList.toggle('desplegado')));
  });
  /* las familias y los filtros van cerrados en el móvil, salvo que ya haya un filtro puesto */
  if (matchMedia('(max-width: 899px)').matches) $$('[data-lateral]').forEach(d => { d.open = !!$('.chosen', d); });

  /* ---- buscador ---- */
  const f = $('[data-busca]');
  if (f) {
    const q = $('input[type=search]', f), s = $('.sug', f), mem = new Map();
    let espera, i = -1, turno = 0;
    const esc = x => String(x).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    const cerrar = () => { s.hidden = true; q.setAttribute('aria-expanded', 'false'); q.removeAttribute('aria-activedescendant'); i = -1; };
    const fila = (p, n) => '<a role="option" id="sug-' + n + '" href="' + esc(p.u) + '"' + (p.i ? '><span class="sug__foto"><img src="' + esc(p.i) + '" alt="" loading="lazy"></span>' : ' class="sin-foto">') + '<span class="sug__n">' + esc(p.n) + '</span><b>' + esc(p.p) + '</b></a>';
    const pinta = (v, d) => {
      if (!d.l.length) s.innerHTML = '<p class="sug__nada">No sale nada con «' + esc(v) + '». <a href="https://wa.me/' + ALFARO.wa + '?text=' + encodeURIComponent('Hola, busco: ' + v) + '">Pregúntanos por WhatsApp</a></p>';
      else s.innerHTML = d.l.map(fila).join('') + (d.total > d.l.length ? '<button type="submit" class="sug__todo">Ver los ' + d.total + ' resultados</button>' : '');
      s.hidden = false;
      q.setAttribute('aria-expanded', 'true');
      i = -1;
    };
    const busca = async () => {
      const v = q.value.trim(), yo = ++turno;
      if (v.replace(/[^\p{L}\d]/gu, '').length < 2) return cerrar();
      try {
        if (!mem.has(v)) {
          const r = await fetch(ALFARO.buscar + (ALFARO.buscar.includes('?') ? '&' : '?') + 'q=' + encodeURIComponent(v));
          if (!r.ok) throw new Error(r.status);
          mem.set(v, await r.json());
        }
        if (yo === turno && document.activeElement === q) pinta(v, mem.get(v));
      } catch (e) { cerrar(); }
    };
    q.addEventListener('input', () => { clearTimeout(espera); espera = setTimeout(busca, 160); });
    q.addEventListener('focus', () => { if (q.value.trim().length > 1) busca(); });
    q.addEventListener('keydown', e => {
      const o = $$('[role=option]', s);
      if (e.key === 'Escape') return cerrar();
      if (s.hidden || !o.length) return;
      if (e.key === 'Enter' && i >= 0) { e.preventDefault(); location.href = o[i].href; return; }
      if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
      e.preventDefault();
      i = e.key === 'ArrowDown' ? (i + 1) % o.length : (i <= 0 ? o.length : i) - 1;
      o.forEach((x, n) => x.classList.toggle('aqui', n === i));
      q.setAttribute('aria-activedescendant', o[i].id);
    });
    document.addEventListener('click', e => { if (!f.contains(e.target)) cerrar(); });
    f.addEventListener('focusout', e => { if (e.relatedTarget && !f.contains(e.relatedTarget)) cerrar(); });
  }

  /* ---- carrito: se abre al añadir, y en la ficha se añade sin recargar ---- */
  const jq = window.jQuery;
  if (jq && cesta) jq(document.body).on('added_to_cart', () => { if (!cesta.classList.contains('abierto')) abre(cesta); });
  const fc = $('.ficha form.cart');
  if (jq && cesta && fc && !fc.classList.contains('variations_form') && !fc.classList.contains('grouped_form')) fc.addEventListener('submit', async e => {
    const b = e.submitter, id = b && b.name === 'add-to-cart' ? b.value : '';
    if (!id || !ALFARO.ajax) return;
    e.preventDefault();
    b.disabled = true;
    b.classList.add('cargando');
    const d = new FormData(fc);
    d.append('product_id', id);
    try {
      const r = await (await fetch(ALFARO.ajax.replace('%%endpoint%%', 'add_to_cart'), { method: 'POST', body: d, credentials: 'same-origin' })).json();
      if (r.error || !r.fragments) { location.href = r.product_url || location.href; return; }
      jq(document.body).trigger('added_to_cart', [r.fragments, r.cart_hash, jq(b)]);
    } catch (x) {
      const h = document.createElement('input');
      h.type = 'hidden'; h.name = 'add-to-cart'; h.value = id;
      fc.append(h);
      fc.submit();
    } finally { b.disabled = false; b.classList.remove('cargando'); }
  });
})();
