/**
 * NW Shop Page — Filter / Sort / Search / URL State System
 * Converted from nw-shop-page-v3.html for Shopify
 *
 * Data is injected from the Liquid section via:
 *   window.NWShopData = { products: [...] }
 */
const NWShop = (() => {
  'use strict';

  // ──────────────────────────────────────────────
  // DATA — Injected from Liquid
  // ──────────────────────────────────────────────
  const PRODUCTS = (window.NWShopData && window.NWShopData.products) || [];

  function normalizeToSlug(value) {
    return String(value || '')
      .trim()
      .toLowerCase()
      .replace(/&/g, ' and ')
      .replace(/[+]/g, ' plus ')
      .replace(/[^a-z0-9\s-]/g, '')
      .replace(/\s+/g, '-')
      .replace(/-+/g, '-')
      .replace(/^-|-$/g, '');
  }

  function parseFilterValues(rawValue) {
    if (Array.isArray(rawValue)) {
      return rawValue.map((v) => String(v || '').trim()).filter(Boolean);
    }

    if (rawValue === null || rawValue === undefined) return [];

    if (typeof rawValue === 'string') {
      return rawValue
        .split(/[,|]/)
        .map((v) => v.trim())
        .filter(Boolean);
    }

    const single = String(rawValue).trim();
    return single ? [single] : [];
  }

  function toFilterEntries(rawValue) {
    const seen = new Set();
    const entries = [];

    parseFilterValues(rawValue).forEach((name) => {
      const slug = normalizeToSlug(name);
      if (!slug || seen.has(slug)) return;
      seen.add(slug);
      entries.push({ slug, name });
    });

    return entries;
  }

  function getProductSizeEntries(product) {
    return toFilterEntries(product.filterSizeMeta);
  }

  function getProductTypeEntries(product) {
    return toFilterEntries(product.filterTypeMeta);
  }

  function getProductBrandEntries(product) {
    return toFilterEntries(product.filterBrandMeta);
  }

  function getProductFeatureEntries(product) {
    return toFilterEntries(product.filterFeaturesMeta);
  }

  function getProductCircuitEntries(product) {
    return toFilterEntries(product.filterCircuitsMeta);
  }

  function getProductFootprintEntries(product) {
    return toFilterEntries(product.filterFootprintMeta);
  }

  function getProductAddedFeatureEntries(product) {
    return toFilterEntries(product.filterAddedFeaturesMeta);
  }

  function sortOptionsWithPreference(options, preferredSlugs) {
    const preferredIndex = new Map(preferredSlugs.map((slug, index) => [slug, index]));

    return [...options].sort((a, b) => {
      const ai = preferredIndex.has(a.slug) ? preferredIndex.get(a.slug) : Number.MAX_SAFE_INTEGER;
      const bi = preferredIndex.has(b.slug) ? preferredIndex.get(b.slug) : Number.MAX_SAFE_INTEGER;
      if (ai !== bi) return ai - bi;
      return a.name.localeCompare(b.name);
    });
  }

  function buildFilterOptions(getEntries) {
    const bySlug = new Map();

    PRODUCTS.forEach((product) => {
      getEntries(product).forEach((entry) => {
        const existing = bySlug.get(entry.slug);
        if (existing) {
          existing.count += 1;
        } else {
          bySlug.set(entry.slug, { ...entry, count: 1 });
        }
      });
    });

    return [...bySlug.values()];
  }

  const SIZE_OPTIONS = sortOptionsWithPreference(buildFilterOptions(getProductSizeEntries), [
    '1-person',
    '2-person',
    '3-person',
    '4-person',
    '5-person',
    '6-person',
  ]);

  const TYPE_OPTIONS = sortOptionsWithPreference(buildFilterOptions(getProductTypeEntries), [
    'traditional',
    'infrared',
    'integrated-therapy',
  ]);

  const BRAND_OPTIONS = sortOptionsWithPreference(buildFilterOptions(getProductBrandEntries), [
    'leil',
    'saunalife',
    'golden-designs',
    'signature-saunas',
    'maxxus',
    'dynamic',
  ]);

  const FEATURE_OPTIONS = sortOptionsWithPreference(buildFilterOptions(getProductFeatureEntries), []);

  const CIRCUIT_OPTIONS = sortOptionsWithPreference(buildFilterOptions(getProductCircuitEntries), []);

  const FOOTPRINT_OPTIONS = sortOptionsWithPreference(buildFilterOptions(getProductFootprintEntries), []);

  const ADDED_FEATURE_OPTIONS = sortOptionsWithPreference(buildFilterOptions(getProductAddedFeatureEntries), []);

  // ──────────────────────────────────────────────
  // STATE
  // ──────────────────────────────────────────────
  let state = {
    selectedSizes: [],
    selectedTypes: [],
    selectedBrands: [],
    selectedFeatures: [],
    selectedCircuits: [],
    selectedFootprints: [],
    selectedAddedFeatures: [],
    searchTerm: '',
    sortBy: '',
  };

  let searchTimeout = null;

  // ──────────────────────────────────────────────
  // DOM HELPERS
  // ──────────────────────────────────────────────
  const $ = (sel) => document.querySelector(sel);
  const $$ = (sel) => document.querySelectorAll(sel);
  const $id = (id) => document.getElementById(id);

  // ──────────────────────────────────────────────
  // INIT
  // ──────────────────────────────────────────────
  function init() {
    // Bail if no shop section on page
    if (!$id('nwProductsGrid')) return;

    buildSidebarCheckboxes();
    bindEvents();
    restoreFromURL();
    renderProducts();
    updateUI();
  }

  // ──────────────────────────────────────────────
  // EVENT BINDINGS
  // ──────────────────────────────────────────────
  function bindEvents() {
    // Sort
    const sortEl = $id('nw-sort');
    if (sortEl) {
      sortEl.addEventListener('change', () => {
        state.sortBy = sortEl.value;
        renderProducts();
      });
    }

    // Search (debounced)
    const searchEl = $id('nw-search');
    if (searchEl) {
      searchEl.addEventListener('input', () => {
        clearTimeout(searchTimeout);
        searchTimeout = setTimeout(() => {
          state.searchTerm = searchEl.value.trim();
          renderProducts();
          updateUI();
        }, 300);
      });

      searchEl.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          clearTimeout(searchTimeout);
          state.searchTerm = searchEl.value.trim();
          renderProducts();
          updateUI();
        }
      });
    }

    // Search button click
    const searchBtn = $('.nw-search-btn');
    if (searchBtn) {
      searchBtn.addEventListener('click', () => {
        clearTimeout(searchTimeout);
        state.searchTerm = $id('nw-search').value.trim();
        renderProducts();
        updateUI();
      });
    }

    // Filter button → open sidebar
    const refineBtn = $id('nwRefineBtn');
    if (refineBtn) {
      refineBtn.addEventListener('click', openSidebar);
    }

    // Sidebar close + apply
    const closeBtn = $id('nwCloseBtn');
    if (closeBtn) closeBtn.addEventListener('click', closeSidebar);

    const overlay = $id('nwSidebarOverlay');
    if (overlay) overlay.addEventListener('click', closeSidebar);

    const applyBtn = $id('nwApplyFilters');
    if (applyBtn) applyBtn.addEventListener('click', closeSidebar);

    // Clear all filters
    const clearBtn = $id('nw-clear-all-filters');
    if (clearBtn) clearBtn.addEventListener('click', clearAllFilters);

    // Keyboard: Escape to close sidebar
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') closeSidebar();
    });
  }

  // ──────────────────────────────────────────────
  // BUILD SIDEBAR CHECKBOXES (Size + Type + Brand)
  // ──────────────────────────────────────────────
  function buildSidebarCheckboxes() {
    const visibleGroupCount = [
      renderFilterCheckboxGroup({
      container: $id('nwSidebarSizes'),
      options: SIZE_OPTIONS,
      idPrefix: 'nw-size',
      onChange: (slug, checked) => {
        toggleSelection(state.selectedSizes, slug, checked);
        renderProducts();
        updateUI();
      },
      }),

      renderFilterCheckboxGroup({
      container: $id('nwSidebarTypes'),
      options: TYPE_OPTIONS,
      idPrefix: 'nw-type',
      onChange: (slug, checked) => {
        toggleSelection(state.selectedTypes, slug, checked);
        renderProducts();
        updateUI();
      },
      }),

      renderFilterCheckboxGroup({
      container: $id('nwSidebarBrands'),
      options: BRAND_OPTIONS,
      idPrefix: 'nw-brand',
      onChange: (slug, checked) => {
        toggleSelection(state.selectedBrands, slug, checked);
        renderProducts();
        updateUI();
      },
      }),

      renderFilterCheckboxGroup({
      container: $id('nwSidebarFeatures'),
      options: FEATURE_OPTIONS,
      idPrefix: 'nw-feature',
      onChange: (slug, checked) => {
        toggleSelection(state.selectedFeatures, slug, checked);
        renderProducts();
        updateUI();
      },
      }),

      renderFilterCheckboxGroup({
      container: $id('nwSidebarCircuits'),
      options: CIRCUIT_OPTIONS,
      idPrefix: 'nw-circuit',
      onChange: (slug, checked) => {
        toggleSelection(state.selectedCircuits, slug, checked);
        renderProducts();
        updateUI();
      },
      }),

      renderFilterCheckboxGroup({
      container: $id('nwSidebarFootprints'),
      options: FOOTPRINT_OPTIONS,
      idPrefix: 'nw-footprint',
      onChange: (slug, checked) => {
        toggleSelection(state.selectedFootprints, slug, checked);
        renderProducts();
        updateUI();
      },
      }),

      renderFilterCheckboxGroup({
      container: $id('nwSidebarAddedFeatures'),
      options: ADDED_FEATURE_OPTIONS,
      idPrefix: 'nw-added-feature',
      onChange: (slug, checked) => {
        toggleSelection(state.selectedAddedFeatures, slug, checked);
        renderProducts();
        updateUI();
      },
      }),
    ].filter(Boolean).length;

    updateFilterPanelVisibility(visibleGroupCount);
  }

  function renderFilterCheckboxGroup({ container, options, idPrefix, onChange }) {
    if (!container) return false;

    const groupElement = container.closest('.nw-sidebar-group');
    if (!options.length) {
      container.innerHTML = '';
      if (groupElement) groupElement.style.display = 'none';
      return false;
    }

    if (groupElement) groupElement.style.display = '';

    container.innerHTML = options.map(option => `
        <div class="nw-sidebar-checkbox">
          <input type="checkbox" id="${idPrefix}-${option.slug}" value="${option.slug}">
          <label for="${idPrefix}-${option.slug}">${option.name}</label>
        </div>
      `).join('');

    container.querySelectorAll('input[type="checkbox"]').forEach(cb => {
      cb.addEventListener('change', () => onChange(cb.value, cb.checked));
    });

    return true;
  }

  function updateFilterPanelVisibility(visibleGroupCount) {
    const refineBtn = $id('nwRefineBtn');
    const sidebar = $id('nwSidebar');
    const overlay = $id('nwSidebarOverlay');
    const shouldShow = visibleGroupCount > 0;

    if (refineBtn) refineBtn.style.display = shouldShow ? '' : 'none';
    if (sidebar) sidebar.style.display = shouldShow ? '' : 'none';
    if (overlay) overlay.style.display = shouldShow ? '' : 'none';
  }

  function toggleSelection(list, slug, checked) {
    if (checked) {
      if (!list.includes(slug)) list.push(slug);
    } else {
      const idx = list.indexOf(slug);
      if (idx > -1) list.splice(idx, 1);
    }
  }

  // ──────────────────────────────────────────────
  // SYNC SIDEBAR CHECKBOXES WITH STATE
  // ──────────────────────────────────────────────
  function syncSidebarCheckboxes() {
    syncCheckboxGroup('nwSidebarSizes', state.selectedSizes);
    syncCheckboxGroup('nwSidebarTypes', state.selectedTypes);
    syncCheckboxGroup('nwSidebarBrands', state.selectedBrands);
    syncCheckboxGroup('nwSidebarFeatures', state.selectedFeatures);
    syncCheckboxGroup('nwSidebarCircuits', state.selectedCircuits);
    syncCheckboxGroup('nwSidebarFootprints', state.selectedFootprints);
    syncCheckboxGroup('nwSidebarAddedFeatures', state.selectedAddedFeatures);
  }

  function syncCheckboxGroup(containerId, selectedValues) {
    const container = $id(containerId);
    if (!container) return;

    container.querySelectorAll('input[type="checkbox"]').forEach(cb => {
      cb.checked = selectedValues.includes(cb.value);
    });
  }

  // ──────────────────────────────────────────────
  // SIDEBAR OPEN / CLOSE
  // ──────────────────────────────────────────────
  function openSidebar() {
    const overlay = $id('nwSidebarOverlay');
    const sidebar = $id('nwSidebar');
    if (overlay) overlay.classList.add('active');
    if (sidebar) sidebar.classList.add('active');
    document.body.style.overflow = 'hidden';
  }

  function closeSidebar() {
    const overlay = $id('nwSidebarOverlay');
    const sidebar = $id('nwSidebar');
    if (overlay) overlay.classList.remove('active');
    if (sidebar) sidebar.classList.remove('active');
    document.body.style.overflow = '';
  }

  // ──────────────────────────────────────────────
  // CLEAR FILTERS
  // ──────────────────────────────────────────────
  function clearAllFilters() {
    state.selectedSizes = [];
    state.selectedTypes = [];
    state.selectedBrands = [];
    state.selectedFeatures = [];
    state.selectedCircuits = [];
    state.selectedFootprints = [];
    state.selectedAddedFeatures = [];
    state.searchTerm = '';
    state.sortBy = '';
    const searchEl = $id('nw-search');
    if (searchEl) searchEl.value = '';
    const sortEl = $id('nw-sort');
    if (sortEl) sortEl.value = '';
    syncSidebarCheckboxes();
    renderProducts();
    updateUI();
  }

  function removeFilterTag(type, value) {
    if (type === 'size') {
      state.selectedSizes = state.selectedSizes.filter(s => s !== value);
    } else if (type === 'type') {
      state.selectedTypes = state.selectedTypes.filter(t => t !== value);
    } else if (type === 'brand') {
      state.selectedBrands = state.selectedBrands.filter(b => b !== value);
    } else if (type === 'feature') {
      state.selectedFeatures = state.selectedFeatures.filter(f => f !== value);
    } else if (type === 'circuit') {
      state.selectedCircuits = state.selectedCircuits.filter(c => c !== value);
    } else if (type === 'footprint') {
      state.selectedFootprints = state.selectedFootprints.filter(f => f !== value);
    } else if (type === 'added-feature') {
      state.selectedAddedFeatures = state.selectedAddedFeatures.filter(f => f !== value);
    } else if (type === 'search') {
      state.searchTerm = '';
      const searchEl = $id('nw-search');
      if (searchEl) searchEl.value = '';
    }
    syncSidebarCheckboxes();
    renderProducts();
    updateUI();
  }

  // ──────────────────────────────────────────────
  // FUZZY SEARCH (client-side)
  // ──────────────────────────────────────────────
  function fuzzyMatch(text, query) {
    const lower = text.toLowerCase();
    const q = query.toLowerCase();
    if (lower.includes(q)) return true;
    let idx = 0;
    for (let i = 0; i < lower.length && idx < q.length; i++) {
      if (lower[i] === q[idx]) idx++;
    }
    return idx === q.length;
  }

  // ──────────────────────────────────────────────
  // FILTER + SORT
  // ──────────────────────────────────────────────
  function getEntrySlugs(entries) {
    return entries.map((entry) => entry.slug);
  }

  function getFilteredProducts() {
    let filtered = [...PRODUCTS];

    // Filter by size (tag based)
    if (state.selectedSizes.length > 0) {
      filtered = filtered.filter(p => {
        const sizeSlugs = getEntrySlugs(getProductSizeEntries(p));
        return state.selectedSizes.some((slug) => sizeSlugs.includes(slug));
      });
    }

    // Filter by type
    if (state.selectedTypes.length > 0) {
      filtered = filtered.filter(p => {
        const typeSlugs = getEntrySlugs(getProductTypeEntries(p));
        return state.selectedTypes.some((slug) => typeSlugs.includes(slug));
      });
    }

    // Filter by brand
    if (state.selectedBrands.length > 0) {
      filtered = filtered.filter(p => {
        const brandSlugs = getEntrySlugs(getProductBrandEntries(p));
        return state.selectedBrands.some((slug) => brandSlugs.includes(slug));
      });
    }

    // Filter by features
    if (state.selectedFeatures.length > 0) {
      filtered = filtered.filter(p => {
        const featureSlugs = getEntrySlugs(getProductFeatureEntries(p));
        return state.selectedFeatures.some((slug) => featureSlugs.includes(slug));
      });
    }

    // Filter by circuits
    if (state.selectedCircuits.length > 0) {
      filtered = filtered.filter(p => {
        const circuitSlugs = getEntrySlugs(getProductCircuitEntries(p));
        return state.selectedCircuits.some((slug) => circuitSlugs.includes(slug));
      });
    }

    // Filter by footprint
    if (state.selectedFootprints.length > 0) {
      filtered = filtered.filter(p => {
        const footprintSlugs = getEntrySlugs(getProductFootprintEntries(p));
        return state.selectedFootprints.some((slug) => footprintSlugs.includes(slug));
      });
    }

    // Filter by added features
    if (state.selectedAddedFeatures.length > 0) {
      filtered = filtered.filter(p => {
        const addedFeatureSlugs = getEntrySlugs(getProductAddedFeatureEntries(p));
        return state.selectedAddedFeatures.some((slug) => addedFeatureSlugs.includes(slug));
      });
    }

    // Filter by search
    if (state.searchTerm) {
      filtered = filtered.filter(p => fuzzyMatch(p.name, state.searchTerm));
    }

    // Sort
    switch (state.sortBy) {
      case 'price':
        filtered.sort((a, b) => a.price - b.price);
        break;
      case 'price-desc':
        filtered.sort((a, b) => b.price - a.price);
        break;
      case 'title':
        filtered.sort((a, b) => a.name.localeCompare(b.name));
        break;
      case 'date_asc':
        filtered.sort((a, b) => a.id - b.id);
        break;
      case 'popularity':
      case 'date':
        filtered.sort((a, b) => b.id - a.id);
        break;
    }

    return filtered;
  }

  // ──────────────────────────────────────────────
  // RENDER PRODUCTS
  // ──────────────────────────────────────────────
  function renderProducts() {
    const grid = $id('nwProductsGrid');
    const noProducts = $id('nw-no-products');
    if (!grid) return;

    const products = getFilteredProducts();

    if (products.length === 0) {
      grid.innerHTML = '';
      if (noProducts) noProducts.style.display = 'block';
      const countEl = $id('nwResultsCount');
      if (countEl) countEl.textContent = '0 products found';
      return;
    }

    if (noProducts) noProducts.style.display = 'none';

    grid.innerHTML = products.map(p => {
      const hasOriginal = p.originalPrice && p.originalPrice > p.price;
      const formattedPrice = '$' + p.price.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
      const formattedOriginal = hasOriginal ? '$' + p.originalPrice.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : '';

      const priceHTML = hasOriginal
        ? `<ins>${formattedPrice}</ins> <del>${formattedOriginal}</del>`
        : formattedPrice;

      return `
        <div class="nw-product-card" data-id="${p.id}" data-category="${p.category || ''}" data-price="${p.price}" data-sku="${p.sku || ''}">
          <a href="${p.href}" class="nw-product-media" style="background-image:url('${p.image}')"></a>
          <div class="nw-product-content">
            <div class="nw-price-title-wrap">
              <a href="${p.href}" class="nw-product-title">${p.name}</a>
              <div class="nw-product-price">${priceHTML}</div>
            </div>
            <div class="nw-product-btns">
              ${p.isPreOrder
                ? `<a href="${p.href}" class="nw-product-cta reserve-now-btn">Reserve Now</a>`
                : p.hasAddons
                ? `<a href="${p.href}" class="nw-product-cta select-options-btn">Select Options</a>`
                : `<a href="${p.href}" class="nw-product-cta add-to-cart-btn" data-product-id="${p.id}">Add to Cart</a>`
              }
              <a class="nw-product-cta see-details-btn" href="${p.href}">See Details</a>
            </div>
          </div>
        </div>
      `;
    }).join('');

    const countEl = $id('nwResultsCount');
    if (countEl) countEl.textContent = `Showing ${products.length} of ${PRODUCTS.length} products`;

    // Bind Add to Cart buttons (Shopify AJAX cart)
    grid.querySelectorAll('.add-to-cart-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        const productId = btn.dataset.productId;
        // If Shopify variant ID is available, use AJAX cart
        if (productId && window.Shopify) {
          addToCartAjax(productId, btn);
        } else {
          showToast('Added to cart!');
        }
      });
    });
  }

  // ──────────────────────────────────────────────
  // SHOPIFY AJAX ADD TO CART
  // ──────────────────────────────────────────────
  function addToCartAjax(variantId, btn) {
    const originalText = btn.textContent;
    btn.textContent = 'Adding...';
    btn.style.pointerEvents = 'none';

    fetch('/cart/add.js', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ items: [{ id: parseInt(variantId), quantity: 1 }] })
    })
    .then(res => {
      if (!res.ok) throw new Error('Failed to add');
      return res.json();
    })
    .then(() => {
      showToast('Added to cart!');
      btn.textContent = 'Added ✓';
      setTimeout(() => {
        btn.textContent = originalText;
        btn.style.pointerEvents = '';
      }, 1500);
      // Dispatch events for cart drawer / icon update and mini-cart open
      fetch('/cart.js')
        .then(res => res.json())
        .then(cartData => {
          document.dispatchEvent(new CustomEvent('cart:update', {
            detail: { data: { itemCount: cartData.item_count } }
          }));
          document.dispatchEvent(new CustomEvent('cart:updated'));
          document.dispatchEvent(new CustomEvent('cart:item-added'));
        })
        .catch(() => {
          document.dispatchEvent(new CustomEvent('cart:updated'));
          document.dispatchEvent(new CustomEvent('cart:item-added'));
        });
    })
    .catch(() => {
      showToast('Could not add to cart');
      btn.textContent = originalText;
      btn.style.pointerEvents = '';
    });
  }

  // ──────────────────────────────────────────────
  // UPDATE UI
  // ──────────────────────────────────────────────
  function updateUI() {
    const totalFilters =
      state.selectedSizes.length +
      state.selectedTypes.length +
      state.selectedBrands.length +
      state.selectedFeatures.length +
      state.selectedCircuits.length +
      state.selectedFootprints.length +
      state.selectedAddedFeatures.length +
      (state.searchTerm ? 1 : 0);
    const hasFilters = totalFilters > 0;

    // Active filters bar
    const filtersBar = $id('nw-active-filters');
    if (filtersBar) {
      if (hasFilters) {
        filtersBar.classList.add('visible');
      } else {
        filtersBar.classList.remove('visible');
      }
    }

    // Filter count badge
    const badge = $id('nwFilterCount');
    if (badge) {
      if (totalFilters > 0) {
        badge.textContent = totalFilters;
        badge.classList.add('visible');
      } else {
        badge.classList.remove('visible');
      }
    }

    // Build filter tags
    const tagsContainer = $id('nw-filter-tags');
    if (tagsContainer) {
      let tagsHTML = '';

      state.selectedSizes.forEach(slug => {
        const size = SIZE_OPTIONS.find(x => x.slug === slug);
        const label = size ? size.name : slug.replace(/-/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
        tagsHTML += buildTagHTML('size', slug, label);
      });

      state.selectedTypes.forEach(slug => {
        const t = TYPE_OPTIONS.find(x => x.slug === slug);
        const label = t ? t.name : slug.replace(/-/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
        tagsHTML += buildTagHTML('type', slug, label);
      });

      state.selectedBrands.forEach(slug => {
        const b = BRAND_OPTIONS.find(x => x.slug === slug);
        const label = b ? b.name : slug.replace(/-/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
        tagsHTML += buildTagHTML('brand', slug, label);
      });

      state.selectedFeatures.forEach(slug => {
        const f = FEATURE_OPTIONS.find(x => x.slug === slug);
        const label = f ? f.name : slug.replace(/-/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
        tagsHTML += buildTagHTML('feature', slug, label);
      });

      state.selectedCircuits.forEach(slug => {
        const c = CIRCUIT_OPTIONS.find(x => x.slug === slug);
        const label = c ? c.name : slug.replace(/-/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
        tagsHTML += buildTagHTML('circuit', slug, label);
      });

      state.selectedFootprints.forEach(slug => {
        const f = FOOTPRINT_OPTIONS.find(x => x.slug === slug);
        const label = f ? f.name : slug.replace(/-/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
        tagsHTML += buildTagHTML('footprint', slug, label);
      });

      state.selectedAddedFeatures.forEach(slug => {
        const f = ADDED_FEATURE_OPTIONS.find(x => x.slug === slug);
        const label = f ? f.name : slug.replace(/-/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
        tagsHTML += buildTagHTML('added-feature', slug, label);
      });

      if (state.searchTerm) {
        tagsHTML += buildTagHTML('search', '', 'Search: "' + state.searchTerm + '"');
      }

      tagsContainer.innerHTML = tagsHTML;
    }

    updateURL();
  }

  function buildTagHTML(type, value, label) {
    return `
      <span class="nw-filter-tag">
        ${label}
        <span class="remove-tag" onclick="NWShop.removeFilterTag('${type}', '${value}')">
          <svg viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
            <path d="M1 1l12 12M13 1L1 13"/>
          </svg>
        </span>
      </span>
    `;
  }

  // ──────────────────────────────────────────────
  // URL STATE
  // ──────────────────────────────────────────────
  function updateURL() {
    const params = new URLSearchParams();
    if (state.selectedSizes.length) params.set('size', state.selectedSizes.join(','));
    if (state.selectedTypes.length) params.set('type', state.selectedTypes.join(','));
    if (state.selectedBrands.length) params.set('brand', state.selectedBrands.join(','));
    if (state.selectedFeatures.length) params.set('feature', state.selectedFeatures.join(','));
    if (state.selectedCircuits.length) params.set('circuit', state.selectedCircuits.join(','));
    if (state.selectedFootprints.length) params.set('footprint', state.selectedFootprints.join(','));
    if (state.selectedAddedFeatures.length) params.set('added_feature', state.selectedAddedFeatures.join(','));
    if (state.searchTerm) params.set('search', state.searchTerm);
    if (state.sortBy) params.set('sort', state.sortBy);

    const qs = params.toString();
    const url = window.location.pathname + (qs ? '?' + qs : '');
    history.replaceState(null, '', url);
  }

  function restoreFromURL() {
    const params = new URLSearchParams(window.location.search);

    if (params.has('size')) {
      state.selectedSizes = params.get('size').split(',').filter(Boolean);
    }
    if (params.has('type')) {
      state.selectedTypes = params.get('type').split(',').filter(Boolean);
    }
    if (params.has('brand')) {
      state.selectedBrands = params.get('brand').split(',').filter(Boolean);
    }
    if (params.has('feature')) {
      state.selectedFeatures = params.get('feature').split(',').filter(Boolean);
    }
    if (params.has('circuit')) {
      state.selectedCircuits = params.get('circuit').split(',').filter(Boolean);
    }
    if (params.has('footprint')) {
      state.selectedFootprints = params.get('footprint').split(',').filter(Boolean);
    }
    if (params.has('added_feature')) {
      state.selectedAddedFeatures = params.get('added_feature').split(',').filter(Boolean);
    }
    if (params.has('search')) {
      state.searchTerm = params.get('search');
      const searchEl = $id('nw-search');
      if (searchEl) searchEl.value = state.searchTerm;
    }
    if (params.has('sort')) {
      state.sortBy = params.get('sort');
      const sortEl = $id('nw-sort');
      if (sortEl) sortEl.value = state.sortBy;
    }

    state.selectedSizes = sanitizeSelectedValues(state.selectedSizes, SIZE_OPTIONS);
    state.selectedTypes = sanitizeSelectedValues(state.selectedTypes, TYPE_OPTIONS);
    state.selectedBrands = sanitizeSelectedValues(state.selectedBrands, BRAND_OPTIONS);
    state.selectedFeatures = sanitizeSelectedValues(state.selectedFeatures, FEATURE_OPTIONS);
    state.selectedCircuits = sanitizeSelectedValues(state.selectedCircuits, CIRCUIT_OPTIONS);
    state.selectedFootprints = sanitizeSelectedValues(state.selectedFootprints, FOOTPRINT_OPTIONS);
    state.selectedAddedFeatures = sanitizeSelectedValues(state.selectedAddedFeatures, ADDED_FEATURE_OPTIONS);

    syncSidebarCheckboxes();
  }

  function sanitizeSelectedValues(selectedValues, options) {
    const allowed = new Set(options.map((option) => option.slug));
    return (selectedValues || []).filter((value) => allowed.has(value));
  }

  // ──────────────────────────────────────────────
  // TOAST NOTIFICATION
  // ──────────────────────────────────────────────
  function showToast(msg) {
    const toast = $id('nwToast');
    if (!toast) return;
    toast.textContent = msg;
    toast.classList.add('active');
    setTimeout(() => toast.classList.remove('active'), 2500);
  }

  // ──────────────────────────────────────────────
  // BOOT
  // ──────────────────────────────────────────────
  document.addEventListener('DOMContentLoaded', init);

  // ──────────────────────────────────────────────
  // PUBLIC API
  // ──────────────────────────────────────────────
  return {
    removeFilterTag,
    showToast,
    openSidebar,
    closeSidebar,
  };
})();
