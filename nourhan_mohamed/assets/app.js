
(function () {
  'use strict';

  var C = window.INVITE || {};
  var body = document.body;
  var params = new URLSearchParams(window.location.search);
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- اسم المدعو من الرابط ---------- */
  var raw = (params.get('to') || '').replace(/[<>{}]/g, '').trim().slice(0, 60);
  var guest = raw || 'دعوة عامة';
  Array.prototype.forEach.call(document.querySelectorAll('[data-guest]'), function (el) {
    el.textContent = guest;
  });
  if (guest === 'دعوة عامة') body.classList.add('no-guest');

  if (params.get('og') === '1') body.classList.add('og-mode');

  /* ---------- فتح الدعوة ---------- */
  var invitation = document.getElementById('invitation');
  var opened = false;
  var pendingHeading = null;

  function revealInvite() {
    body.classList.remove('is-locked');
    body.classList.remove('is-opening');
    body.classList.add('is-open');
    if (pendingHeading) {
      try { pendingHeading.focus({ preventScroll: true }); } catch (e) { pendingHeading.focus(); }
      pendingHeading = null;
    }
    window.scrollTo(0, 0);
  }

  function openInvitation() {
    if (opened) return;
    opened = true;
    if (invitation) {
      /* الدعوة بتتحضر تحت الغلاف عشان تبان وهي بتتفتح */
      invitation.hidden = false;
      pendingHeading = invitation.querySelector('[data-focus-target]') || invitation.querySelector('h2');
      if (pendingHeading) pendingHeading.setAttribute('tabindex', '-1');
    }
    if (reduceMotion) { revealInvite(); return; }
    body.classList.add('is-opening');
    window.setTimeout(revealInvite, 950);
  }
  Array.prototype.forEach.call(document.querySelectorAll('[data-open]'), function (btn) {
    btn.addEventListener('click', openInvitation);
  });
  if (params.get('open') === '1') openInvitation();

  /* ---------- العد التنازلي ---------- */
  var target = C.date ? new Date(C.date) : null;
  var cd = document.querySelector('[data-countdown]');
  if (cd && target && !isNaN(target.getTime())) {
    var cells = {
      days: cd.querySelector('[data-unit="days"]'),
      hours: cd.querySelector('[data-unit="hours"]'),
      minutes: cd.querySelector('[data-unit="minutes"]'),
      seconds: cd.querySelector('[data-unit="seconds"]')
    };
    var doneEl = document.querySelector('[data-countdown-done]');
    var timer = null;
    var pad = function (n) { return n < 10 ? '0' + n : String(n); };
    var tick = function () {
      var diff = target.getTime() - Date.now();
      if (diff <= 0) {
        if (timer) window.clearInterval(timer);
        cd.hidden = true;
        if (doneEl) doneEl.hidden = false;
        return;
      }
      var total = Math.floor(diff / 1000);
      if (cells.days) cells.days.textContent = pad(Math.floor(total / 86400));
      if (cells.hours) cells.hours.textContent = pad(Math.floor((total % 86400) / 3600));
      if (cells.minutes) cells.minutes.textContent = pad(Math.floor((total % 3600) / 60));
      if (cells.seconds) cells.seconds.textContent = pad(total % 60);
    };
    tick();
    timer = window.setInterval(tick, 1000);
  }

  /* ---------- شاشة تأكيد الحضور ---------- */
  var modal = document.getElementById('rsvp');
  var lastFocus = null;
  function openModal() {
    if (!modal) return;
    lastFocus = document.activeElement;
    modal.hidden = false;
    body.classList.add('modal-open');
    var first = modal.querySelector('[data-close]');
    if (first) first.focus();
  }
  function closeModal() {
    if (!modal || modal.hidden) return;
    modal.hidden = true;
    body.classList.remove('modal-open');
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }
  Array.prototype.forEach.call(document.querySelectorAll('[data-rsvp]'), function (btn) {
    btn.addEventListener('click', openModal);
  });
  if (modal) {
    Array.prototype.forEach.call(modal.querySelectorAll('[data-close]'), function (btn) {
      btn.addEventListener('click', closeModal);
    });
    modal.addEventListener('click', function (e) { if (e.target === modal) closeModal(); });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') closeModal();
      if (e.key === 'Tab' && !modal.hidden) {
        var f = modal.querySelectorAll('button, [href], input, [tabindex]:not([tabindex="-1"])');
        if (!f.length) return;
        var first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    });
  }

  /* ---------- إضافة الموعد للتقويم (.ics) ---------- */
  function stamp(d) {
    var p = function (n) { return n < 10 ? '0' + n : String(n); };
    return d.getUTCFullYear() + p(d.getUTCMonth() + 1) + p(d.getUTCDate()) + 'T' +
      p(d.getUTCHours()) + p(d.getUTCMinutes()) + '00Z';
  }
  function esc(v) {
    return String(v).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n');
  }
  Array.prototype.forEach.call(document.querySelectorAll('[data-ics]'), function (btn) {
    btn.addEventListener('click', function () {
      if (!target || isNaN(target.getTime())) return;
      /* من غير ساعة محددة: الحدث يوم كامل (all-day) */
      var allDay = !!C.allDay;
      var dayStamp = function (d) {
        var p = function (n) { return n < 10 ? '0' + n : String(n); };
        return d.getFullYear() + p(d.getMonth() + 1) + p(d.getDate());
      };
      var end = allDay
        ? new Date(target.getFullYear(), target.getMonth(), target.getDate() + 1)
        : new Date(target.getTime() + 4 * 3600 * 1000);
      var lines = [
        'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Darb//Wedding Invitation//AR',
        'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', 'BEGIN:VEVENT',
        'UID:' + target.getTime() + '@darb-invitation',
        'DTSTAMP:' + stamp(new Date()),
        allDay ? 'DTSTART;VALUE=DATE:' + dayStamp(target) : 'DTSTART:' + stamp(target),
        allDay ? 'DTEND;VALUE=DATE:' + dayStamp(end) : 'DTEND:' + stamp(end),
        'SUMMARY:' + esc(C.icsTitle || 'حفل زفاف'),
        'LOCATION:' + esc(C.icsLocation || ''),
        'DESCRIPTION:' + esc(C.icsDescription || ''),
        'END:VEVENT', 'END:VCALENDAR'
      ];
      var blob = new Blob([lines.join('\r\n') + '\r\n'], { type: 'text/calendar;charset=utf-8' });
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url;
      a.download = (C.icsFile || 'invitation') + '.ics';
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
    });
  });

  /* ---------- مشاركة على واتساب ---------- */
  Array.prototype.forEach.call(document.querySelectorAll('[data-share]'), function (btn) {
    btn.addEventListener('click', function () {
      var text = C.shareText || '';
      var url = 'https://wa.me/?text=' + encodeURIComponent(text + '\n' + window.location.href);
      window.open(url, '_blank', 'noopener');
    });
  });

  /* ---------- الموسيقى: بتشتغل من أول لمسة أو سكرول ---------- */
  var audio = document.getElementById('music');
  var musicBtn = document.querySelector('[data-music]');
  var gestureEvents = ['pointerdown', 'touchstart', 'keydown', 'wheel', 'scroll'];

  function paintMusic(playing) {
    if (!musicBtn) return;
    musicBtn.setAttribute('aria-pressed', playing ? 'true' : 'false');
    musicBtn.setAttribute('aria-label', playing ? 'إيقاف الموسيقى' : 'تشغيل الموسيقى');
    var on = musicBtn.querySelector('[data-icon="on"]');
    var off = musicBtn.querySelector('[data-icon="off"]');
    if (on) on.hidden = !playing;
    if (off) off.hidden = playing;
  }

  function dropGestureHooks() {
    gestureEvents.forEach(function (ev) { window.removeEventListener(ev, onGesture); });
  }

  function revealMusicButton() {
    if (!musicBtn) return;
    musicBtn.hidden = false;
    paintMusic(audio && !audio.paused);
  }

  function attemptMusic(fromGesture) {
    if (!audio) return;
    if (!audio.paused) { dropGestureHooks(); return; }
    var p;
    try { p = audio.play(); } catch (err) { if (fromGesture) revealMusicButton(); return; }
    if (p && p.then) {
      p.then(function () { dropGestureHooks(); })
        .catch(function () { if (fromGesture) revealMusicButton(); });
    } else {
      dropGestureHooks();
    }
  }

  function onGesture() { attemptMusic(true); }

  if (audio) {
    paintMusic(false);
    attemptMusic(false);
    gestureEvents.forEach(function (ev) {
      window.addEventListener(ev, onGesture, { passive: true });
    });
    audio.addEventListener('play', function () { paintMusic(true); });
    audio.addEventListener('pause', function () { paintMusic(false); });
    if (musicBtn) {
      musicBtn.addEventListener('click', function () {
        if (audio.paused) attemptMusic(true);
        else audio.pause();
      });
    }
  }

})();
