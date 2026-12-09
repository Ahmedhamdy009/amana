/* ==========================================================================
   شركة الأمانة لنقل الأثاث — Landing Page Interactions & WhatsApp CRO Logic
   Pure Vanilla JS • Zero External Dependencies
   ========================================================================== */

(function () {
  'use strict';

  var WHATSAPP_NUMBER = '966561741872'; // Official WhatsApp without leading 0

  /* -------------------- Utilities -------------------- */
  function toEnglishDigits(str) {
    if (!str) return '';
    return String(str)
      .replace(/[٠-٩]/g, function (d) { return String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)); })
      .replace(/[۰-۹]/g, function (d) { return String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)); });
  }

  function normalizeSaudiPhone(raw) {
    var cleaned = toEnglishDigits(raw).replace(/[\s\-()+]/g, '');
    if (cleaned.startsWith('00966')) cleaned = '0' + cleaned.slice(5);
    else if (cleaned.startsWith('966')) cleaned = '0' + cleaned.slice(3);
    else if (cleaned.length === 9 && cleaned.startsWith('5')) cleaned = '0' + cleaned;
    return cleaned;
  }

  function isValidPhone(raw) {
    var digits = normalizeSaudiPhone(raw);
    return /^05\d{8}$/.test(digits);
  }

  function getUtmSource() {
    try {
      var params = new URLSearchParams(window.location.search);
      var source = params.get('utm_source');
      var campaign = params.get('utm_campaign');
      if (source && campaign) return source + ' / ' + campaign;
      return source || campaign || '';
    } catch (e) {
      return '';
    }
  }

  function trackConversionEvent(eventName, details) {
    if (typeof window.dataLayer !== 'undefined' && Array.isArray(window.dataLayer)) {
      window.dataLayer.push(Object.assign({ event: eventName }, details || {}));
    }
  }

  /* -------------------- 1. Header Scroll Shadow -------------------- */
  var header = document.getElementById('site-header');
  if (header) {
    var onScroll = function () {
      if (window.scrollY > 16) {
        header.classList.add('is-scrolled');
      } else {
        header.classList.remove('is-scrolled');
      }
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  /* -------------------- 2. Quick WhatsApp Booking Form -------------------- */
  var quoteForm = document.getElementById('quoteForm');
  var bookingCard = document.querySelector('.booking-card');
  var formFeedback = document.getElementById('formFeedback');
  var fallbackWaLink = document.getElementById('fallbackWaLink');

  var fields = {
    clientName: document.getElementById('clientName'),
    clientPhone: document.getElementById('clientPhone'),
    clientLocation: document.getElementById('clientLocation'),
    serviceType: document.getElementById('serviceType'),
    moveNotes: document.getElementById('moveNotes')
  };

  function setFieldError(fieldId, message) {
    var input = fields[fieldId];
    var errEl = document.getElementById('err-' + fieldId);
    if (input) {
      input.classList.toggle('is-invalid', Boolean(message));
      input.setAttribute('aria-invalid', message ? 'true' : 'false');
    }
    if (errEl) {
      errEl.textContent = message || '';
    }
  }

  ['clientName', 'clientPhone', 'clientLocation'].forEach(function (id) {
    if (fields[id]) {
      fields[id].addEventListener('input', function () {
        setFieldError(id, '');
      });
    }
  });

  if (quoteForm) {
    quoteForm.addEventListener('submit', function (event) {
      event.preventDefault();

      var name = fields.clientName ? fields.clientName.value.trim() : '';
      var phoneRaw = fields.clientPhone ? fields.clientPhone.value.trim() : '';
      var location = fields.clientLocation ? fields.clientLocation.value.trim() : '';
      var service = fields.serviceType ? fields.serviceType.value : 'نقل أثاث منزلي كامل';
      var notes = fields.moveNotes ? fields.moveNotes.value.trim() : '';

      var hasError = false;
      var firstInvalid = null;

      if (name.length < 2) {
        setFieldError('clientName', 'يرجى كتابة الاسم الكريم.');
        hasError = true;
        firstInvalid = firstInvalid || fields.clientName;
      } else {
        setFieldError('clientName', '');
      }

      if (!isValidPhone(phoneRaw)) {
        setFieldError('clientPhone', 'يرجى إدخال رقم جوال سعودي صحيح (مثال: 05XXXXXXXX).');
        hasError = true;
        firstInvalid = firstInvalid || fields.clientPhone;
      } else {
        setFieldError('clientPhone', '');
      }

      if (location.length < 2) {
        setFieldError('clientLocation', 'يرجى تحديد الحي داخل الرياض أو المدينة.');
        hasError = true;
        firstInvalid = firstInvalid || fields.clientLocation;
      } else {
        setFieldError('clientLocation', '');
      }

      if (hasError) {
        if (firstInvalid) firstInvalid.focus();
        return;
      }

      var normalizedPhone = normalizeSaudiPhone(phoneRaw);
      var utm = getUtmSource();

      var lines = [
        'السلام عليكم ورحمة الله،',
        'أرغب في طلب موعد معاينة وعرض سعر مكتوب من *شركة الأمانة لنقل الأثاث*:',
        '',
        '• *الاسم:* ' + name,
        '• *رقم الجوال:* ' + normalizedPhone,
        '• *الحي / المدينة:* ' + location,
        '• *الخدمة المطلوبة:* ' + service
      ];

      if (notes) {
        lines.push('• *تفاصيل إضافية:* ' + notes);
      }

      if (utm) {
        lines.push('• *المصدر:* ' + utm);
      }

      lines.push('');
      lines.push('بانتظار تواصلكم لتحديد موعد المعاينة.');

      var waUrl = 'https://wa.me/' + WHATSAPP_NUMBER + '?text=' + encodeURIComponent(lines.join('\n'));

      trackConversionEvent('amana_whatsapp_form_submit', {
        service_type: service,
        location: location
      });

      if (fallbackWaLink) {
        fallbackWaLink.href = waUrl;
      }
      if (formFeedback) {
        formFeedback.hidden = false;
      }

      window.open(waUrl, '_blank', 'noopener,noreferrer');
    });
  }

  /* -------------------- 3. Scroll & Prefill Helpers -------------------- */
  function focusBookingForm(options) {
    if (options && options.service && fields.serviceType) {
      fields.serviceType.value = options.service;
    }
    if (options && options.location && fields.clientLocation) {
      fields.clientLocation.value = options.location;
      setFieldError('clientLocation', '');
    }

    var formWrap = document.getElementById('booking-form');
    if (formWrap) {
      formWrap.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }

    if (bookingCard) {
      bookingCard.classList.remove('is-highlighted');
      void bookingCard.offsetWidth;
      bookingCard.classList.add('is-highlighted');
    }

    setTimeout(function () {
      if (fields.clientName && !fields.clientName.value.trim()) {
        fields.clientName.focus({ preventScroll: true });
      } else if (fields.clientPhone && !fields.clientPhone.value.trim()) {
        fields.clientPhone.focus({ preventScroll: true });
      }
    }, 450);
  }

  /* Service Cards -> Prefill Service */
  document.querySelectorAll('.service-select-btn').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var chosenService = btn.getAttribute('data-service');
      focusBookingForm({ service: chosenService });
    });
  });

  /* Coverage Chips -> Prefill Location (+ Intercity Service if applicable) */
  document.querySelectorAll('.location-chip').forEach(function (chip) {
    chip.addEventListener('click', function () {
      var chosenLocation = chip.getAttribute('data-location');
      var serviceOverride = chip.getAttribute('data-service-override');
      focusBookingForm({
        location: chosenLocation,
        service: serviceOverride || null
      });
    });
  });

  /* -------------------- 4. Coverage Tabs -------------------- */
  var tabButtons = document.querySelectorAll('.tab-btn');
  var tabPanels = document.querySelectorAll('.coverage-panel');

  tabButtons.forEach(function (btn) {
    btn.addEventListener('click', function () {
      var target = btn.getAttribute('data-tab');

      tabButtons.forEach(function (b) {
        var active = b === btn;
        b.classList.toggle('is-active', active);
        b.setAttribute('aria-selected', active ? 'true' : 'false');
      });

      tabPanels.forEach(function (panel) {
        var isMatch = panel.id === 'panel-' + target;
        panel.classList.toggle('is-active', isMatch);
        panel.hidden = !isMatch;
      });
    });
  });

  /* -------------------- 5. FAQ Accordion -------------------- */
  var faqItems = document.querySelectorAll('.faq-item');
  faqItems.forEach(function (item) {
    var questionBtn = item.querySelector('.faq-question');
    if (!questionBtn) return;

    questionBtn.addEventListener('click', function () {
      var isCurrentlyOpen = item.classList.contains('is-open');

      faqItems.forEach(function (other) {
        other.classList.remove('is-open');
        var otherBtn = other.querySelector('.faq-question');
        if (otherBtn) otherBtn.setAttribute('aria-expanded', 'false');
      });

      if (!isCurrentlyOpen) {
        item.classList.add('is-open');
        questionBtn.setAttribute('aria-expanded', 'true');
      }
    });
  });

  /* -------------------- 6. Click Tracking Hooks -------------------- */
  document.querySelectorAll('[data-track]').forEach(function (el) {
    el.addEventListener('click', function () {
      trackConversionEvent('amana_cta_click', {
        cta_id: el.getAttribute('data-track')
      });
    });
  });

  /* -------------------- 7. Progressive Scroll Reveal -------------------- */
  var revealEls = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window && revealEls.length > 0) {
    document.documentElement.classList.add('js-ready');
    var observer = new IntersectionObserver(
      function (entries, obs) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            obs.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.08, rootMargin: '0px 0px -30px 0px' }
    );

    revealEls.forEach(function (el) {
      observer.observe(el);
    });
  }

  /* -------------------- 8. Footer Dynamic Year -------------------- */
  var yearEl = document.getElementById('currentYear');
  if (yearEl) {
    yearEl.textContent = String(new Date().getFullYear());
  }
})();
