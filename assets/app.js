/* ==========================================================================
   درب — الفلتر بيقرا من الرابط، والرجوع في المتصفح بيرجّع الفلتر اللي قبله
   ========================================================================== */
(function () {
  'use strict';

  var doc = document;
  var root = doc.documentElement;

  root.classList.add('js');

  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)');

  var CATS = {
    restaurants: 'مطاعم وكافيهات',
    education: 'تعليم وحضانات',
    fitness: 'رياضة ولياقة',
    beauty: 'حلاقة وتجميل',
    stores: 'متاجر',
    property: 'عقارات وتشطيبات',
    events: 'مناسبات',
    services: 'خدمات',
    invitations: 'دعوات إلكترونية',
    landing: 'لاندنج بيدجز',
    profile: 'صفحات شخصية'
  };

  var cards = Array.prototype.slice.call(doc.querySelectorAll('.card'));
  var pills = Array.prototype.slice.call(doc.querySelectorAll('.pill[data-cat]'));
  var statusEl = doc.getElementById('works-status');
  var invBtn = doc.querySelector('.works__inv');
  var worksEl = doc.getElementById('works');
  var baseTitle = doc.title;
  var current = '';

  function ar(n) {
    return String(n).replace(/[0-9]/g, function (d) {
      return '٠١٢٣٤٥٦٧٨٩'[Number(d)];
    });
  }

  /* ---------- الرابط ---------- */

  function catFromUrl() {
    var m = /[?&]c=([^&#]*)/.exec(window.location.search);
    if (!m) return '';
    var v;
    try {
      v = decodeURIComponent(m[1]);
    } catch (e) {
      v = m[1];
    }
    return Object.prototype.hasOwnProperty.call(CATS, v) ? v : '';
  }

  function urlFor(cat) {
    var q = window.location.search.replace(/^\?/, '').split('&').filter(function (part) {
      return part && part.indexOf('c=') !== 0;
    });
    if (cat) q.push('c=' + encodeURIComponent(cat));
    return window.location.pathname + (q.length ? '?' + q.join('&') : '') + window.location.hash;
  }

  /* ---------- تطبيق الفلتر ---------- */

  function apply(cat, opts) {
    opts = opts || {};
    var known = cat && Object.prototype.hasOwnProperty.call(CATS, cat);
    current = known ? cat : '';
    var shown = 0;

    cards.forEach(function (card, i) {
      var match = !current || card.getAttribute('data-cat') === current;
      if (match) {
        shown++;
        card.hidden = false;
        if (opts.animate !== false && !reduced.matches) {
          card.style.setProperty('--i', String(shown % 6));
          card.classList.remove('is-in');
          /* إعادة تشغيل الحركة من غير ما نلمس الـ layout أكتر من مرة */
          void card.offsetWidth;
          card.classList.add('is-in');
        } else {
          card.classList.add('is-in');
        }
      } else {
        card.hidden = true;
        card.classList.remove('is-in');
      }
      card.style.setProperty('--i', String(i % 6));
    });

    pills.forEach(function (pill) {
      var isAll = pill.getAttribute('data-cat') === '';
      var on = isAll ? !current : pill.getAttribute('data-cat') === current;
      pill.setAttribute('aria-pressed', on ? 'true' : 'false');
    });

    /* زرار معرض الدعوات: بيظهر بس وانت على فلتر الدعوات */
    if (invBtn) {
      invBtn.hidden = !(current === 'invitations' || window.location.hash === '#invitations');
    }

    if (statusEl) {
      /* كارت الدعوات بيفتح معرض فيه ١٦ تصميم، فالوصف بيخص المعرض مش عدد الكروت */
      if (current === 'invitations') {
        statusEl.textContent = 'بنعرض معرض الدعوات: ١٦ تصميم دعوة.';
      } else {
        statusEl.textContent = current
          ? 'بنعرض ' + ar(shown) + ' من ' + ar(cards.length) + ' نموذج في ' + CATS[current] + '.'
          : 'بنعرض كل الـ ' + ar(cards.length) + ' نموذج.';
      }
    }

    doc.title = current ? CATS[current] + ' — درب' : baseTitle;

    if (opts.push) {
      window.history.pushState({ c: current }, '', urlFor(current));
    }
  }

  function goToWorks(smooth) {
    if (!worksEl) return;
    var headH = doc.querySelector('.head');
    var off = (headH ? headH.offsetHeight : 60) + 6;
    var y = worksEl.getBoundingClientRect().top + window.pageYOffset - off;
    window.scrollTo({ top: y, behavior: smooth && !reduced.matches ? 'smooth' : 'auto' });
  }

  /* ---------- الفلاتر ---------- */

  pills.forEach(function (pill) {
    pill.addEventListener('click', function (e) {
      e.preventDefault();
      var cat = pill.getAttribute('data-cat') || '';
      if (cat === current) return;
      apply(cat, { push: true });
      /* لو الفلتر فوق خالص، ننزّل عليه بلطف */
      if (worksEl && worksEl.getBoundingClientRect().top < 0) goToWorks(true);
    });
  });

  window.addEventListener('popstate', function () {
    apply(catFromUrl(), { animate: true });
    if (catFromUrl()) goToWorks(false);
  });

  /* ---------- أول تحميل ---------- */

  /* عدد «كل الأعمال» في الفلتر بيتحسب من الكروت نفسها عشان ما يغلطش لو الكروت اتغيرت */
  var allPill = doc.querySelector('.pill[data-cat=""] i');
  if (allPill) allPill.textContent = ar(cards.length);

  var initial = catFromUrl();
  apply(initial, { animate: false });

  if (initial) {
    window.addEventListener('load', function () {
      goToWorks(true);
    });
  }

  /* ---------- ظهور العناصر مع التمرير ---------- */

  var rv = Array.prototype.slice.call(doc.querySelectorAll('.rv'));

  if ('IntersectionObserver' in window && rv.length) {
    if (reduced.matches) {
      rv.forEach(function (el) { el.classList.add('is-in'); });
    } else {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-in');
            io.unobserve(entry.target);
          }
        });
      }, { rootMargin: '0px 0px -5% 0px', threshold: 0 });
      rv.forEach(function (el) { io.observe(el); });

      /* شبكة أمان: أي عنصر عدّاه المستخدم بتمرير سريع أو قفزة لينك يظهر فورًا
         من غير ما يستنى المراقب، عشان مايفضلش قسم مخفي لو المراقب مالحقش */
      var ticking = false;
      function sweep() {
        ticking = false;
        var vh = window.innerHeight || 0;
        rv.forEach(function (el) {
          if (el.classList.contains('is-in')) return;
          if (el.getBoundingClientRect().top < vh) {
            el.classList.add('is-in');
            io.unobserve(el);
          }
        });
      }
      function queueSweep() {
        if (ticking) return;
        ticking = true;
        if (window.requestAnimationFrame) window.requestAnimationFrame(sweep);
        else setTimeout(sweep, 16);
      }
      window.addEventListener('scroll', queueSweep, { passive: true });
      window.addEventListener('resize', queueSweep);
      window.addEventListener('load', sweep);
      window.addEventListener('hashchange', queueSweep);
      queueSweep();
    }
  } else {
    rv.forEach(function (el) { el.classList.add('is-in'); });
  }

  /* ---------- هيدر ---------- */

  var head = doc.querySelector('.head');
  var ticking = false;

  function onScroll() {
    if (ticking) return;
    ticking = true;
    window.requestAnimationFrame(function () {
      if (head) head.classList.toggle('is-scrolled', window.pageYOffset > 12);
      ticking = false;
    });
  }

  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();
})();

  /* ---------- صور الكروت: fade-in بعد التحميل ---------- */
  (function () {
    var imgs = Array.prototype.slice.call(document.querySelectorAll('.card__art img'));
    function ready(img) { img.classList.add('is-ready'); }
    imgs.forEach(function (img) {
      if (img.complete && img.naturalWidth) { ready(img); return; }
      img.addEventListener('load', function () { ready(img); });
      img.addEventListener('error', function () { ready(img); });
    });
  })();
