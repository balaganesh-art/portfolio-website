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
    // Global Mouse-Reactive & Ambient Background Canvas (#globalBgCanvas)
    // ----------------------------------------------------------------------
    const globalBgCanvas = document.getElementById("globalBgCanvas");
    const ctx = globalBgCanvas && typeof globalBgCanvas.getContext === "function"
        ? globalBgCanvas.getContext("2d")
        : null;

    let canvasWidth = 0;
    let canvasHeight = 0;
    let dpr = 1;
    let nodes = [];
    let rafId = null;
    let resizeRafId = null;
    let isDestroyed = false;
    let ambientPhase = 0;

    const pointerState = {
        active: false,
        x: 0,
        y: 0,
        trailX: 0,
        trailY: 0,
        targetX: 0,
        targetY: 0,
        blend: 0
    };

    function createNodes(width, height) {
        const count = width < 640 ? 18 : width < 1024 ? 26 : 34;
        const list = [];
        for (let i = 0; i < count; i += 1) {
            const seed = (i * 9301 + 49297) % 233280;
            const normA = seed / 233280;
            const normB = ((seed * 7 + 13) % 233280) / 233280;
            const speedFactor = (i % 2 === 0 ? 1 : -1) * (0.11 + (i % 5) * 0.035);

            list.push({
                x: normA * width,
                y: normB * height,
                vx: speedFactor,
                vy: (i % 3 === 0 ? -1 : 1) * (0.08 + (i % 4) * 0.03),
                radius: i % 5 === 0 ? 1.85 : 1.2,
                tone: i % 3 === 0 ? "violet" : i % 2 === 0 ? "blue" : "neutral"
            });
        }
        return list;
    }

    function sizeGlobalCanvas() {
        if (!globalBgCanvas || !ctx) {
            return;
        }
        const nextWidth = Math.max(1, Math.floor(window.innerWidth || document.documentElement.clientWidth));
        const nextHeight = Math.max(1, Math.floor(window.innerHeight || document.documentElement.clientHeight));
        const nextDpr = Math.min(window.devicePixelRatio || 1, 1.75);

        if (nextWidth === canvasWidth && nextHeight === canvasHeight && nextDpr === dpr) {
            return;
        }

        const firstInit = canvasWidth === 0;
        canvasWidth = nextWidth;
        canvasHeight = nextHeight;
        dpr = nextDpr;

        globalBgCanvas.width = Math.floor(canvasWidth * dpr);
        globalBgCanvas.height = Math.floor(canvasHeight * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

        if (firstInit) {
            pointerState.x = canvasWidth * 0.55;
            pointerState.y = canvasHeight * 0.36;
            pointerState.trailX = pointerState.x;
            pointerState.trailY = pointerState.y;
            pointerState.targetX = pointerState.x;
            pointerState.targetY = pointerState.y;
        }

        nodes = createNodes(canvasWidth, canvasHeight);
    }

    function drawAmbientWash(centerX, centerY, radius, innerRgba, midRgba) {
        const grad = ctx.createRadialGradient(centerX, centerY, 0, centerX, centerY, radius);
        grad.addColorStop(0, innerRgba);
        grad.addColorStop(0.45, midRgba);
        grad.addColorStop(1, "rgba(9, 13, 24, 0)");
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, canvasWidth, canvasHeight);
    }

    function drawCanvasFrame({ stepPhysics = true } = {}) {
        if (!ctx || canvasWidth <= 0 || canvasHeight <= 0) {
            return;
        }

        ctx.clearRect(0, 0, canvasWidth, canvasHeight);

        if (stepPhysics) {
            ambientPhase += 0.008;
        }

        // Smooth ambient drift (active on mobile and subtly layered under desktop)
        const ambientX = canvasWidth * (0.5 + Math.sin(ambientPhase * 0.9) * 0.24);
        const ambientY = canvasHeight * (0.44 + Math.cos(ambientPhase * 0.65) * 0.2);
        const ambientRadius = Math.max(260, Math.min(460, Math.max(canvasWidth, canvasHeight) * 0.42));

        const violetX = canvasWidth * (0.48 + Math.cos(ambientPhase * 0.72) * 0.26);
        const violetY = canvasHeight * (0.58 + Math.sin(ambientPhase * 0.55) * 0.22);

        const ambientOpacityBoost = hasFinePointer && pointerState.blend > 0.05 ? 0.58 : 1;
        drawAmbientWash(
            ambientX,
            ambientY,
            ambientRadius,
            `rgba(109, 158, 255, ${(0.072 * ambientOpacityBoost).toFixed(3)})`,
            `rgba(109, 158, 255, ${(0.024 * ambientOpacityBoost).toFixed(3)})`
        );
        drawAmbientWash(
            violetX,
            violetY,
            ambientRadius * 0.92,
            `rgba(124, 109, 255, ${(0.055 * ambientOpacityBoost).toFixed(3)})`,
            `rgba(91, 110, 255, ${(0.018 * ambientOpacityBoost).toFixed(3)})`
        );

        // Smooth cursor-following dual-tone lighting on pointer devices
        const targetBlend = hasFinePointer && pointerState.active ? 1 : 0;
        pointerState.blend += (targetBlend - pointerState.blend) * (stepPhysics ? 0.065 : 1);

        if (stepPhysics && pointerState.active) {
            pointerState.x += (pointerState.targetX - pointerState.x) * 0.085;
            pointerState.y += (pointerState.targetY - pointerState.y) * 0.085;
            pointerState.trailX += (pointerState.targetX - pointerState.trailX) * 0.04;
            pointerState.trailY += (pointerState.targetY - pointerState.trailY) * 0.04;
        }

        if (pointerState.blend > 0.01) {
            const cursorRadius = Math.max(300, Math.min(470, canvasWidth * 0.34));
            drawAmbientWash(
                pointerState.trailX,
                pointerState.trailY,
                cursorRadius * 0.95,
                `rgba(124, 109, 255, ${(0.068 * pointerState.blend).toFixed(3)})`,
                `rgba(109, 158, 255, ${(0.022 * pointerState.blend).toFixed(3)})`
            );
            drawAmbientWash(
                pointerState.x,
                pointerState.y,
                cursorRadius,
                `rgba(109, 158, 255, ${(0.128 * pointerState.blend).toFixed(3)})`,
                `rgba(124, 109, 255, ${(0.048 * pointerState.blend).toFixed(3)})`
            );
        }

        const linkDistance = canvasWidth < 640 ? 105 : 135;
        const linkDistanceSq = linkDistance * linkDistance;
        const pointerRadius = 210;
        const pointerRadiusSq = pointerRadius * pointerRadius;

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

            // Connect nearby ambient nodes subtly
            for (let j = i + 1; j < nodes.length; j += 1) {
                const other = nodes[j];
                const dx = node.x - other.x;
                const dy = node.y - other.y;
                const distSq = dx * dx + dy * dy;

                if (distSq < linkDistanceSq) {
                    const alpha = (1 - Math.sqrt(distSq) / linkDistance) * 0.085;
                    ctx.beginPath();
                    ctx.moveTo(node.x, node.y);
                    ctx.lineTo(other.x, other.y);
                    ctx.strokeStyle =
                        node.tone === "violet" || other.tone === "violet"
                            ? `rgba(124, 109, 255, ${alpha.toFixed(3)})`
                            : node.tone === "blue" || other.tone === "blue"
                                ? `rgba(109, 158, 255, ${alpha.toFixed(3)})`
                                : `rgba(245, 247, 255, ${(alpha * 0.5).toFixed(3)})`;
                    ctx.lineWidth = 1;
                    ctx.stroke();
                }
            }

            // Highlight subtle lines toward smooth cursor glow
            let nearPointer = false;
            if (pointerState.blend > 0.04) {
                const px = node.x - pointerState.x;
                const py = node.y - pointerState.y;
                const pDistSq = px * px + py * py;
                if (pDistSq < pointerRadiusSq) {
                    nearPointer = true;
                    const pAlpha = (1 - Math.sqrt(pDistSq) / pointerRadius) * 0.16 * pointerState.blend;
                    ctx.beginPath();
                    ctx.moveTo(node.x, node.y);
                    ctx.lineTo(pointerState.x, pointerState.y);
                    ctx.strokeStyle =
                        node.tone === "violet"
                            ? `rgba(138, 126, 255, ${pAlpha.toFixed(3)})`
                            : `rgba(138, 176, 255, ${pAlpha.toFixed(3)})`;
                    ctx.lineWidth = 1;
                    ctx.stroke();
                }
            }

            ctx.beginPath();
            ctx.arc(node.x, node.y, nearPointer ? node.radius + 0.55 : node.radius, 0, Math.PI * 2);
            ctx.fillStyle =
                nearPointer
                    ? "rgba(138, 176, 255, 0.48)"
                    : node.tone === "violet"
                        ? "rgba(124, 109, 255, 0.34)"
                        : node.tone === "blue"
                            ? "rgba(109, 158, 255, 0.36)"
                            : "rgba(160, 170, 189, 0.22)";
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
            !document.hidden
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

    function handleGlobalPointerMove(event) {
        if (prefersReducedMotion || !hasFinePointer) {
            return;
        }
        pointerState.targetX = event.clientX;
        pointerState.targetY = event.clientY;
        if (!pointerState.active) {
            pointerState.x = pointerState.targetX;
            pointerState.y = pointerState.targetY;
            pointerState.trailX = pointerState.targetX;
            pointerState.trailY = pointerState.targetY;
            pointerState.active = true;
        }
    }

    function handleGlobalPointerLeave() {
        pointerState.active = false;
    }

    function handleWindowResize() {
        if (resizeRafId !== null || isDestroyed) {
            return;
        }
        resizeRafId = window.requestAnimationFrame(() => {
            resizeRafId = null;
            sizeGlobalCanvas();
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
            pointerState.blend = 0;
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
        document.removeEventListener("studio:projects-rendered", handleProjectsRendered);
        document.removeEventListener("visibilitychange", handleVisibilityChange);
        window.removeEventListener("resize", handleWindowResize);
        window.removeEventListener("scroll", handleRevealScrollFallback);
        window.removeEventListener("hashchange", handleHashRevealFallback);
        if (hasFinePointer) {
            document.removeEventListener("pointermove", handleGlobalPointerMove);
            document.removeEventListener("pointerleave", handleGlobalPointerLeave);
            window.removeEventListener("blur", handleGlobalPointerLeave);
        }
        if (motionQuery && typeof motionQuery.removeEventListener === "function") {
            motionQuery.removeEventListener("change", handleMotionPreferenceChange);
        }
    }

    if (globalBgCanvas && ctx) {
        sizeGlobalCanvas();
        drawCanvasFrame({ stepPhysics: false });

        if (!prefersReducedMotion) {
            if (hasFinePointer) {
                document.addEventListener("pointermove", handleGlobalPointerMove, { passive: true });
                document.addEventListener("pointerleave", handleGlobalPointerLeave);
                window.addEventListener("blur", handleGlobalPointerLeave);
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
