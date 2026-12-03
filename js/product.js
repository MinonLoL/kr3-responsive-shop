// Страница карточки товара: динамический рендер каждой игры, выбор комплектации, покупка и отзывы
(function () {
  'use strict';

  const catalog = window.HK_PRODUCTS || {};
  const urlParams = new URLSearchParams(window.location.search);
  const requestedId = urlParams.get('id') || 'carcassonne';
  const product = catalog[requestedId] || catalog.carcassonne;

  function formatRub(val) {
    return new Intl.NumberFormat('ru-RU').format(val) + ' руб.';
  }

  function escapeHtml(str) {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
  }

  // --- 1. Гидратация карточки выбранного товара ---
  const qtyInput = document.getElementById('quantity');
  const bundleRadios = document.querySelectorAll('input[name="bundle"]');
  const priceEl = document.getElementById('product-price');
  const oldPriceEl = document.getElementById('product-old-price');
  const saveEl = document.getElementById('product-save');
  const reviewsList = document.querySelector('.reviews__list');
  const reviewsSummary = document.querySelector('.reviews__summary');

  function getSelectedBundle() {
    const checked = document.querySelector('input[name="bundle"]:checked');
    return checked ? checked.value : 'standard';
  }

  function updateDynamicPrice() {
    if (!product || !priceEl) return;
    const bundle = getSelectedBundle();
    const qty = Math.max(1, Number(qtyInput ? qtyInput.value : 1));
    const unitPrice = product.price + (bundle === 'extended' ? Number(product.extendedAdd || 0) : 0);
    priceEl.textContent = formatRub(unitPrice * qty);

    if (oldPriceEl && saveEl) {
      if (product.oldPrice && product.oldPrice > product.price) {
        const oldUnit = product.oldPrice + (bundle === 'extended' ? Number(product.extendedAdd || 0) : 0);
        const diff = (oldUnit - unitPrice) * qty;
        const pct = Math.round(((oldUnit - unitPrice) / oldUnit) * 100);
        oldPriceEl.textContent = formatRub(oldUnit * qty);
        oldPriceEl.style.display = 'inline';
        saveEl.textContent = `Экономия ${formatRub(diff)} (-${pct}%)`;
        saveEl.style.display = 'inline-block';
      } else {
        oldPriceEl.style.display = 'none';
        saveEl.style.display = 'none';
      }
    }
  }

  function renderProductDetails() {
    if (!product) return;

    document.title = `${product.title} — настольная игра в магазине «Ход конём»`;
    const breadcrumb = document.getElementById('product-breadcrumb');
    if (breadcrumb) breadcrumb.textContent = product.title;

    const imgEl = document.getElementById('product-image');
    if (imgEl) {
      imgEl.src = product.image;
      imgEl.alt = product.alt;
    }

    const catEl = document.getElementById('product-category');
    if (catEl) {
      catEl.textContent = `Категория: ${product.categoryLabel.toLowerCase()} · Артикул: ${product.sku} · Издатель: ${product.publisher}`;
    }

    const titleEl = document.getElementById('product-title');
    if (titleEl) titleEl.textContent = product.title;

    const featuresEl = document.getElementById('product-features');
    if (featuresEl) {
      featuresEl.innerHTML = `
        <li><svg class="product-card__feature-icon" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg> ${escapeHtml(product.players)}</li>
        <li><svg class="product-card__feature-icon" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect width="18" height="18" x="3" y="3" rx="4" ry="4"/><circle cx="8.5" cy="8.5" r="1.5" fill="currentColor"/><circle cx="15.5" cy="15.5" r="1.5" fill="currentColor"/><circle cx="12" cy="12" r="1.5" fill="currentColor"/></svg> ${escapeHtml(product.age)}</li>
        <li><svg class="product-card__feature-icon" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 22h14"/><path d="M5 2h14"/><path d="M17 22v-4.172a2 2 0 0 0-.586-1.414L12 12l-4.414 4.414A2 2 0 0 0 7 17.828V22"/><path d="M7 2v4.172a2 2 0 0 0 .586 1.414L12 12l4.414-4.414A2 2 0 0 0 17 6.172V2"/></svg> ${escapeHtml(product.duration)}</li>
      `;
    }

    const ratingEl = document.getElementById('product-rating');
    if (ratingEl) {
      ratingEl.innerHTML = `<span role="img" aria-label="Оценка ${product.rating} из 5">★★★★★</span> ${product.rating} · ${product.reviewsCount} проверенных отзывов покупателей`;
    }

    const stockEl = document.getElementById('product-stock');
    if (stockEl) {
      stockEl.textContent = product.stockText;
      stockEl.className = 'product__stock ' + (product.inStock ? 'product__stock--in' : 'product__stock--order');
    }

    const descEl = document.getElementById('product-description');
    if (descEl) descEl.textContent = product.fullDesc;

    const mechDescEl = document.getElementById('product-mechanics-desc');
    if (mechDescEl) mechDescEl.textContent = product.fullDesc;

    const highlightsEl = document.getElementById('product-highlights');
    if (highlightsEl && Array.isArray(product.highlights)) {
      highlightsEl.innerHTML = product.highlights.map((h) => `<li>${h}</li>`).join('');
    }

    const stdLabel = document.getElementById('bundle-standard-label');
    if (stdLabel) stdLabel.textContent = product.standardLabel;
    const extLabel = document.getElementById('bundle-extended-label');
    if (extLabel) extLabel.textContent = product.extendedLabel;

    if (qtyInput) {
      qtyInput.max = String(product.maxQty || 14);
      qtyInput.value = '1';
    }

    const favBtn = document.getElementById('product-page-fav-btn');
    if (favBtn) {
      favBtn.dataset.id = product.id;
      if (typeof window.hkUpdateWishlistUI === 'function') {
        window.hkUpdateWishlistUI();
      }
    }

    const specsCaption = document.getElementById('product-specs-caption');
    if (specsCaption) specsCaption.textContent = `Характеристики настольной игры «${product.title}»`;

    const specMap = {
      'spec-genre': product.specs.genre,
      'spec-age': product.specs.age,
      'spec-players': product.specs.players,
      'spec-duration': product.specs.duration,
      'spec-language': product.specs.language,
      'spec-contents': product.specs.contents,
      'spec-box-size': product.specs.boxSize,
      'spec-weight': product.specs.weight
    };
    Object.keys(specMap).forEach((elId) => {
      const node = document.getElementById(elId);
      if (node && specMap[elId]) node.textContent = specMap[elId];
    });

    const revSub = document.getElementById('review-form-subtitle');
    if (revSub) {
      revSub.textContent = `Поделитесь впечатлениями о качестве компонентов и игровом процессе «${product.title}»`;
    }

    if (reviewsSummary) {
      reviewsSummary.textContent = `Средняя оценка: ${product.rating} из 5. Показаны реальные отзывы владельцев игры «${product.title}».`;
    }

    updateDynamicPrice();
  }

  // --- 2. Количество и кнопки покупки ---
  const decBtn = document.getElementById('qty-decrease');
  const incBtn = document.getElementById('qty-increase');

  if (decBtn && qtyInput) {
    decBtn.addEventListener('click', () => {
      const min = parseInt(qtyInput.min || '1', 10);
      const val = parseInt(qtyInput.value || '1', 10);
      if (val > min) {
        qtyInput.value = String(val - 1);
        updateDynamicPrice();
      }
    });
  }

  if (incBtn && qtyInput) {
    incBtn.addEventListener('click', () => {
      const max = parseInt(qtyInput.max || '14', 10);
      const val = parseInt(qtyInput.value || '1', 10);
      if (val < max) {
        qtyInput.value = String(val + 1);
        updateDynamicPrice();
      }
    });
  }

  bundleRadios.forEach((radio) => {
    radio.addEventListener('change', updateDynamicPrice);
  });

  const addCartBtn = document.getElementById('product-add-cart-btn');
  if (addCartBtn && product) {
    addCartBtn.addEventListener('click', () => {
      const qty = Math.max(1, parseInt(qtyInput ? qtyInput.value : '1', 10));
      const bundle = getSelectedBundle();
      if (typeof window.hkAddToCart === 'function') {
        window.hkAddToCart(product.id, qty, bundle);
        addCartBtn.textContent = 'Добавлено в корзину ✓';
        setTimeout(() => {
          addCartBtn.textContent = 'В корзину';
        }, 1500);
      }
    });
  }

  const buyNowBtn = document.getElementById('product-buy-now-btn');
  if (buyNowBtn && product) {
    buyNowBtn.addEventListener('click', () => {
      const qty = Math.max(1, parseInt(qtyInput ? qtyInput.value : '1', 10));
      const bundle = getSelectedBundle();
      if (typeof window.hkAddToCart === 'function') {
        window.hkAddToCart(product.id, qty, bundle);
      }
      window.location.href = 'order.html';
    });
  }

  // --- 3. Отзывы для конкретной игры + сохранение в localStorage ---
  function getStoredReviews(prodId) {
    try {
      return JSON.parse(localStorage.getItem('hk_reviews_' + prodId) || '[]');
    } catch {
      return [];
    }
  }

  function renderReviews() {
    if (!reviewsList || !product) return;
    const saved = getStoredReviews(product.id);
    const all = [...saved, ...(product.reviews || [])];
    reviewsList.innerHTML = all.map((r) => {
      const starsStr = '★'.repeat(r.rating) + '☆'.repeat(5 - r.rating);
      const freshTag = r.isNew ? ' <span style="font-size: 11px; color: var(--color-accent-gold); font-weight: normal; margin-left: 6px;">Только что</span>' : '';
      return `
        <article class="review-card${r.isNew ? ' review-card--new' : ''}">
          <p class="review-card__text">${escapeHtml(r.text)}</p>
          <p class="review-card__author">${escapeHtml(r.author)}${freshTag}</p>
          <span class="review-card__rating" role="img" aria-label="Оценка ${r.rating} из 5">${starsStr}</span>
        </article>
      `;
    }).join('');
  }

  const starsContainer = document.getElementById('star-rating');
  const ratingInput = document.getElementById('selected-rating');
  const ratingHint = document.getElementById('star-rating-hint');
  const reviewForm = document.getElementById('new-review-form');

  const ratingHints = {
    1: '1 из 5 (Плохо)',
    2: '2 из 5 (Так себе)',
    3: '3 из 5 (Нормально)',
    4: '4 из 5 (Хорошо)',
    5: '5 из 5 (Отлично)'
  };

  if (starsContainer && reviewForm && reviewsList) {
    const stars = Array.from(starsContainer.querySelectorAll('.star-rating__star'));

    function setRating(value) {
      if (ratingInput) ratingInput.value = value;
      if (ratingHint) ratingHint.textContent = ratingHints[value] || `${value} из 5`;

      stars.forEach((star) => {
        const starVal = Number(star.dataset.value);
        star.classList.toggle('star-rating__star--active', starVal <= value);
        star.setAttribute('aria-checked', starVal === value ? 'true' : 'false');
      });
    }

    stars.forEach((star) => {
      star.addEventListener('click', (e) => {
        e.preventDefault();
        setRating(Number(star.dataset.value));
      });
    });

    reviewForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const authorInput = document.getElementById('review-author');
      const textInput = document.getElementById('review-text');
      const author = authorInput ? authorInput.value.trim() : '';
      const text = textInput ? textInput.value.trim() : '';
      const rating = Number(ratingInput ? ratingInput.value : 5);

      if (!author || !text) {
        if (typeof window.hkShowToast === 'function') {
          window.hkShowToast('Пожалуйста, заполните все поля отзыва');
        }
        return;
      }

      const newRev = { author, rating, text: `«${text}»`, isNew: true };
      const existing = getStoredReviews(product.id);
      existing.unshift(newRev);
      try {
        localStorage.setItem('hk_reviews_' + product.id, JSON.stringify(existing));
      } catch {
        // Игнорируем
      }

      renderReviews();
      reviewForm.reset();
      setRating(5);

      if (typeof window.hkShowToast === 'function') {
        window.hkShowToast('Спасибо за отзыв! Он успешно опубликован.');
      }
      if (reviewsSummary) {
        reviewsSummary.textContent = `Средняя оценка: ${product.rating} из 5. Показаны реальные отзывы владельцев игры «${product.title}» (включая ваш отзыв).`;
      }
    });
  }

  // --- 4. Карточки других игр внизу страницы ---
  function renderOtherGames() {
    const grid = document.getElementById('product-switch-grid');
    if (!grid || !product) return;
    const others = Object.values(catalog).filter((item) => item.id !== product.id).slice(0, 4);
    grid.innerHTML = others.map((item) => `
      <a class="product-mini-card" href="product.html?id=${item.id}">
        <img class="product-mini-card__img" src="${item.image}" alt="${escapeHtml(item.title)}" width="320" height="240" loading="lazy">
        <p class="product-mini-card__title">${escapeHtml(item.title)}</p>
        <p class="product-mini-card__price">${formatRub(item.price)}</p>
      </a>
    `).join('');
  }

  renderProductDetails();
  renderReviews();
  renderOtherGames();
})();
