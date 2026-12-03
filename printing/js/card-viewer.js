// Clicking a product card opens that product's photos. The list is read from the
// product page's own thumbnails, so photos added there show up here too.
(function () {
  var cache = {};

  function loadPhotos(href) {
    if (!cache[href]) {
      cache[href] = fetch(href)
        .then(function (r) { if (!r.ok) throw new Error(r.status); return r.text(); })
        .then(function (html) {
          var doc = new DOMParser().parseFromString(html, 'text/html');
          return Array.from(doc.querySelectorAll('.thumb[data-src]')).map(function (t) {
            return { src: t.getAttribute('data-src'), alt: t.getAttribute('data-alt') || '' };
          });
        })
        .catch(function () { delete cache[href]; return []; });
    }
    return cache[href];
  }

  document.querySelectorAll('article.card').forEach(function (card) {
    var link = card.querySelector('.card-content a.btn');
    var img = card.querySelector('.card-img img');
    var heading = card.querySelector('h3');
    if (!link || !img || !heading) return;

    var href = link.getAttribute('href');
    var name = heading.textContent.trim();
    var cover = { src: img.getAttribute('src'), alt: img.getAttribute('alt') || name };

    var opener = card.querySelector('.card-img');
    opener.setAttribute('role', 'button');
    opener.setAttribute('tabindex', '0');
    opener.setAttribute('aria-label', 'View photos of ' + name);
    card.classList.add('card-clickable');

    function open() {
      opener.focus({ preventScroll: true });
      // Show the card's own photo at once, then swap in the full set.
      openCardViewer([cover], 0, name, href);
      loadPhotos(href).then(function (photos) {
        if (!photos.length || !isCardViewerOpen(href)) return;
        var start = photos.findIndex(function (p) { return p.src === currentZoomSrc(); });
        openCardViewer(photos, Math.max(start, 0), name, href);
      });
    }

    card.addEventListener('click', function (e) {
      if (!e.target.closest('a, button')) open();
    });
    opener.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); }
    });
  });
})();
