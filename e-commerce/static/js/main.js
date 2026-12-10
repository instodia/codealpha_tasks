/**
 * AURA LIVING — MODERN E-COMMERCE CORE JAVASCRIPT
 * Vanilla JS: Mobile Drawer, Cart Slideout, AJAX Add-to-Cart, Live Search, Toasts.
 */

(function () {
  'use strict';

  // ---------------- HELPER UTILITIES ----------------
  function getCookie(name) {
    let cookieValue = null;
    if (document.cookie && document.cookie !== '') {
      const cookies = document.cookie.split(';');
      for (let i = 0; i < cookies.length; i++) {
        const cookie = cookies[i].trim();
        if (cookie.substring(0, name.length + 1) === name + '=') {
          cookieValue = decodeURIComponent(cookie.substring(name.length + 1));
          break;
        }
      }
    }
    return cookieValue;
  }

  const csrftoken = getCookie('csrftoken') || (document.querySelector('[name=csrfmiddlewaretoken]')?.value);

  // ---------------- TOAST NOTIFICATION SYSTEM ----------------
  function showToast(message, type = 'info', duration = 3500) {
    let container = document.getElementById('toast-container');
    if (!container) {
      container = document.createElement('div');
      container.id = 'toast-container';
      container.className = 'toast-container';
      document.body.appendChild(container);
    }

    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    
    let icon = '✦';
    if (type === 'success') icon = '✓';
    if (type === 'error') icon = '✕';
    if (type === 'warning') icon = '⚠';

    toast.innerHTML = `
      <div style="display: flex; align-items: center; gap: 0.6rem;">
        <span style="font-weight: 700;">${icon}</span>
        <span>${message}</span>
      </div>
      <button type="button" aria-label="Close" style="color: inherit; opacity: 0.7; font-size: 1rem;">✕</button>
    `;

    toast.querySelector('button').addEventListener('click', () => toast.remove());
    container.appendChild(toast);

    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transform = 'translateY(10px)';
      toast.style.transition = 'all 0.3s ease';
      setTimeout(() => toast.remove(), 300);
    }, duration);
  }

  window.showToast = showToast;

  // ---------------- MOBILE NAVIGATION DRAWER ----------------
  const hamburgerBtn = document.getElementById('hamburger-btn');
  const mobileDrawer = document.getElementById('mobile-nav-drawer');
  const mobileBackdrop = document.getElementById('mobile-nav-backdrop');
  const mobileDrawerClose = document.getElementById('mobile-drawer-close');

  function openMobileNav() {
    if (mobileDrawer && mobileBackdrop) {
      mobileDrawer.classList.add('open');
      mobileBackdrop.classList.add('open');
      document.body.style.overflow = 'hidden';
    }
  }

  function closeMobileNav() {
    if (mobileDrawer && mobileBackdrop) {
      mobileDrawer.classList.remove('open');
      mobileBackdrop.classList.remove('open');
      document.body.style.overflow = '';
    }
  }

  if (hamburgerBtn) hamburgerBtn.addEventListener('click', openMobileNav);
  if (mobileDrawerClose) mobileDrawerClose.addEventListener('click', closeMobileNav);
  if (mobileBackdrop) mobileBackdrop.addEventListener('click', closeMobileNav);

  // ---------------- CART SLIDEOUT DRAWER ----------------
  const cartTriggerBtns = document.querySelectorAll('.cart-drawer-trigger');
  const cartDrawer = document.getElementById('cart-drawer');
  const cartBackdrop = document.getElementById('cart-drawer-backdrop');
  const cartDrawerClose = document.getElementById('cart-drawer-close');
  const cartItemsContainer = document.getElementById('cart-drawer-items-list');

  function updateCartBadges(count) {
    const badges = document.querySelectorAll('.cart-badge');
    badges.forEach(b => {
      b.textContent = count;
      b.style.display = count > 0 ? 'flex' : 'none';
    });
  }

  function renderCartDrawer(data) {
    if (!cartItemsContainer) return;

    // Progress bar for free shipping
    const meterDesc = document.getElementById('free-shipping-desc');
    const meterFill = document.getElementById('free-shipping-fill');
    if (meterDesc && meterFill) {
      meterFill.style.width = `${data.free_shipping_progress}%`;
      if (parseFloat(data.free_shipping_remaining) <= 0) {
        meterDesc.innerHTML = '<strong>Complimentary Express Delivery</strong> unlocked!';
      } else {
        meterDesc.innerHTML = `Add <strong>₹${data.free_shipping_remaining}</strong> more for free standard delivery`;
      }
    }

    // Subtotal in drawer
    const drawerSubtotal = document.getElementById('drawer-subtotal');
    if (drawerSubtotal) drawerSubtotal.textContent = `₹${data.subtotal}`;

    // Item List
    if (!data.items || data.items.length === 0) {
      cartItemsContainer.innerHTML = `
        <div style="text-align: center; padding: 3rem 1rem; color: var(--text-muted);">
          <div style="font-size: 2.5rem; margin-bottom: 0.75rem; opacity: 0.6;">🛍️</div>
          <p style="font-weight: 600; font-size: 1.05rem; margin-bottom: 0.25rem;">Your bag is empty</p>
          <p style="font-size: 0.85rem; margin-bottom: 1.5rem;">Explore our curated design objects and essentials.</p>
          <a href="/products/" class="btn btn-secondary btn-sm">Browse Products</a>
        </div>
      `;
      return;
    }

    let html = '';
    data.items.forEach(item => {
      html += `
        <div class="drawer-item" data-item-id="${item.id}">
          <img src="${item.image_url}" alt="${item.product_name}" class="drawer-item-img">
          <div class="drawer-item-details">
            <a href="${item.product_url}" class="drawer-item-name">${item.product_name}</a>
            ${item.variant ? `<div class="drawer-item-variant">${item.variant}</div>` : ''}
            <div class="drawer-item-pricing">
              <span class="drawer-item-price">₹${item.line_total}</span>
              <div class="qty-control">
                <button type="button" class="qty-btn drawer-qty-minus" data-id="${item.id}">-</button>
                <input type="number" class="qty-input" value="${item.quantity}" readonly>
                <button type="button" class="qty-btn drawer-qty-plus" data-id="${item.id}" data-max="${item.max_stock}">+</button>
              </div>
            </div>
          </div>
        </div>
      `;
    });

    cartItemsContainer.innerHTML = html;

    // Attach listeners to drawer quantity buttons
    cartItemsContainer.querySelectorAll('.drawer-qty-minus').forEach(btn => {
      btn.addEventListener('click', function () {
        const id = this.getAttribute('data-id');
        const input = this.parentElement.querySelector('.qty-input');
        const currentQty = parseInt(input.value) || 1;
        updateItemQty(id, currentQty - 1);
      });
    });

    cartItemsContainer.querySelectorAll('.drawer-qty-plus').forEach(btn => {
      btn.addEventListener('click', function () {
        const id = this.getAttribute('data-id');
        const max = parseInt(this.getAttribute('data-max')) || 99;
        const input = this.parentElement.querySelector('.qty-input');
        const currentQty = parseInt(input.value) || 1;
        if (currentQty < max) {
          updateItemQty(id, currentQty + 1);
        } else {
          showToast(`Maximum stock available is ${max}`, 'warning');
        }
      });
    });
  }

  function fetchAndOpenCartDrawer() {
    fetch('/cart/drawer-data/')
      .then(res => res.json())
      .then(data => {
        renderCartDrawer(data);
        updateCartBadges(data.total_items);
        if (cartDrawer && cartBackdrop) {
          cartDrawer.classList.add('open');
          cartBackdrop.classList.add('open');
          document.body.style.overflow = 'hidden';
        }
      })
      .catch(err => {
        console.error('Error fetching cart:', err);
      });
  }

  function closeCartDrawer() {
    if (cartDrawer && cartBackdrop) {
      cartDrawer.classList.remove('open');
      cartBackdrop.classList.remove('open');
      document.body.style.overflow = '';
    }
  }

  cartTriggerBtns.forEach(btn => {
    btn.addEventListener('click', function (e) {
      e.preventDefault();
      fetchAndOpenCartDrawer();
    });
  });

  if (cartDrawerClose) cartDrawerClose.addEventListener('click', closeCartDrawer);
  if (cartBackdrop) cartBackdrop.addEventListener('click', closeCartDrawer);

  // Cart Qty Update handler
  function updateItemQty(itemId, newQuantity) {
    fetch('/cart/update/', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-CSRFToken': csrftoken,
        'X-Requested-With': 'XMLHttpRequest'
      },
      body: JSON.stringify({ item_id: itemId, quantity: newQuantity })
    })
      .then(res => res.json())
      .then(data => {
        if (data.success) {
          fetchAndOpenCartDrawer();
          updateCartBadges(data.cart_count);
        } else {
          showToast(data.message, 'error');
        }
      })
      .catch(err => console.error(err));
  }

  // ---------------- ASYNC ADD TO CART ----------------
  document.addEventListener('submit', function (e) {
    const form = e.target.closest('.ajax-add-to-cart-form');
    if (!form) return;

    e.preventDefault();
    const submitBtn = form.querySelector('button[type="submit"]');
    const originalText = submitBtn ? submitBtn.innerHTML : '';
    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.innerHTML = '<span>Adding...</span>';
    }

    const formData = new FormData(form);

    fetch('/cart/add/', {
      method: 'POST',
      headers: {
        'X-Requested-With': 'XMLHttpRequest',
        'X-CSRFToken': csrftoken,
      },
      body: formData
    })
      .then(res => res.json())
      .then(data => {
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.innerHTML = originalText;
        }

        if (data.success) {
          showToast(data.message, 'success');
          updateCartBadges(data.cart_count);
          fetchAndOpenCartDrawer();
        } else {
          showToast(data.message || 'Could not add to bag', 'error');
        }
      })
      .catch(err => {
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.innerHTML = originalText;
        }
        console.error('Add to cart error:', err);
        showToast('An unexpected error occurred. Please try again.', 'error');
      });
  });

  // ---------------- LIVE SEARCH AUTOCOMPLETE ----------------
  const searchInput = document.getElementById('header-search-input');
  const searchDropdown = document.getElementById('search-dropdown-results');
  let searchDebounce = null;

  if (searchInput && searchDropdown) {
    searchInput.addEventListener('input', function () {
      const q = this.value.trim();
      clearTimeout(searchDebounce);

      if (q.length < 2) {
        searchDropdown.innerHTML = '';
        searchDropdown.classList.remove('active');
        return;
      }

      searchDebounce = setTimeout(() => {
        fetch(`/api/live-search/?q=${encodeURIComponent(q)}`)
          .then(res => res.json())
          .then(data => {
            if (data.products.length === 0 && data.categories.length === 0) {
              searchDropdown.innerHTML = `
                <div style="padding: 1rem; font-size: 0.85rem; color: var(--text-muted); text-align: center;">
                  No matches found for "<strong>${q}</strong>"
                </div>
              `;
              searchDropdown.classList.add('active');
              return;
            }

            let html = '';
            if (data.categories.length > 0) {
              html += `<div style="padding: 0.5rem 0.9rem; font-size: 0.72rem; text-transform: uppercase; letter-spacing: 0.1em; color: var(--text-subtle); background: var(--bg-muted); font-weight: 700;">Categories</div>`;
              data.categories.forEach(c => {
                html += `
                  <a href="${c.url}" class="search-result-item" style="padding: 0.5rem 0.9rem;">
                    <span style="font-size: 0.88rem; font-weight: 500;">${c.name}</span>
                  </a>
                `;
              });
            }

            if (data.products.length > 0) {
              html += `<div style="padding: 0.5rem 0.9rem; font-size: 0.72rem; text-transform: uppercase; letter-spacing: 0.1em; color: var(--text-subtle); background: var(--bg-muted); font-weight: 700;">Products</div>`;
              data.products.forEach(p => {
                html += `
                  <a href="${p.url}" class="search-result-item">
                    <img src="${p.image}" alt="${p.name}" class="search-result-thumb">
                    <div class="search-result-info">
                      <div class="search-result-title">${p.name}</div>
                      <div class="search-result-price">₹${p.price}</div>
                    </div>
                  </a>
                `;
              });
            }

            searchDropdown.innerHTML = html;
            searchDropdown.classList.add('active');
          })
          .catch(err => console.error(err));
      }, 250);
    });

    document.addEventListener('click', function (e) {
      if (!searchInput.contains(e.target) && !searchDropdown.contains(e.target)) {
        searchDropdown.classList.remove('active');
      }
    });
  }

  // ---------------- PRODUCT DETAIL IMAGE GALLERY SWITCHER ----------------
  const thumbs = document.querySelectorAll('.gallery-thumb-item');
  const mainImage = document.getElementById('main-product-image');

  if (thumbs.length > 0 && mainImage) {
    thumbs.forEach(thumb => {
      thumb.addEventListener('click', function () {
        thumbs.forEach(t => t.classList.remove('active'));
        this.classList.add('active');
        const newSrc = this.getAttribute('data-image-src');
        if (newSrc) {
          mainImage.src = newSrc;
        }
      });
    });
  }

  // ---------------- PRODUCT DETAIL VARIANT PICKER ----------------
  const variantPills = document.querySelectorAll('.variant-pill');
  const variantInput = document.getElementById('selected-variant-id');
  if (variantPills.length > 0 && variantInput) {
    variantPills.forEach(pill => {
      pill.addEventListener('click', function () {
        const siblings = this.parentElement.querySelectorAll('.variant-pill');
        siblings.forEach(s => s.classList.remove('active'));
        this.classList.add('active');
        const varId = this.getAttribute('data-variant-id');
        if (varId) variantInput.value = varId;
      });
    });
  }

  // ---------------- ESCAPE KEY LISTENER ----------------
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      closeMobileNav();
      closeCartDrawer();
      if (searchDropdown) searchDropdown.classList.remove('active');
    }
  });

})();
