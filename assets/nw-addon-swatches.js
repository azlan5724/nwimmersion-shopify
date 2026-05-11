/* ════════════════════════════════════════════════════════
   NW ADDON PICKER — Product add-on swatch selection
   ════════════════════════════════════════════════════════
   Reads addon groups from #nw-addon-groups-json, renders
   swatch cards, handles selection, updates the main price
   display, and injects line-item properties into the cart.
   ──────────────────────────────────────────────────────── */

class NwAddonPicker {
  constructor() {
    this.container = document.querySelector('[data-addon-groups]');
    if (!this.container) return;

    // Parse addon JSON
    try {
      const raw = document.getElementById('nw-addon-groups-json');
      const parsed = raw ? JSON.parse(raw.textContent) : null;
      // Handle both string-encoded JSON and direct object
      this.data = typeof parsed === 'string' ? JSON.parse(parsed) : parsed;
    } catch (e) {
      console.warn('NwAddonPicker: Could not parse addon JSON', e);
      return;
    }

    if (!this.data || !this.data.groups || !this.data.groups.length) return;

    // Track selections: { groupIndex: optionIndex | null }
    this.selections = {};

    // Pre-select first option for required groups
    this.data.groups.forEach((group, gi) => {
      if (group.required && group.options && group.options.length) {
        this.selections[gi] = 0;
      } else {
        this.selections[gi] = null;
      }
    });

    this.render();
    this.bindEvents();
    this.broadcastChange();
  }

  /* ── Format cents → $X,XXX.XX ────────────────────── */
  fmt(cents) {
    const amount = (cents / 100).toFixed(2);
    const parts = amount.split('.');
    const integerPart = Number(parts[0]).toLocaleString();
    return `$${integerPart}.${parts[1]}`;
  }

  /* ── Short format for swatch label: +$X,XXX ──────── */
  fmtShort(cents) {
    const amount = Math.round(cents / 100);
    return `+$${amount.toLocaleString()}`;
  }

  /* ── Calculate total addon price in cents ─────────── */
  getTotal() {
    let total = 0;
    Object.entries(this.selections).forEach(([gi, oi]) => {
      if (oi !== null && oi !== undefined) {
        const option = this.data.groups[gi]?.options?.[oi];
        if (option) total += option.price;
      }
    });
    return total;
  }

  /* ── Get selected addons as cart properties ───────── */
  getProperties() {
    const props = {};
    Object.entries(this.selections).forEach(([gi, oi]) => {
      if (oi !== null && oi !== undefined) {
        const group = this.data.groups[gi];
        const option = group?.options?.[oi];
        if (group && option) {
          const key = `Addon: ${group.title}`;
          const val = `${option.title} (${this.fmt(option.price)})`;
          props[key] = val;
        }
      }
    });
    // Hidden property for total cents (underscore prefix hides from customer)
    props['_addon_total_cents'] = String(this.getTotal());
    return props;
  }

  /* ── Render all groups and cards ──────────────────── */
  render() {
    this.container.innerHTML = '';

    this.data.groups.forEach((group, gi) => {
      const groupEl = document.createElement('div');
      groupEl.className = 'nw-addon-group';
      groupEl.dataset.groupIndex = gi;
      groupEl.dataset.required = group.required ? 'true' : 'false';

      // Group header
      const header = document.createElement('div');
      header.className = 'nw-addon-group__header';

      const title = document.createElement('p');
      title.className = 'nw-addon-group__title';
      title.textContent = group.title;
      if (group.required) {
        const badge = document.createElement('span');
        badge.className = 'nw-addon-group__badge';
        badge.textContent = 'Required';
        title.appendChild(badge);
      }
      header.appendChild(title);

      if (group.description) {
        const desc = document.createElement('p');
        desc.className = 'nw-addon-group__desc';
        desc.textContent = group.description;
        header.appendChild(desc);
      }

      groupEl.appendChild(header);

      // Swatch cards
      const cards = document.createElement('div');
      cards.className = 'nw-addon-cards';
      cards.setAttribute('role', group.required ? 'radiogroup' : 'group');
      cards.setAttribute('aria-label', group.title);

      (group.options || []).forEach((option, oi) => {
        const card = document.createElement('button');
        card.type = 'button';
        card.className = 'nw-addon-card';
        card.dataset.groupIndex = gi;
        card.dataset.optionIndex = oi;
        card.setAttribute('role', group.required ? 'radio' : 'checkbox');
        card.setAttribute('aria-checked', this.selections[gi] === oi ? 'true' : 'false');
        card.setAttribute('aria-label', `${option.title} ${this.fmtShort(option.price)}`);

        if (this.selections[gi] === oi) {
          card.classList.add('is-selected');
        }

        // Card image
        if (option.image) {
          const imgWrap = document.createElement('div');
          imgWrap.className = 'nw-addon-card__img';
          const img = document.createElement('img');
          img.src = option.image;
          img.alt = option.title;
          img.loading = 'lazy';
          img.width = 200;
          img.height = 200;
          imgWrap.appendChild(img);
          card.appendChild(imgWrap);
        }

        // Card body (title + price)
        const body = document.createElement('div');
        body.className = 'nw-addon-card__body';

        const cardTitle = document.createElement('span');
        cardTitle.className = 'nw-addon-card__title';
        cardTitle.textContent = option.title;
        body.appendChild(cardTitle);

        if (option.description) {
          const cardDesc = document.createElement('span');
          cardDesc.className = 'nw-addon-card__desc';
          cardDesc.textContent = option.description;
          body.appendChild(cardDesc);
        }

        const cardPrice = document.createElement('span');
        cardPrice.className = 'nw-addon-card__price';
        cardPrice.textContent = this.fmtShort(option.price);
        body.appendChild(cardPrice);

        card.appendChild(body);

        // Checkmark indicator
        const check = document.createElement('span');
        check.className = 'nw-addon-card__check';
        check.innerHTML = '<svg viewBox="0 0 20 20" fill="none"><path d="M5 10l3.5 3.5L15 7" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/></svg>';
        card.appendChild(check);

        cards.appendChild(card);
      });

      groupEl.appendChild(cards);
      this.container.appendChild(groupEl);
    });
  }

  /* ── Bind click events on cards ───────────────────── */
  bindEvents() {
    this.container.addEventListener('click', (e) => {
      const card = e.target.closest('.nw-addon-card');
      if (!card) return;

      const gi = parseInt(card.dataset.groupIndex);
      const oi = parseInt(card.dataset.optionIndex);
      const group = this.data.groups[gi];
      if (!group) return;

      if (group.required) {
        // Radio behavior: must have exactly one selected
        this.selections[gi] = oi;
      } else {
        // Toggle behavior: click again to deselect
        this.selections[gi] = this.selections[gi] === oi ? null : oi;
      }

      this.updateCards(gi);
      this.broadcastChange();
    });
  }

  /* ── Update card visual states for a group ────────── */
  updateCards(gi) {
    const groupEl = this.container.querySelector(`[data-group-index="${gi}"]`);
    if (!groupEl) return;

    groupEl.querySelectorAll('.nw-addon-card').forEach(card => {
      const oi = parseInt(card.dataset.optionIndex);
      const selected = this.selections[gi] === oi;
      card.classList.toggle('is-selected', selected);
      card.setAttribute('aria-checked', selected ? 'true' : 'false');
    });
  }

  /* ── Dispatch event so NwVariantPicker can update price ─ */
  broadcastChange() {
    const event = new CustomEvent('nw:addons-changed', {
      bubbles: true,
      detail: {
        totalCents: this.getTotal(),
        properties: this.getProperties(),
        selections: { ...this.selections }
      }
    });
    document.dispatchEvent(event);
  }
}

/* ── Boot on DOM ready ──────────────────────────────── */
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => new NwAddonPicker());
} else {
  new NwAddonPicker();
}
