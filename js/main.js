// Основной скрипт магазина «Ход конём»: Личный кабинет, Избранное, Уведомления, Модальные окна
(function () {
  'use strict';

  // --- 1. Избранное (Wishlist) в localStorage ---
  const STORAGE_KEY = 'hk_wishlist';

  function getWishlist() {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
    } catch {
      return [];
    }
  }

  function setWishlist(items) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      // Игнорируем ошибки квот localStorage
    }
    updateWishlistUI();
  }

  function isInWishlist(id) {
    return getWishlist().includes(id);
  }

  function toggleWishlist(id, name) {
    let items = getWishlist();
    const index = items.indexOf(id);
    let added = false;
    if (index >= 0) {
      items.splice(index, 1);
    } else {
      items.push(id);
      added = true;
    }
    setWishlist(items);

    const displayName = name || 'Товар';
    showToast(added ? `«${displayName}» добавлен в избранное ❤️` : `«${displayName}» удалён из избранного`);
    return added;
  }

  function updateWishlistUI() {
    const items = getWishlist();
    const count = items.length;

    // Счётчики в шапке и профиле
    document.querySelectorAll('#wishlist-badge, .header-wishlist-badge').forEach((badge) => {
      badge.textContent = count;
      badge.style.display = count > 0 ? 'inline-flex' : 'none';
    });

    const profileCount = document.getElementById('profile-wishlist-count');
    if (profileCount) {
      profileCount.textContent = count;
    }

    // Кнопки на карточках товаров
    document.querySelectorAll('.product-card__favorite').forEach((btn) => {
      const card = btn.closest('.product-card');
      const id = btn.dataset.id || (card && card.dataset.product) || '';
      const isFav = items.includes(id);
      btn.classList.toggle('product-card__favorite--active', isFav);
      btn.setAttribute('aria-pressed', isFav ? 'true' : 'false');
      btn.setAttribute('title', isFav ? 'Удалить из избранного' : 'Добавить в избранное');
    });

    // Кнопка на странице товара (product.html)
    const productPageFavBtn = document.getElementById('product-page-fav-btn');
    const productPageFavText = document.getElementById('product-page-fav-text');
    if (productPageFavBtn) {
      const prodId = productPageFavBtn.dataset.id || 'carcassonne';
      const isFav = items.includes(prodId);
      productPageFavBtn.classList.toggle('product-card__favorite--active', isFav);
      if (productPageFavText) {
        productPageFavText.textContent = isFav ? 'В избранном ❤️' : 'В избранное';
      }
    }
  }

  // --- 2. Всплывающее уведомление (Toast) ---
  let toastTimer = null;
  function showToast(message) {
    let toast = document.getElementById('shop-toast');
    if (!toast) {
      toast = document.createElement('div');
      toast.id = 'shop-toast';
      toast.className = 'shop-toast';
      toast.setAttribute('role', 'status');
      toast.setAttribute('aria-live', 'polite');
      document.body.appendChild(toast);
    }
    toast.textContent = message;
    toast.classList.add('shop-toast--visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toast.classList.remove('shop-toast--visible');
    }, 2800);
  }

  // --- 1b. Полноценная корзина (Cart) в localStorage ---
  const CART_KEY = 'hk_cart';
  const LAST_ORDER_KEY = 'hk_last_order';

  function getCart() {
    try {
      const parsed = JSON.parse(localStorage.getItem(CART_KEY) || '[]');
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  function saveCart(items) {
    try {
      localStorage.setItem(CART_KEY, JSON.stringify(items));
    } catch {
      // Игнорируем ошибки квот localStorage
    }
    updateCartUI();
    document.dispatchEvent(new CustomEvent('hk:cart-updated'));
  }

  function getCatalogMap() {
    return window.HK_PRODUCTS || {};
  }

  function getItemUnitPrice(item) {
    const product = getCatalogMap()[item.id];
    if (!product) return 0;
    const ext = item.bundle === 'extended' ? Number(product.extendedAdd || 0) : 0;
    return Number(product.price || 0) + ext;
  }

  function addToCart(productId, qty, bundle) {
    const product = getCatalogMap()[productId];
    if (!product) return false;
    const addQty = Math.max(1, Number(qty || 1));
    const edition = bundle === 'extended' ? 'extended' : 'standard';
    const items = getCart();
    const existing = items.find((it) => it.id === productId && it.bundle === edition);
    const maxQty = Number(product.maxQty || 20);
    if (existing) {
      existing.qty = Math.min(maxQty, Number(existing.qty || 1) + addQty);
    } else {
      items.push({ id: productId, bundle: edition, qty: Math.min(maxQty, addQty) });
    }
    saveCart(items);
    const editionLabel = edition === 'extended' ? ` (${product.extendedName || 'с доп.'})` : '';
    showToast(`«${product.title}»${editionLabel} добавлена в корзину`);
    return true;
  }

  function updateCartItemQty(index, delta) {
    const items = getCart();
    if (!items[index]) return;
    const product = getCatalogMap()[items[index].id];
    const maxQty = Number(product?.maxQty || 20);
    const next = Number(items[index].qty || 1) + Number(delta || 0);
    if (next <= 0) {
      items.splice(index, 1);
    } else {
      items[index].qty = Math.min(maxQty, next);
    }
    saveCart(items);
  }

  function removeCartItem(index) {
    const items = getCart();
    if (!items[index]) return;
    items.splice(index, 1);
    saveCart(items);
  }

  function clearCart() {
    saveCart([]);
  }

  function updateCartUI() {
    const items = getCart();
    const totalCount = items.reduce((sum, it) => sum + Number(it.qty || 1), 0);

    document.querySelectorAll('.header-cart-badge').forEach((badge) => {
      badge.textContent = totalCount;
      badge.style.display = totalCount > 0 ? 'inline-flex' : 'none';
    });

    document.querySelectorAll('.header-action-icon--cart').forEach((link) => {
      link.setAttribute('aria-label', `Корзина: ${totalCount} шт.`);
    });
  }

  function saveLastOrder(orderInfo) {
    try {
      localStorage.setItem(LAST_ORDER_KEY, JSON.stringify(orderInfo));
    } catch {
      // Игнорируем
    }
    updateProfileLastOrderUI();
  }

  function updateProfileLastOrderUI() {
    try {
      const saved = JSON.parse(localStorage.getItem(LAST_ORDER_KEY) || 'null');
      if (!saved) return;
      const idEl = document.querySelector('.profile-order-card__id');
      const statusEl = document.querySelector('.profile-order-card__status');
      const detailsEl = document.querySelector('.profile-order-card__details');
      if (idEl && saved.id) idEl.textContent = `Заказ ${saved.id}`;
      if (statusEl && saved.status) statusEl.textContent = saved.status;
      if (detailsEl && saved.details) detailsEl.textContent = saved.details;
    } catch {
      // Игнорируем
    }
  }

  function initCartButtons() {
    document.addEventListener('click', (e) => {
      const btn = e.target.closest('.js-add-to-cart');
      if (!btn) return;
      e.preventDefault();
      e.stopPropagation();
      const id = btn.dataset.id;
      const bundle = btn.dataset.bundle || 'standard';
      const qty = Number(btn.dataset.qty || 1);
      if (id && addToCart(id, qty, bundle)) {
        const prevText = btn.dataset.origText || btn.textContent.trim();
        btn.dataset.origText = prevText;
        btn.textContent = 'В корзине ✓';
        clearTimeout(Number(btn.dataset.timerId || 0));
        const tid = setTimeout(() => {
          btn.textContent = btn.dataset.origText || 'В корзину';
        }, 1200);
        btn.dataset.timerId = String(tid);
      }
    });
  }

  // Экспорт для других скриптов
  window.hkGetWishlist = getWishlist;
  window.hkShowToast = showToast;
  window.hkToggleWishlist = toggleWishlist;
  window.hkUpdateWishlistUI = updateWishlistUI;
  window.hkGetCart = getCart;
  window.hkAddToCart = addToCart;
  window.hkUpdateCartItemQty = updateCartItemQty;
  window.hkRemoveCartItem = removeCartItem;
  window.hkClearCart = clearCart;
  window.hkGetItemUnitPrice = getItemUnitPrice;
  window.hkSaveLastOrder = saveLastOrder;

  // --- 3. Личный кабинет (Profile Dialog) ---
  function initProfileDialog() {
    const profileDialog = document.getElementById('profile-dialog');
    const profileBtn = document.getElementById('header-profile-btn');

    if (profileBtn && profileDialog) {
      profileBtn.addEventListener('click', (e) => {
        e.preventDefault();
        updateWishlistUI();
        updateProfileLastOrderUI();
        if (typeof profileDialog.showModal === 'function') {
          profileDialog.showModal();
        } else {
          profileDialog.setAttribute('open', '');
        }
      });
    }

    if (profileDialog) {
      profileDialog.addEventListener('click', (e) => {
        const rect = profileDialog.getBoundingClientRect();
        const isInDialog = (
          rect.top <= e.clientY && e.clientY <= rect.top + rect.height &&
          rect.left <= e.clientX && e.clientX <= rect.left + rect.width
        );
        if (!isInDialog) {
          profileDialog.close();
        }
      });
    }
  }

  // --- 4. Обработка кликов по кнопкам «Избранное» ---
  function initWishlistListeners() {
    document.addEventListener('click', (e) => {
      const favBtn = e.target.closest('.product-card__favorite');
      if (favBtn) {
        e.preventDefault();
        e.stopPropagation();
        const card = favBtn.closest('.product-card');
        const id = favBtn.dataset.id || (card && card.dataset.product) || 'game-' + Date.now();
        const titleEl = card ? card.querySelector('.product-card__title a, .product-card__title') : null;
        const title = titleEl ? titleEl.textContent.trim() : 'Настольная игра';
        toggleWishlist(id, title);
        return;
      }

      const prodPageBtn = e.target.closest('#product-page-fav-btn');
      if (prodPageBtn) {
        e.preventDefault();
        const id = prodPageBtn.dataset.id || 'carcassonne';
        const titleEl = document.querySelector('.product__title');
        const title = titleEl ? titleEl.textContent.trim() : 'Каркассон';
        toggleWishlist(id, title);
        return;
      }

      const headerWishlistBtn = e.target.closest('#header-wishlist-btn');
      if (headerWishlistBtn) {
        e.preventDefault();
        const count = getWishlist().length;
        if (window.location.pathname.includes('catalog.html')) {
          if (typeof window.hkFilterWishlist === 'function') {
            window.hkFilterWishlist();
          } else {
            showToast(`В избранном сейчас: ${count} шт.`);
          }
        } else {
          if (count === 0) {
            showToast('В избранном пока нет товаров. Добавьте понравившиеся в каталоге!');
          } else {
            window.location.href = 'catalog.html?filter=wishlist';
          }
        }
      }
    });
  }

  // --- 5. Модальное окно быстрого заказа (index.html) ---
  function initOrderDialog() {
    const orderDialog = document.getElementById('order-dialog');
    const orderButtons = document.querySelectorAll('.product-card__button[data-product]:not(.js-add-to-cart)');
    const closeDialogButton = document.getElementById('close-order-dialog');
    const selectedProductInput = document.getElementById('selected-product');
    const orderForm = document.getElementById('order-form');
    const successMessage = document.getElementById('success-message');

    if (orderDialog && orderButtons.length > 0) {
      orderButtons.forEach((button) => {
        button.addEventListener('click', () => {
          if (selectedProductInput) {
            selectedProductInput.value = button.dataset.product || '';
          }
          if (typeof orderDialog.showModal === 'function') {
            orderDialog.showModal();
          } else {
            orderDialog.setAttribute('open', '');
          }
        });
      });
    }

    if (closeDialogButton && orderDialog) {
      closeDialogButton.addEventListener('click', () => {
        orderDialog.close();
      });
    }

    if (orderDialog) {
      orderDialog.addEventListener('click', (e) => {
        const rect = orderDialog.getBoundingClientRect();
        const isInDialog = (
          rect.top <= e.clientY && e.clientY <= rect.top + rect.height &&
          rect.left <= e.clientX && e.clientX <= rect.left + rect.width
        );
        if (!isInDialog) {
          orderDialog.close();
        }
      });
    }

    if (orderForm && orderDialog) {
      orderForm.addEventListener('submit', (event) => {
        event.preventDefault();
        const formElements = Array.from(orderForm.elements);
        formElements.forEach((element) => {
          if (element.willValidate) {
            element.removeAttribute('aria-invalid');
          }
        });

        if (!orderForm.checkValidity()) {
          formElements.forEach((element) => {
            if (element.willValidate && !element.checkValidity()) {
              element.setAttribute('aria-invalid', 'true');
            }
          });
          orderForm.reportValidity();
          return;
        }

        if (successMessage) {
          successMessage.hidden = false;
        }
        showToast('Заказ успешно оформлен! Наш оператор свяжется с вами.');
        orderForm.reset();
        orderDialog.close();
      });
    }
  }

  // --- 6. Кнопка «Наверх» с плавным появлением при скролле ---
  function initToTopButton() {
    const toTopBtn = document.querySelector('.to-top, .back-to-top');
    if (!toTopBtn) return;

    let ticking = false;
    function updateToTop() {
      if (window.scrollY > 280) {
        toTopBtn.classList.add('to-top--visible');
      } else {
        toTopBtn.classList.remove('to-top--visible');
      }
      ticking = false;
    }

    window.addEventListener('scroll', () => {
      if (!ticking) {
        window.requestAnimationFrame(updateToTop);
        ticking = true;
      }
    }, { passive: true });

    updateToTop();
  }

  // --- 7. Маска телефона +7 (XXX) XXX-XX-XX и подписка на рассылку ---
  function formatPhoneValue(raw) {
    let digits = raw.replace(/\D/g, '');
    if (!digits) return '';
    if (digits[0] === '8' || digits[0] === '7') {
      digits = digits.slice(1);
    }
    digits = digits.slice(0, 10);
    let formatted = '+7';
    if (digits.length > 0) formatted += ' (' + digits.slice(0, 3);
    if (digits.length >= 3) formatted += ')';
    if (digits.length > 3) formatted += ' ' + digits.slice(3, 6);
    if (digits.length > 6) formatted += '-' + digits.slice(6, 8);
    if (digits.length > 8) formatted += '-' + digits.slice(8, 10);
    return formatted;
  }

  function initPhoneMasks() {
    document.querySelectorAll('input[type="tel"]').forEach((input) => {
      input.addEventListener('input', () => {
        input.value = formatPhoneValue(input.value);
      });
    });
  }

  function initNewsletterForm() {
    const newsletterForm = document.getElementById('newsletter-form');
    if (!newsletterForm) return;
    newsletterForm.addEventListener('submit', (e) => {
      e.preventDefault();
      if (!newsletterForm.checkValidity()) {
        newsletterForm.reportValidity();
        return;
      }
      showToast('Спасибо за подписку! Промокод KNIGHT2026 активирован.');
      newsletterForm.reset();
    });
  }

  // --- 8. Визуальные вау-эффекты (Прогресс, Scroll Reveal, 3D Tilt, Hero Искры) ---
  const prefersReducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function initScrollProgressBar() {
    const bar = document.createElement('div');
    bar.className = 'scroll-progress-bar';
    bar.setAttribute('aria-hidden', 'true');
    document.body.appendChild(bar);

    let rafId = null;
    function updateBar() {
      const doc = document.documentElement;
      const maxScroll = doc.scrollHeight - window.innerHeight;
      const ratio = maxScroll > 0 ? Math.min(Math.max(window.scrollY / maxScroll, 0), 1) : 0;
      bar.style.transform = `scaleX(${ratio})`;
      rafId = null;
    }

    window.addEventListener('scroll', () => {
      if (!rafId) {
        rafId = window.requestAnimationFrame(updateBar);
      }
    }, { passive: true });
    updateBar();
  }

  function initScrollReveal() {
    if (prefersReducedMotion || !('IntersectionObserver' in window)) return;

    const targets = document.querySelectorAll(
      '.product-card, .trust-card, .review-card, .checkout-step, .contact-card, .promo-banner, .newsletter-card'
    );
    if (!targets.length) return;

    const observer = new IntersectionObserver((entries, obs) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-revealed');
          obs.unobserve(entry.target);
        }
      });
    }, { threshold: 0.08, rootMargin: '0px 0px -30px 0px' });

    const parentCounts = new WeakMap();
    targets.forEach((el) => {
      const parent = el.parentElement;
      const idx = parent ? (parentCounts.get(parent) || 0) : 0;
      if (parent) parentCounts.set(parent, idx + 1);
      el.style.setProperty('--reveal-delay', `${Math.min(idx * 45, 240)}ms`);
      el.classList.add('reveal-ready');
      observer.observe(el);
    });
  }

  function initSpotlightAndTilt() {
    if (prefersReducedMotion) return;
    if (!window.matchMedia || !window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;

    const cards = document.querySelectorAll('.product-card, .promo-banner, .trust-card');
    cards.forEach((card) => {
      const isTiltCard = card.classList.contains('product-card');

      card.addEventListener('mousemove', (e) => {
        const rect = card.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        card.style.setProperty('--mx', `${x.toFixed(1)}px`);
        card.style.setProperty('--my', `${y.toFixed(1)}px`);

        if (isTiltCard) {
          const rx = ((0.5 - y / rect.height) * 7).toFixed(2);
          const ry = ((x / rect.width - 0.5) * 8).toFixed(2);
          card.style.setProperty('--rx', `${rx}deg`);
          card.style.setProperty('--ry', `${ry}deg`);
          card.classList.add('is-tilting');
        }
      });

      card.addEventListener('mouseleave', () => {
        if (isTiltCard) {
          card.classList.remove('is-tilting');
          card.style.setProperty('--rx', '0deg');
          card.style.setProperty('--ry', '0deg');
        }
      });
    });
  }

  function initHeroEffects() {
    const hero = document.querySelector('.hero');
    const canvas = document.getElementById('hero-embers');
    if (!hero || prefersReducedMotion) return;

    // Тонкий 3D-параллакс слоёв Hero за курсором
    if (window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
      const badge = hero.querySelector('.hero__badge');
      const picture = hero.querySelector('.hero__picture');

      hero.addEventListener('mousemove', (e) => {
        const rect = hero.getBoundingClientRect();
        const dx = (e.clientX - rect.left) / rect.width - 0.5;
        const dy = (e.clientY - rect.top) / rect.height - 0.5;
        if (badge) {
          badge.style.transform = `rotate(-7deg) translate3d(${(-dx * 12).toFixed(1)}px, ${(-dy * 10).toFixed(1)}px, 0)`;
        }
        if (picture) {
          picture.style.transform = `translate3d(${(dx * 14).toFixed(1)}px, ${(dy * 10).toFixed(1)}px, 0)`;
        }
      });

      hero.addEventListener('mouseleave', () => {
        if (badge) badge.style.transform = '';
        if (picture) picture.style.transform = '';
      });
    }

    // Золотые искры на Canvas
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = 0;
    let height = 0;
    const particles = [];
    const COUNT = 28;

    function resize() {
      const rect = hero.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = rect.width;
      height = rect.height;
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function createParticle(randomY) {
      return {
        x: Math.random() * (width || 800),
        y: randomY ? Math.random() * (height || 400) : (height || 400) + 10,
        r: 1 + Math.random() * 2.2,
        vy: 0.25 + Math.random() * 0.45,
        vx: (Math.random() - 0.5) * 0.35,
        alpha: 0.25 + Math.random() * 0.65,
        phase: Math.random() * Math.PI * 2
      };
    }

    resize();
    for (let i = 0; i < COUNT; i++) {
      particles.push(createParticle(true));
    }

    window.addEventListener('resize', resize, { passive: true });

    let animId = null;
    function tick() {
      if (!document.hidden && width > 0 && height > 0) {
        ctx.clearRect(0, 0, width, height);
        for (let i = 0; i < particles.length; i++) {
          const p = particles[i];
          p.y -= p.vy;
          p.phase += 0.025;
          p.x += p.vx + Math.sin(p.phase) * 0.22;

          if (p.y < -12 || p.x < -15 || p.x > width + 15) {
            particles[i] = createParticle(false);
            continue;
          }

          const pulse = p.alpha * (0.65 + 0.35 * Math.sin(p.phase * 1.4));
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(251, 191, 36, ${pulse.toFixed(3)})`;
          ctx.shadowColor = 'rgba(245, 158, 11, 0.8)';
          ctx.shadowBlur = 8;
          ctx.fill();
        }
      }
      animId = window.requestAnimationFrame(tick);
    }

    animId = window.requestAnimationFrame(tick);
    document.addEventListener('visibilitychange', () => {
      if (document.hidden && animId) {
        window.cancelAnimationFrame(animId);
        animId = null;
      } else if (!document.hidden && !animId) {
        animId = window.requestAnimationFrame(tick);
      }
    });
  }

  // --- 9. Инициализация при загрузке страницы ---
  function init() {
    updateWishlistUI();
    updateCartUI();
    updateProfileLastOrderUI();
    initProfileDialog();
    initWishlistListeners();
    initCartButtons();
    initOrderDialog();
    initToTopButton();
    initPhoneMasks();
    initNewsletterForm();
    initScrollProgressBar();
    initScrollReveal();
    initSpotlightAndTilt();
    initHeroEffects();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
