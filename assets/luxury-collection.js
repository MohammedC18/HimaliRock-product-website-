/**
 * Luxury Collection Grid
 * - Sort navigation while preserving existing filters/search (unchanged)
 * - Scroll-triggered fade-in with stagger for hero/control-bar/cards (unchanged)
 * - AJAX "add to cart" for the floating +/check button on product cards (unchanged)
 * - NEW: search icon toggle for the redesigned single-row control bar
 * No jQuery. No frameworks. CSS handles all animation; JS only toggles classes/fetches.
 */
(function () {
  'use strict';

  function initSort() {
    var selects = document.querySelectorAll('[data-lux-sort]');
    selects.forEach(function (select) {
      select.addEventListener('change', function (event) {
        var value = event.target.value;
        var baseUrl = event.target.getAttribute('data-collection-url') || window.location.pathname;
        var url = new URL(baseUrl, window.location.origin);
        var currentParams = new URLSearchParams(window.location.search);

        currentParams.forEach(function (paramValue, key) {
          if (key !== 'sort_by' && key !== 'page') {
            url.searchParams.set(key, paramValue);
          }
        });

        url.searchParams.set('sort_by', value);
        window.location.href = url.toString();
      });
    });
  }

  function initFadeIn() {
    var targets = document.querySelectorAll('[data-lux-fade]');
    if (!targets.length) return;

    if (!('IntersectionObserver' in window)) {
      targets.forEach(function (el) {
        el.classList.add('is-visible');
      });
      return;
    }

    var observer = new IntersectionObserver(
      function (entries, obs) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            obs.unobserve(entry.target);
          }
        });
      },
      { root: null, rootMargin: '0px 0px -60px 0px', threshold: 0.05 }
    );

    targets.forEach(function (el) {
      observer.observe(el);
    });
  }

  /**
   * NEW: search icon toggle. Opens/closes the collapsible search field in
   * the control bar. Click-outside and ESC both close it; opening moves
   * focus into the input, closing returns focus to the toggle button.
   */
  function initSearchToggle() {
    var wrappers = document.querySelectorAll('[data-lux-search]');

    wrappers.forEach(function (wrapper) {
      var toggle = wrapper.querySelector('[data-lux-search-toggle]');
      var input = wrapper.querySelector('.lux-search__input');
      if (!toggle || !input) return;

      function open() {
        wrapper.classList.add('is-open');
        toggle.setAttribute('aria-expanded', 'true');
        window.setTimeout(function () {
          input.focus();
        }, 50);
      }

      function close(returnFocus) {
        wrapper.classList.remove('is-open');
        toggle.setAttribute('aria-expanded', 'false');
        if (returnFocus) toggle.focus();
      }

      toggle.addEventListener('click', function (event) {
        event.stopPropagation();
        if (wrapper.classList.contains('is-open')) {
          close(false);
        } else {
          open();
        }
      });

      document.addEventListener('click', function (event) {
        if (!wrapper.contains(event.target) && wrapper.classList.contains('is-open')) {
          close(false);
        }
      });

      wrapper.addEventListener('keydown', function (event) {
        if (event.key === 'Escape' && wrapper.classList.contains('is-open')) {
          close(true);
        }
      });
    });
  }

  /**
   * Floating "+" button -> POST /cart/add.js -> swap to a checkmark briefly
   * -> revert. Single-variant products only (see Liquid template).
   */
  function initAddToCart() {
    var sections = document.querySelectorAll('.lux-collection');

    sections.forEach(function (section) {
      var statusEl = section.querySelector('[data-lux-cart-status]');

      section.addEventListener('click', function (event) {
        var button = event.target.closest('[data-lux-add-to-cart]');
        if (!button || !section.contains(button)) return;

        event.preventDefault();
        event.stopPropagation();

        if (button.classList.contains('is-loading')) return;

        var variantId = button.getAttribute('data-variant-id');
        if (!variantId) return;

        addToCart(variantId, button, statusEl);
      });
    });
  }

  function addToCart(variantId, button, statusEl) {
    button.classList.add('is-loading');
    button.disabled = true;

    fetch('/cart/add.js', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ id: variantId, quantity: 1 })
    })
      .then(function (response) {
        return response.json().then(function (data) {
          if (!response.ok) {
            throw new Error((data && data.description) || 'Could not add item to cart');
          }
          return data;
        });
      })
      .then(function () {
        button.classList.remove('is-loading');
        button.classList.add('is-added');
        button.setAttribute('aria-label', 'Added to cart');

        if (statusEl) {
          statusEl.textContent = 'Added to cart';
        }

        document.dispatchEvent(new CustomEvent('lux:cart-item-added', { detail: { variantId: variantId } }));

        window.setTimeout(function () {
          button.classList.remove('is-added');
          button.disabled = false;
          button.setAttribute('aria-label', 'Add to cart');
        }, 1600);
      })
      .catch(function (error) {
        button.classList.remove('is-loading');
        button.disabled = false;

        if (statusEl) {
          statusEl.textContent = error.message || 'Could not add item to cart';
        }
      });
  }

  function init() {
    initSort();
    initFadeIn();
    initSearchToggle();
    initAddToCart();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
