/* =====================================================================
   IMPULSO WEB · JS común a todas las páginas
   Se carga con type="module" (diferido): se ejecuta después de GSAP y Lenis,
   que también van con defer y antes en el HTML. Los iconos van como SVG
   inline en el HTML (antes se cargaba Lucide entero, unos 400 KB, para ~25 iconos).
   Cada bloque comprueba si sus elementos existen, así sirve igual para la
   home y para las landings locales.
   ===================================================================== */

/* ===== Configuración ===== */
const WHATSAPP_NUMERO = '34674287987';
const MENSAJES = {
  whatsapp: 'Hola Marc, quiero ver la demo de 2 minutos de Impulso Gestión.',
  demo: 'Hola Marc, quiero pedir una demo de Impulso Web / Impulso Gestión.',
  web: 'Hola Marc, me interesa Impulso Web (295€ alta + 30€/mes).',
  gestion: 'Hola Marc, me interesa Impulso Gestión llave en mano (495€ alta + 40€/mes).',
  pack: 'Hola Marc, me interesa el Pack Completo Web + Gestión (695€ alta + 60€/mes).',
  maresme: 'Hola Marc, tengo un negocio en Mataró / el Maresme y me interesa una web a medida.',
  software: 'Hola Marc, me interesa un software de gestión a medida para mi empresa.'
};
const CAPTIONS = [
  'Mira cuánto entra y cuánto sale cada día, por efectivo, tarjeta o transferencia, y cuánto hay de verdad en caja.',
  'Ten a mano tus clientes y proveedores: teléfono, correo y notas en una agenda sencilla, sin hojas de cálculo.',
  'Controla tu almacén en tiempo real y recibe un aviso cuando un artículo se queda corto.'
];

/* ===== Utilidades ===== */
function $(selector, contexto) {
  const raiz = contexto ? contexto : document;
  return raiz.querySelector(selector);
}
function $$(selector, contexto) {
  const raiz = contexto ? contexto : document;
  return Array.prototype.slice.call(raiz.querySelectorAll(selector));
}
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
const hasGSAP = typeof window.gsap !== 'undefined';

function safe(nombre, fn) {
  try {
    fn();
  } catch (e) {
    console.warn('[Impulso Web] ' + nombre + ':', e);
  }
}

/* ===== Enlaces de WhatsApp con mensaje según el botón ===== */
safe('whatsapp', function () {
  const enlaces = $$('[data-wa]');
  for (let i = 0; i < enlaces.length; i++) {
    const a = enlaces[i];
    let texto = MENSAJES[a.dataset.wa];
    if (!texto) {
      texto = MENSAJES.whatsapp;
    }
    a.href = 'https://wa.me/' + WHATSAPP_NUMERO + '?text=' + encodeURIComponent(texto);
    a.target = '_blank';
    a.rel = 'noopener';
  }
});

/* ===== Scroll suave (Lenis) + GSAP ===== */
let lenis = null;
safe('lenis', function () {
  if (reduceMotion || typeof window.Lenis === 'undefined') {
    return;
  }
  lenis = new window.Lenis({ lerp: 0.1, smoothWheel: true });
  window.lenis = lenis;
  // Un solo bucle de animación: si hay GSAP, Lenis va en su ticker; si no, en requestAnimationFrame
  if (hasGSAP) {
    window.gsap.ticker.add(function (t) { lenis.raf(t * 1000); });
    window.gsap.ticker.lagSmoothing(0);
  } else {
    const raf = function (t) {
      lenis.raf(t);
      requestAnimationFrame(raf);
    };
    requestAnimationFrame(raf);
  }
});

/* ===== Anclas internas (#seccion) con scroll suave ===== */
safe('anclas', function () {
  const enlaces = $$('a[href^="#"]');
  for (let i = 0; i < enlaces.length; i++) {
    const a = enlaces[i];
    if (a.id === 'open-legal') {
      continue; // lo gestiona el modal legal
    }
    a.addEventListener('click', function (e) {
      const id = a.getAttribute('href');
      if (id.length < 2) {
        return;
      }
      const destino = $(id);
      if (!destino) {
        return;
      }
      e.preventDefault();
      if (lenis) {
        lenis.scrollTo(destino, { offset: -96, duration: 1.2 });
      } else {
        destino.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
      }
      history.pushState(null, '', id);
    });
  }
});

/* ===== Aparición al hacer scroll (IntersectionObserver) ===== */
safe('aparicion', function () {
  const els = $$('[data-reveal]');
  if (!('IntersectionObserver' in window)) {
    document.documentElement.classList.add('no-anim');
    return;
  }
  const limpiar = function (el) {
    el.removeAttribute('data-reveal');
  };
  const mostrar = function (el) {
    el.classList.add('is-in');
    el.addEventListener('transitionend', function (e) {
      if (e.target === el && e.propertyName === 'opacity') {
        limpiar(el);
      }
    });
    setTimeout(function () { limpiar(el); }, 2200); // por si no llega transitionend
  };
  const io = new IntersectionObserver(function (entradas) {
    let orden = 0;
    for (let i = 0; i < entradas.length; i++) {
      const entrada = entradas[i];
      if (!entrada.isIntersecting) {
        continue;
      }
      entrada.target.style.setProperty('--d', Math.min(orden * 0.09, 0.45) + 's');
      orden++;
      io.unobserve(entrada.target);
      mostrar(entrada.target);
    }
  }, { threshold: 0.08, rootMargin: '0px 0px -6% 0px' });
  for (let i = 0; i < els.length; i++) {
    io.observe(els[i]);
  }
  // Red de seguridad: si en 3 s no ha aparecido nada, se muestra todo sin animar
  setTimeout(function () {
    if (!document.querySelector('.is-in')) {
      document.documentElement.classList.add('no-anim');
    }
  }, 3000);
});

/* ===== Escaparate: pestañas (solo en la home) ===== */
safe('pestañas', function () {
  const list = $('#tabs');
  if (!list) {
    return;
  }
  const tabs = $$('.tab', list);
  const shots = $$('.shot-wrap');
  const ind = $('.tab-ind', list);
  const panel = $('#panel');
  const cap = $('#caption');
  let cur = 0;

  const colocar = function (animar) {
    const t = tabs[cur];
    if (!animar) {
      ind.style.transition = 'none';
    }
    ind.style.width = t.offsetWidth + 'px';
    ind.style.transform = 'translateX(' + t.offsetLeft + 'px)';
    if (!animar) {
      void ind.offsetWidth;
      ind.style.transition = '';
    }
  };

  const elegir = function (i, foco) {
    cur = i;
    for (let k = 0; k < tabs.length; k++) {
      tabs[k].setAttribute('aria-selected', String(k === i));
      if (k === i) {
        tabs[k].tabIndex = 0;
      } else {
        tabs[k].tabIndex = -1;
      }
    }
    for (let k = 0; k < shots.length; k++) {
      shots[k].classList.toggle('is-active', k === i);
    }
    panel.setAttribute('aria-labelledby', tabs[i].id);
    cap.textContent = CAPTIONS[i];
    colocar(true);
    if (list.scrollWidth > list.clientWidth) {
      list.scrollTo({
        left: tabs[i].offsetLeft - (list.clientWidth - tabs[i].offsetWidth) / 2,
        behavior: reduceMotion ? 'auto' : 'smooth'
      });
    }
    if (foco) {
      tabs[i].focus();
    }
  };

  for (let i = 0; i < tabs.length; i++) {
    tabs[i].addEventListener('click', function () { elegir(i, false); });
  }

  list.addEventListener('keydown', function (e) {
    const n = tabs.length;
    let to = null;
    if (e.key === 'ArrowRight') {
      to = (cur + 1) % n;
    } else if (e.key === 'ArrowLeft') {
      to = (cur - 1 + n) % n;
    } else if (e.key === 'Home') {
      to = 0;
    } else if (e.key === 'End') {
      to = n - 1;
    }
    if (to !== null) {
      e.preventDefault();
      elegir(to, true);
    }
  });

  if ('ResizeObserver' in window) {
    new ResizeObserver(function () { colocar(false); }).observe(list);
  }
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(function () { colocar(false); });
  }
  elegir(0, false);
  colocar(false);
});

/* ===== Escaparate: inclinación 3D + flotado de tarjetas (solo en la home) ===== */
safe('3d', function () {
  if (!hasGSAP || reduceMotion) {
    return;
  }
  const host = $('.showcase');
  const tilt = $('#tilt');
  const win = $('#win');
  if (!host || !tilt || !win) {
    return;
  }
  const gsap = window.gsap;
  gsap.to('.float-a', { y: -10, duration: 3.4, ease: 'sine.inOut', yoyo: true, repeat: -1 });
  gsap.to('.float-b', { y: 10, duration: 3.9, ease: 'sine.inOut', yoyo: true, repeat: -1, delay: 0.6 });
  if (!finePointer) {
    return;
  }
  gsap.set(tilt, { transformPerspective: 1200, transformOrigin: '50% 50%' });
  const rx = gsap.quickTo(tilt, 'rotationX', { duration: 0.7, ease: 'power3.out' });
  const ry = gsap.quickTo(tilt, 'rotationY', { duration: 0.7, ease: 'power3.out' });
  host.addEventListener('pointermove', function (e) {
    const r = host.getBoundingClientRect();
    const nx = (e.clientX - r.left) / r.width - 0.5;
    const ny = (e.clientY - r.top) / r.height - 0.5;
    ry(nx * 7);
    rx(-ny * 5);
    win.style.setProperty('--mx', ((nx + 0.5) * 100) + '%');
    win.style.setProperty('--my', ((ny + 0.5) * 100) + '%');
  });
  host.addEventListener('pointerleave', function () {
    ry(0);
    rx(0);
  });
});

/* ===== Pie de página: año, volver arriba y aviso legal ===== */
safe('pie', function () {
  const anio = $('#anio');
  if (anio) {
    anio.textContent = String(new Date().getFullYear());
  }

  const subir = $('#sf-top');
  if (subir) {
    subir.addEventListener('click', function () {
      if (window.lenis) {
        window.lenis.scrollTo(0, { duration: 1.2 });
      } else {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    });
  }

  const modal = $('#legal-modal');
  const abrir = $('#open-legal');
  const cerrar = $('#close-legal');
  if (!modal || !abrir || !cerrar) {
    return;
  }
  abrir.addEventListener('click', function (e) {
    e.preventDefault();
    modal.showModal();
  });
  cerrar.addEventListener('click', function () {
    modal.close();
  });
  modal.addEventListener('click', function (e) {
    if (e.target === modal) {
      modal.close();
    }
  });
});
