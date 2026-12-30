/* 轉場引擎 */
(function () {
  var root = document.documentElement;
  var still = matchMedia("(prefers-reduced-motion: reduce)");
  var turn = 0;

  function name(node, value) {
    if (node) node.style.viewTransitionName = value;
  }

  /* 頁內轉場 */
  function run(kind, update) {
    if (still.matches || !document.startViewTransition) return update();
    var current = ++turn;
    root.dataset.vt = kind;
    var transition = document.startViewTransition(update);
    /* 中斷不報錯 */
    function settle() { if (current === turn) delete root.dataset.vt; }
    transition.ready.catch(function () {});
    transition.finished.then(settle, settle);
    return transition;
  }

  /* 共享元素:轉場期間命名,結束卸除 */
  function shared(kind, mark, update) {
    mark(true);
    var transition = run(kind, function () {
      update();
      mark(true);
    });
    function clear() { mark(false); }
    if (transition) transition.finished.then(clear, clear);
    else clear();
  }

  /* 時間 token:motion.css 單一來源 */
  function ms(token) {
    var value = getComputedStyle(root).getPropertyValue(token).trim();
    return parseFloat(value) * (/ms$/.test(value) ? 1 : 1000) || 0;
  }

  window.Motion = { run: run, name: name, shared: shared, ms: ms };
})();
