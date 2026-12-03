document.addEventListener("DOMContentLoaded", () => {
    const motionQuery =
        typeof window.matchMedia === "function"
            ? window.matchMedia("(prefers-reduced-motion: reduce)")
            : null;
    const finePointerQuery =
        typeof window.matchMedia === "function"
            ? window.matchMedia("(hover: hover) and (pointer: fine)")
            : null;

    let prefersReducedMotion = Boolean(motionQuery && motionQuery.matches);
    const hasFinePointer = Boolean(finePointerQuery && finePointerQuery.matches);
    const supportsIntersectionObserver = typeof window.IntersectionObserver === "function";

    // ----------------------------------------------------------------------
    // Scroll-Triggered Reveal System (.studio-reveal)
    // ----------------------------------------------------------------------
    let revealObserver = null;
    let revealScrollTicking = false;

    function revealAllImmediately() {
        document.querySelectorAll(".studio-reveal:not(.is-visible)").forEach((el) => {
            el.classList.add("is-visible");
        });
    }

    function markRevealVisible(element) {
        if (!element) {
            return;
        }
        element.classList.add("is-visible");
        if (revealObserver) {
            revealObserver.unobserve(element);
        }
    }

    function revealInViewportElements() {
        const viewportThreshold = window.innerHeight * 0.98;
        document.querySelectorAll(".studio-reveal:not(.is-visible)").forEach((el) => {
            const rect = el.getBoundingClientRect();
            if (rect.top < viewportThreshold) {
                markRevealVisible(el);
            }
        });
    }

    function observeReveals(root = document) {
        if (!root || typeof root.querySelectorAll !== "function") {
            return;
        }
        const targets = root.querySelectorAll(".studio-reveal:not(.is-visible)");
        if (prefersReducedMotion || !revealObserver) {
            targets.forEach((el) => el.classList.add("is-visible"));
            return;
        }

        const viewportThreshold = window.innerHeight * 0.98;
        targets.forEach((el) => {
            const rect = el.getBoundingClientRect();
            if (rect.top < viewportThreshold) {
                el.classList.add("is-visible");
                return;
            }
            revealObserver.observe(el);
        });
    }

    function handleRevealScrollFallback() {
        if (prefersReducedMotion || revealScrollTicking) {
            return;
        }
        revealScrollTicking = true;
        window.requestAnimationFrame(() => {
            revealInViewportElements();
            revealScrollTicking = false;
        });
    }

    function handleHashRevealFallback() {
        if (!prefersReducedMotion) {
            window.requestAnimationFrame(revealInViewportElements);
        }
    }

    function initReveals() {
        if (prefersReducedMotion || !supportsIntersectionObserver) {
            revealAllImmediately();
            return;
        }

        document.documentElement.classList.add("studio-js");
        revealObserver = new window.IntersectionObserver(
            (entries) => {
                entries.forEach((entry) => {
                    if (entry.isIntersecting || entry.boundingClientRect.top < window.innerHeight) {
                        markRevealVisible(entry.target);
                    }
                });
            },
            { threshold: 0.05, rootMargin: "0px 0px -24px 0px" }
        );

        observeReveals(document);
        window.addEventListener("scroll", handleRevealScrollFallback, { passive: true });
        window.addEventListener("hashchange", handleHashRevealFallback);
    }

    function handleProjectsRendered(event) {
        const container =
            event && event.detail && event.detail.container
                ? event.detail.container
                : document.getElementById("projectsGrid");
        if (container) {
            observeReveals(container);
        }
    }

    document.addEventListener("studio:projects-rendered", handleProjectsRendered);
    initReveals();

    // ----------------------------------------------------------------------
    // Hero Interactive Ambient Canvas (#heroCanvas)
    // ----------------------------------------------------------------------
    const heroSection = document.getElementById("home");
    const heroCanvas = document.getElementById("heroCanvas");
    const ctx = heroCanvas && typeof heroCanvas.getContext === "function"
        ? heroCanvas.getContext("2d")
        : null;

    let canvasWidth = 0;
    let canvasHeight = 0;
    let dpr = 1;
    let nodes = [];
    let rafId = null;
    let resizeRafId = null;
    let heroObserver = null;
    let isHeroInViewport = true;
    let isDestroyed = false;

    const pointerState = {
        active: false,
        x: 0,
        y: 0,
        targetX: 0,
        targetY: 0
    };

    function createNodes(width, height) {
        const count = width < 640 ? 22 : width < 1024 ? 32 : 44;
        const list = [];
        for (let i = 0; i < count; i += 1) {
            const seed = (i * 9301 + 49297) % 233280;
            const normA = seed / 233280;
            const normB = ((seed * 7 + 13) % 233280) / 233280;
            const speedFactor = (i % 2 === 0 ? 1 : -1) * (0.14 + (i % 5) * 0.045);

            list.push({
                x: normA * width,
                y: normB * height,
                vx: speedFactor,
                vy: (i % 3 === 0 ? -1 : 1) * (0.1 + (i % 4) * 0.04),
                radius: i % 5 === 0 ? 2.1 : 1.35,
                accent: i % 4 === 0
            });
        }
        return list;
    }

    function sizeHeroCanvas() {
        if (!heroCanvas || !ctx) {
            return;
        }
        const rect = heroCanvas.getBoundingClientRect();
        const nextWidth = Math.max(1, Math.floor(rect.width || heroCanvas.clientWidth || window.innerWidth));
        const nextHeight = Math.max(1, Math.floor(rect.height || heroCanvas.clientHeight || 620));
        const nextDpr = Math.min(window.devicePixelRatio || 1, 2);

        if (nextWidth === canvasWidth && nextHeight === canvasHeight && nextDpr === dpr) {
            return;
        }

        canvasWidth = nextWidth;
        canvasHeight = nextHeight;
        dpr = nextDpr;

        heroCanvas.width = Math.floor(canvasWidth * dpr);
        heroCanvas.height = Math.floor(canvasHeight * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

        nodes = createNodes(canvasWidth, canvasHeight);
    }

    function drawCanvasFrame({ stepPhysics = true } = {}) {
        if (!ctx || canvasWidth <= 0 || canvasHeight <= 0) {
            return;
        }

        ctx.clearRect(0, 0, canvasWidth, canvasHeight);

        if (pointerState.active) {
            pointerState.x += (pointerState.targetX - pointerState.x) * 0.14;
            pointerState.y += (pointerState.targetY - pointerState.y) * 0.14;

            const halo = ctx.createRadialGradient(
                pointerState.x,
                pointerState.y,
                0,
                pointerState.x,
                pointerState.y,
                230
            );
            halo.addColorStop(0, "rgba(109, 158, 255, 0.08)");
            halo.addColorStop(0.55, "rgba(109, 158, 255, 0.025)");
            halo.addColorStop(1, "rgba(9, 13, 24, 0)");
            ctx.fillStyle = halo;
            ctx.fillRect(0, 0, canvasWidth, canvasHeight);
        }

        const linkDistance = canvasWidth < 640 ? 115 : 145;
        const linkDistanceSq = linkDistance * linkDistance;
        const pointerRadiusSq = 185 * 185;

        for (let i = 0; i < nodes.length; i += 1) {
            const node = nodes[i];

            if (stepPhysics) {
                node.x += node.vx;
                node.y += node.vy;

                if (node.x < 0 || node.x > canvasWidth) {
                    node.vx *= -1;
                    node.x = Math.min(canvasWidth, Math.max(0, node.x));
                }
                if (node.y < 0 || node.y > canvasHeight) {
                    node.vy *= -1;
                    node.y = Math.min(canvasHeight, Math.max(0, node.y));
                }
            }

            // Connect nearby nodes
            for (let j = i + 1; j < nodes.length; j += 1) {
                const other = nodes[j];
                const dx = node.x - other.x;
                const dy = node.y - other.y;
                const distSq = dx * dx + dy * dy;

                if (distSq < linkDistanceSq) {
                    const alpha = (1 - Math.sqrt(distSq) / linkDistance) * 0.14;
                    ctx.beginPath();
                    ctx.moveTo(node.x, node.y);
                    ctx.lineTo(other.x, other.y);
                    ctx.strokeStyle =
                        node.accent || other.accent
                            ? `rgba(109, 158, 255, ${alpha.toFixed(3)})`
                            : `rgba(245, 247, 255, ${(alpha * 0.58).toFixed(3)})`;
                    ctx.lineWidth = 1;
                    ctx.stroke();
                }
            }

            // Highlight proximity lines toward active fine pointer
            let nearPointer = false;
            if (pointerState.active) {
                const px = node.x - pointerState.x;
                const py = node.y - pointerState.y;
                const pDistSq = px * px + py * py;
                if (pDistSq < pointerRadiusSq) {
                    nearPointer = true;
                    const pAlpha = (1 - Math.sqrt(pDistSq) / 185) * 0.22;
                    ctx.beginPath();
                    ctx.moveTo(node.x, node.y);
                    ctx.lineTo(pointerState.x, pointerState.y);
                    ctx.strokeStyle = `rgba(138, 176, 255, ${pAlpha.toFixed(3)})`;
                    ctx.lineWidth = 1;
                    ctx.stroke();
                }
            }

            ctx.beginPath();
            ctx.arc(node.x, node.y, nearPointer ? node.radius + 0.7 : node.radius, 0, Math.PI * 2);
            ctx.fillStyle =
                nearPointer || node.accent
                    ? "rgba(109, 158, 255, 0.52)"
                    : "rgba(160, 170, 189, 0.32)";
            ctx.fill();
        }
    }

    function stopCanvasLoop() {
        if (rafId !== null) {
            window.cancelAnimationFrame(rafId);
            rafId = null;
        }
    }

    function shouldAnimateCanvas() {
        return Boolean(
            !isDestroyed &&
            ctx &&
            !prefersReducedMotion &&
            !document.hidden &&
            isHeroInViewport
        );
    }

    function renderLoop() {
        if (!shouldAnimateCanvas()) {
            rafId = null;
            return;
        }
        drawCanvasFrame({ stepPhysics: true });
        rafId = window.requestAnimationFrame(renderLoop);
    }

    function startCanvasLoop() {
        if (!shouldAnimateCanvas() || rafId !== null) {
            return;
        }
        rafId = window.requestAnimationFrame(renderLoop);
    }

    function handleHeroPointerMove(event) {
        if (prefersReducedMotion || !hasFinePointer || !heroCanvas) {
            return;
        }
        const rect = heroCanvas.getBoundingClientRect();
        pointerState.targetX = event.clientX - rect.left;
        pointerState.targetY = event.clientY - rect.top;
        if (!pointerState.active) {
            pointerState.x = pointerState.targetX;
            pointerState.y = pointerState.targetY;
            pointerState.active = true;
        }
    }

    function handleHeroPointerLeave() {
        pointerState.active = false;
    }

    function handleWindowResize() {
        if (resizeRafId !== null || isDestroyed) {
            return;
        }
        resizeRafId = window.requestAnimationFrame(() => {
            resizeRafId = null;
            sizeHeroCanvas();
            if (prefersReducedMotion || !shouldAnimateCanvas()) {
                drawCanvasFrame({ stepPhysics: false });
            }
        });
    }

    function handleVisibilityChange() {
        if (document.hidden) {
            stopCanvasLoop();
        } else {
            startCanvasLoop();
        }
    }

    function handleMotionPreferenceChange(event) {
        prefersReducedMotion = Boolean(event.matches);
        if (prefersReducedMotion) {
            stopCanvasLoop();
            pointerState.active = false;
            document.documentElement.classList.remove("studio-js");
            revealAllImmediately();
            if (revealObserver) {
                revealObserver.disconnect();
            }
            window.removeEventListener("scroll", handleRevealScrollFallback);
            window.removeEventListener("hashchange", handleHashRevealFallback);
            drawCanvasFrame({ stepPhysics: false });
        } else {
            document.documentElement.classList.add("studio-js");
            startCanvasLoop();
        }
    }

    function cleanupMotionLayer(event) {
        if (event && event.persisted) {
            stopCanvasLoop();
            return;
        }
        isDestroyed = true;
        stopCanvasLoop();
        if (resizeRafId !== null) {
            window.cancelAnimationFrame(resizeRafId);
            resizeRafId = null;
        }
        if (revealObserver) {
            revealObserver.disconnect();
            revealObserver = null;
        }
        if (heroObserver) {
            heroObserver.disconnect();
            heroObserver = null;
        }
        document.removeEventListener("studio:projects-rendered", handleProjectsRendered);
        document.removeEventListener("visibilitychange", handleVisibilityChange);
        window.removeEventListener("resize", handleWindowResize);
        window.removeEventListener("scroll", handleRevealScrollFallback);
        window.removeEventListener("hashchange", handleHashRevealFallback);
        if (heroSection && hasFinePointer) {
            heroSection.removeEventListener("pointermove", handleHeroPointerMove);
            heroSection.removeEventListener("pointerleave", handleHeroPointerLeave);
        }
        if (motionQuery && typeof motionQuery.removeEventListener === "function") {
            motionQuery.removeEventListener("change", handleMotionPreferenceChange);
        }
    }

    if (heroCanvas && ctx) {
        sizeHeroCanvas();
        drawCanvasFrame({ stepPhysics: false });

        if (!prefersReducedMotion) {
            if (heroSection && hasFinePointer) {
                heroSection.addEventListener("pointermove", handleHeroPointerMove, { passive: true });
                heroSection.addEventListener("pointerleave", handleHeroPointerLeave);
            }

            if (supportsIntersectionObserver) {
                heroObserver = new window.IntersectionObserver(
                    (entries) => {
                        const entry = entries[0];
                        isHeroInViewport = Boolean(entry && entry.isIntersecting);
                        if (isHeroInViewport) {
                            startCanvasLoop();
                        } else {
                            stopCanvasLoop();
                        }
                    },
                    { threshold: 0.01 }
                );
                heroObserver.observe(heroSection || heroCanvas);
            }

            startCanvasLoop();
        }

        window.addEventListener("resize", handleWindowResize, { passive: true });
        document.addEventListener("visibilitychange", handleVisibilityChange);
    }

    if (motionQuery) {
        if (typeof motionQuery.addEventListener === "function") {
            motionQuery.addEventListener("change", handleMotionPreferenceChange);
        } else if (typeof motionQuery.addListener === "function") {
            motionQuery.addListener(handleMotionPreferenceChange);
        }
    }

    window.addEventListener("pagehide", cleanupMotionLayer);
});
