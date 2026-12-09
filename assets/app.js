/* درب — تلوين شريط المجالات حسب القسم اللي بتقراه */
(function () {
  'use strict';

  var links = Array.prototype.slice.call(document.querySelectorAll('.jump__a'));
  if (!links.length || !('IntersectionObserver' in window)) return;

  var byId = {};
  links.forEach(function (a) {
    var id = a.getAttribute('href').slice(1);
    byId[id] = a;
  });

  var sections = Object.keys(byId)
    .map(function (id) { return document.getElementById(id); })
    .filter(Boolean);

  function setActive(id) {
    links.forEach(function (a) {
      a.classList.toggle('is-on', a === byId[id]);
    });
  }

  var visible = {};

  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      visible[entry.target.id] = entry.isIntersecting;
    });
    var current = null;
    sections.forEach(function (s) {
      if (visible[s.id] && current === null) current = s.id;
    });
    if (current) setActive(current);
  }, { rootMargin: '-64px 0px -60% 0px', threshold: 0 });

  sections.forEach(function (s) { io.observe(s); });

  links.forEach(function (a) {
    a.addEventListener('click', function () {
      setActive(a.getAttribute('href').slice(1));
    });
  });
})();
