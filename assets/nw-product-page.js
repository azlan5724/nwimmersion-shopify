/* =====================================================
   NW IMMERSION — Product Page JavaScript
   Handles: Gallery, Accordion, FAQ, Qty, Swatches,
            Star Rating, Sliders, Scroll Animations
   ===================================================== */
'use strict';

/* ────────────────────────────────────────────────────
   GALLERY — main image/video swap + thumbnail scroller
   ──────────────────────────────────────────────────── */
class NwGallery {
  constructor(el) {
    this.el       = el;
    this.mainImg  = el.querySelector('.nw-pdp-gallery__main-img');
    this.mainVid  = el.querySelector('.nw-pdp-gallery__main-video');
    this.thumbs   = Array.from(el.querySelectorAll('.nw-pdp-gallery__thumb'));
    this.mobileThumbs = Array.from(document.querySelectorAll('.nw-pdp-mobile-thumb'));
    this.current  = 0;

    this.thumbs.forEach((thumb, i) => {
      thumb.addEventListener('click', () => this.setActive(i));
    });

    // Mobile thumbnails
    this.mobileThumbs.forEach((thumb, i) => {
      thumb.addEventListener('click', () => this.setActive(i));
    });

    el.querySelector('.nw-pdp-gallery__prev')?.addEventListener('click', () => this.prev());
    el.querySelector('.nw-pdp-gallery__next')?.addEventListener('click', () => this.next());

    // Mobile navigation
    document.querySelector('.nw-pdp-mobile-prev')?.addEventListener('click', () => this.prev());
    document.querySelector('.nw-pdp-mobile-next')?.addEventListener('click', () => this.next());

    // Zoom lightbox (only for images)
    el.querySelector('.nw-pdp-gallery__zoom')?.addEventListener('click', () => this.openLightbox());

    // Click on main media area — images→zoom, videos→fullscreen play
    this.playOverlay = el.querySelector('.nw-pdp-gallery__play-overlay');
    this.mobilePlayOverlay = document.querySelector('.nw-pdp-mobile-play-overlay');

    el.querySelector('.nw-pdp-gallery__main')?.addEventListener('click', (e) => {
      if (e.target.closest('.nw-pdp-gallery__nav') || e.target.closest('.nw-pdp-gallery__zoom')) return;
      const thumb = this.thumbs[this.current];
      const mt = thumb?.dataset.mediaType || 'image';
      if (mt === 'video' || mt === 'external_video') {
        this.openVideoLightbox();
      } else {
        this.openLightbox();
      }
    });
    
    // Mobile image click → lightbox (only for images)
    document.getElementById('nw-mobile-main-img')?.addEventListener('click', () => {
      const thumb = this.thumbs[this.current];
      const mt = thumb?.dataset.mediaType || 'image';
      if (mt === 'image') {
        this.openLightbox();
        } else if (mt === 'video' || mt === 'external_video') {
        this.openVideoLightbox();
      }
    });
     // Mobile play overlay click → video popup
    this.mobilePlayOverlay?.addEventListener('click', () => {
      this.openVideoLightbox();
    });
    // Thumbnail scroll arrows
    this.thumbsContainer = el.querySelector('.nw-pdp-gallery__thumbs');
    this.arrowLeft  = el.querySelector('.nw-pdp-gallery__thumbs-arrow--left');
    this.arrowRight = el.querySelector('.nw-pdp-gallery__thumbs-arrow--right');
    if (this.thumbsContainer && this.arrowLeft && this.arrowRight) {
      this.arrowLeft.addEventListener('click', () => this._scrollThumbs(-1));
      this.arrowRight.addEventListener('click', () => this._scrollThumbs(1));
      this.thumbsContainer.addEventListener('scroll', () => this._updateArrows(), { passive: true });
      // Check on load and resize
      requestAnimationFrame(() => this._updateArrows());
      window.addEventListener('resize', () => this._updateArrows());
    }

    if (this.thumbs.length) this.setActive(0, true);
  }

  setActive(i, skipFade) {
    this.thumbs.forEach(t => t.classList.remove('is-active'));
    this.mobileThumbs.forEach(t => t.classList.remove('is-active'));
    const thumb = this.thumbs[i];
    const mobileThumb = this.mobileThumbs[i];
    if (!thumb) return;
    thumb.classList.add('is-active');
    if (mobileThumb) mobileThumb.classList.add('is-active');
    this.current = i;

    const mediaType = thumb.dataset.mediaType || 'image';

    if (mediaType === 'video' || mediaType === 'external_video') {
      /* -------------------------------------------------------
         Video media — show poster/preview image with play overlay.
         Clicking the overlay opens the video in a fullscreen popup.
         ------------------------------------------------------- */
      // Stop any playing video / iframe
      if (this.mainVid) { this.mainVid.pause(); this.mainVid.removeAttribute('src'); this.mainVid.classList.remove('is-active'); }
      const oldIframe = this.el.querySelector('.nw-pdp-gallery__main-iframe');
      if (oldIframe) { oldIframe.classList.remove('is-active'); oldIframe.src = ''; }

      // Show the thumbnail preview image as the main image (poster)
      const posterSrc = thumb.querySelector('img')?.getAttribute('src');
      if (posterSrc && this.mainImg) {
        if (skipFade) {
          this.mainImg.src = posterSrc;
          // Sync mobile duplicate image immediately
          const mobileImg = document.getElementById('nw-mobile-main-img');
          if (mobileImg) {
            mobileImg.src = posterSrc;
            mobileImg.alt = this.mainImg.alt;
          }
        } else {
          this.mainImg.style.opacity = '0';
          setTimeout(() => { 
            this.mainImg.src = posterSrc; 
            this.mainImg.style.opacity = '1';
            // Sync mobile duplicate image after update
            const mobileImg = document.getElementById('nw-mobile-main-img');
            if (mobileImg) {
              mobileImg.src = posterSrc;
              mobileImg.alt = this.mainImg.alt;
            }
          }, 180);
        }
        this.mainImg.classList.remove('is-hidden');
      }

      // Show the play overlay button
      if (this.playOverlay) this.playOverlay.style.display = '';
      if (this.mobilePlayOverlay) this.mobilePlayOverlay.style.display = '';

    } else {
      // Image — hide video, hide play overlay, show image
      if (this.mainVid) {
        this.mainVid.classList.remove('is-active');
        this.mainVid.pause();
        this.mainVid.removeAttribute('src');
      }
      // Hide any external video iframe
      const iframe = this.el.querySelector('.nw-pdp-gallery__main-iframe');
      if (iframe) { iframe.classList.remove('is-active'); iframe.src = ''; }
      // Hide play overlay
      if (this.playOverlay) this.playOverlay.style.display = 'none';
      if (this.mobilePlayOverlay) this.mobilePlayOverlay.style.display = 'none';
      if (this.mainImg) this.mainImg.classList.remove('is-hidden');
      const src = thumb.querySelector('img')?.getAttribute('src');
      if (src && this.mainImg) {
        if (skipFade) {
          this.mainImg.src = src;
          // Sync mobile duplicate image immediately
          const mobileImg = document.getElementById('nw-mobile-main-img');
          if (mobileImg) {
            mobileImg.src = src;
            mobileImg.alt = this.mainImg.alt;
          }
          return;
        }
        this.mainImg.style.opacity = '0';
        setTimeout(() => {
          const hiResSrc = src.replace(/(_\d+x\d+)\./i, () => '.');
          this.mainImg.src = hiResSrc || src;
          this.mainImg.style.opacity = '1';
          // Sync mobile duplicate image after update
          const mobileImg = document.getElementById('nw-mobile-main-img');
          if (mobileImg) {
            mobileImg.src = hiResSrc || src;
            mobileImg.alt = this.mainImg.alt;
          }
        }, 180);
      }
    }

    // Scroll active thumbnail into view
    if (this.thumbsContainer) {
      thumb.scrollIntoView({ behavior: 'smooth', inline: 'nearest', block: 'nearest' });
    }
    
    // Scroll active mobile thumbnail into view
    if (mobileThumb) {
      mobileThumb.scrollIntoView({ behavior: 'smooth', inline: 'nearest', block: 'nearest' });
    }
  }

  prev() {
    const n = this.thumbs.length;
    this.setActive((this.current - 1 + n) % n);
  }

  next() {
    const n = this.thumbs.length;
    this.setActive((this.current + 1) % n);
  }

  _scrollThumbs(dir) {
    if (!this.thumbsContainer) return;
    const scrollAmount = this.thumbsContainer.clientWidth * 0.6;
    this.thumbsContainer.scrollBy({ left: dir * scrollAmount, behavior: 'smooth' });
  }

  _updateArrows() {
    if (!this.thumbsContainer || !this.arrowLeft || !this.arrowRight) return;
    const { scrollLeft, scrollWidth, clientWidth } = this.thumbsContainer;
    const canScrollLeft  = scrollLeft > 2;
    const canScrollRight = scrollLeft + clientWidth < scrollWidth - 2;
    this.arrowLeft.classList.toggle('is-visible', canScrollLeft);
    this.arrowRight.classList.toggle('is-visible', canScrollRight);
  }

  openLightbox() {
    // Don't open lightbox for videos
    const thumb = this.thumbs[this.current];
    const mediaType = thumb?.dataset.mediaType || 'image';
    if (mediaType !== 'image') return;

    let lb = document.querySelector('.nw-gallery-lightbox');
    if (!lb) {
      lb = document.createElement('div');
      lb.className = 'nw-gallery-lightbox';
      lb.innerHTML = `
        <button class="nw-gallery-lightbox__close" aria-label="Close">&times;</button>
        <button class="nw-gallery-lightbox__prev" aria-label="Previous image">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
            <polyline points="15 18 9 12 15 6"/>
          </svg>
        </button>
        <button class="nw-gallery-lightbox__next" aria-label="Next image">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
            <polyline points="9 18 15 12 9 6"/>
          </svg>
        </button>
        <img src="" alt="">
      `;
      document.body.appendChild(lb);
         
      // Close lightbox listeners

      lb.addEventListener('click', (e) => {
        if (e.target === lb || e.target.closest('.nw-gallery-lightbox__close')) {
          lb.classList.remove('is-open');
        }
      });
          
      // Navigation listeners
      const prevBtn = lb.querySelector('.nw-gallery-lightbox__prev');
      const nextBtn = lb.querySelector('.nw-gallery-lightbox__next');
      
      prevBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        this.lightboxPrevious();
      });
      
      nextBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        this.lightboxNext();
      });
      
      // Keyboard navigation
      document.addEventListener('keydown', (e) => {
        if (!lb.classList.contains('is-open')) return;
        if (e.key === 'ArrowLeft') this.lightboxPrevious();
        if (e.key === 'ArrowRight') this.lightboxNext();
        if (e.key === 'Escape') lb.classList.remove('is-open');
      });
    }
    
    this.updateLightboxImage();
    this.updateLightboxNavigation();
    lb.classList.add('is-open');
  }

  /* ── Lightbox navigation methods ── */
  lightboxPrevious() {
    const newIndex = this.current > 0 ? this.current - 1 : this.thumbs.length - 1;
    this.setActive(newIndex);
    this.handleLightboxMediaType();
  }

  lightboxNext() {
    const newIndex = this.current < this.thumbs.length - 1 ? this.current + 1 : 0;
    this.setActive(newIndex);
    this.handleLightboxMediaType();
  }

  handleLightboxMediaType() {
    const currentThumb = this.thumbs[this.current];
    const mediaType = currentThumb?.dataset.mediaType || 'image';
    
    if (mediaType === 'video' || mediaType === 'external_video') {
      // Close lightbox and open video popup for videos
      const lb = document.querySelector('.nw-gallery-lightbox');
      if (lb) lb.classList.remove('is-open');
      this.openVideoLightbox();
    } else {
      // Continue with image lightbox for images
      this.updateLightboxImage();
      this.updateLightboxNavigation();
    }
  }

  updateLightboxImage() {
    const lb = document.querySelector('.nw-gallery-lightbox');
    if (!lb) return;
    
    const img = lb.querySelector('img');
    const currentThumb = this.thumbs[this.current];
    
    if (img && currentThumb) {
      const fullSizeSrc = currentThumb.dataset.fullSize || currentThumb.querySelector('img')?.getAttribute('src');
      img.src = fullSizeSrc || '';
    }
  }

  updateLightboxNavigation() {
    const lb = document.querySelector('.nw-gallery-lightbox');
    if (!lb) return;
    
    const prevBtn = lb.querySelector('.nw-gallery-lightbox__prev');
    const nextBtn = lb.querySelector('.nw-gallery-lightbox__next');
    
    // Hide navigation if only one image
    if (this.thumbs.length <= 1) {
      prevBtn.style.display = 'none';
      nextBtn.style.display = 'none';
    } else {
      prevBtn.style.display = '';
      nextBtn.style.display = '';
    }
  }
 

  /* ── Fullscreen video popup ── */
  openVideoLightbox() {
    const thumb = this.thumbs[this.current];
    if (!thumb) return;
    const mediaType = thumb.dataset.mediaType;
    const videoUrl  = thumb.dataset.videoUrl;
    const videoHost = thumb.dataset.videoHost;
    if (!videoUrl) return;

    // Create or reuse video-lightbox overlay
    let vl = document.querySelector('.nw-video-lightbox');
    if (!vl) {
      vl = document.createElement('div');
      vl.className = 'nw-video-lightbox';
      vl.innerHTML = `
        <button class="nw-video-lightbox__close" aria-label="Close">&times;</button>
        <button class="nw-video-lightbox__prev" aria-label="Previous media">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
            <polyline points="15 18 9 12 15 6"/>
          </svg>
        </button>
        <button class="nw-video-lightbox__next" aria-label="Next media">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
            <polyline points="9 18 15 12 9 6"/>
          </svg>
        </button>
        <div class="nw-video-lightbox__holder"></div>
      `;
      document.body.appendChild(vl);
      
      // Navigation listeners for video lightbox
      const prevBtn = vl.querySelector('.nw-video-lightbox__prev');
      const nextBtn = vl.querySelector('.nw-video-lightbox__next');
      
      prevBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        this.videoLightboxPrevious();
      });
      
      nextBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        this.videoLightboxNext();
      });
      
      // Close on backdrop or × click
      vl.addEventListener('click', (e) => {
        const t = /** @type {HTMLElement} */ (e.target);
        if (t === vl || t.closest('.nw-video-lightbox__close')) {
          vl.classList.remove('is-open');
          const h = vl.querySelector('.nw-video-lightbox__holder');
          if (h) h.innerHTML = '';
        }
      });
      // Close on Escape
      document.addEventListener('keydown', (e) => {
        if (!vl.classList.contains('is-open')) return;
        if (e.key === 'Escape') {
          vl.classList.remove('is-open');
          const h = vl.querySelector('.nw-video-lightbox__holder');
          if (h) h.innerHTML = '';
        }
        if (e.key === 'ArrowLeft') this.videoLightboxPrevious();
        if (e.key === 'ArrowRight') this.videoLightboxNext();
      });
    }

    const holder = vl.querySelector('.nw-video-lightbox__holder');
    holder.innerHTML = '';

    if (mediaType === 'video') {
      // Shopify-hosted video — <video> element
      const vid = document.createElement('video');
      vid.src = videoUrl;
      vid.controls = true;
      vid.autoplay = true;
      vid.playsInline = true;
      vid.style.cssText = 'max-width:100%;max-height:90vh;border-radius:8px;';
      holder.appendChild(vid);
    } else {
      // External (YouTube / Vimeo) — iframe
      let embedSrc = '';
      if (videoHost === 'youtube') {
        embedSrc = `https://www.youtube.com/embed/${videoUrl}?autoplay=1&rel=0`;
      } else if (videoHost === 'vimeo') {
        embedSrc = `https://player.vimeo.com/video/${videoUrl}?autoplay=1`;
      }
      if (embedSrc) {
        const iframe = document.createElement('iframe');
        iframe.src = embedSrc;
        iframe.setAttribute('allowfullscreen', '');
        iframe.setAttribute('allow', 'autoplay; encrypted-media');
        iframe.style.cssText = 'width:min(90vw,1100px);height:min(70vh,620px);border:none;border-radius:8px;';
        holder.appendChild(iframe);
      }
    }

    vl.classList.add('is-open');
    this.updateVideoLightboxNavigation();
  }

  /* ── Video lightbox navigation methods ── */
  videoLightboxPrevious() {
    const newIndex = this.current > 0 ? this.current - 1 : this.thumbs.length - 1;
    this.setActive(newIndex);
    this.handleVideoLightboxMediaType();
  }

  videoLightboxNext() {
    const newIndex = this.current < this.thumbs.length - 1 ? this.current + 1 : 0;
    this.setActive(newIndex);
    this.handleVideoLightboxMediaType();
  }

  handleVideoLightboxMediaType() {
    const currentThumb = this.thumbs[this.current];
    const mediaType = currentThumb?.dataset.mediaType || 'image';
    
    if (mediaType === 'video' || mediaType === 'external_video') {
      // Update video content in video lightbox
      this.updateVideoContent();
      this.updateVideoLightboxNavigation();
    } else {
      // Close video lightbox and open image lightbox for images
      const vl = document.querySelector('.nw-video-lightbox');
      if (vl) {
        vl.classList.remove('is-open');
        const h = vl.querySelector('.nw-video-lightbox__holder');
        if (h) h.innerHTML = '';
      }
      this.openLightbox();
    }
  }

  updateVideoContent() {
    const vl = document.querySelector('.nw-video-lightbox');
    if (!vl) return;
    
    const thumb = this.thumbs[this.current];
    const mediaType = thumb?.dataset.mediaType;
    const videoUrl = thumb?.dataset.videoUrl;
    const videoHost = thumb?.dataset.videoHost;
    
    if (!videoUrl) return;
    
    const holder = vl.querySelector('.nw-video-lightbox__holder');
    holder.innerHTML = '';

    if (mediaType === 'video') {
      // Shopify-hosted video
      const vid = document.createElement('video');
      vid.src = videoUrl;
      vid.controls = true;
      vid.autoplay = true;
      vid.playsInline = true;
      vid.style.cssText = 'max-width:100%;max-height:90vh;border-radius:8px;';
      holder.appendChild(vid);
    } else {
      // External (YouTube / Vimeo)
      let embedSrc = '';
      if (videoHost === 'youtube') {
        embedSrc = `https://www.youtube.com/embed/${videoUrl}?autoplay=1&rel=0`;
      } else if (videoHost === 'vimeo') {
        embedSrc = `https://player.vimeo.com/video/${videoUrl}?autoplay=1`;
      }
      if (embedSrc) {
        const iframe = document.createElement('iframe');
        iframe.src = embedSrc;
        iframe.setAttribute('allowfullscreen', '');
        iframe.setAttribute('allow', 'autoplay; encrypted-media');
        iframe.style.cssText = 'width:min(90vw,1100px);height:min(70vh,620px);border:none;border-radius:8px;';
        holder.appendChild(iframe);
      }
    }
  }

  updateVideoLightboxNavigation() {
    const vl = document.querySelector('.nw-video-lightbox');
    if (!vl) return;
    
    const prevBtn = vl.querySelector('.nw-video-lightbox__prev');
    const nextBtn = vl.querySelector('.nw-video-lightbox__next');
    
    // Hide navigation if only one media item
    if (this.thumbs.length <= 1) {
      prevBtn.style.display = 'none';
      nextBtn.style.display = 'none';
    } else {
      prevBtn.style.display = '';
      nextBtn.style.display = '';
    }
  }
}


/* ────────────────────────────────────────────────────
   ACCORDION — product info blocks
   ──────────────────────────────────────────────────── */
/**
 * @param {HTMLElement} item
 */
function scrollToAccordionItemTop(item) {
  if (!(item instanceof HTMLElement)) return;

  // Respect reduced motion and account for sticky header height.
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const headerOffset = parseFloat(getComputedStyle(document.body).getPropertyValue('--header-group-height')) || 0;
  const targetOffset = headerOffset + 12;

  // A small delay allows the accordion's opening animation to establish.
  setTimeout(() => {
    const targetY = item.getBoundingClientRect().top + window.scrollY - targetOffset;
    if (Math.abs(window.scrollY - targetY) <= 2) return;

    if (prefersReducedMotion) {
      window.scrollTo(0, targetY);
      return;
    }

    // Custom smooth scroll animation for precise control over speed and easing
    const startY = window.scrollY;
    const distance = targetY - startY;
    const duration = 600; // Animation duration in milliseconds (increase for slower scroll)
    let startTime = null;

    // Easing function (easeInOutCubic) for a professional feel
    function easeInOutCubic(t) {
      return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
    }

    function smoothScroll(currentTime) {
      if (startTime === null) startTime = currentTime;
      const timeElapsed = currentTime - startTime;
      const progress = Math.min(timeElapsed / duration, 1);
      
      const ease = easeInOutCubic(progress);
      window.scrollTo(0, startY + (distance * ease));

      if (timeElapsed < duration) {
        requestAnimationFrame(smoothScroll);
      }
    }

    requestAnimationFrame(smoothScroll);
  }, 120);
}

/**
 * @param {HTMLElement} item
 * @param {string} contentSelector
 */
function closeAccordionItemInstantly(item, contentSelector) {
  if (!(item instanceof HTMLElement)) return;

  const content = item.querySelector(contentSelector);
  if (!(content instanceof HTMLElement)) {
    item.classList.remove('is-open');
    return;
  }

  const previousInlineTransition = content.style.transition;
  content.style.transition = 'none';
  item.classList.remove('is-open');
  // Force a style flush so the transition-less close state is committed.
  void content.offsetHeight;
  content.style.transition = previousInlineTransition;
}

class NwAccordion {
  constructor(el) {
    this.el    = el;
    this.el.style.overflowAnchor = 'none';
    this.items = Array.from(el.querySelectorAll('.nw-pdp-accordion__item'));

    this.items.forEach(item => {
      item.querySelector('.nw-pdp-accordion__trigger')
        ?.addEventListener('click', () => this.toggle(item));
    });
  }

  toggle(item) {
    const isOpen = item.classList.contains('is-open');
    if (isOpen) {
      item.classList.remove('is-open');
      return;
    }

    const currentOpen = this.items.find(i => i.classList.contains('is-open'));
    if (currentOpen && currentOpen !== item) {
      closeAccordionItemInstantly(currentOpen, '.nw-pdp-accordion__content');
    }

    this.items.forEach(i => {
      if (i !== item) i.classList.remove('is-open');
    });

    item.classList.add('is-open');
    scrollToAccordionItemTop(item);
  }
}

class NwAccordionZoom {
  constructor(container) {
    const list = container ? container.querySelectorAll(".nw-pdp-accordion__split-images") : document.querySelectorAll(".nw-pdp-accordion__split-images");
    
    list.forEach((group) => {
      const triggers = Array.from(group.querySelectorAll(".nw-zoom-trigger"));
      
      triggers.forEach((trigger, index) => {
        trigger.addEventListener("click", (e) => {
          e.preventDefault();
          e.stopPropagation();

          this.openPopup(triggers, index);
        });
      });
    });
  }

  openPopup(triggers, currentIndex) {
    let popup = document.querySelector(".nw-accordion-lightbox");
    if (!popup) {
      popup = document.createElement("div");
      popup.className = "nw-gallery-lightbox nw-accordion-lightbox";
      popup.innerHTML = `
        <button class="nw-gallery-lightbox__close" aria-label="Close" type="button" style="z-index:99999;">&times;</button>
        <button class="nw-gallery-lightbox__prev" aria-label="Previous image" type="button" style="z-index:99999;">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
            <polyline points="15 18 9 12 15 6"/>
          </svg>
        </button>
        <button class="nw-gallery-lightbox__next" aria-label="Next image" type="button" style="z-index:99999;">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
            <polyline points="9 18 15 12 9 6"/>
          </svg>
        </button>
        <img src="" alt="Zoomed Specification" style="position:relative; z-index:99998; object-fit: contain; max-width: 90vw; max-height: 90vh;">
      `;
      document.body.appendChild(popup);

      // Close events
      const closePopup = () => popup.classList.remove("is-open");

      popup.addEventListener("click", (e) => {
        if (e.target === popup || e.target.closest(".nw-gallery-lightbox__close")) {
          closePopup();
        }
      });
    }

    this.currentTriggers = triggers;
    this.currentIndex = currentIndex;

    const popupEl = popup;
    const imgEl = popupEl.querySelector("img");
    const prevBtn = popupEl.querySelector(".nw-gallery-lightbox__prev");
    const nextBtn = popupEl.querySelector(".nw-gallery-lightbox__next");

    // Remove old listeners to prevent multiple fires
    const newPrevBtn = prevBtn.cloneNode(true);
    const newNextBtn = nextBtn.cloneNode(true);
    prevBtn.replaceWith(newPrevBtn);
    nextBtn.replaceWith(newNextBtn);

    const updateImage = () => {
      const trigger = this.currentTriggers[this.currentIndex];
      const url = trigger.dataset.zoomImg || trigger.getAttribute("data-zoom-img");
      if (imgEl && url) imgEl.src = url;

      if (this.currentTriggers.length > 1) {
        newPrevBtn.style.display = "";
        newNextBtn.style.display = "";
      } else {
        newPrevBtn.style.display = "none";
        newNextBtn.style.display = "none";
      }
    };

    const showPrev = (e) => {
      if (e) { e.preventDefault(); e.stopPropagation(); }
      this.currentIndex = (this.currentIndex > 0) ? this.currentIndex - 1 : this.currentTriggers.length - 1;
      updateImage();
    };

    const showNext = (e) => {
      if (e) { e.preventDefault(); e.stopPropagation(); }
      this.currentIndex = (this.currentIndex < this.currentTriggers.length - 1) ? this.currentIndex + 1 : 0;
      updateImage();
    };

    // Reattach listeners
    newPrevBtn.addEventListener("click", showPrev);
    newNextBtn.addEventListener("click", showNext);

    // Keyboard controls
    const handleKeydown = (e) => {
      if (!popupEl.classList.contains("is-open")) {
        document.removeEventListener("keydown", handleKeydown);
        return;
      }
      if (e.key === "Escape") {
        popupEl.classList.remove("is-open");
      } else if (e.key === "ArrowLeft" && this.currentTriggers.length > 1) {
        showPrev();
      } else if (e.key === "ArrowRight" && this.currentTriggers.length > 1) {
        showNext();
      }
    };
    document.addEventListener("keydown", handleKeydown);

    updateImage();

    setTimeout(() => {
      popupEl.classList.add("is-open");
    }, 50);
  }
}


/* ────────────────────────────────────────────────────
   QUANTITY SELECTOR
   ──────────────────────────────────────────────────── */
class NwQty {
  constructor(el) {
    this.display  = el.querySelector('.nw-pdp-qty__val');
    this.hidden   = document.getElementById('nw-qty-input');
    this.min      = parseInt(this.display?.dataset.min || '1');
    this.max      = parseInt(this.display?.dataset.max || '99');
    this.val      = this.min;

    el.querySelector('[data-qty-minus]')?.addEventListener('click', () => this.change(-1));
    el.querySelector('[data-qty-plus]')?.addEventListener('click', () => this.change(1));
  }

  change(delta) {
    const next = this.val + delta;
    if (next < this.min || next > this.max) return;
    this.val = next;
    if (this.display)  this.display.textContent = this.val;
    if (this.hidden)   this.hidden.value = this.val;
  }
}

/* ────────────────────────────────────────────────────
   VARIANT SWATCH PICKER
   ──────────────────────────────────────────────────── */
class NwVariantPicker {
  constructor(el) {
    this.formEl       = el;
    this.variantInput = document.getElementById('nw-variant-id');
    this.priceEl      = document.querySelector('.nw-pdp-price-current');
    this.compareEl    = document.querySelector('.nw-pdp-price-compare');
    this.saveEl       = document.querySelector('.nw-pdp-price-save');
    this.atcBtn       = document.querySelector('.nw-pdp-atc-btn');
    this.galleryEl    = document.querySelector('.nw-pdp-gallery');

    // Load variants JSON
    try {
      const raw = document.getElementById('nw-variants-json');
      this.variants = raw ? JSON.parse(raw.textContent) : [];
    } catch(e) {
      this.variants = [];
    }

    // Track selected options {position: value}
    this.selected = {};

    // Initialise with the first selected values
    el.querySelectorAll('.nw-pdp-swatch.is-selected').forEach(s => {
      const pos = s.dataset.optionPos;
      const val = s.dataset.optionVal;
      if (pos) this.selected[pos] = val;
    });

    // Attach events to all swatches
    el.querySelectorAll('.nw-pdp-swatch').forEach(sw => {
      sw.addEventListener('click', () => {
        const group = sw.closest('.nw-pdp-swatches');
        group?.querySelectorAll('.nw-pdp-swatch').forEach(s => s.classList.remove('is-selected'));
        sw.classList.add('is-selected');
        this.selected[sw.dataset.optionPos] = sw.dataset.optionVal;
        // Update the selected value label next to the option name
        const valLabel = this.formEl.querySelector('.nw-pdp-option__selected-val[data-option-pos="' + sw.dataset.optionPos + '"]');
        if (valLabel) {
          if (sw.dataset.optionVal === 'None') {
            valLabel.style.display = 'none';
          } else {
            valLabel.style.display = '';
            valLabel.textContent = sw.dataset.optionVal;
          }
        }
        this.syncVariant();
      });
    });

    this.syncVariant();
  }

  syncVariant() {
    // Match selected options to a variant
    const match = this.variants.find(v => {
      return Object.entries(this.selected).every(([pos, val]) => {
        const idx = parseInt(pos) - 1;
        return v.options[idx] === val;
      });
    });

    if (!match) return;

    // Update variant ID in form
    if (this.variantInput) this.variantInput.value = match.id;

    // Update price with comma formatting and two decimal places
    const fmt = (cents) => {
      // Convert to a number, then format it to two decimal places
      const amount = (cents / 100).toFixed(2); // Always two decimal places
      const parts = amount.split('.'); // Split the amount into integer and decimal parts

      // Add commas to the integer part (before the decimal)
      const integerPart = Number(parts[0]).toLocaleString();

      // Return the formatted amount with the decimal part
      return window.Shopify?.currency?.active === 'USD'
        ? `$${integerPart}.${parts[1]}`
        : `$${integerPart}.${parts[1]}`;
    };

    // Check if the price element exists and match.price is available
    if (this.priceEl && match.price) {
      this.priceEl.textContent = fmt(match.price);
    }

    // Check if the compare price element exists and match.compare_at_price is available
    if (this.compareEl) {
      const hasCompare = match.compare_at_price && match.compare_at_price > match.price;
      this.compareEl.textContent = hasCompare ? fmt(match.compare_at_price) : '';
      this.compareEl.style.display = hasCompare ? '' : 'none';
    }

    // Check if the save element exists and there are savings
    if (this.saveEl) {
      const hasSavings = match.compare_at_price && match.compare_at_price > match.price;
      this.saveEl.textContent = hasSavings ? `Save ${fmt(match.compare_at_price - match.price)}` : '';
      this.saveEl.style.display = hasSavings ? '' : 'none';
    }

    // Update ATC button
    if (this.atcBtn) {
      const avail = match.available;
      this.atcBtn.disabled = !avail;

      // Preserve the price <span> inside the button
      const atcPriceSpan = this.atcBtn.querySelector('[data-nw-atc-price]');
      if (avail) {
        // Keep text + price span
        const baseText = this.atcBtn.getAttribute('data-base-text') || 'Add to Cart';
        this.atcBtn.textContent = '';
        this.atcBtn.append(baseText);
        if (atcPriceSpan) {
          this.atcBtn.appendChild(atcPriceSpan);
          // Update the price with the new variant price (addon picker will re-run too)
          atcPriceSpan.innerHTML = ' <span class="nw-pdp-atc-sep"> &middot;</span> ' + fmt(match.price);
        }
      } else {
        this.atcBtn.textContent = 'Sold Out';
      }
    }

    // Update gallery if variant has a featured image
    if (match.featured_image && this.galleryEl) {
      const gallery = this.galleryEl._nwGalleryInstance;
      if (gallery) {
        const thumbIdx = gallery.thumbs.findIndex(t => {
          const img = t.querySelector('img');
          return img && img.src.includes(match.featured_image.id);
        });
        if (thumbIdx > -1) gallery.setActive(thumbIdx);
      }
            
      // Also update mobile duplicate image
      const mobileImg = document.getElementById('nw-mobile-main-img');
      if (mobileImg) {
        mobileImg.src = match.featured_image.preview_image?.url || match.featured_image.url;
        mobileImg.alt = match.featured_image.alt || match.title || '';
      }
    }
  }
}

/* ────────────────────────────────────────────────────
   STAR RATING (review form)
   ──────────────────────────────────────────────────── */
class NwStarRating {
  constructor(el) {
    this.stars  = Array.from(el.querySelectorAll('.nw-pdp-star-rating-display svg'));
    this.input  = el.querySelector('[name="rating"]');
    this.rating = 0;

    this.stars.forEach((star, i) => {
      star.addEventListener('mouseenter', () => this.highlight(i + 1));
      star.addEventListener('mouseleave', () => this.highlight(this.rating));
      star.addEventListener('click',      () => this.select(i + 1));
    });
  }

  highlight(n) {
    this.stars.forEach((s, i) => {
      s.classList.toggle('is-hover',   i < n && !this.rating);
      s.classList.toggle('is-active',  i < this.rating);
    });
    // On hover, colour up to n
    this.stars.forEach((s, i) => {
      s.classList.toggle('is-hover',  i < n);
    });
  }

  select(n) {
    this.rating = n;
    this.stars.forEach((s, i) => {
      s.classList.toggle('is-active', i < n);
      s.classList.remove('is-hover');
    });
    if (this.input) this.input.value = n;
  }
}

/* ────────────────────────────────────────────────────
   STORIES SLIDER (testimonials prev/next)
   ──────────────────────────────────────────────────── */
class NwStoriesSlider {
  constructor(el) {
    this.el    = el;
    this.cards = Array.from(el.querySelectorAll('.nw-pdp-review-card'));
    this.idx   = 0;

    el.querySelector('[data-stories-prev]')?.addEventListener('click', () => this.go(-1));
    el.querySelector('[data-stories-next]')?.addEventListener('click', () => this.go(1));

    let resizeTimer;
    window.addEventListener('resize', () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => this.render(), 150);
    });

    this.render();
  }

  perPage() {
    if (window.innerWidth < 768)  return 1;
    if (window.innerWidth < 1200) return 2;
    return 3;
  }

  go(dir) {
    const pp  = this.perPage();
    const max = Math.ceil(this.cards.length / pp) - 1;
    this.idx  = Math.max(0, Math.min(this.idx + dir, max));
    this.render();
  }

  render() {
    const pp    = this.perPage();
    const start = this.idx * pp;
    this.cards.forEach((card, i) => {
      card.style.display = (i >= start && i < start + pp) ? '' : 'none';
    });
  }
}

/* ────────────────────────────────────────────────────
   RELATED PRODUCTS SLIDER
   ──────────────────────────────────────────────────── */
class NwRelatedSlider {
  constructor(el) {
    this.el    = el;
    this.cards = Array.from(el.querySelectorAll('.nw-pdp-product-card'));
    this.idx   = 0;

    el.querySelector('[data-related-prev]')?.addEventListener('click', () => this.go(-1));
    el.querySelector('[data-related-next]')?.addEventListener('click', () => this.go(1));

    let resizeTimer;
    window.addEventListener('resize', () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => this.render(), 150);
    });

    this.render();
  }

  perPage() {
    if (window.innerWidth < 768)  return 1;
    if (window.innerWidth < 1200) return 2;
    return 3;
  }

  go(dir) {
    const pp  = this.perPage();
    const max = Math.ceil(this.cards.length / pp) - 1;
    this.idx  = Math.max(0, Math.min(this.idx + dir, max));
    this.render();
  }

  render() {
    const pp    = this.perPage();
    const start = this.idx * pp;
    this.cards.forEach((card, i) => {
      card.style.display = (i >= start && i < start + pp) ? '' : 'none';
    });
  }
}

/* ────────────────────────────────────────────────────
   SCROLL FADE-UP ANIMATIONS (IntersectionObserver)
   Progressive-enhancement: elements are visible by
   default.  We add .nw-anim-ready to <body> first so
   CSS can hide them, then observe with IO.
   If this class never runs, content stays visible.
   ──────────────────────────────────────────────────── */
class NwScrollAnim {
  constructor() {
    const els = document.querySelectorAll('.nw-fade-up');
    if (!els.length) return;

    // Signal that JS is ready — CSS will now hide .nw-fade-up
    document.body.classList.add('nw-anim-ready');

    const obs = new IntersectionObserver((entries) => {
      entries.forEach(e => {
        if (e.isIntersecting) {
          e.target.classList.add('is-visible');
          obs.unobserve(e.target);
        }
      });
    }, { threshold: 0.08, rootMargin: '0px 0px -20px 0px' });

    els.forEach(el => obs.observe(el));
  }
}

/* ────────────────────────────────────────────────────
   ADD TO CART — AJAX submission with feedback
   Adds main product + any selected add-on products
   as separate cart items so each has its own price.
   ──────────────────────────────────────────────────── */
class NwAddToCart {
  constructor(formEl) {
    this.form   = formEl;
    this.btn    = formEl.querySelector('.nw-pdp-atc-btn');
    this.atcPriceSpan = this.btn?.querySelector('[data-nw-atc-price]');
    this.origLabel = 'Add to Cart';

    // Capture the text label without the price span
    if (this.btn) {
      const clone = this.btn.cloneNode(true);
      const priceInClone = clone.querySelector('[data-nw-atc-price]');
      if (priceInClone) priceInClone.remove();
      this.origLabel = clone.textContent.trim() || 'Add to Cart';
    }

    formEl.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!this.btn || this.btn.disabled) return;

      this.btn.disabled    = true;
      this._setBtnText('Adding…', false);


      try {
        // ── Build the items array ──
        const items = [];

        // 1. Main product
        const variantId = formEl.querySelector('#nw-variant-id')?.value;
        const qtyEl     = formEl.querySelector('.nw-pdp-qty__val');
        const qty       = parseInt(qtyEl?.textContent, 10) || 1;

        if (!variantId) throw new Error('No variant selected');

        // Collect add-on names as a summary property on the main product
        const addonSummaryParts = [];
        const addonContainer    = formEl.querySelector('[data-nw-addons]');


        // Generate a unique bundle ID so main + addon items are linked
        // even when the same product is added multiple times with different addons
        const bundleId = Date.now().toString(36) + Math.random().toString(36).slice(2, 7);


        if (addonContainer) {
          addonContainer.querySelectorAll('[data-nw-addon-group]').forEach(group => {
            const label    = group.dataset.nwAddonLabel || '';
            const selected = group.querySelector('[data-nw-addon-option].is-selected');
            if (!selected) return;

            const title     = selected.dataset.addonTitle || '';
            const addonVarId = selected.dataset.addonVariantId || '';

            if (title && title !== 'None' && addonVarId) {
              // Read discount % from data attribute (set by Liquid from metaobjects)
              const discPct = parseInt(selected.dataset.addonDiscountPct, 10) || 0;

              const addonProps = /** @type {Record<string, string>} */ ({
                '_bundled_with': formEl.closest('.nw-pdp-main')?.querySelector('.nw-pdp-title')?.textContent?.trim() || 'Main Product',
                '_addon_discount_pct': String(discPct),
                '_bundle_id': bundleId
              });

              // Add add-on product as a separate cart item
              items.push({
                id: parseInt(addonVarId, 10),
                quantity: qty,
                properties: addonProps
              });
              addonSummaryParts.push(title);
            }
          });
        }

        // Build main product properties
        const mainProperties = {};
        if (addonSummaryParts.length > 0) {
          mainProperties['Selected Add-ons'] = addonSummaryParts.join(' | ');
          mainProperties['_bundle_id'] = bundleId;
        }

        // Main product item (always first)
        items.unshift({
          id: parseInt(variantId, 10),
          quantity: qty,
          properties: mainProperties
        });

        // ── POST all items at once ──
        const res = await fetch('/cart/add.js', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ items })
        });

        if (!res.ok) {
          const errData = await res.json().catch(() => ({}));
          throw new Error(errData.description || 'Cart error');
        }

        
        this._setBtnText('Added ✓', false);
        this.btn.style.background = '#3d4e42';

          // Update cart count globally
        try {
          const cartRes  = await fetch('/cart.js');
          const cartData = await cartRes.json();
          document.dispatchEvent(new CustomEvent('cart:update', {
            detail: { data: { itemCount: cartData.item_count } }
          }));
          document.dispatchEvent(new CustomEvent('cart:updated'));
        } catch(_) {}
        // Always fire after a successful add (outside inner try so it can't be swallowed)
        document.dispatchEvent(new CustomEvent('cart:item-added'));
        setTimeout(() => {
          this.btn.disabled    = false;
          this._setBtnText(this.origLabel, true);
          this.btn.style.background = '';
        }, 2200);

      } catch (err) {
        console.warn('NW ATC Error:', err);
        this.btn.disabled    = false;
        this._setBtnText('Try Again', false);
        setTimeout(() => { this._setBtnText(this.origLabel, true); }, 2000);
      }
    });
  }

  /**
   * Set button text and optionally re-attach the price span.
   * @param {string} label  The text label (e.g. "Add to Cart", "Adding…")
   * @param {boolean} showPrice  Whether to append the price span
   */
  _setBtnText(label, showPrice) {
    if (!this.btn) return;
    this.btn.textContent = '';
    this.btn.append(label);
    if (showPrice && this.atcPriceSpan) {
      this.btn.appendChild(this.atcPriceSpan);
    }
  }
}


/* ────────────────────────────────────────────────────
   VIDEO MODAL — open/close, iframe creation
   ──────────────────────────────────────────────────── */
class NwVideoModal {
  constructor() {
    this.modal     = document.querySelector('[data-video-modal]');
    this.holder    = document.querySelector('[data-video-modal-holder]');
    this.closeBtn  = document.querySelector('[data-video-modal-close]');
    if (!this.modal || !this.holder) return;

    // Tile click → open
    document.querySelectorAll('.nw-pdp-video-tile').forEach(tile => {
      tile.addEventListener('click', () => {
        const url  = tile.dataset.videoUrl;
        const type = tile.dataset.videoType || 'external';
        if (!url) return;
        this.open(url, type);
      });
    });

    // Close handlers
    this.closeBtn?.addEventListener('click', () => this.close());
    this.modal.querySelector('[data-video-modal-backdrop]')?.addEventListener('click', () => this.close());
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && this.modal.classList.contains('is-open')) this.close();
    });
  }

  open(url, type) {
    this.holder.innerHTML = '';
    if (type === 'shopify_video') {
      const video = document.createElement('video');
      video.src = url;
      video.controls = true;
      video.autoplay = true;
      video.playsInline = true;
      this.holder.appendChild(video);
    } else {
      // external — YouTube / Vimeo embed
      const embedUrl = this.toEmbed(url);
      const iframe = document.createElement('iframe');
      iframe.src = embedUrl;
      iframe.allow = 'autoplay; encrypted-media; picture-in-picture';
      iframe.allowFullscreen = true;
      this.holder.appendChild(iframe);
    }
    this.modal.classList.add('is-open');
    document.body.style.overflow = 'hidden';
  }

  close() {
    this.modal.classList.remove('is-open');
    this.holder.innerHTML = '';
    document.body.style.overflow = '';
  }

  toEmbed(url) {
    // YouTube
    let m = url.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/))([a-zA-Z0-9_-]+)/);
    if (m) return 'https://www.youtube.com/embed/' + m[1] + '?autoplay=1&rel=0';
    // Vimeo
    m = url.match(/vimeo\.com\/(\d+)/);
    if (m) return 'https://player.vimeo.com/video/' + m[1] + '?autoplay=1';
    // Fallback: use URL as-is in iframe
    return url;
  }
}

/* ────────────────────────────────────────────────────
   MANUALS DROPDOWN — toggle hidden, aria-expanded
   ──────────────────────────────────────────────────── */
class NwManualsDropdown {
  constructor(el) {
    this.btn = el.querySelector('.nw-pdp-manuals__btn');
    this.dd  = el.querySelector('.nw-pdp-manuals__dd');
    if (!this.btn || !this.dd) return;

    this.btn.addEventListener('click', () => this.toggle());
  }

  toggle() {
    const open = this.dd.hasAttribute('hidden');
    if (open) {
      this.dd.removeAttribute('hidden');
      this.btn.setAttribute('aria-expanded', 'true');
    } else {
      this.dd.setAttribute('hidden', '');
      this.btn.setAttribute('aria-expanded', 'false');
    }
  }
}

/* ────────────────────────────────────────────────────
   ADD-ON SWATCH PICKER — metaobject-driven groups
   Handles selection, subtotal, summary, line items
   ──────────────────────────────────────────────────── */
class NwAddonPicker {
  constructor(container, formEl) {
    this.container   = container;
    this.formEl      = formEl;
    this.basePrice   = parseInt(container.dataset.basePrice, 10) || 0;
    this.groups      = container.querySelectorAll('[data-nw-addon-group]');
    this.summaryEl   = container.querySelector('[data-nw-addon-summary]');
    this.summaryLines = container.querySelector('[data-nw-addon-summary-lines]');
    this.subtotalEl  = container.querySelector('[data-nw-addon-subtotal]');
    this.atcPriceEl  = formEl.querySelector('[data-nw-atc-price]');

    if (!this.groups.length) return;

    // Bind click events on every swatch button
    this.groups.forEach(group => {
      const groupIdx  = group.dataset.nwAddonGroup;
      const swatches  = group.querySelectorAll('[data-nw-addon-option]');

      swatches.forEach(sw => {
        sw.addEventListener('click', () => {
          // Toggle is-selected within this group
          swatches.forEach(s => {
            s.classList.remove('is-selected');
            s.setAttribute('aria-checked', 'false');
          });
          sw.classList.add('is-selected');
          sw.setAttribute('aria-checked', 'true');

          this.updateGroupLabel(group, groupIdx, sw);
          this.updateSummary();
        });
      });
    });

// Show labels for any pre-selected swatches on page load
    this.groups.forEach(group => {
      const groupIdx   = group.dataset.nwAddonGroup;
      const preSelected = group.querySelector('[data-nw-addon-option].is-selected');
      if (preSelected) {
        this.updateGroupLabel(group, groupIdx, preSelected);
      }
    });

    // Initial summary render
    this.updateSummary();
  }

  /* ── Format cents → $X,XXX.XX ── */
  fmt(cents) {
    const amount = (cents / 100).toFixed(2);
    const parts  = amount.split('.');
    const intPart = Number(parts[0]).toLocaleString();
    return `$${intPart}.${parts[1]}`;
  }

  /* ── Update the selected label under a group's swatches ── */
  updateGroupLabel(group, groupIdx, sw) {
    const labelEl = group.querySelector(`[data-nw-addon-selected-label="${groupIdx}"]`);
    if (!labelEl) return;

    const price    = parseInt(sw.dataset.addonPrice, 10) || 0;
    const origPrice = parseInt(sw.dataset.addonOriginalPrice, 10) || 0;
    const discPct  = parseInt(sw.dataset.addonDiscountPct, 10) || 0;
    const title    = sw.dataset.addonTitle || '';

    if (title === 'None' || title === '') {
      labelEl.innerHTML = '';
    } else if (discPct > 0 && origPrice > price) {
      labelEl.innerHTML = `${title}(<span class="nw-pdp-addon-price-original">${this.fmt(origPrice)}</span> <span class="nw-pdp-addon-price-highlight">+${this.fmt(price)}</span>)`;
    } else {
      labelEl.innerHTML = `${title}(<span class="nw-pdp-addon-price-highlight">+${this.fmt(price)}</span>)`;
    }
  }

  /* ── Rebuild the subtotal summary section ── */
  updateSummary() {
    let totalAddons = 0;
    let hasAny      = false;
    let linesHtml   = '';

    this.groups.forEach(group => {
      const groupLabel = group.dataset.nwAddonLabel || '';
      const selected   = group.querySelector('[data-nw-addon-option].is-selected');
      if (!selected) return;

      const price     = parseInt(selected.dataset.addonPrice, 10) || 0;
      const origPrice = parseInt(selected.dataset.addonOriginalPrice, 10) || 0;
      const discPct   = parseInt(selected.dataset.addonDiscountPct, 10) || 0;
      const title     = selected.dataset.addonTitle || '';

      if (title !== 'None' && title !== '' && price > 0) {
        hasAny = true;
        totalAddons += price;

        if (discPct > 0 && origPrice > price) {
          linesHtml += `
            <div class="nw-pdp-addon-summary__line">
              <span class="nw-pdp-addon-summary__line-label">${title} <span class="nw-pdp-addon-discount-badge">-${discPct}%</span></span>
              <span class="nw-pdp-addon-summary__line-price"><span class="nw-pdp-addon-price-original">${this.fmt(origPrice)}</span> +${this.fmt(price)}</span>
            </div>`;
        } else {
          linesHtml += `
            <div class="nw-pdp-addon-summary__line">
              <span class="nw-pdp-addon-summary__line-label">${title}</span>
              <span class="nw-pdp-addon-summary__line-price">+${this.fmt(price)}</span>
            </div>`;
        }
      }
    });

    const grandTotal = this.basePrice + totalAddons;

    if (hasAny && this.summaryEl) {
      // Add base product line at top
      const baseLine = `
        <div class="nw-pdp-addon-summary__line">
          <span class="nw-pdp-addon-summary__line-label">Product Base Price</span>
          <span class="nw-pdp-addon-summary__line-price">${this.fmt(this.basePrice)}</span>
        </div>`;
      this.summaryLines.innerHTML = baseLine + linesHtml;
      this.subtotalEl.textContent = this.fmt(grandTotal);
      this.summaryEl.style.display = '';
    } else if (this.summaryEl) {
      this.summaryLines.innerHTML = '';
      this.summaryEl.style.display = 'none';
    }

    // Update ATC button price
    if (this.atcPriceEl) {
      this.atcPriceEl.innerHTML = ' <span class="nw-pdp-atc-sep">&middot;</span> ' + this.fmt(grandTotal);
    }
  }

  /* ── Sync base price when variant changes ── */
  syncBasePrice(newPrice) {
    this.basePrice = newPrice;
    this.container.dataset.basePrice = newPrice;
    this.updateSummary();
  }
}

/* ────────────────────────────────────────────────────
   BOOT — initialise everything when DOM is ready
   Each component is wrapped in try/catch so a single
   failure never blocks the rest (especially animations).
   ──────────────────────────────────────────────────── */
document.addEventListener('DOMContentLoaded', () => {

  // Scroll animations — run FIRST so content becomes visible even if other JS fails
  try { new NwScrollAnim(); } catch(e) { console.warn('NW: ScrollAnim failed', e); }

  // Gallery
  try {
    document.querySelectorAll('.nw-pdp-gallery').forEach(el => {
      const g = new NwGallery(el);
      el._nwGalleryInstance = g;
    });
  } catch(e) { console.warn('NW: Gallery failed', e); }

  // Initialize mobile duplicate image to match main gallery
  try {
    const mainImg = document.querySelector('.nw-pdp-gallery__main-img');
    const mobileImg = document.getElementById('nw-mobile-main-img');
    if (mainImg && mobileImg) {
      mobileImg.src = mainImg.src;
      mobileImg.alt = mainImg.alt;
    }
  } catch(e) { console.warn('NW: Mobile image sync failed', e); }

  // Product Accordion
  try { document.querySelectorAll('.nw-pdp-accordion').forEach(el => new NwAccordion(el)); } catch(e) { console.warn('NW: Accordion failed', e); }
 
  // Product Accordion Zoom (Delegated globally to handle Shopify theme editor re-renders)
  try {
    new NwAccordionZoom(document.body);
  } catch (e) {
    console.warn("NW: Accordion Zoom failed", e);
  }

  // FAQ
  try { document.querySelectorAll('.nw-pdp-faq').forEach(el => new NwFaq(el)); } catch(e) { console.warn('NW: FAQ failed', e); }

  // Qty
  try { document.querySelectorAll('.nw-pdp-qty').forEach(el => new NwQty(el)); } catch(e) { console.warn('NW: Qty failed', e); }

  // Variant Picker / Swatches + Add-on Picker
  try {
    const pdpForm = document.getElementById('nw-product-form');
    let addonPicker = null;

    if (pdpForm) {
      const vp = new NwVariantPicker(pdpForm);

      // Add-on Swatch Picker
      const addonContainer = pdpForm.querySelector('[data-nw-addons]');
      if (addonContainer) {
        addonPicker = new NwAddonPicker(addonContainer, pdpForm);

        // Patch NwVariantPicker.syncVariant to also update addon base price
        const origSync = vp.syncVariant.bind(vp);
        vp.syncVariant = function() {
          origSync();
          // After variant change, update addon base price
          const match = vp.variants.find(v =>
            Object.entries(vp.selected).every(([pos, val]) => v.options[parseInt(pos) - 1] === val)
          );
          if (match && addonPicker) {
            addonPicker.syncBasePrice(match.price);
          }
        };
      }

      new NwAddToCart(pdpForm);
      // ── Sticky ATC override for addon products ──────────────────────
      // When this product has addons, the theme's sticky "Add to Cart" bar
      // must submit the NW form (with selected addons) instead of the
      // plain product-form-component button it normally clicks.
      if (addonContainer) {
        // Target both the theme's native sticky-add-to-cart and our custom nw-sticky-atc
        const stickyBar = document.querySelector('sticky-add-to-cart') || document.querySelector('nw-sticky-atc');
        const stickyBtn = stickyBar && stickyBar.querySelector('[ref="addToCartButton"]');
        if (stickyBtn) {
          stickyBtn.addEventListener('click', function(e) {
            e.stopImmediatePropagation(); // prevent the sticky bar's own handler
            e.preventDefault();
            // Trigger the NW form submit (handles addons + dispatch events)
            pdpForm.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
          }, true); // capture phase → fires before any bubble-phase handlers
        }
      }
    }
  } catch(e) { console.warn('NW: VariantPicker/Addons/ATC failed', e); }

  // Star Rating
  try { document.querySelectorAll('.nw-pdp-review-form-box').forEach(el => new NwStarRating(el)); } catch(e) { console.warn('NW: StarRating failed', e); }

  // Stories Slider
  try { document.querySelectorAll('.nw-pdp-stories-section').forEach(el => new NwStoriesSlider(el)); } catch(e) { console.warn('NW: Stories failed', e); }

  // Related slider
  try { document.querySelectorAll('.nw-pdp-related-section').forEach(el => new NwRelatedSlider(el)); } catch(e) { console.warn('NW: Related failed', e); }

  // Video Modal
  try { new NwVideoModal(); } catch(e) { console.warn('NW: VideoModal failed', e); }

  // Manuals Dropdown
  try { document.querySelectorAll('.nw-pdp-manuals').forEach(el => new NwManualsDropdown(el)); } catch(e) { console.warn('NW: Manuals failed', e); }
});
