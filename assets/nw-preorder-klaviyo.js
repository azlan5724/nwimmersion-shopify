document.addEventListener('DOMContentLoaded', function () {
  document.body.addEventListener('click', function(e) {
    const btn = e.target.closest('.klaviyo_form_trigger');
    if (!btn) return;
    
    e.preventDefault();

    // 1. Gather selected product info
    let productTitle = document.querySelector('.nw-pdp-title')?.innerText || '';
    let hiddenFieldValue = productTitle;
    let selectedHtml = `<strong>${productTitle}</strong>`;

    // Wait, variant info:
    const selectedVariantSpan = document.querySelector('.nw-pdp-option__selected-val.value');
    if (selectedVariantSpan && selectedVariantSpan.innerText) {
      if (selectedVariantSpan.innerText !== "None") {
        hiddenFieldValue += ` | Variant: ${selectedVariantSpan.innerText}`;
        selectedHtml += `<br>Variant: ${selectedVariantSpan.innerText}`;
      }
    }

    // Addons info:
    const addonsSummaryLines = document.querySelectorAll('.nw-pdp-addon-summary__line');
    if (addonsSummaryLines.length > 0) {
      let addonArray = Array.from(addonsSummaryLines).map(line => line.innerText.replace(/\\n/g, ' ').trim());
      hiddenFieldValue += ` | Add-ons: ` + addonArray.join(', ');
      selectedHtml += `<br>Add-ons:<br><span style="padding-left: 10px;">- ` + addonArray.join('<br><span style="padding-left: 10px;">- ') + '</span>';
    }

    // Open Klaviyo Form Y8kvmz
    window._klOnsite = window._klOnsite || [];
    window._klOnsite.push(['openForm', 'Y8kvmz']);

    // Attempt to inject data into the Klaviyo form (since it loads async in an iframe / Shadow DOM / React DOM)
    let attempts = 0;
    const interval = setInterval(function () {
      attempts++;
      
      const klaviyoForm = document.querySelector('form[data-testid="klaviyo-form-Y8kvmz"]');
      if (!klaviyoForm) {
        if (attempts > 60) clearInterval(interval);
        return;
      }

      // We found the form. Grab the requested product field.
      // Usually named something like "Product Requested" or "Order"
      // If we don't find it, we just append visual HTML at least!
      const productField = klaviyoForm.querySelector('input[placeholder*="Product"]') || 
                           klaviyoForm.querySelector('textarea[placeholder*="Product"]') ||
                           klaviyoForm.querySelector('input[placeholder*="Order"]');
                           
      if (productField) {
        productField.value = hiddenFieldValue;
        productField.dispatchEvent(new Event('input', { bubbles: true }));
        productField.dispatchEvent(new Event('change', { bubbles: true }));

        const fieldWrapper = productField.closest('[data-testid="form-component"]');
        // Hide the actual input field so it stays quietly in the background
        if (fieldWrapper) fieldWrapper.style.display = 'none';
      }

      // Add a nice visual display so user sees what they selected inside the popup
      let display = klaviyoForm.querySelector('.preorder-product-display');
      if (!display) {
        display = document.createElement('div');
        display.className = 'preorder-product-display';
        display.style.margin = '10px 0 20px';
        display.style.padding = '14px';
        display.style.backgroundColor = '#f7f6f1';
        display.style.border = '1px solid #DFDCD7';
        display.style.borderRadius = '8px';
        display.style.fontSize = '14px';
        display.style.color = '#333';
        display.style.lineHeight = '1.4';
        
        const heading = klaviyoForm.querySelector('h1, h2, h3, h4, h5, h6');
        if (heading) {
          heading.insertAdjacentElement('afterend', display);
        } else {
          klaviyoForm.insertAdjacentElement('afterbegin', display);
        }
      }
      display.innerHTML = `<span style="display:block;margin-bottom:8px;font-size:12px;font-weight:600;text-transform:uppercase;color:#888;">Pre-Order Details</span>${selectedHtml}`;

      clearInterval(interval);
    }, 150);
  });
});
