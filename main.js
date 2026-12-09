/* ============================================================
   RISKCOM | Main JavaScript — Corporate Light B2B Layout
   ============================================================ */

(function () {
  'use strict';

  // ── Cache Busting / Auto-Update Check ───────────────────────
  async function checkForSiteUpdate() {
    if (window.location.protocol === 'file:') return;

    const meta = document.querySelector('meta[name="app-version"]');
    const currentVersion = meta ? meta.getAttribute('content') : null;
    if (!currentVersion) return;

    try {
      const res = await fetch(`version.json?t=${Date.now()}`, {
        cache: 'no-store',
        headers: { 'Cache-Control': 'no-cache' }
      });
      if (!res.ok) return;

      const data = await res.json();
      const remoteVersion = data && data.version ? String(data.version) : null;

      if (remoteVersion && remoteVersion !== currentVersion) {
        let lastReloaded = null;
        try {
          lastReloaded = sessionStorage.getItem('rkm_reloaded_version');
        } catch (_) {}

        if (lastReloaded === remoteVersion) return;

        try {
          sessionStorage.setItem('rkm_reloaded_version', remoteVersion);
        } catch (_) {}

        await fetch(window.location.href, { cache: 'reload' }).catch(() => {});
        window.location.reload();
      }
    } catch (_) {
      // Ignore network/offline errors silently
    }
  }

  checkForSiteUpdate();
  window.addEventListener('pageshow', (event) => {
    if (event.persisted) {
      checkForSiteUpdate();
    }
  });

  // ── Feature-detect Popover API & Load Polyfill Conditionally ──
  if (!Object.hasOwn(HTMLElement.prototype, 'popover')) {
    import('https://unpkg.com/@oddbird/popover-polyfill@latest/dist/popover.min.js').catch(() => {});
  }

  // ── Elements ──────────────────────────────────────────────
  const siteHeader  = document.getElementById('siteHeader');
  const headerInner = document.getElementById('headerInner');
  const siteMenu    = document.getElementById('site-menu');
  const navItems    = document.querySelectorAll('.nav-item');

  // ── Responsive Top Navbar (Intrinsic Measurement + Popover) ──
  let lastCollapsedWidth = 0;

  function syncNavbarLayout() {
    if (!siteHeader || !headerInner || !siteMenu) return;

    const wasWide = siteHeader.classList.contains('is-wide');
    const wasOpen = !wasWide && siteMenu.matches(':is(:popover-open, .\\:popover-open)');

    siteHeader.classList.add('is-measuring');
    siteHeader.classList.add('is-wide');

    const fitsInline = headerInner.scrollWidth <= headerInner.clientWidth;

    if (fitsInline) {
      siteHeader.classList.add('is-wide');
      siteMenu.removeAttribute('popover');
      lastCollapsedWidth = 0;
    } else {
      siteHeader.classList.remove('is-wide');
      siteMenu.setAttribute('popover', 'auto');
      lastCollapsedWidth = headerInner.clientWidth;
      if (wasOpen && typeof siteMenu.showPopover === 'function') {
        try {
          siteMenu.showPopover();
        } catch (_) {}
      }
    }

    requestAnimationFrame(() => {
      siteHeader.classList.remove('is-measuring');
    });
  }

  if (siteHeader && headerInner && siteMenu && typeof ResizeObserver !== 'undefined') {
    const navResizeObserver = new ResizeObserver(() => {
      const isCurrentlyWide = siteHeader.classList.contains('is-wide');
      if (isCurrentlyWide || headerInner.clientWidth > lastCollapsedWidth) {
        syncNavbarLayout();
      }
    });
    navResizeObserver.observe(siteHeader);
    navResizeObserver.observe(siteMenu);
    syncNavbarLayout();
  }

  function closeMobilePopoverMenu() {
    if (siteMenu && siteMenu.hasAttribute('popover') && typeof siteMenu.hidePopover === 'function') {
      try {
        siteMenu.hidePopover();
      } catch (_) {}
    }
  }

  function setActiveNavSection(sectionId) {
    navItems.forEach(item => {
      const isMatch = item.dataset.section === sectionId;
      item.classList.toggle('active', isMatch);
      const link = item.querySelector('a');
      if (link) {
        if (isMatch) {
          link.setAttribute('aria-current', 'page');
        } else {
          link.removeAttribute('aria-current');
        }
      }
    });
  }

  // ── Audio Players (Inicio y Quiénes Somos) ──────────────────
  function formatMediaTime(seconds) {
    if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${String(secs).padStart(2, '0')}`;
  }

  function createAudioPlayer(config) {
    const audio    = document.getElementById(config.audioId);
    const btn      = document.getElementById(config.btnId);
    const icon     = document.getElementById(config.iconId);
    const progress = document.getElementById(config.progressId);
    const player   = document.getElementById(config.playerId);
    const timeEl   = config.timeId ? document.getElementById(config.timeId) : null;

    if (!audio || !btn || !icon || !progress) return null;

    const baseLabel = config.baseLabel || 'audio';

    function setIcon(playing) {
      icon.className = playing ? 'fa-solid fa-pause' : 'fa-solid fa-volume-high';
      btn.setAttribute('aria-pressed', String(playing));
      btn.setAttribute('aria-label', playing ? `Pausar ${baseLabel}` : `Reproducir ${baseLabel}`);
    }

    audio.addEventListener('loadedmetadata', () => {
      if (timeEl && audio.duration) {
        timeEl.textContent = `0:00 / ${formatMediaTime(audio.duration)}`;
      }
    });

    audio.addEventListener('timeupdate', () => {
      if (!audio.duration) return;
      progress.style.width = (audio.currentTime / audio.duration * 100) + '%';
      if (timeEl) {
        timeEl.textContent = `${formatMediaTime(audio.currentTime)} / ${formatMediaTime(audio.duration)}`;
      }
    });

    audio.addEventListener('ended', () => {
      setIcon(false);
      progress.style.width = '0%';
      if (timeEl) {
        timeEl.textContent = audio.duration ? `0:00 / ${formatMediaTime(audio.duration)}` : '0:00';
      }
      if (player) player.classList.remove('audio-waiting');
    });

    function pause() {
      audio.pause();
      setIcon(false);
      if (player) player.classList.remove('audio-waiting');
    }

    function stop() {
      audio.pause();
      audio.currentTime = 0;
      progress.style.width = '0%';
      if (timeEl) {
        timeEl.textContent = audio.duration ? `0:00 / ${formatMediaTime(audio.duration)}` : '0:00';
      }
      setIcon(false);
      if (player) player.classList.remove('audio-waiting');
    }

    function play(fromBeginning = false) {
      if (fromBeginning) {
        audio.currentTime = 0;
      }
      return audio.play().then(() => {
        setIcon(true);
        if (player) player.classList.remove('audio-waiting');
      });
    }

    return {
      audio,
      btn,
      player,
      pause,
      stop,
      play,
      setIcon
    };
  }

  const introPlayer = createAudioPlayer({
    audioId: 'introAudio',
    btnId: 'audioBtn',
    iconId: 'audioIcon',
    progressId: 'audioProgressBar',
    playerId: 'audioPlayer',
    timeId: 'audioTime',
    baseLabel: 'audio de presentación'
  });

  const aboutPlayer = createAudioPlayer({
    audioId: 'aboutAudio',
    btnId: 'audioBtnAbout',
    iconId: 'audioIconAbout',
    progressId: 'audioProgressBarAbout',
    playerId: 'audioPlayerAbout',
    timeId: 'audioTimeAbout',
    baseLabel: 'audio de Quiénes Somos'
  });

  function stopAllAudios() {
    if (introPlayer) introPlayer.stop();
    if (aboutPlayer) aboutPlayer.stop();
  }

  // Interacción manual en los botones de los reproductores
  if (introPlayer) {
    introPlayer.btn.addEventListener('click', () => {
      if (aboutPlayer) aboutPlayer.pause();
      if (introPlayer.audio.paused) {
        introPlayer.play(false).catch(() => {});
      } else {
        introPlayer.pause();
      }
    });
  }

  if (aboutPlayer) {
    aboutPlayer.btn.addEventListener('click', () => {
      if (introPlayer) introPlayer.pause();
      if (aboutPlayer.audio.paused) {
        aboutPlayer.play(false).catch(() => {});
      } else {
        aboutPlayer.pause();
      }
    });
  }

  let navigatingToSection = null;
  let navigationTimer = null;

  function setNavigatingSection(sectionId) {
    navigatingToSection = sectionId;
    clearTimeout(navigationTimer);
    navigationTimer = setTimeout(() => {
      navigatingToSection = null;
    }, 1400);
  }

  function handleSectionNavigation(sectionId, fromMenu = false) {
    setNavigatingSection(sectionId);

    if (sectionId === 'inicio') {
      if (aboutPlayer) aboutPlayer.stop();
      if (fromMenu && introPlayer) {
        introPlayer.play(true).catch(() => {});
      }
    } else if (sectionId === 'quienes-somos') {
      if (introPlayer) introPlayer.stop();
      if (fromMenu && aboutPlayer) {
        aboutPlayer.play(true).catch(() => {});
      }
    } else {
      stopAllAudios();
    }
  }

  // ── Active nav on click ────────────────────────────────────
  navItems.forEach(item => {
    const link = item.querySelector('a');
    if (!link) return;
    link.addEventListener('click', () => {
      const section = item.dataset.section;
      setActiveNavSection(section);
      closeMobilePopoverMenu();
      handleSectionNavigation(section, true);
    });
  });

  // ── Active nav on scroll (Intersection Observer) ───────────
  const sections = document.querySelectorAll('.fs-section[id]');

  const sectionObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          const id = entry.target.id;
          setActiveNavSection(id);

          if (navigatingToSection === id) {
            navigatingToSection = null;
          }

          if (!navigatingToSection) {
            if (id !== 'inicio' && introPlayer) {
              introPlayer.pause();
            }
            if (id !== 'quienes-somos' && aboutPlayer) {
              aboutPlayer.pause();
            }
          }
        }
      });
    },
    { threshold: 0.35 }
  );

  sections.forEach(s => sectionObserver.observe(s));

  // ── Smooth scroll ──────────────────────────────────────────
  document.querySelectorAll('a[href^="#"]').forEach(link => {
    link.addEventListener('click', (e) => {
      const href = link.getAttribute('href');
      const target = document.querySelector(href);
      if (!target) return;
      e.preventDefault();

      if (!link.closest('.site-nav')) {
        const targetSection = href.replace('#', '');
        setActiveNavSection(targetSection);
        handleSectionNavigation(targetSection, false);
      }

      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  });

  // ── Autoplay inicial en Inicio ─────────────────────────────
  if (introPlayer) {
    function tryAutoplay() {
      const hash = window.location.hash;
      if (hash && hash !== '#inicio') return;

      introPlayer.play(false).catch(() => {
        if (introPlayer.player) introPlayer.player.classList.add('audio-waiting');
        const events = ['click', 'keydown', 'touchstart'];
        function onFirstInteraction() {
          const activeItem = document.querySelector('.nav-item a[aria-current="page"]')?.closest('.nav-item');
          const activeSection = activeItem?.dataset.section || 'inicio';
          if (activeSection === 'inicio') {
            introPlayer.play(false).catch(() => {});
          }
          events.forEach(ev => document.removeEventListener(ev, onFirstInteraction));
        }
        events.forEach(ev => document.addEventListener(ev, onFirstInteraction, { once: true, passive: true }));
      });
    }

    if (document.readyState === 'complete') {
      tryAutoplay();
    } else {
      window.addEventListener('load', tryAutoplay);
    }
  }

  // ── Video de fondo en Hero (autoplay + control de pausa WCAG) ──
  const heroBgVideo     = document.getElementById('heroBgVideo');
  const heroVideoToggle = document.getElementById('heroVideoToggle');
  const heroVideoIcon   = document.getElementById('heroVideoIcon');
  const heroVideoLabel  = document.getElementById('heroVideoLabel');

  if (heroBgVideo) {
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    function updateHeroVideoUI(isPlaying) {
      if (!heroVideoToggle || !heroVideoIcon || !heroVideoLabel) return;
      heroVideoIcon.className = isPlaying ? 'fas fa-pause' : 'fas fa-play';
      heroVideoLabel.textContent = isPlaying ? 'Pausar video' : 'Reproducir video';
      heroVideoToggle.setAttribute(
        'aria-label',
        isPlaying ? 'Pausar video de fondo' : 'Reproducir video de fondo'
      );
    }

    if (prefersReducedMotion) {
      heroBgVideo.pause();
      updateHeroVideoUI(false);
    } else {
      heroBgVideo.play().then(() => {
        updateHeroVideoUI(true);
      }).catch(() => {
        updateHeroVideoUI(false);
      });
    }

    heroBgVideo.addEventListener('play', () => updateHeroVideoUI(true));
    heroBgVideo.addEventListener('pause', () => updateHeroVideoUI(false));

    if (heroVideoToggle) {
      heroVideoToggle.addEventListener('click', () => {
        if (heroBgVideo.paused) {
          heroBgVideo.play().catch(() => {});
        } else {
          heroBgVideo.pause();
        }
      });
    }
  }

  // ── Carga por etapas y reproducción de videos de fondo ─────
  const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  const videoBgs = document.querySelectorAll('.fs-video-bg[data-video]');

  function syncReducedMotionVideos(prefersReduced) {
    if (!prefersReduced) return;
    document.querySelectorAll('video[autoplay]').forEach(video => {
      video.removeAttribute('autoplay');
      video.pause();
    });
  }

  reducedMotionQuery.addEventListener('change', (e) => {
    syncReducedMotionVideos(e.matches);
  });

  const videoLoader = new IntersectionObserver(
    (entries) => {
      entries.forEach(entry => {
        const container = entry.target;
        const existingVideo = container.querySelector('video');

        if (entry.isIntersecting) {
          if (!container.dataset.loaded) {
            container.dataset.loaded = 'true';
            const src = container.dataset.video;

            const video = document.createElement('video');
            video.muted       = true;
            video.loop        = true;
            video.playsInline = true;
            video.preload     = 'metadata';
            video.setAttribute('width', '1280');
            video.setAttribute('height', '720');
            video.setAttribute('loading', 'lazy');
            video.setAttribute('aria-hidden', 'true');
            if (!reducedMotionQuery.matches) {
              video.autoplay = true;
            }

            const source = document.createElement('source');
            source.src  = src;
            source.type = 'video/mp4';
            video.appendChild(source);

            container.appendChild(video);

            const section = container.closest('.fs-section');
            if (section) section.classList.add('has-video');

            video.addEventListener('playing', () => {
              video.classList.add('playing');
            }, { once: true });

            video.addEventListener('canplay', () => {
              setTimeout(() => video.classList.add('playing'), 100);
            }, { once: true });

            if (!reducedMotionQuery.matches) {
              video.play().catch(() => {});
            }
          } else if (existingVideo && !reducedMotionQuery.matches) {
            existingVideo.play().catch(() => {});
          }
        } else if (existingVideo && !existingVideo.paused) {
          existingVideo.pause();
        }
      });
    },
    {
      rootMargin: '250px 0px',
      threshold: 0.05
    }
  );

  videoBgs.forEach(bg => videoLoader.observe(bg));

  // ── Acordeón de Soluciones (Filtros por categoría) ──────────
  const solutionsAccordion = document.getElementById('solutionsAccordion');
  const filterPills = document.querySelectorAll('.filter-pill');
  const solutionsCount = document.getElementById('solutionsCount');

  if (solutionsAccordion) {
    const solutionItems = Array.from(solutionsAccordion.querySelectorAll('.solution-item'));
    const totalCount = solutionItems.length;

    filterPills.forEach(pill => {
      pill.addEventListener('click', () => {
        const filter = pill.dataset.filter;
        filterPills.forEach(p => {
          const isActive = p === pill;
          p.classList.toggle('is-active', isActive);
          p.setAttribute('aria-pressed', String(isActive));
        });

        let visibleCount = 0;
        solutionItems.forEach(item => {
          const match = filter === 'all' || item.dataset.category === filter;
          item.hidden = !match;
          if (match) visibleCount += 1;
          else item.open = false;
        });

        if (solutionsCount) {
          solutionsCount.textContent = `Mostrando ${visibleCount} de ${totalCount} soluciones`;
        }
      });
    });

    // Carga diferida de videos de servicio al desplegar y pausa automática al cerrar
    solutionItems.forEach(item => {
      const video = item.querySelector('.solution-video');
      if (!video) return;

      video.addEventListener('play', () => {
        stopAllAudios();
      });

      item.addEventListener('toggle', () => {
        if (item.open) {
          if (video.dataset.poster && !video.getAttribute('poster')) {
            video.setAttribute('poster', video.dataset.poster);
            delete video.dataset.poster;
          }
          let needsLoad = false;
          video.querySelectorAll('source[data-src]').forEach(source => {
            source.src = source.dataset.src;
            source.removeAttribute('data-src');
            needsLoad = true;
          });
          if (video.preload === 'none') {
            video.preload = 'metadata';
          }
          if (needsLoad && video.readyState === 0) {
            video.load();
          }
        } else if (!video.paused) {
          video.pause();
        }
      });
    });
  }

  // ── Animaciones de aparición en scroll ─────────────────────
  const fadeTargets = document.querySelectorAll(
    '.card, .service-item, .visual-card, .contact-item, .stat, .hero-partner-card, .video-feature-card'
  );

  fadeTargets.forEach(el => el.classList.add('fade-in'));

  const fadeObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          const siblings = Array.from(entry.target.parentElement.children);
          const index = siblings.indexOf(entry.target);
          setTimeout(() => entry.target.classList.add('visible'), index * 70);
          fadeObserver.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.1 }
  );

  fadeTargets.forEach(el => fadeObserver.observe(el));

  // ── Animación de entrada para todas las etiquetas H2 ───────
  if (window.matchMedia('(prefers-reduced-motion: no-preference)').matches) {
    const h2Elements = document.querySelectorAll('h2');
    h2Elements.forEach(h2 => h2.classList.add('h2-reveal'));

    const h2Observer = new IntersectionObserver(
      (entries) => {
        entries.forEach(entry => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            h2Observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.2 }
    );

    h2Elements.forEach(h2 => h2Observer.observe(h2));
  }

  // ── Fallback de animación para badges y subtítulos ─────────
  if (
    !CSS.supports('(animation-timeline: view()) and (animation-range: entry)') &&
    window.matchMedia('(prefers-reduced-motion: no-preference)').matches
  ) {
    const headingBlocks = document.querySelectorAll('.section-heading-block');
    const headingParts = [];

    headingBlocks.forEach(block => {
      const parts = block.querySelectorAll('.section-badge, .fs-subtitle');
      parts.forEach((part, idx) => {
        part.classList.add('heading-reveal-init');
        part.style.transitionDelay = (idx * 110) + 'ms';
        headingParts.push(part);
      });
    });

    const headingObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach(entry => {
          if (entry.isIntersecting) {
            entry.target.classList.add('visible');
            headingObserver.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.15 }
    );

    headingParts.forEach(el => headingObserver.observe(el));
  }

  // ── Contact form (Validación accesible + Resumen de errores) ─
  const form = document.getElementById('contactForm') || document.querySelector('.contact-form');

  if (form) {
    const errorSummary = document.getElementById('formErrorSummary');
    const errorSummaryList = document.getElementById('formErrorSummaryList');
    const successBanner = document.getElementById('formSuccessBanner');
    const supportsUserInvalid = CSS.supports('selector(:user-invalid)');
    const dirtyState = new WeakMap();
    const flagged = new WeakSet();
    const announced = new WeakSet();

    const announcer = document.createElement('div');
    announcer.setAttribute('aria-live', 'polite');
    announcer.classList.add('visually-hidden');
    document.body.append(announcer);
    let announceTimer;
    let announcedField;

    const linkError = (el, shown) => {
      const errorId = el.dataset.error;
      if (!errorId) return;
      const ids = (el.getAttribute('aria-describedby') || '')
        .split(/\s+/)
        .filter((id) => id && id !== errorId);
      if (shown) ids.push(errorId);
      if (ids.length) el.setAttribute('aria-describedby', ids.join(' '));
      else el.removeAttribute('aria-describedby');
    };

    const spokenText = (node) => {
      const copy = node.cloneNode(true);
      copy.querySelectorAll('[aria-hidden="true"]').forEach((n) => n.remove());
      return copy.textContent.replace(/\s+/g, ' ').trim();
    };

    const announceError = (el) => {
      const error = document.getElementById(el.dataset.error);
      if (!error) return;
      const label = el.labels?.[0] ? `${spokenText(el.labels[0])}: ` : '';
      clearTimeout(announceTimer);
      announcer.textContent = '';
      announcedField = el;
      announceTimer = setTimeout(() => {
        announcer.textContent = label + spokenText(error);
      }, 500);
    };

    const syncAria = (el, announce = false, forceInvalidState = false) => {
      if (!el.matches?.('input, select, textarea')) return;

      let invalid = false;
      if (supportsUserInvalid) {
        invalid = el.matches(':user-invalid');
        if (forceInvalidState && !el.validity.valid) {
          invalid = true;
          el.classList.add('user-invalid-fallback');
          el.classList.remove('user-valid-fallback');
        } else if (el.validity.valid) {
          el.classList.remove('user-invalid-fallback');
        }
      } else {
        const state = dirtyState.get(el);
        const shouldShow = forceInvalidState || (state && state.hasBlurred && state.hasInteracted);
        if (shouldShow) {
          const isValid = el.validity.valid;
          el.classList.toggle('user-invalid-fallback', !isValid);
          el.classList.toggle('user-valid-fallback', isValid);
          invalid = !isValid;
        }
      }

      if (invalid) {
        if (announce && !announced.has(el)) {
          announceError(el);
          announced.add(el);
        }
        el.setAttribute('aria-invalid', 'true');
        linkError(el, true);
        flagged.add(el);
      } else if (flagged.has(el) || el.getAttribute('aria-invalid') !== 'true') {
        el.setAttribute('aria-invalid', 'false');
        linkError(el, false);
        flagged.delete(el);
        announced.delete(el);
        if (announcedField === el) {
          clearTimeout(announceTimer);
          announcer.textContent = '';
        }
      }
    };

    const fields = Array.from(form.querySelectorAll('input, select, textarea'));
    fields.forEach((el) => syncAria(el));

    form.addEventListener('blur', (e) => {
      const target = e.target;
      if (!target.matches?.('input, select, textarea')) return;
      const state = dirtyState.get(target) || { hasInteracted: false, hasBlurred: false };
      state.hasBlurred = true;
      dirtyState.set(target, state);
      syncAria(target, true);
    }, true);

    form.addEventListener('input', (e) => {
      const target = e.target;
      if (!target.matches?.('input, select, textarea')) return;
      const state = dirtyState.get(target) || { hasInteracted: false, hasBlurred: false };
      state.hasInteracted = true;
      dirtyState.set(target, state);
      if (target.hasAttribute('aria-invalid')) {
        syncAria(target);
      }
      if (successBanner && !successBanner.hidden) {
        successBanner.hidden = true;
      }
    });

    form.addEventListener('reset', () => {
      setTimeout(() => {
        fields.forEach((el) => {
          dirtyState.delete(el);
          el.classList.remove('user-invalid-fallback', 'user-valid-fallback');
          syncAria(el);
        });
      });
    });

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      if (successBanner) successBanner.hidden = true;

      const invalidFields = fields.filter((el) => !el.validity.valid);

      if (invalidFields.length > 0) {
        invalidFields.forEach((el) => {
          dirtyState.set(el, { hasInteracted: true, hasBlurred: true });
          announced.add(el);
          syncAria(el, false, true);
        });

        if (errorSummary && errorSummaryList) {
          errorSummaryList.innerHTML = '';
          invalidFields.forEach((el) => {
            const li = document.createElement('li');
            const link = document.createElement('a');
            link.href = `#${el.id}`;
            const errorEl = el.dataset.error ? document.getElementById(el.dataset.error) : null;
            const labelText = el.labels?.[0] ? spokenText(el.labels[0]) : el.name;
            const errorText = errorEl ? spokenText(errorEl).replace(/^Error:\s*/i, '') : el.validationMessage;
            link.textContent = `${labelText}: ${errorText}`;
            link.addEventListener('click', (ev) => {
              ev.preventDefault();
              el.focus();
            });
            li.appendChild(link);
            errorSummaryList.appendChild(li);
          });
          errorSummary.hidden = false;
          errorSummary.focus();
        } else {
          invalidFields[0].focus();
        }
        return;
      }

      if (errorSummary) errorSummary.hidden = true;

      const btn = form.querySelector('button[type="submit"], .btn-primary');
      const original = btn.innerHTML;

      btn.innerHTML = '<i class="fas fa-spinner fa-spin" aria-hidden="true"></i> Enviando solicitud…';
      btn.disabled = true;

      setTimeout(() => {
        btn.innerHTML = original;
        btn.disabled = false;
        form.reset();
        if (successBanner) {
          successBanner.hidden = false;
        }
      }, 900);
    });
  }

})();
