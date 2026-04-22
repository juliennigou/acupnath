/* ============================================================
   ACUPNAT — Nathalie Nigou
   Interactions vanilla JS (zéro dépendance)
   ============================================================ */

(() => {
  'use strict';

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ── 1. Année automatique dans le footer ─────────────────────
  const yearEl = document.getElementById('year');
  if (yearEl) yearEl.textContent = new Date().getFullYear();

  // ── 2. Header : classe .is-scrolled après 80px ─────────────
  const header = document.querySelector('.site-header');
  if (header) {
    const onScroll = () => {
      header.classList.toggle('is-scrolled', window.scrollY > 80);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
  }

  // ── 3. Menu mobile (burger) ─────────────────────────────────
  const burger = document.getElementById('burger');
  const navMobile = document.getElementById('nav-mobile');
  const body = document.body;

  const closeMobileNav = () => {
    if (!burger || !navMobile) return;
    burger.classList.remove('is-open');
    navMobile.classList.remove('is-open');
    burger.setAttribute('aria-expanded', 'false');
    body.classList.remove('no-scroll');
  };

  if (burger && navMobile) {
    burger.addEventListener('click', () => {
      const isOpen = burger.classList.toggle('is-open');
      navMobile.classList.toggle('is-open', isOpen);
      burger.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
      body.classList.toggle('no-scroll', isOpen);
    });

    navMobile.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', closeMobileNav);
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') closeMobileNav();
    });
  }

  // ── 4. Smooth scroll sur ancres avec offset du header ───────
  const getHeaderOffset = () => (header ? header.offsetHeight : 0);

  document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
    anchor.addEventListener('click', (e) => {
      const href = anchor.getAttribute('href');
      if (!href || href === '#' || href.length < 2) return;
      const target = document.querySelector(href);
      if (!target) return;
      e.preventDefault();
      const top = target.getBoundingClientRect().top + window.scrollY - getHeaderOffset() + 1;
      window.scrollTo({
        top,
        behavior: prefersReducedMotion ? 'auto' : 'smooth',
      });
    });
  });

  // ── 5. Fade-in au scroll (IntersectionObserver) ────────────
  const revealEls = document.querySelectorAll('.reveal');
  if (revealEls.length && 'IntersectionObserver' in window && !prefersReducedMotion) {
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            io.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: '0px 0px -40px 0px' }
    );
    revealEls.forEach((el) => io.observe(el));
  } else {
    revealEls.forEach((el) => el.classList.add('is-visible'));
  }

  // ── 6. Accordéon pathologies (un seul ouvert à la fois) ─────
  const accordionItems = document.querySelectorAll('.accordion-item');
  accordionItems.forEach((item) => {
    const trigger = item.querySelector('.accordion-trigger');
    const panel = item.querySelector('.accordion-panel');
    if (!trigger || !panel) return;

    trigger.addEventListener('click', () => {
      const isOpen = item.classList.contains('is-open');

      accordionItems.forEach((other) => {
        if (other === item) return;
        const otherPanel = other.querySelector('.accordion-panel');
        const otherTrigger = other.querySelector('.accordion-trigger');
        other.classList.remove('is-open');
        if (otherPanel) otherPanel.style.maxHeight = null;
        if (otherTrigger) otherTrigger.setAttribute('aria-expanded', 'false');
      });

      if (isOpen) {
        item.classList.remove('is-open');
        panel.style.maxHeight = null;
        trigger.setAttribute('aria-expanded', 'false');
      } else {
        item.classList.add('is-open');
        panel.style.maxHeight = panel.scrollHeight + 'px';
        trigger.setAttribute('aria-expanded', 'true');
      }
    });
  });

  // Recalcule la hauteur du panneau ouvert au redimensionnement
  window.addEventListener('resize', () => {
    document.querySelectorAll('.accordion-item.is-open .accordion-panel').forEach((panel) => {
      panel.style.maxHeight = panel.scrollHeight + 'px';
    });
  });

  // ── 7. Modales "en savoir plus" sur les soins ────────────────
  const modal = document.getElementById('modal');
  const modalBody = document.getElementById('modal-body');
  const modalClose = modal ? modal.querySelector('.modal-close') : null;
  let previousFocus = null;

  const openModal = (key) => {
    if (!modal || !modalBody) return;
    const tpl = document.getElementById(`modal-${key}`);
    if (!tpl) return;

    modalBody.innerHTML = '';
    modalBody.appendChild(tpl.content.cloneNode(true));

    previousFocus = document.activeElement;
    modal.classList.add('is-open');
    modal.setAttribute('aria-hidden', 'false');
    body.classList.add('no-scroll');

    if (modalClose) {
      setTimeout(() => modalClose.focus(), 100);
    }
  };

  const closeModal = () => {
    if (!modal) return;
    modal.classList.remove('is-open');
    modal.setAttribute('aria-hidden', 'true');
    body.classList.remove('no-scroll');
    if (modalBody) modalBody.innerHTML = '';
    if (previousFocus && typeof previousFocus.focus === 'function') {
      previousFocus.focus();
    }
  };

  document.querySelectorAll('[data-modal]').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      openModal(btn.getAttribute('data-modal'));
    });
  });

  if (modalClose) modalClose.addEventListener('click', closeModal);

  if (modal) {
    modal.addEventListener('click', (e) => {
      if (e.target === modal) closeModal();
    });
  }

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && modal && modal.classList.contains('is-open')) {
      closeModal();
    }
  });

  // ── 8. Slider témoignages ────────────────────────────────────
  const track = document.getElementById('testimonials-track');
  const prevBtn = document.getElementById('testimonial-prev');
  const nextBtn = document.getElementById('testimonial-next');

  if (track && prevBtn && nextBtn) {
    const slides = Array.from(track.children);
    let index = 0;
    let autoTimer = null;

    const getVisibleCount = () => {
      const w = window.innerWidth;
      if (w < 768) return 1;
      if (w < 1024) return 2;
      return 3;
    };

    const maxIndex = () => Math.max(0, slides.length - getVisibleCount());

    const update = () => {
      index = Math.min(Math.max(index, 0), maxIndex());
      if (!slides.length) return;
      const slide = slides[0];
      const style = window.getComputedStyle(track);
      const gap = parseFloat(style.columnGap || style.gap || '0');
      const offset = (slide.getBoundingClientRect().width + gap) * index;
      track.style.transform = `translateX(-${offset}px)`;
    };

    const goTo = (i) => {
      const max = maxIndex();
      if (i < 0) index = max;
      else if (i > max) index = 0;
      else index = i;
      update();
    };

    prevBtn.addEventListener('click', () => {
      goTo(index - 1);
      restartAuto();
    });

    nextBtn.addEventListener('click', () => {
      goTo(index + 1);
      restartAuto();
    });

    const startAuto = () => {
      if (prefersReducedMotion) return;
      stopAuto();
      autoTimer = setInterval(() => goTo(index + 1), 7000);
    };
    const stopAuto = () => {
      if (autoTimer) {
        clearInterval(autoTimer);
        autoTimer = null;
      }
    };
    const restartAuto = () => {
      stopAuto();
      startAuto();
    };

    track.addEventListener('mouseenter', stopAuto);
    track.addEventListener('mouseleave', startAuto);
    track.addEventListener('focusin', stopAuto);
    track.addEventListener('focusout', startAuto);

    let resizeTimer = null;
    window.addEventListener('resize', () => {
      if (resizeTimer) clearTimeout(resizeTimer);
      resizeTimer = setTimeout(update, 150);
    });

    update();
    startAuto();
  }
})();
