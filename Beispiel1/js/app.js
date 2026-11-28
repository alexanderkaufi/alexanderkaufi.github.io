/**
 * GROW — Multi-Layer 3D Botanical Parallax Experience
 * Features:
 * - WebP progressive loading with automatic fallback + fast Scene 1 preloader
 * - Lazy background hydration of inactive scenes
 * - Local Swiper 11 vertical slider (trackpad-tuned) + built-in offline fallback
 * - Dual-axis 3D parallax (desktop cursor + subtle perspective tilt + mobile gyroscope)
 * - Ambient drifting depth light particles on <canvas>
 * - Rolling odometer counter, clickable philosophy cards, 3-step Room Configurator
 * - True WCAG focus trap + `inert` background locking for all dialogs
 */
(function () {
    'use strict';

    const SCENES = [
        {
            slug: 'grow',
            name: 'Grow',
            concept: 'GROW — Raumbegrünung',
            particleColor: [138, 214, 171],
            summary: 'Vertikale Pflanzenwände und Hydrokultur-Systeme schaffen spürbare Ruhe, verbessern das Raumklima und absorbieren Nachhall.',
            tags: ['Automatisierte Bewässerung', 'Akustik-Plus', 'Modern & Urban']
        },
        {
            slug: 'wood',
            name: 'Wood',
            concept: 'WOOD — Organische Architektur',
            particleColor: [194, 217, 139],
            summary: 'Konservierte Waldmoose, gealterte Hölzer und skulpturale Sukkulenten funktionieren selbst bei wenig Tageslicht mit minimaler Pflege.',
            tags: ['Wenig Licht geeignet', 'Nahezu pflegefrei', 'Warm & Haptisch']
        },
        {
            slug: 'leaf',
            name: 'Leaf',
            concept: 'LEAF — Filigrane Botanik',
            particleColor: [106, 209, 188],
            summary: 'Kuratierte tropische Solitärpflanzen wie Monstera und Farne setzen lebendige Licht- und Schattenakzente im Raum.',
            tags: ['Architektonische Solitäre', 'Maßgefertigte Gefäße', 'Lebendige Ästhetik']
        }
    ];

    const CONFIGURATOR_QUESTIONS = [
        {
            id: 'light',
            prompt: '1. Wie sind die Lichtverhältnisse in Ihrem Raum?',
            options: [
                {
                    label: 'Viel Tageslicht / große Fenster',
                    hint: 'Helle Räume mit direktem oder hellem indirektem Licht',
                    scores: { grow: 2, wood: 0, leaf: 2 }
                },
                {
                    label: 'Ausgewogener Halbschatten',
                    hint: 'Typisches Wohn- oder Bürolicht abseits direkter Sonne',
                    scores: { grow: 2, wood: 1, leaf: 2 }
                },
                {
                    label: 'Wenig Tageslicht / innenliegend',
                    hint: 'Flure, Konferenzräume oder nordseitige Bereiche',
                    scores: { grow: 1, wood: 3, leaf: 0 }
                }
            ]
        },
        {
            id: 'style',
            prompt: '2. Welche Raumwirkung wünschen Sie sich?',
            options: [
                {
                    label: 'Architektonisch, klar & lebendig',
                    hint: 'Vertikale Begrünung als Statement & für bessere Akustik',
                    scores: { grow: 3, wood: 0, leaf: 1 }
                },
                {
                    label: 'Warm, erdig & haptisch',
                    hint: 'Natürliches Holz, ruhige Moosstrukturen und Geborgenheit',
                    scores: { grow: 0, wood: 3, leaf: 1 }
                },
                {
                    label: 'Filigran, tropisch & skulptural',
                    hint: 'Markante Einzelpflanzen als ruhiger Blickfang',
                    scores: { grow: 1, wood: 0, leaf: 3 }
                }
            ]
        },
        {
            id: 'care',
            prompt: '3. Wie hoch darf der Pflegeaufwand sein?',
            options: [
                {
                    label: 'Vollautomatisch / rundum betreut',
                    hint: 'Technisch gestützte Bewässerung oder Studio-Pflegeservice',
                    scores: { grow: 3, wood: 1, leaf: 1 }
                },
                {
                    label: 'So gering wie möglich',
                    hint: 'Dauerhaft schön ohne regelmäßiges Gießen',
                    scores: { grow: 0, wood: 3, leaf: 0 }
                },
                {
                    label: 'Ich kümmere mich gern selbst',
                    hint: 'Freude an wachsenden, saisonal lebendigen Pflanzen',
                    scores: { grow: 1, wood: 0, leaf: 3 }
                }
            ]
        }
    ];

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const supportsFinePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

    const mainStage = document.getElementById('main-stage');
    const preloaderEl = document.getElementById('preloader');
    const preloaderFill = document.getElementById('preloader-fill');
    const particlesCanvas = document.getElementById('ambient-particles');

    const railItems = Array.from(document.querySelectorAll('.scene-rail__item'));
    const overlaySceneBtns = Array.from(document.querySelectorAll('.overlay-scene-btn'));
    const navItems = Array.from(document.querySelectorAll('.main-menu li'));
    const conceptCards = Array.from(document.querySelectorAll('.concept-card'));

    const sceneReelEl = document.getElementById('scene-reel');
    const sceneSrStatusEl = document.getElementById('scene-sr-status');
    const sceneProgressEl = document.getElementById('scene-progress');
    const sceneNameEl = document.getElementById('scene-name');
    const scrollCueBtn = document.getElementById('scroll-cue');
    const scrollCueText = document.getElementById('scroll-cue-text');
    const btnPrev = document.getElementById('btn-prev');
    const btnNext = document.getElementById('btn-next');
    const menuToggleBtn = document.getElementById('menu-toggle');

    const overlayMenu = document.getElementById('overlay-menu');
    const configuratorModal = document.getElementById('configurator-modal');
    const infoModal = document.getElementById('info-modal');
    const contactModal = document.getElementById('contact-modal');
    const legalModal = document.getElementById('legal-modal');
    const allOverlays = [overlayMenu, configuratorModal, infoModal, contactModal, legalModal];

    const contactForm = document.getElementById('contact-form');
    const contactSubmitBtn = document.getElementById('contact-submit-btn');
    const contactFormView = document.getElementById('contact-form-view');
    const contactSuccessView = document.getElementById('contact-success');
    const contactSuccessSummary = document.getElementById('contact-success-summary');
    const contactMailtoLink = document.getElementById('contact-mailto-link');
    const formErrorEl = document.getElementById('form-error');

    const configuratorBody = document.getElementById('configurator-body');
    const configuratorFooter = document.getElementById('configurator-footer');
    const configuratorBars = Array.from(document.querySelectorAll('[data-step-bar]'));

    let activeOverlay = null;
    let lastFocusedElement = null;
    let activeSceneIndex = 0;

    /* ----------------------------------------------------------------------
       1. WebP Support Detection, Fast Scene-1 Preloader & Lazy Hydration
       ---------------------------------------------------------------------- */
    function supportsWebP() {
        try {
            const canvas = document.createElement('canvas');
            if (!canvas.getContext) return false;
            return canvas.toDataURL('image/webp').indexOf('data:image/webp') === 0;
        } catch {
            return false;
        }
    }

    const useWebP = supportsWebP();
    const hydratedSlides = new Set();

    function hydrateSlideLayers(slideEl, onLayerLoaded) {
        if (!slideEl || hydratedSlides.has(slideEl)) {
            return Promise.resolve();
        }
        hydratedSlides.add(slideEl);

        const layers = Array.from(slideEl.querySelectorAll('.slider__layer-inner'));
        const promises = layers.map(layer => {
            const src = useWebP ? layer.dataset.bgWebp : layer.dataset.bgFallback;
            const fallback = layer.dataset.bgFallback;
            return new Promise(resolve => {
                const img = new Image();
                let settled = false;
                const finish = finalSrc => {
                    if (settled) return;
                    settled = true;
                    layer.style.backgroundImage = `url(${finalSrc})`;
                    layer.classList.add('is-ready');
                    if (typeof onLayerLoaded === 'function') onLayerLoaded();
                    resolve();
                };
                img.onload = () => finish(src);
                img.onerror = () => finish(fallback);
                img.src = src;
            });
        });

        return Promise.all(promises);
    }

    function runPreloaderAndLazyLoad(slides, initialIndex) {
        const firstSlide = slides[initialIndex] || slides[0];
        const totalInitialLayers = firstSlide ? firstSlide.querySelectorAll('.slider__layer-inner').length : 1;
        let loadedCount = 0;
        let revealed = false;

        function revealStage() {
            if (revealed) return;
            revealed = true;
            if (preloaderFill) preloaderFill.style.transform = 'scaleX(1)';
            window.requestAnimationFrame(() => {
                document.body.classList.add('is-loaded');
                if (preloaderEl) preloaderEl.classList.add('is-hidden');
            });

            // Lazily hydrate remaining slides in background so scrolling is instant
            const hydrateRest = () => {
                slides.forEach((slide, idx) => {
                    if (idx !== initialIndex) hydrateSlideLayers(slide);
                });
            };
            if ('requestIdleCallback' in window) {
                window.requestIdleCallback(hydrateRest, { timeout: 1400 });
            } else {
                window.setTimeout(hydrateRest, 350);
            }
        }

        // Fail-safe so the stage never waits longer than 950ms
        const failsafeTimer = window.setTimeout(revealStage, 950);

        hydrateSlideLayers(firstSlide, () => {
            loadedCount += 1;
            const ratio = Math.min(1, 0.2 + (loadedCount / Math.max(1, totalInitialLayers)) * 0.8);
            if (preloaderFill) preloaderFill.style.transform = `scaleX(${ratio.toFixed(2)})`;
        }).then(() => {
            window.clearTimeout(failsafeTimer);
            revealStage();
        });
    }

    /* ----------------------------------------------------------------------
       2. Vertical Slider Engine (Local Swiper 11 + Resilient Offline Fallback)
       ---------------------------------------------------------------------- */
    function createFallbackSlider(container, initialIndex) {
        container.classList.add('is-fallback');
        const wrapper = container.querySelector('.swiper-wrapper');
        const slides = Array.from(container.querySelectorAll('.swiper-slide'));
        const listeners = { slideChange: [] };

        let currentIndex = Math.max(0, Math.min(initialIndex, slides.length - 1));
        let wheelEnabled = true;
        let wheelLocked = false;
        let touchStartY = 0;

        function render() {
            wrapper.style.transform = `translate3d(0, ${-currentIndex * 100}%, 0)`;
            slides.forEach((slide, idx) => {
                slide.classList.toggle('swiper-slide-active', idx === currentIndex);
                // Match Swiper's progress sign: slide below = -1, active = 0, slide above = +1
                const progress = Math.max(-1, Math.min(1, currentIndex - idx));
                slide.querySelectorAll('[data-swiper-parallax]').forEach(el => {
                    const raw = el.getAttribute('data-swiper-parallax') || '0';
                    const y = raw.includes('%') ? `${parseFloat(raw) * progress}%` : `${parseFloat(raw) * progress}px`;
                    let transform = `translate3d(0, ${y}, 0)`;
                    const scaleAttr = el.getAttribute('data-swiper-parallax-scale');
                    if (scaleAttr !== null) {
                        const o = parseFloat(scaleAttr);
                        const s = o - (o - 1) * (1 - Math.abs(progress));
                        transform += ` scale(${s.toFixed(3)})`;
                    }
                    el.style.transform = transform;

                    const opAttr = el.getAttribute('data-swiper-parallax-opacity');
                    if (opAttr !== null) {
                        const d = parseFloat(opAttr);
                        el.style.opacity = String(d - (d - 1) * (1 - Math.abs(progress)));
                    }
                });
            });
        }

        function goTo(index) {
            const clamped = Math.max(0, Math.min(index, slides.length - 1));
            if (clamped === currentIndex) return;
            currentIndex = clamped;
            render();
            listeners.slideChange.forEach(cb => cb());
        }

        container.addEventListener('wheel', event => {
            if (!wheelEnabled || wheelLocked || Math.abs(event.deltaY) < 18) return;
            event.preventDefault();
            wheelLocked = true;
            goTo(currentIndex + (event.deltaY > 0 ? 1 : -1));
            window.setTimeout(() => {
                wheelLocked = false;
            }, 650);
        }, { passive: false });

        container.addEventListener('touchstart', event => {
            if (event.touches.length === 1) touchStartY = event.touches[0].clientY;
        }, { passive: true });

        container.addEventListener('touchend', event => {
            if (!wheelEnabled || !event.changedTouches.length) return;
            const deltaY = touchStartY - event.changedTouches[0].clientY;
            if (Math.abs(deltaY) > 45) goTo(currentIndex + (deltaY > 0 ? 1 : -1));
        }, { passive: true });

        document.addEventListener('keydown', event => {
            if (!wheelEnabled) return;
            if (event.key === 'ArrowDown' || event.key === 'PageDown') {
                event.preventDefault();
                goTo(currentIndex + 1);
            } else if (event.key === 'ArrowUp' || event.key === 'PageUp') {
                event.preventDefault();
                goTo(currentIndex - 1);
            }
        });

        render();

        return {
            get activeIndex() { return currentIndex; },
            slides,
            slideTo: goTo,
            slideNext: () => goTo(currentIndex + 1),
            slidePrev: () => goTo(currentIndex - 1),
            mousewheel: {
                enable: () => { wheelEnabled = true; },
                disable: () => { wheelEnabled = false; }
            },
            keyboard: { enable: () => {}, disable: () => {} },
            on(eventName, cb) {
                if (listeners[eventName]) listeners[eventName].push(cb);
            }
        };
    }

    function getInitialSlideFromHash() {
        const hash = window.location.hash.replace('#', '').toLowerCase();
        const found = SCENES.findIndex(scene => scene.slug === hash);
        return found >= 0 ? found : 0;
    }

    function createSlider(initialIndex) {
        if (typeof window.Swiper !== 'undefined') {
            return new window.Swiper('.swiper.slider', {
                direction: 'vertical',
                initialSlide: initialIndex,
                speed: prefersReducedMotion ? 250 : 1850,
                parallax: !prefersReducedMotion,
                simulateTouch: true,
                grabCursor: true,
                touchRatio: 1,
                threshold: 4,
                noSwipingSelector: 'button, a, input, select, textarea, label',
                freeMode: {
                    enabled: true,
                    sticky: false,
                    momentum: true,
                    momentumRatio: 0.42,
                    momentumBounce: false,
                    momentumVelocityRatio: 0.55
                },
                mousewheel: false,
                keyboard: {
                    enabled: true,
                    onlyInViewport: true
                },
                resistanceRatio: 0.55,
                watchSlidesProgress: true
            });
        }
        return createFallbackSlider(mainStage, initialIndex);
    }

    /**
     * Silky continuous vertical wheel/trackpad scrolling so users can slowly glide
     * millimeter-by-millimeter down or up through all 3 parallax depth planes.
     */
    function initSmoothWheelScroll(slider) {
        if (!slider || typeof slider.setTranslate !== 'function') return;

        let targetTranslate = slider.getTranslate();
        let currentTranslate = targetTranslate;
        let wheelRafId = null;
        let programmaticActive = false;

        function clampTranslate(val) {
            const minT = slider.minTranslate();
            const maxT = slider.maxTranslate();
            return Math.max(maxT, Math.min(minT, val));
        }

        function stopWheelAnim() {
            if (wheelRafId !== null) {
                window.cancelAnimationFrame(wheelRafId);
                wheelRafId = null;
            }
        }

        function syncFromSlider() {
            const live = slider.getTranslate();
            currentTranslate = live;
            targetTranslate = live;
        }

        function updateContinuousHUD() {
            if (sceneProgressEl && typeof slider.progress === 'number') {
                const clamped = Math.max(0, Math.min(1, slider.progress));
                const pct = 33.333 + clamped * 66.667;
                sceneProgressEl.style.width = `${pct.toFixed(2)}%`;
            }
            // Hydrate upcoming slide proactively as user pulls down
            const nearest = Math.round(
                Math.max(0, Math.min(1, slider.progress || 0)) * (slider.slides.length - 1)
            );
            if (slider.slides[nearest]) hydrateSlideLayers(slider.slides[nearest]);
            if (slider.slides[nearest + 1]) hydrateSlideLayers(slider.slides[nearest + 1]);
        }

        function wheelTick() {
            const diff = targetTranslate - currentTranslate;
            if (Math.abs(diff) < 0.35) {
                currentTranslate = targetTranslate;
                slider.setTransition(0);
                slider.setTranslate(currentTranslate);
                slider.updateProgress();
                slider.updateActiveIndex();
                slider.updateSlidesClasses();
                updateContinuousHUD();
                wheelRafId = null;
                return;
            }

            currentTranslate += diff * 0.11;
            slider.setTransition(0);
            slider.setTranslate(currentTranslate);
            slider.updateProgress();
            slider.updateActiveIndex();
            slider.updateSlidesClasses();
            updateContinuousHUD();
            wheelRafId = window.requestAnimationFrame(wheelTick);
        }

        mainStage.addEventListener('wheel', event => {
            if (activeOverlay) return;
            const deltaY = event.deltaY;
            if (Math.abs(deltaY) < 0.5) return;
            event.preventDefault();

            // Normalize line/page wheel modes smoothly
            const modeScale = event.deltaMode === 1 ? 32 : event.deltaMode === 2 ? window.innerHeight * 0.6 : 1;
            const scaledDelta = deltaY * modeScale * 0.72;

            if (wheelRafId === null || programmaticActive) {
                programmaticActive = false;
                syncFromSlider();
            }

            targetTranslate = clampTranslate(targetTranslate - scaledDelta);
            if (wheelRafId === null) {
                wheelRafId = window.requestAnimationFrame(wheelTick);
            }
        }, { passive: false });

        // Keep continuous drag & programmatic slideTo() seamlessly in sync
        slider.on('touchStart', () => {
            programmaticActive = false;
            stopWheelAnim();
            syncFromSlider();
            mainStage.classList.add('is-dragging');
        });

        slider.on('touchEnd', () => {
            mainStage.classList.remove('is-dragging');
            syncFromSlider();
        });

        slider.on('progress', updateContinuousHUD);

        slider.on('slideChangeTransitionStart', () => {
            programmaticActive = true;
            stopWheelAnim();
        });

        slider.on('slideChangeTransitionEnd', () => {
            programmaticActive = false;
            syncFromSlider();
        });

        window.addEventListener('resize', () => {
            stopWheelAnim();
            window.requestAnimationFrame(() => {
                syncFromSlider();
                updateContinuousHUD();
            });
        }, { passive: true });
    }

    /* ----------------------------------------------------------------------
       4. Synchronized Slide Accessibility & Rolling Odometer HUD
       ---------------------------------------------------------------------- */
    function syncSlideUI(activeIndex, slides) {
        activeSceneIndex = activeIndex;
        const scene = SCENES[activeIndex] || SCENES[0];
        document.body.dataset.scene = String(activeIndex);

        if (slides && slides[activeIndex]) {
            hydrateSlideLayers(slides[activeIndex]);
        }

        if (slides) {
            slides.forEach((slide, idx) => {
                const isActive = idx === activeIndex;
                slide.setAttribute('aria-hidden', String(!isActive));
                slide.querySelectorAll('.slide-content button, .slide-content a').forEach(control => {
                    control.tabIndex = isActive ? 0 : -1;
                });
            });
        }

        railItems.forEach((item, idx) => {
            const isActive = idx === activeIndex;
            item.classList.toggle('is-active', isActive);
            if (isActive) {
                item.setAttribute('aria-current', 'true');
            } else {
                item.removeAttribute('aria-current');
            }
        });

        overlaySceneBtns.forEach((btn, idx) => {
            btn.classList.toggle('is-active', idx === activeIndex);
        });

        // Rolling odometer digit + screen-reader status
        if (sceneReelEl) {
            sceneReelEl.style.transform = `translate3d(0, -${(activeIndex * 1.25).toFixed(2)}em, 0)`;
        }
        if (sceneSrStatusEl) {
            sceneSrStatusEl.textContent = `Szene ${activeIndex + 1} von ${SCENES.length}: ${scene.name}`;
        }
        if (sceneNameEl) sceneNameEl.textContent = scene.name;
        if (sceneProgressEl) {
            sceneProgressEl.style.width = `${((activeIndex + 1) / SCENES.length) * 100}%`;
        }

        const isFirst = activeIndex === 0;
        const isLast = activeIndex === SCENES.length - 1;
        if (btnPrev) btnPrev.disabled = isFirst;
        if (btnNext) btnNext.disabled = isLast;

        if (scrollCueBtn && scrollCueText) {
            scrollCueBtn.classList.toggle('is-end', isLast);
            scrollCueText.textContent = isLast ? 'Nach oben' : 'Scrollen';
            scrollCueBtn.setAttribute(
                'aria-label',
                isLast ? 'Zurück zur ersten Szene' : 'Zur nächsten Szene scrollen'
            );
        }

        highlightConceptCard(activeIndex);

        const targetHash = `#${scene.slug}`;
        if (window.location.hash !== targetHash && window.history && typeof window.history.replaceState === 'function') {
            window.history.replaceState(null, '', targetHash);
        }
    }

    function highlightConceptCard(index) {
        conceptCards.forEach((card, idx) => {
            card.classList.toggle('is-highlighted', idx === index);
        });
    }

    function setActiveNav(navKey) {
        navItems.forEach(item => {
            const btn = item.querySelector('.main-menu__link');
            const isMatch = btn && btn.dataset.nav === navKey;
            item.classList.toggle('active', Boolean(isMatch));
            if (btn) {
                if (isMatch) {
                    btn.setAttribute('aria-current', 'page');
                } else {
                    btn.removeAttribute('aria-current');
                }
            }
        });
    }

    /* ----------------------------------------------------------------------
       5. Pronounced 3-Plane Depth Parallax (Far / Mid / Near GPU translate3d)
       ---------------------------------------------------------------------- */
    const pointerState = { targetX: 0, targetY: 0, currentX: 0, currentY: 0 };

    function initDepthParallax(slider) {
        if (prefersReducedMotion) return;

        let rafId = null;

        function resetInactiveSlides(activeIndex) {
            slider.slides.forEach((slide, idx) => {
                if (idx !== activeIndex) {
                    slide.querySelectorAll('.slider__layer-inner').forEach(layer => {
                        layer.style.transform = '';
                    });
                }
            });
        }

        function tick() {
            pointerState.currentX += (pointerState.targetX - pointerState.currentX) * 0.065;
            pointerState.currentY += (pointerState.targetY - pointerState.currentY) * 0.065;

            const activeSlide = slider.slides[slider.activeIndex];
            if (activeSlide) {
                const maxShiftX = 32;
                const maxShiftY = 18;
                activeSlide.querySelectorAll('.slider__layer-inner').forEach(layer => {
                    const depth = parseFloat(layer.dataset.depth) || 0.5;
                    const tx = (-pointerState.currentX * maxShiftX * depth).toFixed(2);
                    const ty = (-pointerState.currentY * maxShiftY * depth).toFixed(2);
                    layer.style.transform = `translate3d(${tx}px, ${ty}px, 0)`;
                });
            }

            const settled =
                Math.abs(pointerState.targetX - pointerState.currentX) < 0.001 &&
                Math.abs(pointerState.targetY - pointerState.currentY) < 0.001;

            if (!settled) {
                rafId = window.requestAnimationFrame(tick);
            } else {
                rafId = null;
            }
        }

        function scheduleTick() {
            if (rafId === null) {
                rafId = window.requestAnimationFrame(tick);
            }
        }

        if (supportsFinePointer) {
            window.addEventListener('pointermove', event => {
                if (activeOverlay) return;
                pointerState.targetX = (event.clientX / window.innerWidth - 0.5) * 2;
                pointerState.targetY = (event.clientY / window.innerHeight - 0.5) * 2;
                scheduleTick();
            }, { passive: true });

            document.addEventListener('mouseleave', () => {
                pointerState.targetX = 0;
                pointerState.targetY = 0;
                scheduleTick();
            });
        } else if ('DeviceOrientationEvent' in window && typeof window.DeviceOrientationEvent.requestPermission !== 'function') {
            window.addEventListener('deviceorientation', event => {
                if (activeOverlay || event.gamma === null || event.beta === null) return;
                pointerState.targetX = Math.max(-1, Math.min(1, event.gamma / 28));
                pointerState.targetY = Math.max(-1, Math.min(1, (event.beta - 45) / 28));
                scheduleTick();
            }, { passive: true });
        }

        slider.on('slideChange', () => {
            resetInactiveSlides(slider.activeIndex);
            scheduleTick();
        });
    }

    /* ----------------------------------------------------------------------
       6. Ultra-Light Ambient Botanical Light Motes (Pre-baked Sprite Canvas)
       ---------------------------------------------------------------------- */
    function initParticles() {
        if (prefersReducedMotion || !particlesCanvas) return;
        const ctx = particlesCanvas.getContext('2d');
        if (!ctx) return;

        let width = 0;
        let height = 0;
        let animFrame = null;

        // Pre-bake 3 tiny offscreen bokeh sprites (one per scene) — avoids per-frame gradient allocation
        const sprites = SCENES.map(scene => {
            const off = document.createElement('canvas');
            off.width = 32;
            off.height = 32;
            const octx = off.getContext('2d');
            const [r, g, b] = scene.particleColor;
            const grad = octx.createRadialGradient(16, 16, 0, 16, 16, 16);
            grad.addColorStop(0, `rgba(${r}, ${g}, ${b}, 0.9)`);
            grad.addColorStop(0.45, `rgba(${r}, ${g}, ${b}, 0.35)`);
            grad.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`);
            octx.fillStyle = grad;
            octx.fillRect(0, 0, 32, 32);
            return off;
        });

        const count = window.innerWidth < 768 ? 14 : 26;
        const motes = Array.from({ length: count }, () => ({
            x: Math.random(),
            y: Math.random(),
            z: 0.25 + Math.random() * 0.85,
            size: 7 + Math.random() * 14,
            vy: -(0.00008 + Math.random() * 0.00016),
            vx: (Math.random() - 0.5) * 0.0001,
            phase: Math.random() * Math.PI * 2,
            alpha: 0.14 + Math.random() * 0.28
        }));

        function resize() {
            width = window.innerWidth;
            height = window.innerHeight;
            particlesCanvas.width = width;
            particlesCanvas.height = height;
        }

        function draw(time) {
            if (document.hidden) {
                animFrame = null;
                return;
            }

            ctx.clearRect(0, 0, width, height);
            const sprite = sprites[activeSceneIndex] || sprites[0];

            for (let i = 0; i < motes.length; i += 1) {
                const m = motes[i];
                m.y += m.vy * (0.6 + m.z);
                m.x += m.vx + Math.sin(time * 0.00045 + m.phase) * 0.00005;

                if (m.y < -0.05) { m.y = 1.05; m.x = Math.random(); }
                if (m.x < -0.05) m.x = 1.05;
                if (m.x > 1.05) m.x = -0.05;

                const px = m.x * width - pointerState.currentX * 20 * m.z;
                const py = m.y * height - pointerState.currentY * 14 * m.z;
                const size = m.size * (0.7 + m.z * 0.65);
                ctx.globalAlpha = m.alpha * (0.75 + 0.25 * Math.sin(time * 0.0014 + m.phase));
                ctx.drawImage(sprite, px - size * 0.5, py - size * 0.5, size, size);
            }
            ctx.globalAlpha = 1;

            animFrame = window.requestAnimationFrame(draw);
        }

        function start() {
            if (animFrame === null && !document.hidden) {
                animFrame = window.requestAnimationFrame(draw);
            }
        }

        resize();
        window.addEventListener('resize', resize, { passive: true });
        document.addEventListener('visibilitychange', start);
        start();
    }

    /* ----------------------------------------------------------------------
       7. Accessible Overlays with True Focus Trap & `inert` Background Lock
       ---------------------------------------------------------------------- */
    const FOCUSABLE_SELECTOR = [
        'a[href]',
        'button:not([disabled])',
        'input:not([disabled]):not([type="hidden"])',
        'select:not([disabled])',
        'textarea:not([disabled])',
        '[tabindex]:not([tabindex="-1"])'
    ].join(', ');

    function getFocusableIn(container) {
        return Array.from(container.querySelectorAll(FOCUSABLE_SELECTOR)).filter(
            el => !el.hidden && el.offsetParent !== null
        );
    }

    function handleFocusTrap(event) {
        if (event.key !== 'Tab' || !activeOverlay) return;
        const focusables = getFocusableIn(activeOverlay);
        if (!focusables.length) return;

        const first = focusables[0];
        const last = focusables[focusables.length - 1];

        if (event.shiftKey && document.activeElement === first) {
            event.preventDefault();
            last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
            event.preventDefault();
            first.focus();
        }
    }

    function syncHamburger(isOpen) {
        if (!menuToggleBtn) return;
        menuToggleBtn.classList.toggle('anim-menu-btn--state-b', isOpen);
        menuToggleBtn.setAttribute('aria-expanded', String(isOpen));
        menuToggleBtn.setAttribute('aria-label', isOpen ? 'Menü schließen' : 'Menü öffnen');
    }

    function setBackgroundInert(isInert) {
        if (!mainStage) return;
        mainStage.inert = isInert;
        mainStage.setAttribute('aria-hidden', String(isInert));
    }

    function openOverlay(overlayEl, slider, options = {}) {
        closeAllOverlays(slider, { restoreFocus: false });

        lastFocusedElement = document.activeElement;
        activeOverlay = overlayEl;
        overlayEl.classList.add('is-open');
        overlayEl.setAttribute('aria-hidden', 'false');
        setBackgroundInert(true);

        if (slider.mousewheel) slider.mousewheel.disable();
        if (slider.keyboard) slider.keyboard.disable();
        if ('allowTouchMove' in slider) slider.allowTouchMove = false;

        syncHamburger(overlayEl === overlayMenu);

        if (overlayEl === configuratorModal) {
            setActiveNav('configurator');
            renderConfiguratorStep(0, slider);
        } else if (overlayEl === infoModal) {
            setActiveNav('info');
            const tabIdx = Number.isInteger(options.conceptTab) ? options.conceptTab : slider.activeIndex;
            highlightConceptCard(tabIdx);
        } else if (overlayEl === contactModal) {
            setActiveNav('contact');
            resetContactFormView();
            const preferredConcept = options.concept || (SCENES[slider.activeIndex] || SCENES[0]).concept;
            contactForm.querySelectorAll('input[name="concept"]').forEach(radio => {
                radio.checked = radio.value === preferredConcept;
            });
            if (options.prefillMessage) {
                const msgEl = document.getElementById('input-message');
                if (msgEl) msgEl.value = options.prefillMessage;
            }
        }

        window.requestAnimationFrame(() => {
            const focusables = getFocusableIn(overlayEl);
            const preferred = overlayEl.querySelector('input:not([type="radio"]):not([type="checkbox"])');
            (preferred || focusables[0])?.focus();
        });
    }

    function closeAllOverlays(slider, { restoreFocus = true } = {}) {
        const hadOverlay = Boolean(activeOverlay);
        allOverlays.forEach(el => {
            if (!el) return;
            el.classList.remove('is-open');
            el.setAttribute('aria-hidden', 'true');
        });

        activeOverlay = null;
        setBackgroundInert(false);
        syncHamburger(false);
        setActiveNav('scenes');

        if (slider.mousewheel) slider.mousewheel.enable();
        if (slider.keyboard) slider.keyboard.enable();
        if ('allowTouchMove' in slider) slider.allowTouchMove = true;

        if (hadOverlay && restoreFocus && lastFocusedElement && typeof lastFocusedElement.focus === 'function') {
            lastFocusedElement.focus();
        }
    }

    /* ----------------------------------------------------------------------
       8. Interactive 3-Step Room & Light Configurator
       ---------------------------------------------------------------------- */
    const configuratorAnswers = [];

    function renderConfiguratorStep(stepIndex, slider) {
        if (!configuratorBody || !configuratorFooter) return;
        if (stepIndex === 0) configuratorAnswers.length = 0;

        configuratorBars.forEach((bar, idx) => {
            bar.classList.toggle('is-done', idx <= stepIndex);
        });

        if (stepIndex < CONFIGURATOR_QUESTIONS.length) {
            const q = CONFIGURATOR_QUESTIONS[stepIndex];
            configuratorBody.innerHTML = '';

            const heading = document.createElement('p');
            heading.className = 'configurator-question';
            heading.textContent = q.prompt;
            configuratorBody.appendChild(heading);

            const list = document.createElement('div');
            list.className = 'configurator-options';

            q.options.forEach(opt => {
                const btn = document.createElement('button');
                btn.type = 'button';
                btn.className = 'configurator-option';
                btn.innerHTML = `<strong></strong><small></small>`;
                btn.querySelector('strong').textContent = opt.label;
                btn.querySelector('small').textContent = opt.hint;
                btn.addEventListener('click', () => {
                    configuratorAnswers[stepIndex] = opt;
                    renderConfiguratorStep(stepIndex + 1, slider);
                });
                list.appendChild(btn);
            });

            configuratorBody.appendChild(list);

            configuratorFooter.innerHTML = '';
            if (stepIndex > 0) {
                const backBtn = document.createElement('button');
                backBtn.type = 'button';
                backBtn.className = 'button button--ghost button--sm';
                backBtn.textContent = 'Zurück';
                backBtn.addEventListener('click', () => renderConfiguratorStep(stepIndex - 1, slider));
                configuratorFooter.appendChild(backBtn);
            }
            return;
        }

        // Compute recommendation
        const totals = { grow: 0, wood: 0, leaf: 0 };
        configuratorAnswers.forEach(ans => {
            totals.grow += ans.scores.grow;
            totals.wood += ans.scores.wood;
            totals.leaf += ans.scores.leaf;
        });

        const winnerSlug = Object.keys(totals).reduce((best, key) =>
            totals[key] > totals[best] ? key : best, 'grow'
        );
        const winnerIndex = SCENES.findIndex(s => s.slug === winnerSlug);
        const winner = SCENES[winnerIndex] || SCENES[0];
        const choiceSummary = configuratorAnswers.map(a => a.label).join(' · ');

        configuratorBody.innerHTML = `
            <div class="configurator-result">
                <span class="configurator-result__badge">Ihre Empfehlung: 0${winnerIndex + 1} ${winner.name}</span>
                <h3>${winner.concept}</h3>
                <p>${winner.summary}</p>
                <ul class="configurator-result__tags">
                    ${winner.tags.map(t => `<li>${t}</li>`).join('')}
                </ul>
            </div>
        `;

        configuratorFooter.innerHTML = '';

        const applyBtn = document.createElement('button');
        applyBtn.type = 'button';
        applyBtn.className = 'button button--main';
        applyBtn.textContent = `${winner.name} direkt anfragen`;
        applyBtn.addEventListener('click', () => {
            openOverlay(contactModal, slider, {
                concept: winner.concept,
                prefillMessage: `Ergebnis Raum-Finder (${winner.name}): ${choiceSummary}`
            });
        });

        const viewSceneBtn = document.createElement('button');
        viewSceneBtn.type = 'button';
        viewSceneBtn.className = 'button button--ghost';
        viewSceneBtn.textContent = `Szene „${winner.name}“ ansehen`;
        viewSceneBtn.addEventListener('click', () => {
            closeAllOverlays(slider, { restoreFocus: false });
            slider.slideTo(winnerIndex);
        });

        const restartBtn = document.createElement('button');
        restartBtn.type = 'button';
        restartBtn.className = 'text-link';
        restartBtn.textContent = 'Neu starten';
        restartBtn.addEventListener('click', () => renderConfiguratorStep(0, slider));

        configuratorFooter.append(applyBtn, viewSceneBtn, restartBtn);
    }

    /* ----------------------------------------------------------------------
       9. Consultation Form (Endpoint-ready Fetch + DSGVO Consent + Mailto)
       ---------------------------------------------------------------------- */
    function resetContactFormView() {
        if (!contactFormView || !contactSuccessView) return;
        contactFormView.hidden = false;
        contactSuccessView.hidden = true;
        if (formErrorEl) formErrorEl.textContent = '';
        if (contactSubmitBtn) {
            contactSubmitBtn.disabled = false;
            contactSubmitBtn.textContent = 'Anfrage senden';
        }
    }

    function initContactForm() {
        if (!contactForm) return;

        contactForm.addEventListener('submit', async event => {
            event.preventDefault();
            const formData = new FormData(contactForm);
            const name = String(formData.get('name') || '').trim();
            const email = String(formData.get('email') || '').trim();
            const concept = String(formData.get('concept') || SCENES[0].concept);
            const space = String(formData.get('space') || '');
            const message = String(formData.get('message') || '').trim();
            const consentChecked = Boolean(document.getElementById('input-consent')?.checked);

            if (name.length < 2) {
                formErrorEl.textContent = 'Bitte geben Sie Ihren Namen ein.';
                contactForm.querySelector('#input-name')?.focus();
                return;
            }

            if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
                formErrorEl.textContent = 'Bitte geben Sie eine gültige E-Mail-Adresse ein.';
                contactForm.querySelector('#input-email')?.focus();
                return;
            }

            if (!consentChecked) {
                formErrorEl.textContent = 'Bitte stimmen Sie dem Datenschutzhinweis zu.';
                contactForm.querySelector('#input-consent')?.focus();
                return;
            }

            formErrorEl.textContent = '';

            // Optional real backend submission if data-endpoint is configured
            const endpoint = (contactForm.dataset.endpoint || '').trim();
            if (endpoint) {
                contactSubmitBtn.disabled = true;
                contactSubmitBtn.textContent = 'Wird gesendet …';
                try {
                    const response = await window.fetch(endpoint, {
                        method: 'POST',
                        headers: { Accept: 'application/json' },
                        body: formData
                    });
                    if (!response.ok) throw new Error('Server-Fehler');
                } catch {
                    contactSubmitBtn.disabled = false;
                    contactSubmitBtn.textContent = 'Anfrage senden';
                    formErrorEl.textContent = 'Übermittlung fehlgeschlagen. Bitte versuchen Sie es erneut.';
                    return;
                }
            }

            // Prepare mailto handoff link for serverless/demo use
            const mailSubject = encodeURIComponent(`GROW Projektanfrage: ${concept}`);
            const mailBody = encodeURIComponent(
                `Name: ${name}\nE-Mail: ${email}\nKonzept: ${concept}\nRaumtyp: ${space}\n\nNachricht:\n${message || '—'}`
            );
            if (contactMailtoLink) {
                contactMailtoLink.href = `mailto:hallo@grow-studio.example?subject=${mailSubject}&body=${mailBody}`;
                contactMailtoLink.hidden = Boolean(endpoint);
            }

            contactFormView.hidden = true;
            contactSuccessView.hidden = false;
            contactSuccessSummary.textContent = endpoint
                ? `Vielen Dank, ${name}! Ihre Anfrage zu „${concept}“ (${space}) wurde übermittelt. Wir melden uns unter ${email}.`
                : `Vielen Dank, ${name}! Ihre Angaben zu „${concept}“ (${space}) sind vorbereitet – Sie können sie direkt über Ihr E-Mail-Programm absenden oder jederzeit weiter stöbern.`;
            contactForm.reset();
        });
    }

    /* ----------------------------------------------------------------------
       10. Bootstrap & Global Event Delegation
       ---------------------------------------------------------------------- */
    function init() {
        const initialSlide = getInitialSlideFromHash();
        const slider = createSlider(initialSlide);

        runPreloaderAndLazyLoad(slider.slides, slider.activeIndex);
        syncSlideUI(slider.activeIndex, slider.slides);
        slider.on('slideChange', () => syncSlideUI(slider.activeIndex, slider.slides));
        slider.on('slideChangeTransitionEnd', () => syncSlideUI(slider.activeIndex, slider.slides));

        initSmoothWheelScroll(slider);
        initDepthParallax(slider);
        initParticles();
        initContactForm();

        if (menuToggleBtn) {
            menuToggleBtn.addEventListener('anim-menu-btn-clicked', event => {
                if (event.detail) {
                    openOverlay(overlayMenu, slider);
                } else {
                    closeAllOverlays(slider);
                }
            });
        }

        btnPrev?.addEventListener('click', () => slider.slidePrev());
        btnNext?.addEventListener('click', () => slider.slideNext());
        scrollCueBtn?.addEventListener('click', () => {
            if (slider.activeIndex >= SCENES.length - 1) {
                slider.slideTo(0);
            } else {
                slider.slideNext();
            }
        });

        document.addEventListener('click', event => {
            const trigger = event.target.closest('[data-action]');
            if (!trigger) return;

            const action = trigger.dataset.action;
            if (action === 'go-slide') {
                event.preventDefault();
                const targetIndex = Number.parseInt(trigger.dataset.slide, 10);
                closeAllOverlays(slider, { restoreFocus: false });
                if (!Number.isNaN(targetIndex)) slider.slideTo(targetIndex);
            } else if (action === 'open-configurator') {
                event.preventDefault();
                openOverlay(configuratorModal, slider);
            } else if (action === 'open-info') {
                event.preventDefault();
                const tab = trigger.dataset.conceptTab !== undefined
                    ? Number.parseInt(trigger.dataset.conceptTab, 10)
                    : undefined;
                openOverlay(infoModal, slider, { conceptTab: tab });
            } else if (action === 'open-contact') {
                event.preventDefault();
                openOverlay(contactModal, slider, { concept: trigger.dataset.concept });
            } else if (action === 'open-legal') {
                event.preventDefault();
                openOverlay(legalModal, slider);
            } else if (action === 'close-overlays') {
                event.preventDefault();
                closeAllOverlays(slider);
            }
        });

        document.addEventListener('keydown', event => {
            handleFocusTrap(event);

            if (event.key === 'Escape' && activeOverlay) {
                event.preventDefault();
                closeAllOverlays(slider);
                return;
            }

            if (activeOverlay) return;
            const tag = document.activeElement?.tagName;
            if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

            if (event.key === '1' || event.key === '2' || event.key === '3') {
                slider.slideTo(Number(event.key) - 1);
            } else if (event.key === 'Home') {
                slider.slideTo(0);
            } else if (event.key === 'End') {
                slider.slideTo(SCENES.length - 1);
            }
        });
    }

    init();
})();
