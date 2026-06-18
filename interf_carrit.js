// Cart UI helper for ModCore
(function(){
  function getCartCount(){
    return ModCoreCart.list().reduce((sum, item) => sum + (item.qty || 0), 0);
  }

  function setCartCount(){
    const count = getCartCount();
    const badge = document.getElementById('cart-count');
    if (!badge) return;
    badge.textContent = count;
    badge.style.display = count > 0 ? 'inline-flex' : 'none';
  }

  function createToast(){
    let toast = document.getElementById('modcore-toast');
    if (!toast) {
      toast = document.createElement('div');
      toast.id = 'modcore-toast';
      toast.className = 'modcore-toast';
      document.body.appendChild(toast);
    }
    return toast;
  }

  function showToast(message){
    const toast = createToast();
    toast.textContent = message;
    toast.classList.add('show');
    window.clearTimeout(window._modcoreToastTimer);
    window._modcoreToastTimer = window.setTimeout(() => {
      toast.classList.remove('show');
    }, 2200);
  }

  function formatCurrency(value){
    return new Intl.NumberFormat('es-NI', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 2
    }).format(value);
  }

  function parsePrice(price){
    const parsed = parseFloat(String(price).replace(/[^0-9\.-]+/g, ''));
    return Number.isFinite(parsed) ? parsed : 0;
  }

  function renderCartModal(){
    const modal = document.getElementById('cart-modal');
    if (!modal) return;

    const itemsContainer = modal.querySelector('.cart-modal-items');
    const totalEl = modal.querySelector('.cart-modal-total');
    const checkoutBtn = modal.querySelector('.cart-modal-checkout');
    const clearBtn = modal.querySelector('.cart-modal-clear');
    const cart = ModCoreCart.list();

    if (!itemsContainer || !totalEl || !checkoutBtn || !clearBtn) return;

    if (cart.length === 0) {
      itemsContainer.innerHTML = '<p class="muted">Tu carrito está vacío</p>';
      totalEl.textContent = 'Total: $0.00';
      checkoutBtn.disabled = true;
      clearBtn.disabled = true;
      return;
    }

    let total = 0;
    itemsContainer.innerHTML = cart.map(item => {
      const product = ModCoreData.getProductBySku(item.sku) || { title: item.sku, price: '$0.00', img: '' };
      const price = parsePrice(product.price);
      total += price * item.qty;
      return `
        <div class="cart-item" data-sku="${item.sku}">
          <div class="cart-item-meta">
            <img src="${product.img}" alt="${product.title}">
            <div>
              <strong>${product.title}</strong>
              <div class="cart-item-price">${product.price || '$0.00'}</div>
            </div>
          </div>
          <div class="cart-item-controls">
            <label>
              Cantidad
              <input type="number" min="1" class="cart-item-qty" value="${item.qty}" aria-label="Cantidad ${product.title}">
            </label>
            <button type="button" class="btn outline cart-item-remove" data-remove-sku="${item.sku}">Eliminar</button>
          </div>
        </div>`;
    }).join('');

    totalEl.textContent = 'Total: ' + formatCurrency(total);
    checkoutBtn.disabled = false;
    clearBtn.disabled = false;
  }

  function ensureCartModal(){
    if (document.getElementById('cart-modal')) return;

    const modal = document.createElement('div');
    modal.id = 'cart-modal';
    modal.className = 'modal hidden';
    modal.innerHTML = `
      <div class="modal-panel cart-modal-panel">
        <button class="modal-close" aria-label="Cerrar carrito">×</button>
        <h3>Tu carrito</h3>
        <div class="cart-modal-content">
          <div class="cart-modal-items"></div>
          <div class="cart-modal-footer">
            <div class="cart-modal-total">Total: $0.00</div>
            <div class="cart-modal-actions">
              <button type="button" class="btn outline cart-modal-clear">Vaciar carrito</button>
              <button type="button" class="btn primary cart-modal-checkout">Ir al pago</button>
            </div>
          </div>
        </div>
      </div>`;

    document.body.appendChild(modal);

    modal.addEventListener('click', function(event){
      if (event.target === modal) {
        hideCartModal();
      }
    });

    modal.querySelector('.modal-close').addEventListener('click', hideCartModal);

    const itemsContainer = modal.querySelector('.cart-modal-items');
    itemsContainer.addEventListener('change', function(event){
      const input = event.target.closest('.cart-item-qty');
      if (!input) return;
      const itemEl = input.closest('.cart-item');
      if (!itemEl) return;
      const sku = itemEl.getAttribute('data-sku');
      const qty = Math.max(1, parseInt(input.value, 10) || 1);
      input.value = qty;
      const cart = ModCoreCart.list();
      const index = cart.findIndex(item => item.sku === sku);
      if (index > -1) {
        cart[index].qty = qty;
        ModCoreCart.save(cart);
        renderCartModal();
        setCartCount();
      }
    });

    itemsContainer.addEventListener('click', function(event){
      const removeBtn = event.target.closest('[data-remove-sku]');
      if (!removeBtn) return;
      const sku = removeBtn.getAttribute('data-remove-sku');
      ModCoreCart.remove(sku);
      renderCartModal();
      setCartCount();
    });

    modal.querySelector('.cart-modal-clear').addEventListener('click', function(){
      ModCoreCart.clear();
      renderCartModal();
      setCartCount();
    });

    modal.querySelector('.cart-modal-checkout').addEventListener('click', function(){
      hideCartModal();
      window.location.href = 'checkout.html';
    });
  }

  function showCartModal(){
    ensureCartModal();
    const modal = document.getElementById('cart-modal');
    if (!modal) return;
    renderCartModal();
    modal.classList.remove('hidden');
    document.body.classList.add('no-scroll');
  }

  function hideCartModal(){
    const modal = document.getElementById('cart-modal');
    if (!modal) return;
    modal.classList.add('hidden');
    document.body.classList.remove('no-scroll');
  }

  function bindCartButton(){
    const btns = document.querySelectorAll('.cart-btn');
    if (!btns || btns.length === 0) return;
    btns.forEach(function(btn){
      btn.addEventListener('click', function(event){
        event.preventDefault();
        showCartModal();
      });
    });
  }

  function init(){
    if (!window.ModCoreCart) {
      return;
    }
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', function(){
        bindCartButton();
        ensureCartModal();
        setCartCount();
      });
    } else {
      bindCartButton();
      ensureCartModal();
      setCartCount();
    }
    document.addEventListener('cart-updated', setCartCount);
    window.openCartModal = showCartModal;
  }

  function dispatchCartUpdate(){
    document.dispatchEvent(new Event('cart-updated'));
  }

  window.ModCoreCartUI = {
    updateCount: function(){ setCartCount(); },
    showToast,
    notifyCartUpdated: function(){ setCartCount(); dispatchCartUpdate(); }
  };

  init();
})();