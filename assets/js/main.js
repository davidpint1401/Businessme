// David Pinto · La Nave Marketing
// Menú móvil, geodetección, pestañas interactivas, filtros, lightbox y formulario a WhatsApp.
(function () {
  var en = document.documentElement.lang === 'en';

  // Menú móvil
  var toggle = document.querySelector('.nav-toggle');
  var nav = document.getElementById('menu');
  if (toggle && nav) {
    var setOpen = function (open) {
      nav.classList.toggle('is-open', open);
      toggle.setAttribute('aria-expanded', String(open));
      toggle.setAttribute('aria-label', open ? (en ? 'Close menu' : 'Cerrar menú') : (en ? 'Open menu' : 'Abrir menú'));
    };
    toggle.addEventListener('click', function () {
      setOpen(toggle.getAttribute('aria-expanded') !== 'true');
    });
    nav.addEventListener('click', function (e) {
      if (e.target.closest('a')) setOpen(false);
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && nav.classList.contains('is-open')) {
        setOpen(false);
        toggle.focus();
      }
    });
  }

  // Precios según el país del visitante (/api/geo, en Vercel).
  var root = document.documentElement;
  root.classList.add('js');
  var setRegion = function (region) {
    root.setAttribute('data-region', region);
    document.querySelectorAll('[data-set-region]').forEach(function (b) {
      b.setAttribute('aria-pressed', String(b.getAttribute('data-set-region') === region));
    });
  };
  var lockRegion = function (region) {
    setRegion(region);
    document.querySelectorAll('.region-switch').forEach(function (el) { el.remove(); });
    document.querySelectorAll('[data-show]').forEach(function (el) {
      if (el.getAttribute('data-show') !== region) el.remove();
    });
    root.classList.remove('geo-pending');
  };
  var unlockRegion = function () {
    if (!root.classList.contains('geo-pending')) return;
    root.classList.remove('geo-pending');
    document.querySelectorAll('[data-set-region]').forEach(function (b) {
      b.addEventListener('click', function () { setRegion(b.getAttribute('data-set-region')); });
    });
  };

  var HISPANIC = ['ES', 'MX', 'AR', 'CO', 'PE', 'VE', 'CL', 'EC', 'GT', 'CU', 'BO', 'DO', 'HN', 'PY', 'SV', 'NI', 'CR', 'PA', 'UY', 'PR', 'GQ'];
  var stored = function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } };
  document.querySelectorAll('.lang-switch a[hreflang]').forEach(function (a) {
    a.addEventListener('click', function () {
      try { localStorage.setItem('lang', a.getAttribute('hreflang')); } catch (e) {}
    });
  });
  if (/bot|crawl|spider|slurp|lighthouse|headless/i.test(navigator.userAgent)) {
    unlockRegion();
  } else {
    setTimeout(unlockRegion, 3000);
    fetch('/api/geo').then(function (r) { return r.ok ? r.json() : null; }).then(function (g) {
      if (!g || !g.country) { unlockRegion(); return; }
      if (!stored('lang')) {
        var want = HISPANIC.indexOf(g.country) >= 0 ? 'es' : 'en';
        var link = document.querySelector('.lang-switch a[hreflang="' + want + '"]');
        if (link) { location.replace(link.getAttribute('href') + location.hash); return; }
      }
      lockRegion(g.country === 'VE' ? 've' : 'int');
    }).catch(unlockRegion);
  }

  // Año actual en el footer
  document.querySelectorAll('[data-year]').forEach(function (el) {
    el.textContent = new Date().getFullYear();
  });

  // Panel interactivo en Hero (Launchpad) y pestañas de Portafolios / Branding
  var bindTabs = function (tabAttr, panelAttr) {
    var tabs = document.querySelectorAll('[' + tabAttr + ']');
    var panels = document.querySelectorAll('[' + panelAttr + ']');
    if (!tabs.length) return;
    tabs.forEach(function (tab) {
      tab.addEventListener('click', function () {
        var target = tab.getAttribute(tabAttr);
        tabs.forEach(function (t) {
          t.setAttribute('aria-selected', String(t === tab));
        });
        panels.forEach(function (p) {
          p.hidden = p.id !== target;
        });
      });
    });
  };
  bindTabs('data-lp-tab', 'data-lp-panel');
  bindTabs('data-work-tab', 'data-work-panel');

  // Filtro interactivo de Informes de resultados + Ver todos / Ver menos
  var reportCards = Array.prototype.slice.call(document.querySelectorAll('#reports-grid .report'));
  var reportFilters = document.querySelectorAll('[data-report-filter]');
  var reportsMore = document.getElementById('reports-more');
  var reportState = { cat: 'all', expanded: false };

  var renderReports = function () {
    if (!reportCards.length) return;
    var visibleCount = 0;
    reportCards.forEach(function (card) {
      var tags = (card.getAttribute('data-report-tags') || '').split(/\s+/);
      var matches = reportState.cat === 'all' || tags.indexOf(reportState.cat) >= 0;
      var show = matches && (reportState.cat !== 'all' || reportState.expanded || visibleCount < 6);
      card.hidden = !show;
      if (matches) visibleCount += 1;
    });
    if (reportsMore) {
      var canToggle = reportState.cat === 'all' && reportCards.length > 6;
      reportsMore.hidden = !canToggle;
      reportsMore.setAttribute('aria-expanded', String(reportState.expanded));
      reportsMore.textContent = reportState.expanded
        ? (en ? 'Show fewer' : 'Ver menos')
        : (en ? 'View all ' + reportCards.length + ' reports' : 'Ver los ' + reportCards.length + ' informes');
    }
  };
  if (reportCards.length) {
    renderReports();
    reportFilters.forEach(function (btn) {
      btn.addEventListener('click', function () {
        reportState.cat = btn.getAttribute('data-report-filter') || 'all';
        reportFilters.forEach(function (b) {
          b.setAttribute('aria-pressed', String(b === btn));
        });
        renderReports();
      });
    });
    if (reportsMore) {
      reportsMore.addEventListener('click', function () {
        reportState.expanded = !reportState.expanded;
        renderReports();
      });
    }
  }

  // Filtro interactivo de Formación y certificaciones
  var certFilters = document.querySelectorAll('[data-cert-filter]');
  var certCards = document.querySelectorAll('#certs-grid .cert-card');
  if (certFilters.length && certCards.length) {
    certFilters.forEach(function (btn) {
      btn.addEventListener('click', function () {
        var cat = btn.getAttribute('data-cert-filter') || 'all';
        certFilters.forEach(function (b) {
          b.setAttribute('aria-pressed', String(b === btn));
        });
        certCards.forEach(function (card) {
          card.hidden = !(cat === 'all' || card.getAttribute('data-cert-cat') === cat);
        });
      });
    });
  }

  // Botones rápidos de servicios: preseleccionan el servicio en el formulario
  document.querySelectorAll('[data-pick-service]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var select = document.getElementById('f-servicio');
      var contact = document.getElementById('contacto');
      var nameInput = document.getElementById('f-nombre');
      var val = btn.getAttribute('data-pick-service');
      if (select && val) {
        Array.prototype.slice.call(select.options).forEach(function (opt, idx) {
          if (opt.value === val || opt.text === val) select.selectedIndex = idx;
        });
      }
      if (contact) contact.scrollIntoView({ behavior: 'smooth', block: 'start' });
      if (nameInput) setTimeout(function () { nameInput.focus(); }, 350);
    });
  });

  // Lightbox interactivo para informes, manuales y publicaciones de inicio
  var lb = document.getElementById('lightbox');
  var lbImg = document.getElementById('lightbox-img');
  var lbCap = document.getElementById('lightbox-caption');
  var lbClose = document.getElementById('lightbox-close');
  var lbPrev = document.getElementById('lightbox-prev');
  var lbNext = document.getElementById('lightbox-next');
  var lbGroup = [];
  var lbIndex = 0;
  var lbLastFocus = null;

  var showLightboxItem = function (idx) {
    if (!lbGroup.length || !lbImg || !lbCap) return;
    lbIndex = (idx + lbGroup.length) % lbGroup.length;
    var item = lbGroup[lbIndex];
    lbImg.src = item.getAttribute('data-lightbox-src');
    var imgChild = item.querySelector('img');
    lbImg.alt = imgChild ? imgChild.alt : (item.getAttribute('data-lightbox-caption') || '');
    lbCap.textContent = item.getAttribute('data-lightbox-caption') || '';
    var hasNav = lbGroup.length > 1;
    if (lbPrev) lbPrev.hidden = !hasNav;
    if (lbNext) lbNext.hidden = !hasNav;
  };

  var closeLightbox = function () {
    if (!lb) return;
    lb.hidden = true;
    if (lbImg) lbImg.src = '';
    if (lbLastFocus) lbLastFocus.focus();
  };

  if (lb) {
    document.querySelectorAll('[data-lightbox-src]').forEach(function (trigger) {
      trigger.addEventListener('click', function (e) {
        e.preventDefault();
        lbLastFocus = trigger;
        var grp = trigger.getAttribute('data-lightbox-group');
        lbGroup = grp
          ? Array.prototype.slice.call(document.querySelectorAll('[data-lightbox-group="' + grp + '"]'))
          : [trigger];
        var idx = lbGroup.indexOf(trigger);
        showLightboxItem(idx >= 0 ? idx : 0);
        lb.hidden = false;
        if (lbClose) lbClose.focus();
      });
    });
    if (lbClose) lbClose.addEventListener('click', closeLightbox);
    if (lbPrev) lbPrev.addEventListener('click', function () { showLightboxItem(lbIndex - 1); });
    if (lbNext) lbNext.addEventListener('click', function () { showLightboxItem(lbIndex + 1); });
    lb.addEventListener('click', function (e) {
      if (e.target === lb) closeLightbox();
    });
    document.addEventListener('keydown', function (e) {
      if (lb.hidden) return;
      if (e.key === 'Escape') closeLightbox();
      else if (e.key === 'ArrowLeft' && lbGroup.length > 1) showLightboxItem(lbIndex - 1);
      else if (e.key === 'ArrowRight' && lbGroup.length > 1) showLightboxItem(lbIndex + 1);
    });
  }

  // Animación sutil al entrar en pantalla
  var revealEls = document.querySelectorAll('[data-reveal]');
  if (revealEls.length) {
    if ('IntersectionObserver' in window) {
      var obs = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            obs.unobserve(entry.target);
          }
        });
      }, { threshold: 0.08 });
      revealEls.forEach(function (el) { obs.observe(el); });
    } else {
      revealEls.forEach(function (el) { el.classList.add('is-visible'); });
    }
  }

  // Formulario: arma el mensaje y abre WhatsApp Business
  document.querySelectorAll('[data-form]').forEach(function (form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var v = function (n) { var el = form.elements[n]; return el ? el.value.trim() : ''; };
      var lines = en
        ? ['Hi David, I am ' + v('nombre') + '.', v('negocio') && 'Business: ' + v('negocio'), 'I need: ' + v('servicio'), v('mensaje')]
        : ['Hola David, soy ' + v('nombre') + '.', v('negocio') && 'Negocio: ' + v('negocio'), 'Necesito: ' + v('servicio'), v('mensaje')];
      var text = lines.filter(Boolean).join('\n');
      window.open('https://wa.me/' + form.getAttribute('data-wa') + '?text=' + encodeURIComponent(text), '_blank', 'noopener');
    });
  });
})();
