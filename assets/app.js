/* درب — تلوين شريط المجالات حسب القسم اللي بتقراه */
(function () {
  'use strict';

  var links = Array.prototype.slice.call(document.querySelectorAll('.jump__a'));
  if (!links.length) return;

  var byId = {};
  links.forEach(function (a) {
    var id = a.getAttribute('href').slice(1);
    byId[id] = a;
  });

  var sections = Object.keys(byId)
    .map(function (id) { return document.getElementById(id); })
    .filter(Boolean);

  if (!sections.length) return;

  function setActive(id) {
    links.forEach(function (a) {
      a.classList.toggle('is-on', a === byId[id]);
    });
  }

  var ticking = false;

  function update() {
    ticking = false;
    var navH = document.querySelector('.jump');
    var offset = (navH ? navH.offsetHeight : 60) + 16;
    var y = window.scrollY + offset + 1;
    var current = sections[0].id;
    sections.forEach(function (s) {
      if (s.offsetTop <= y) current = s.id;
    });
    setActive(current);
  }

  function onScroll() {
    if (ticking) return;
    ticking = true;
    window.requestAnimationFrame(update);
  }

  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
  links.forEach(function (a) {
    a.addEventListener('click', function () {
      setActive(a.getAttribute('href').slice(1));
    });
  });

  update();
})();
