/* cain: handlers moved out of inline attributes (scripts/ops/unline_handlers.py) */
(function () {
  function on(id, type, fn) {
    document.querySelectorAll('[data-cain-h="' + id + '"]').forEach(function (el) {
      el.addEventListener(type, function (event) { if (fn.call(el, event) === false) event.preventDefault(); });
    });
  }
  on('h1', 'click', function (event) { switchTab('specs'); });
  on('h2', 'click', function (event) { switchTab('clusters'); });
  on('h3', 'click', function (event) { switchTab('selfhealing'); });
  on('h4', 'click', function (event) { switchTab('neural'); });
})();
