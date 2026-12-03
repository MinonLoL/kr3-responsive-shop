// Логика полноценной покупки: корзина, выбор товаров, промокод, доставка и оформление заказа
(function () {
  'use strict';

  const FREE_SHIPPING_THRESHOLD = 3500;
  const PROMO_CODE = 'KNIGHT2026';

  const catalog = window.HK_PRODUCTS || {};
  const cartListEl = document.getElementById('checkout-cart-list');
  const cartEmptyEl = document.getElementById('checkout-cart-empty');
  const quickProductSelect = document.getElementById('quick-add-product');
  const quickBundleSelect = document.getElementById('quick-add-bundle');
  const quickAddBtn = document.getElementById('quick-add-btn');

  const deliveryRadios = document.querySelectorAll('input[name="delivery-method"]');
  const addonCheckboxes = document.querySelectorAll('input[name="delivery-addon"]');
  const pickupInfoBox = document.getElementById('checkout-pickup-info');
  const addressBox = document.getElementById('checkout-address-box');
  const addressInput = document.getElementById('order-address');

  const promoInput = document.getElementById('promo-code-input');
  const promoApplyBtn = document.getElementById('apply-promo-btn');
  const promoStatusMsg = document.getElementById('promo-status-msg');
  const summaryItemsList = document.getElementById('summary-items-list');
  const summaryPromoRow = document.getElementById('summary-promo-row');
  const summaryPromoVal = document.getElementById('summary-promo-val');
  const summaryDeliveryVal = document.getElementById('summary-delivery-val');
  const summaryAddonsRow = document.getElementById('summary-addons-row');
  const summaryAddonsVal = document.getElementById('summary-addons-val');
  const summaryTotalVal = document.getElementById('summary-total-val');
  const summaryShippingHint = document.getElementById('summary-shipping-hint');
  const btnTotalVal = document.getElementById('btn-total-val');
  const submitBtn = document.getElementById('order-submit-btn');

  let activePromo = '';

  function formatPrice(val) {
    return new Intl.NumberFormat('ru-RU').format(Math.round(val)) + ' руб.';
  }

  function escapeHtml(str) {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
  }

  function getCartItems() {
    return typeof window.hkGetCart === 'function' ? window.hkGetCart() : [];
  }

  function getItemUnitPrice(item) {
    const product = catalog[item.id];
    if (!product) return 0;
    const extAdd = item.bundle === 'extended' ? Number(product.extendedAdd || 0) : 0;
    return Number(product.price || 0) + extAdd;
  }

  // Обработка прямого параметра ?add=<id>&bundle=<bundle> (например, из промо-баннера)
  function handleIncomingAddParam() {
    const params = new URLSearchParams(window.location.search);
    const addId = params.get('add');
    const addBundle = params.get('bundle') || 'standard';
    if (addId && catalog[addId] && typeof window.hkAddToCart === 'function') {
      window.hkAddToCart(addId, 1, addBundle);
      params.delete('add');
      params.delete('bundle');
      const cleanQuery = params.toString();
      const nextUrl = window.location.pathname + (cleanQuery ? '?' + cleanQuery : '');
      if (window.history && typeof window.history.replaceState === 'function') {
        window.history.replaceState({}, '', nextUrl);
      }
    }
  }

  // Заполнение селектора быстрого добавления игр
  function populateQuickAdd() {
    if (!quickProductSelect) return;
    const list = Object.values(catalog);
    quickProductSelect.innerHTML = list.map((p) => (
      `<option value="${p.id}">${escapeHtml(p.title)} — ${formatPrice(p.price)}</option>`
    )).join('');
    updateQuickBundleLabels();
  }

  function updateQuickBundleLabels() {
    if (!quickProductSelect || !quickBundleSelect) return;
    const product = catalog[quickProductSelect.value];
    if (!product) return;
    const stdOpt = quickBundleSelect.querySelector('option[value="standard"]');
    const extOpt = quickBundleSelect.querySelector('option[value="extended"]');
    if (stdOpt) stdOpt.textContent = `Базовое • ${new Intl.NumberFormat('ru-RU').format(Math.round(product.price))} ₽`;
    if (extOpt) extOpt.textContent = `С доп. (+${new Intl.NumberFormat('ru-RU').format(Math.round(product.extendedAdd))} ₽)`;
  }

  function renderCartList() {
    const items = getCartItems();

    if (cartEmptyEl) {
      cartEmptyEl.hidden = items.length > 0;
    }

    if (cartListEl) {
      if (items.length === 0) {
        cartListEl.innerHTML = '';
      } else {
        cartListEl.innerHTML = items.map((item, idx) => {
          const product = catalog[item.id];
          if (!product) return '';
          const unitPrice = getItemUnitPrice(item);
          const lineTotal = unitPrice * item.qty;
          const editionText = item.bundle === 'extended'
            ? (product.extendedName || 'Расширенное издание')
            : 'Базовое издание';

          return `
            <div class="checkout-cart-item" data-index="${idx}">
              <img class="checkout-cart-item__thumb" src="${product.image}" alt="${escapeHtml(product.title)}" width="56" height="56">
              <div class="checkout-cart-item__info">
                <a class="checkout-cart-item__title" href="product.html?id=${product.id}">${escapeHtml(product.title)}</a>
                <div class="checkout-cart-item__meta">${escapeHtml(editionText)} · ${formatPrice(unitPrice)} / шт.</div>
              </div>
              <div class="checkout-cart-item__controls">
                <div class="checkout-cart-qty" role="group" aria-label="Количество ${escapeHtml(product.title)}">
                  <button type="button" class="checkout-cart-qty__btn js-cart-dec" data-index="${idx}" aria-label="Уменьшить количество">−</button>
                  <span class="checkout-cart-qty__val">${item.qty}</span>
                  <button type="button" class="checkout-cart-qty__btn js-cart-inc" data-index="${idx}" aria-label="Увеличить количество">+</button>
                </div>
                <span class="checkout-cart-item__total">${formatPrice(lineTotal)}</span>
                <button type="button" class="checkout-cart-remove js-cart-remove" data-index="${idx}" aria-label="Удалить ${escapeHtml(product.title)} из заказа" title="Удалить">×</button>
              </div>
            </div>
          `;
        }).join('');
      }
    }

    if (summaryItemsList) {
      if (items.length === 0) {
        summaryItemsList.innerHTML = `
          <div class="order-summary-item-row">
            <span class="order-summary-item-name" style="color: var(--color-muted);">Корзина пуста — выберите игру</span>
            <span class="order-summary-item-price">0 руб.</span>
          </div>
        `;
      } else {
        summaryItemsList.innerHTML = items.map((item) => {
          const product = catalog[item.id];
          if (!product) return '';
          const unitPrice = getItemUnitPrice(item);
          const editionTag = item.bundle === 'extended' ? ` (${product.extendedName || 'с доп.'})` : '';
          return `
            <div class="order-summary-item-row">
              <span class="order-summary-item-name"><strong>${escapeHtml(product.title)}</strong>${escapeHtml(editionTag)} × ${item.qty}</span>
              <span class="order-summary-item-price">${formatPrice(unitPrice * item.qty)}</span>
            </div>
          `;
        }).join('');
      }
    }
  }

  function recalculate() {
    const items = getCartItems();
    const itemsSubtotal = items.reduce((sum, item) => sum + getItemUnitPrice(item) * item.qty, 0);

    let deliveryCost = 0;
    let selectedMethod = 'pickup';

    deliveryRadios.forEach((radio) => {
      const cardOption = radio.closest('.delivery-calc__option');
      if (cardOption) {
        cardOption.classList.toggle('delivery-calc__option--active', radio.checked);
      }
      if (radio.checked) {
        deliveryCost = Number(radio.dataset.price || 0);
        selectedMethod = radio.value;
      }
    });

    // Переключение способа получения (самовывоз vs доставка)
    if (selectedMethod === 'pickup') {
      if (pickupInfoBox) pickupInfoBox.style.display = 'flex';
      if (addressBox) addressBox.style.display = 'none';
      if (addressInput) addressInput.required = false;
    } else {
      if (pickupInfoBox) pickupInfoBox.style.display = 'none';
      if (addressBox) addressBox.style.display = 'flex';
      if (addressInput) addressInput.required = true;
    }

    // Бесплатная доставка курьером при сумме товаров от 3 500 ₽
    const courierFreeApplied = selectedMethod === 'courier' && itemsSubtotal >= FREE_SHIPPING_THRESHOLD;
    if (courierFreeApplied) {
      deliveryCost = 0;
    }

    let addonsCost = 0;
    addonCheckboxes.forEach((chk) => {
      if (chk.checked) {
        addonsCost += Number(chk.dataset.price || 0);
      }
    });

    const promoDiscount = activePromo === PROMO_CODE ? Math.round(itemsSubtotal * 0.1) : 0;
    const grandTotal = items.length > 0
      ? Math.max(0, itemsSubtotal - promoDiscount + deliveryCost + addonsCost)
      : 0;

    if (summaryPromoRow && summaryPromoVal) {
      if (promoDiscount > 0) {
        summaryPromoRow.style.display = 'flex';
        summaryPromoVal.textContent = `-${formatPrice(promoDiscount)}`;
      } else {
        summaryPromoRow.style.display = 'none';
      }
    }

    if (summaryDeliveryVal) {
      if (selectedMethod === 'pickup') {
        summaryDeliveryVal.textContent = '0 руб. (Бесплатно)';
      } else if (courierFreeApplied) {
        summaryDeliveryVal.textContent = '0 руб. (Бесплатно от 3 500 ₽)';
      } else {
        summaryDeliveryVal.textContent = formatPrice(deliveryCost);
      }
    }

    if (summaryAddonsRow && summaryAddonsVal) {
      if (addonsCost > 0) {
        summaryAddonsRow.style.display = 'flex';
        summaryAddonsVal.textContent = `+${formatPrice(addonsCost)}`;
      } else {
        summaryAddonsRow.style.display = 'none';
      }
    }

    if (summaryTotalVal) {
      summaryTotalVal.textContent = formatPrice(grandTotal);
    }

    if (btnTotalVal) {
      btnTotalVal.textContent = formatPrice(grandTotal);
    }

    if (summaryShippingHint) {
      if (itemsSubtotal === 0) {
        summaryShippingHint.textContent = 'Бесплатная доставка курьером при сумме заказа от 3 500 руб.';
        summaryShippingHint.style.color = 'var(--color-muted)';
      } else if (selectedMethod === 'pickup') {
        summaryShippingHint.textContent = 'Выбран бесплатный самовывоз из шоурума. Курьер также бесплатен от 3 500 руб.';
        summaryShippingHint.style.color = 'var(--color-muted)';
      } else if (itemsSubtotal < FREE_SHIPPING_THRESHOLD) {
        const diff = FREE_SHIPPING_THRESHOLD - itemsSubtotal;
        summaryShippingHint.textContent = `Добавьте игр ещё на ${formatPrice(diff)} для бесплатной курьерской доставки.`;
        summaryShippingHint.style.color = 'var(--color-muted)';
      } else {
        summaryShippingHint.textContent = 'Бесплатная доставка курьером по Москве активирована!';
        summaryShippingHint.style.color = 'var(--color-success)';
      }
    }

    if (submitBtn) {
      submitBtn.dataset.hasItems = items.length > 0 ? 'true' : 'false';
    }

    return { items, itemsSubtotal, promoDiscount, deliveryCost, addonsCost, grandTotal, selectedMethod };
  }

  function refreshAll() {
    renderCartList();
    recalculate();
  }

  // Обработка кнопок внутри корзины (делегирование)
  if (cartListEl) {
    cartListEl.addEventListener('click', (e) => {
      const dec = e.target.closest('.js-cart-dec');
      const inc = e.target.closest('.js-cart-inc');
      const rem = e.target.closest('.js-cart-remove');
      if (dec && typeof window.hkUpdateCartItemQty === 'function') {
        window.hkUpdateCartItemQty(Number(dec.dataset.index), -1);
        refreshAll();
      } else if (inc && typeof window.hkUpdateCartItemQty === 'function') {
        window.hkUpdateCartItemQty(Number(inc.dataset.index), 1);
        refreshAll();
      } else if (rem && typeof window.hkRemoveCartItem === 'function') {
        window.hkRemoveCartItem(Number(rem.dataset.index));
        refreshAll();
      }
    });
  }

  if (quickProductSelect) {
    quickProductSelect.addEventListener('change', updateQuickBundleLabels);
  }

  if (quickAddBtn && quickProductSelect) {
    quickAddBtn.addEventListener('click', () => {
      const pid = quickProductSelect.value;
      const bundle = quickBundleSelect ? quickBundleSelect.value : 'standard';
      if (pid && typeof window.hkAddToCart === 'function') {
        window.hkAddToCart(pid, 1, bundle);
        refreshAll();
      }
    });
  }

  // Промокод
  function applyPromo() {
    if (!promoInput || !promoStatusMsg) return;
    const code = promoInput.value.trim().toUpperCase();
    promoStatusMsg.hidden = false;
    if (code === PROMO_CODE) {
      activePromo = PROMO_CODE;
      promoStatusMsg.textContent = 'Промокод KNIGHT2026 активирован: скидка 10% на игры!';
      promoStatusMsg.className = 'order-promo-msg';
      if (typeof window.hkShowToast === 'function') {
        window.hkShowToast('Промокод KNIGHT2026 (-10%) успешно применён!');
      }
    } else if (!code) {
      activePromo = '';
      promoStatusMsg.hidden = true;
    } else {
      activePromo = '';
      promoStatusMsg.textContent = 'Промокод не найден. Попробуйте KNIGHT2026 (-10%).';
      promoStatusMsg.className = 'order-promo-msg order-promo-msg--error';
    }
    recalculate();
  }

  if (promoApplyBtn) {
    promoApplyBtn.addEventListener('click', applyPromo);
  }

  if (promoInput) {
    promoInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        applyPromo();
      }
    });
  }

  deliveryRadios.forEach((radio) => {
    radio.addEventListener('change', recalculate);
  });

  addonCheckboxes.forEach((chk) => {
    chk.addEventListener('change', recalculate);
  });

  document.addEventListener('hk:cart-updated', refreshAll);

  // Отправка формы заказа
  const orderForm = document.querySelector('.order-form--page');
  if (orderForm) {
    orderForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const summary = recalculate();

      if (summary.items.length === 0) {
        if (typeof window.hkShowToast === 'function') {
          window.hkShowToast('Выберите хотя бы одну игру перед подтверждением заказа!');
        }
        const cartStep = document.getElementById('checkout-cart-step');
        if (cartStep) {
          cartStep.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
        return;
      }

      if (!orderForm.checkValidity()) {
        orderForm.reportValidity();
        return;
      }

      const orderNumber = `#ХК-${Math.floor(1000 + Math.random() * 9000)}`;
      const itemNames = summary.items.map((it) => {
        const p = catalog[it.id];
        return `«${p ? p.title : it.id}» × ${it.qty}`;
      }).join(', ');

      const deliveryLabel = summary.selectedMethod === 'pickup'
        ? 'Самовывоз из шоурума'
        : (summary.selectedMethod === 'express' ? 'Экспресс-доставка' : 'Курьер по Москве');

      if (typeof window.hkSaveLastOrder === 'function') {
        window.hkSaveLastOrder({
          id: orderNumber,
          status: 'Оформлен',
          details: `${itemNames} • ${formatPrice(summary.grandTotal)} (${deliveryLabel})`
        });
      }

      if (typeof window.hkClearCart === 'function') {
        window.hkClearCart();
      }

      if (typeof window.hkShowToast === 'function') {
        window.hkShowToast(`Заказ ${orderNumber} успешно принят!`);
      }

      const successBlock = document.getElementById('order-page-success');
      const successTitle = document.getElementById('order-success-title');
      const successDetails = document.getElementById('order-success-details');
      const emailVal = document.getElementById('order-email')?.value.trim() || 'указанный e-mail';

      if (successTitle) {
        successTitle.textContent = `Заказ ${orderNumber} успешно принят!`;
      }
      if (successDetails) {
        successDetails.textContent = `Состав: ${itemNames}. Итого к оплате: ${formatPrice(summary.grandTotal)} (${deliveryLabel}). Чек отправлен на ${emailVal}.`;
      }

      if (successBlock) {
        successBlock.hidden = false;
        orderForm.style.display = 'none';
        window.scrollTo({ top: successBlock.offsetTop - 80, behavior: 'smooth' });
      }
    });
  }

  handleIncomingAddParam();
  populateQuickAdd();
  refreshAll();
})();
