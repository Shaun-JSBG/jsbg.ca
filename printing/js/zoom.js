(function () {
  const SVG_PREV = '<svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" style="display:block"><path d="M0,12 L10,0 L10,8 L24,8 L24,16 L10,16 L10,24Z"/></svg>';
  const SVG_NEXT = '<svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" style="display:block"><path d="M24,12 L14,0 L14,8 L0,8 L0,16 L14,16 L14,24Z"/></svg>';
  const SVG_CLOSE = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round" aria-hidden="true" style="display:block"><path d="M3 3 L21 21 M21 3 L3 21"/></svg>';

  document.body.insertAdjacentHTML('beforeend', `
    <div class="zoom-overlay" id="zoomOverlay" aria-hidden="true" role="dialog" aria-modal="true" aria-label="Image viewer">
      <div class="zoom-sheet">
        <div class="zoom-topbar">
          <div class="zoom-title" id="zoomTitle">Image</div>
          <span class="zoom-counter" id="zoomCounter" aria-live="polite"></span>
          <button type="button" id="zoomCloseBtn" aria-label="Close image viewer">${SVG_CLOSE}</button>
        </div>
        <div class="zoom-content-wrap">
          <button type="button" id="zoomPrevBtn" class="zoom-nav" aria-label="Previous photo">${SVG_PREV}</button>
          <div class="zoom-body">
            <div class="inner"><img id="zoomImg" alt="" /></div>
          </div>
          <button type="button" id="zoomNextBtn" class="zoom-nav" aria-label="Next photo">${SVG_NEXT}</button>
        </div>
        <div class="zoom-footer" id="zoomFooter" hidden>
          <a class="btn btn-primary" id="zoomDetailsLink" href="#">View Details</a>
        </div>
      </div>
    </div>
  `);

  const overlay   = document.getElementById('zoomOverlay');
  const zoomImg   = document.getElementById('zoomImg');
  const zoomTitle = document.getElementById('zoomTitle');
  const zoomCounter = document.getElementById('zoomCounter');
  const closeBtn  = document.getElementById('zoomCloseBtn');
  const prevBtn   = document.getElementById('zoomPrevBtn');
  const nextBtn   = document.getElementById('zoomNextBtn');

  const footer    = document.getElementById('zoomFooter');
  const detailsLink = document.getElementById('zoomDetailsLink');

  let _navigate = null;
  let _openerEl = null;

  function openOverlay(src, alt, title) {
    const wasOpen = overlay.getAttribute('aria-hidden') === 'false';
    if (!wasOpen) _openerEl = document.activeElement;
    zoomImg.src = src;
    zoomImg.alt = alt || '';
    zoomTitle.textContent = title || 'Image';
    overlay.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    if (!wasOpen) closeBtn.focus();
  }

  function closeZoom() {
    overlay.setAttribute('aria-hidden', 'true');
    zoomImg.src = '';
    document.body.style.overflow = '';
    if (_openerEl && typeof _openerEl.focus === 'function') {
      _openerEl.focus();
      _openerEl = null;
    }
  }

  closeBtn.addEventListener('click', closeZoom);
  overlay.addEventListener('click', function (e) { if (e.target === overlay) closeZoom(); });

  document.addEventListener('keydown', function (e) {
    if (overlay.getAttribute('aria-hidden') !== 'false') return;
    if (e.key === 'Escape') { closeZoom(); return; }
    if (e.key === 'ArrowLeft'  && _navigate) { _navigate(-1); return; }
    if (e.key === 'ArrowRight' && _navigate) { _navigate(1);  return; }
    if (e.key === 'Tab') {
      const focusable = Array.from(overlay.querySelectorAll('button:not([hidden]), .zoom-footer:not([hidden]) a'));
      if (focusable.length === 0) return;
      const first = focusable[0];
      const last  = focusable[focusable.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }
  });

  let _photos = [];
  let _index = 0;
  let _title = null; // fixed title for the whole set; otherwise each photo's own

  function showPhoto(index) {
    _index = ((index % _photos.length) + _photos.length) % _photos.length;
    const d = _photos[_index];
    const many = _photos.length > 1;
    prevBtn.hidden = !many;
    nextBtn.hidden = !many;
    zoomCounter.textContent = many ? (_index + 1) + ' / ' + _photos.length : '';
    openOverlay(d.src, d.alt, _title || d.title);
  }

  function openSet(photos, index, title, detailsHref) {
    _photos = photos;
    _title = title;
    _navigate = function (dir) { showPhoto(_index + dir); };
    footer.hidden = !detailsHref;
    if (detailsHref) detailsLink.setAttribute('href', detailsHref);
    overlay.classList.toggle('zoom-card-view', !!detailsHref);
    showPhoto(index);
  }

  prevBtn.addEventListener('click', function () { if (_navigate) _navigate(-1); });
  nextBtn.addEventListener('click', function () { if (_navigate) _navigate(1); });

  // Swipe left/right on touch screens.
  let _touch = null;
  const body = overlay.querySelector('.zoom-body');
  body.addEventListener('touchstart', function (e) {
    _touch = e.touches.length === 1 ? { x: e.touches[0].clientX, y: e.touches[0].clientY } : null;
  }, { passive: true });
  body.addEventListener('touchend', function (e) {
    if (!_touch || !_navigate || _photos.length < 2) return;
    const dx = e.changedTouches[0].clientX - _touch.x;
    const dy = e.changedTouches[0].clientY - _touch.y;
    _touch = null;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) _navigate(dx < 0 ? 1 : -1);
  }, { passive: true });

  // Gallery pages: pass thumbData array, receive openZoom function back.
  window.initZoom = function (thumbData) {
    return function (index) { openSet(thumbData, index, null, null); };
  };

  // Product cards: one product's photos, with a View Details button underneath.
  window.openCardViewer = function (photos, index, title, detailsHref) {
    openSet(photos, index, title, detailsHref);
  };

  // Single-image zoom (custom page, leftover stock, etc.) — no prev/next.
  window.openZoomImage = function (src, alt, title) {
    openSet([{ src: src, alt: alt, title: title }], 0, null, null);
    _navigate = null;
  };

  // True while the viewer is showing the card set that links to detailsHref.
  window.isCardViewerOpen = function (detailsHref) {
    return overlay.getAttribute('aria-hidden') === 'false' && !footer.hidden &&
      detailsLink.getAttribute('href') === detailsHref;
  };

  window.currentZoomSrc = function () { return zoomImg.getAttribute('src'); };
})();
