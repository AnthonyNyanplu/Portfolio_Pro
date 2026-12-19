// Toggle dark mode and persist preference
function toggleDarkMode() {
  const isDark = document.body.classList.toggle('dark-mode');

  try {
    localStorage.setItem('prefers-dark', isDark ? '1' : '0');
  } catch (e) {
    // localStorage may be unavailable in some browser privacy modes.
  }
}

// Filter projects by category.
// Works with buttons that use data-filter="automation", "analog", "quality", "cad", or "all".
function filterProjects(category) {
  const cards = document.querySelectorAll('.project-card');
  let visibleCount = 0;

  cards.forEach(card => {
    const show = category === 'all' || card.classList.contains(category);

    card.style.display = show ? '' : 'none';
    card.setAttribute('aria-hidden', show ? 'false' : 'true');

    if (show) {
      visibleCount += 1;
    }
  });

  const noResults = document.querySelector('.no-results');

  if (noResults) {
    noResults.hidden = visibleCount !== 0;
  }

  const buttons = document.querySelectorAll('[data-filter]');

  buttons.forEach(button => {
    button.classList.toggle('active', button.getAttribute('data-filter') === category);
  });
}

// Restore dark mode preference and activate project filter buttons.
document.addEventListener('DOMContentLoaded', () => {
  try {
    const pref = localStorage.getItem('prefers-dark');

    if (pref === '1') {
      document.body.classList.add('dark-mode');
    }
  } catch (e) {
    // Ignore localStorage errors.
  }

  const filters = document.querySelectorAll('[data-filter]');

  filters.forEach(btn => {
    btn.addEventListener('click', () => {
      const category = btn.getAttribute('data-filter') || 'all';

      filterProjects(category);

      const projectsSection = document.querySelector('#projects');

      if (projectsSection) {
        projectsSection.scrollIntoView({
          behavior: 'smooth',
          block: 'start'
        });
      }
    });

    // Keyboard accessibility for Enter and Space.
    btn.addEventListener('keydown', event => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        btn.click();
      }
    });
  });
});

// Power Electronics gallery: rotate only while the project is being viewed.
(() => {
  const intervalMs = 3000;
  function initialize(article) {
    if (article.dataset.peReady === "true") return;
    const gallery = article.querySelector(".pe-photos");
    const feature = article.querySelector(".pe-feature-img");
    const link = article.querySelector(".pe-feature-link");
    const caption = article.querySelector(".pe-caption-text");
    const toggle = article.querySelector(".pe-slideshow-toggle");
    const thumbs = Array.from(article.querySelectorAll(".pe-thumb"));
    if (!gallery || !feature || !link || !caption || !toggle || thumbs.length < 2) return;
    article.dataset.peReady = "true";
    let index = 0;
    let timer = null;
    let paused = false;
    function show(next) {
      index = (next + thumbs.length) % thumbs.length;
      const thumb = thumbs[index];
      const image = thumb.querySelector("img");
      feature.src = image.src;
      feature.alt = thumb.dataset.peAlt || image.alt;
      link.href = thumb.href;
      caption.textContent = thumb.dataset.peCaption || image.alt;
      thumbs.forEach((item, i) => i === index ? item.setAttribute("aria-current", "true") : item.removeAttribute("aria-current"));
    }
    function play() {
      if (timer || paused) return;
      timer = window.setInterval(() => show(index + 1), intervalMs);
    }
    function stop() {
      if (!timer) return;
      window.clearInterval(timer);
      timer = null;
    }
    thumbs.forEach((thumb, i) => thumb.addEventListener("click", event => {
      if (event.target === thumb.querySelector("img")) return;
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      paused = true;
      stop();
      show(i);
      toggle.textContent = "Play";
    }));
    toggle.addEventListener("click", () => {
      paused = !paused;
      toggle.textContent = paused ? "Play" : "Pause";
      paused ? stop() : play();
    });
    article.addEventListener("pointerenter", event => { if (event.pointerType !== "touch") play(); });
    article.addEventListener("pointerleave", event => { if (event.pointerType !== "touch") stop(); });
    toggle.hidden = false;
  }
  function initializeAll() { document.querySelectorAll(".pe-project").forEach(initialize); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", initializeAll, { once: true });
  else initializeAll();
})();

// Semiconductor fabrication gallery: autoplay while the project is in view.
(() => {
  const slideIntervalMs = 3000;

  function initialize(article) {
    if (article.dataset.icCarouselReady === 'true') return;

    const gallery = article.querySelector('.ic-photos');
    const feature = article.querySelector('.ic-feature-img');
    const link = article.querySelector('.ic-feature-link');
    const caption = article.querySelector('.ic-caption-text');
    const toggle = article.querySelector('.ic-slideshow-toggle');
    const thumbs = Array.from(article.querySelectorAll('.ic-thumb'));

    if (!gallery || !feature || !link || !caption || !toggle || thumbs.length < 2) return;
    article.dataset.icCarouselReady = 'true';

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const touchOnly = window.matchMedia('(any-hover: none)');
    let index = Math.max(0, thumbs.findIndex(thumb => thumb.getAttribute('aria-current') === 'true'));
    let hovering = !touchOnly.matches && article.matches(':hover');
    let touchVisible = false;
    let paused = reducedMotion.matches;
    let timer = null;

    const preloaded = thumbs.map(thumb => {
      const image = new Image();
      image.src = thumb.querySelector('img').src;
      return image;
    });

    function showSlide(nextIndex) {
      index = (nextIndex + thumbs.length) % thumbs.length;
      const thumb = thumbs[index];
      const image = thumb.querySelector('img');

      feature.src = preloaded[index].src;
      feature.alt = thumb.dataset.icAlt || image.alt;
      link.href = thumb.href;
      link.setAttribute('aria-label', `View full-size ${thumb.dataset.icCaption || image.alt}`);
      caption.textContent = thumb.dataset.icCaption || image.alt;
      thumbs.forEach((item, itemIndex) => {
        if (itemIndex === index) item.setAttribute('aria-current', 'true');
        else item.removeAttribute('aria-current');
      });
    }

    function synchronizePlayback() {
      const viewing = hovering || (touchOnly.matches && touchVisible);
      const shouldPlay = viewing && !paused && !document.hidden;

      if (shouldPlay && timer === null) {
        timer = window.setInterval(() => showSlide(index + 1), slideIntervalMs);
      } else if (!shouldPlay && timer !== null) {
        window.clearInterval(timer);
        timer = null;
      }

      caption.setAttribute('aria-live', timer !== null ? 'off' : 'polite');
      toggle.textContent = paused ? 'Play' : 'Pause';
      toggle.setAttribute('aria-label', paused ? 'Enable slideshow autoplay' : 'Pause slideshow autoplay');
      toggle.setAttribute('aria-pressed', String(paused));
    }

    article.addEventListener('pointerenter', event => {
      if (event.pointerType === 'touch') return;
      hovering = true;
      synchronizePlayback();
    });
    article.addEventListener('pointerleave', event => {
      if (event.pointerType === 'touch') return;
      hovering = false;
      synchronizePlayback();
    });

    thumbs.forEach((thumb, thumbIndex) => {
      thumb.addEventListener('click', event => {
        if (event.target === thumb.querySelector('img') || event.detail === 0) return;
        if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        paused = true;
        synchronizePlayback();
        showSlide(thumbIndex);
      });
    });

    toggle.addEventListener('click', () => {
      paused = !paused;
      synchronizePlayback();
    });

    gallery.addEventListener('focusin', event => {
      if (event.target !== toggle && event.target.matches(':focus-visible')) {
        paused = true;
        synchronizePlayback();
      }
    });

    if ('IntersectionObserver' in window) {
      const observer = new IntersectionObserver(entries => {
        const entry = entries[0];
        touchVisible = entry.isIntersecting && entry.intersectionRatio >= 0.5;
        synchronizePlayback();
      }, { threshold: [0, 0.5] });
      observer.observe(gallery);
    }

    document.addEventListener('visibilitychange', synchronizePlayback);
    if (typeof reducedMotion.addEventListener === 'function') {
      reducedMotion.addEventListener('change', event => {
        if (event.matches) paused = true;
        synchronizePlayback();
      });
      touchOnly.addEventListener('change', () => {
        if (touchOnly.matches) hovering = false;
        synchronizePlayback();
      });
    }

    toggle.hidden = false;
    synchronizePlayback();
  }

  function initializeAll() {
    document.querySelectorAll('.ic-project').forEach(initialize);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initializeAll, { once: true });
  } else {
    initializeAll();
  }
})();

// Make project images open their full-size source without changing existing links.
document.addEventListener('DOMContentLoaded', () => {
  document.querySelectorAll('#projects img').forEach(image => {
    if (image.closest('a')) return;

    const link = document.createElement('a');
    link.className = 'project-image-link';
    link.href = image.currentSrc || image.src;
    link.target = '_blank';
    link.rel = 'noopener';
    link.setAttribute('aria-label', `Open full-size image: ${image.alt || 'project image'}`);

    image.parentNode.insertBefore(link, image);
    link.appendChild(image);
  });
});

// Optional helper for future resume-download analytics or accessibility actions.
document.addEventListener('click', event => {
  const target = event.target;

  if (target && target.matches && target.matches('.resume-button')) {
    // Placeholder for future actions.
  }
});

// Play and loop project video demos while hovered or focused
document.addEventListener('DOMContentLoaded', () => {
  const cards = document.querySelectorAll('.project-card');

  cards.forEach(card => {
    const videos = Array.from(card.querySelectorAll('video'));

    if (videos.length === 0) return;

    videos.forEach(video => {
      video.loop = true;
      video.muted = true;
      video.playsInline = true;
    });

    const start = () => {
      videos.forEach(video => {
        try {
          video.currentTime = 0;
          void video.play();
        } catch (e) {
          // ignore play errors
        }
      });
    };

    const stop = () => {
      videos.forEach(video => {
        try {
          video.pause();
          video.currentTime = 0;
        } catch (e) {
          // ignore pause errors
        }
      });
    };

    card.addEventListener('mouseenter', start);
    card.addEventListener('mouseleave', stop);
    card.addEventListener('focusin', start);
    card.addEventListener('focusout', stop);
  });
});

