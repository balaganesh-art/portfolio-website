document.addEventListener("DOMContentLoaded", () => {
    const prefersReducedMotion =
        typeof window.matchMedia === "function"
            ? window.matchMedia("(prefers-reduced-motion: reduce)").matches
            : false;

    // ----------------------------------------------------------------------
    // Navigation, Mobile Drawer, Sticky Header & ScrollSpy
    // ----------------------------------------------------------------------
    const siteHeader = document.getElementById("siteHeader");
    const scrollProgressBar = document.getElementById("scrollProgressBar");
    const menuToggle = document.getElementById("menuToggle");
    const navLinks = document.getElementById("navLinks");
    const navAnchors = navLinks ? Array.from(navLinks.querySelectorAll('a[href^="#"]')) : [];
    const spySections = navAnchors
        .filter((link) => !link.classList.contains("nav-contact"))
        .map((link) => {
            const targetId = link.getAttribute("href").slice(1);
            const section = targetId ? document.getElementById(targetId) : null;
            return section ? { link, section } : null;
        })
        .filter(Boolean);

    function closeMobileMenu({ restoreFocus = false } = {}) {
        if (!navLinks || !menuToggle) {
            return;
        }
        const wasOpen = navLinks.classList.contains("active");
        navLinks.classList.remove("active");
        menuToggle.classList.remove("is-open");
        menuToggle.setAttribute("aria-expanded", "false");
        document.body.classList.remove("studio-menu-open");
        if (restoreFocus && wasOpen) {
            menuToggle.focus();
        }
    }

    if (menuToggle && navLinks) {
        menuToggle.addEventListener("click", () => {
            const isOpen = navLinks.classList.toggle("active");
            menuToggle.classList.toggle("is-open", isOpen);
            menuToggle.setAttribute("aria-expanded", String(isOpen));
            document.body.classList.toggle("studio-menu-open", isOpen);
        });

        navAnchors.forEach((link) => {
            link.addEventListener("click", () => closeMobileMenu());
        });

        document.addEventListener("click", (event) => {
            if (
                navLinks.classList.contains("active") &&
                !navLinks.contains(event.target) &&
                !menuToggle.contains(event.target)
            ) {
                closeMobileMenu();
            }
        });

        if (typeof window.matchMedia === "function") {
            const desktopQuery = window.matchMedia("(min-width: 641px)");
            const handleDesktopChange = (event) => {
                if (event.matches) {
                    closeMobileMenu();
                }
            };
            if (typeof desktopQuery.addEventListener === "function") {
                desktopQuery.addEventListener("change", handleDesktopChange);
            } else if (typeof desktopQuery.addListener === "function") {
                desktopQuery.addListener(handleDesktopChange);
            }
        }
    }

    function updateScrollUI() {
        const scrollTop = window.scrollY || document.documentElement.scrollTop || 0;

        if (siteHeader) {
            siteHeader.classList.toggle("is-scrolled", scrollTop > 16);
        }

        if (scrollProgressBar) {
            const scrollable = document.documentElement.scrollHeight - window.innerHeight;
            const ratio = scrollable > 0 ? Math.min(1, Math.max(0, scrollTop / scrollable)) : 0;
            scrollProgressBar.style.transform = `scaleX(${ratio})`;
        }

        if (spySections.length > 0) {
            const threshold = window.innerHeight * 0.35;
            const atBottom =
                scrollTop + window.innerHeight >= document.documentElement.scrollHeight - 4;
            let activeEntry = null;

            if (atBottom) {
                activeEntry = spySections[spySections.length - 1];
            } else {
                for (const entry of spySections) {
                    const rect = entry.section.getBoundingClientRect();
                    if (rect.top <= threshold && rect.bottom > 100) {
                        activeEntry = entry;
                    }
                }
            }

            spySections.forEach(({ link }) => {
                const isActive = activeEntry && activeEntry.link === link;
                link.classList.toggle("is-active", Boolean(isActive));
                if (isActive) {
                    link.setAttribute("aria-current", "location");
                } else {
                    link.removeAttribute("aria-current");
                }
            });
        }
    }

    if (siteHeader || scrollProgressBar || spySections.length > 0) {
        let scrollTicking = false;
        window.addEventListener(
            "scroll",
            () => {
                if (!scrollTicking) {
                    scrollTicking = true;
                    window.requestAnimationFrame(() => {
                        updateScrollUI();
                        scrollTicking = false;
                    });
                }
            },
            { passive: true }
        );
        updateScrollUI();
    }

    // Footer copyright year
    const yearElement = document.getElementById("year");
    if (yearElement) {
        yearElement.textContent = String(new Date().getFullYear());
    }

    // ----------------------------------------------------------------------
    // Process Tabs (WAI-ARIA Tablist) & Interactive Architecture Preview
    // ----------------------------------------------------------------------
    const processTablist = document.querySelector(".studio-process-tabs");
    const processTabs = processTablist ? Array.from(processTablist.querySelectorAll('[role="tab"]')) : [];
    const processArchPreview = document.getElementById("processArchPreview");
    const archStageBadge = document.getElementById("archStageBadge");
    const archStageTitle = document.getElementById("archStageTitle");
    const archStageDetail = document.getElementById("archStageDetail");
    const archApiStatus = document.getElementById("archApiStatus");
    const archStepChips = processArchPreview
        ? Array.from(processArchPreview.querySelectorAll("[data-arch-step]"))
        : [];

    const PROCESS_ARCH_STAGES = [
        {
            stageKey: "discover",
            badge: "STAGE 01 · DISCOVER",
            title: "Requirements & User Flow Mapping",
            detail: "Auditing buyer goals, conversion entry points, and data requirements before interface design starts."
        },
        {
            stageKey: "architect",
            badge: "STAGE 02 · ARCHITECT",
            title: "Design Tokens & Schema Planning",
            detail: "Structuring Midnight Navy UI tokens, accessible layouts, and MongoDB/REST contracts together."
        },
        {
            stageKey: "engineer",
            badge: "STAGE 03 · ENGINEER",
            title: "Frontend Polish & API Validation",
            detail: "Connecting responsive interfaces with allowlisted inputs, CSRF protection, and predictable state updates."
        },
        {
            stageKey: "launch",
            badge: "STAGE 04 · LAUNCH",
            title: "Responsive, Security & Accessibility QA",
            detail: "Verifying mobile breakpoints, keyboard navigation, Helmet CSP headers, and graceful fallback states."
        }
    ];

    function updateArchPreview(tabIndex) {
        const stageInfo = PROCESS_ARCH_STAGES[tabIndex] || PROCESS_ARCH_STAGES[0];
        if (!stageInfo) {
            return;
        }
        if (processArchPreview) {
            processArchPreview.setAttribute("data-stage", stageInfo.stageKey);
        }
        if (archStageBadge) {
            archStageBadge.textContent = stageInfo.badge;
        }
        if (archStageTitle) {
            archStageTitle.textContent = stageInfo.title;
        }
        if (archStageDetail) {
            archStageDetail.textContent = stageInfo.detail;
        }
        archStepChips.forEach((chip, chipIndex) => {
            chip.classList.toggle("is-active", chipIndex === tabIndex);
        });
    }

    function activateProcessTab(selectedTab, { focusTab = false } = {}) {
        if (!selectedTab) {
            return;
        }
        const selectedIndex = processTabs.indexOf(selectedTab);
        processTabs.forEach((tab) => {
            const isSelected = tab === selectedTab;
            tab.classList.toggle("is-active", isSelected);
            tab.setAttribute("aria-selected", String(isSelected));
            tab.tabIndex = isSelected ? 0 : -1;

            const panelId = tab.getAttribute("aria-controls");
            const panel = panelId ? document.getElementById(panelId) : null;
            if (panel) {
                panel.hidden = !isSelected;
            }
        });

        updateArchPreview(selectedIndex >= 0 ? selectedIndex : 0);

        if (focusTab) {
            selectedTab.focus();
        }
    }

    updateArchPreview(0);

    processTabs.forEach((tab, index) => {
        tab.addEventListener("click", () => activateProcessTab(tab));

        tab.addEventListener("keydown", (event) => {
            let nextIndex = null;
            if (event.key === "ArrowRight") {
                nextIndex = (index + 1) % processTabs.length;
            } else if (event.key === "ArrowLeft") {
                nextIndex = (index - 1 + processTabs.length) % processTabs.length;
            } else if (event.key === "Home") {
                nextIndex = 0;
            } else if (event.key === "End") {
                nextIndex = processTabs.length - 1;
            }

            if (nextIndex !== null) {
                event.preventDefault();
                activateProcessTab(processTabs[nextIndex], { focusTab: true });
            }
        });
    });

    // ----------------------------------------------------------------------
    // Shared Helpers
    // ----------------------------------------------------------------------
    async function parseJsonSafely(response) {
        const contentType = response.headers.get("content-type") || "";
        if (!contentType.includes("application/json")) {
            return null;
        }
        try {
            return await response.json();
        } catch {
            return null;
        }
    }

    const SAFE_IMAGE_ASSET_REGEX = /^\/images\/(?!.*\.\.)[a-zA-Z0-9][a-zA-Z0-9._/-]*\.(?:png|jpe?g|webp)$/i;

    function getSafeHttpUrl(rawUrl) {
        if (typeof rawUrl !== "string" || !rawUrl.trim()) {
            return "";
        }
        try {
            const parsed = new URL(rawUrl.trim());
            if (parsed.protocol === "http:" || parsed.protocol === "https:") {
                return parsed.href;
            }
        } catch {
            return "";
        }
        return "";
    }

    function getSafeImageSrc(rawUrl) {
        if (typeof rawUrl !== "string" || !rawUrl.trim()) {
            return "";
        }
        const trimmed = rawUrl.trim();
        if (SAFE_IMAGE_ASSET_REGEX.test(trimmed)) {
            return trimmed;
        }
        return getSafeHttpUrl(trimmed);
    }

    // ----------------------------------------------------------------------
    // Selected Work Showcase (GET /api/projects) & Quick View Modal
    // ----------------------------------------------------------------------
    const projectsGrid = document.getElementById("projectsGrid");
    const projectModalBackdrop = document.getElementById("projectModalBackdrop");
    const projectModal = document.getElementById("projectModal");
    const projectModalEyebrow = document.getElementById("projectModalEyebrow");
    const projectModalBody = document.getElementById("projectModalBody");
    const projectModalCloseBtn = document.getElementById("projectModalCloseBtn");

    const ALLOWED_ART_THEMES = new Set(["art-one", "art-two", "art-three"]);
    let latestProjectsRequestId = 0;
    let lastModalTrigger = null;

    function isModalOpen() {
        return Boolean(projectModalBackdrop && !projectModalBackdrop.hidden);
    }

    function getModalFocusableElements() {
        if (!projectModal) {
            return [];
        }
        return Array.from(
            projectModal.querySelectorAll(
                'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])'
            )
        ).filter((el) => !el.hidden);
    }

    function createTypographicArtwork(project, index, { showFeaturedBadge = true } = {}) {
        const artTheme = ALLOWED_ART_THEMES.has(project.artTheme) ? project.artTheme : "art-one";
        const artBox = document.createElement("div");
        artBox.className = `project-art ${artTheme}`;

        const artTop = document.createElement("div");
        artTop.className = "studio-art-top";

        const numberSpan = document.createElement("span");
        numberSpan.textContent = String(index + 1).padStart(2, "0");
        artTop.appendChild(numberSpan);

        if (showFeaturedBadge && project.featured === true) {
            const featuredTag = document.createElement("span");
            featuredTag.className = "studio-featured-tag";
            featuredTag.textContent = "FEATURED WORK";
            artTop.appendChild(featuredTag);
        }

        const shortLabel = document.createElement("strong");
        shortLabel.textContent = project.shortLabel || "PROJECT.";

        artBox.append(artTop, shortLabel);
        return artBox;
    }

    function createArtworkBlock(project, index, { showFeaturedBadge = true } = {}) {
        const safeImageUrl = getSafeImageSrc(project.imageUrl);
        if (!safeImageUrl) {
            return createTypographicArtwork(project, index, { showFeaturedBadge });
        }

        const safeTitle = project.title || "Project";
        const artBox = document.createElement("div");
        artBox.className = "project-art project-art--preview";

        const browserBar = document.createElement("div");
        browserBar.className = "studio-browser-bar";

        const dots = document.createElement("span");
        dots.className = "studio-browser-dots";
        dots.setAttribute("aria-hidden", "true");
        for (let i = 0; i < 3; i += 1) {
            dots.appendChild(document.createElement("span"));
        }

        const barMeta = document.createElement("div");
        barMeta.className = "studio-browser-meta";

        const barLabel = document.createElement("span");
        barLabel.className = "studio-browser-label";
        barLabel.textContent = `${String(index + 1).padStart(2, "0")} · ${project.shortLabel || "PROJECT."}`;
        barMeta.appendChild(barLabel);

        if (showFeaturedBadge && project.featured === true) {
            const featuredTag = document.createElement("span");
            featuredTag.className = "studio-featured-tag";
            featuredTag.textContent = "FEATURED WORK";
            barMeta.appendChild(featuredTag);
        }

        browserBar.append(dots, barMeta);

        const frame = document.createElement("div");
        frame.className = "studio-browser-frame";

        const img = document.createElement("img");
        img.className = "studio-project-screenshot";
        img.src = safeImageUrl;
        img.alt = `${safeTitle} project preview`;
        img.loading = "lazy";
        img.decoding = "async";
        img.width = 1600;
        img.height = 1000;

        img.addEventListener("error", () => {
            if (!artBox.parentNode) {
                return;
            }
            const fallback = createTypographicArtwork(project, index, { showFeaturedBadge });
            artBox.replaceWith(fallback);
        });

        frame.appendChild(img);
        artBox.append(browserBar, frame);
        return artBox;
    }

    function createTagsRow(rawTags) {
        const tags = Array.isArray(rawTags) ? rawTags : [];
        const cleanTags = tags.filter((tagText) => typeof tagText === "string" && tagText.trim());
        if (cleanTags.length === 0) {
            return null;
        }
        const tagsRow = document.createElement("div");
        tagsRow.className = "project-tags";
        cleanTags.forEach((tagText) => {
            const tagEl = document.createElement("span");
            tagEl.textContent = tagText.trim();
            tagsRow.appendChild(tagEl);
        });
        return tagsRow;
    }

    function createExternalLink(href, label, ariaLabel, { primary = false } = {}) {
        const anchor = document.createElement("a");
        anchor.href = href;
        anchor.target = "_blank";
        anchor.rel = "noopener noreferrer";
        anchor.className = primary ? "studio-project-link studio-project-link--primary" : "studio-project-link";
        anchor.setAttribute("aria-label", ariaLabel);
        anchor.textContent = label;
        return anchor;
    }

    function closeProjectModal({ restoreFocus = true } = {}) {
        if (!projectModalBackdrop || projectModalBackdrop.hidden) {
            return;
        }
        projectModalBackdrop.hidden = true;
        document.body.classList.remove("studio-modal-open");

        if (restoreFocus && lastModalTrigger && lastModalTrigger.isConnected) {
            lastModalTrigger.focus();
        }
        lastModalTrigger = null;
    }

    function openProjectModal(project, index, triggerEl = null) {
        if (!projectModalBackdrop || !projectModal || !projectModalBody) {
            return;
        }

        lastModalTrigger = triggerEl;

        if (projectModalEyebrow) {
            projectModalEyebrow.textContent =
                project.featured === true ? "FEATURED PROJECT" : `PROJECT ${String(index + 1).padStart(2, "0")}`;
        }

        const safeTitle = project.title || "Untitled Project";
        const safeCategory = typeof project.category === "string" ? project.category.trim() : "";
        const artBox = createArtworkBlock(project, index, { showFeaturedBadge: true });

        const headingGroup = document.createElement("div");
        if (safeCategory) {
            const categoryEl = document.createElement("span");
            categoryEl.className = "studio-project-category";
            categoryEl.textContent = safeCategory;
            headingGroup.appendChild(categoryEl);
        }

        const heading = document.createElement("h2");
        heading.className = "studio-modal-title";
        heading.id = "projectModalTitle";
        heading.textContent = safeTitle;
        headingGroup.appendChild(heading);

        const desc = document.createElement("p");
        desc.className = "studio-modal-desc";
        desc.id = "projectModalDesc";
        desc.textContent = project.description || "";

        const nodes = [artBox, headingGroup, desc];
        const tagsRow = createTagsRow(project.tags);
        if (tagsRow) {
            nodes.push(tagsRow);
        }

        const actionsRow = document.createElement("div");
        actionsRow.className = "studio-project-actions studio-modal-actions";

        const inquiryCtaBtn = document.createElement("button");
        inquiryCtaBtn.type = "button";
        inquiryCtaBtn.className = "btn btn-primary studio-modal-cta";
        inquiryCtaBtn.textContent = "Start a Similar Project ↗";
        inquiryCtaBtn.addEventListener("click", () => {
            startSimilarProjectInquiry(safeTitle);
        });
        actionsRow.appendChild(inquiryCtaBtn);

        const safeLiveUrl = getSafeHttpUrl(project.liveUrl);
        const safeRepoUrl = getSafeHttpUrl(project.repoUrl);
        if (safeLiveUrl) {
            actionsRow.appendChild(
                createExternalLink(safeLiveUrl, "Live Preview ↗", `Open live preview for ${safeTitle}`)
            );
        }
        if (safeRepoUrl) {
            actionsRow.appendChild(
                createExternalLink(safeRepoUrl, "Source Code ↗", `Open source code for ${safeTitle}`)
            );
        }
        nodes.push(actionsRow);

        projectModalBody.replaceChildren(...nodes);
        projectModalBackdrop.hidden = false;
        document.body.classList.add("studio-modal-open");
        projectModal.focus();
    }

    function formatProjectInquirySubject(rawTitle) {
        const sanitizedTitle = String(rawTitle || "Project")
            .replace(/[\r\n\t]+/g, " ")
            .replace(/\s+/g, " ")
            .trim();
        const basePrefix = "Project Inquiry: ";
        const maxTitleLen = 120 - basePrefix.length;
        const clipped = sanitizedTitle.slice(0, maxTitleLen).trim() || "Similar Project";
        return `${basePrefix}${clipped}`;
    }

    function startSimilarProjectInquiry(projectTitle) {
        closeProjectModal({ restoreFocus: false });

        if (subjectInput) {
            subjectInput.value = formatProjectInquirySubject(projectTitle);
            setFieldError("subject", "");
        }

        const contactSection = document.getElementById("contact");
        if (contactSection && typeof contactSection.scrollIntoView === "function") {
            contactSection.scrollIntoView({
                behavior: prefersReducedMotion ? "auto" : "smooth",
                block: "start"
            });
        }

        const targetFocus = nameInput || subjectInput || contactSection;
        if (targetFocus && typeof targetFocus.focus === "function") {
            if (targetFocus === contactSection && !contactSection.hasAttribute("tabindex")) {
                contactSection.tabIndex = -1;
            }
            targetFocus.focus({ preventScroll: true });
        }
    }

    if (projectModalCloseBtn) {
        projectModalCloseBtn.addEventListener("click", () => closeProjectModal({ restoreFocus: true }));
    }

    if (projectModalBackdrop) {
        projectModalBackdrop.addEventListener("click", (event) => {
            if (event.target === projectModalBackdrop) {
                closeProjectModal({ restoreFocus: true });
            }
        });
    }

    document.addEventListener("keydown", (event) => {
        if (event.key === "Escape") {
            if (isModalOpen()) {
                closeProjectModal({ restoreFocus: true });
                return;
            }
            if (navLinks && navLinks.classList.contains("active")) {
                closeMobileMenu({ restoreFocus: true });
            }
            return;
        }

        if (event.key === "Tab" && isModalOpen()) {
            const focusables = getModalFocusableElements();
            if (focusables.length === 0) {
                event.preventDefault();
                projectModal.focus();
                return;
            }
            const firstEl = focusables[0];
            const lastEl = focusables[focusables.length - 1];
            if (event.shiftKey && (document.activeElement === firstEl || document.activeElement === projectModal)) {
                event.preventDefault();
                lastEl.focus();
            } else if (!event.shiftKey && document.activeElement === lastEl) {
                event.preventDefault();
                firstEl.focus();
            }
        }
    });

    function showProjectsStatus(message, { isError = false } = {}) {
        if (!projectsGrid) {
            return;
        }

        const statusBox = document.createElement("div");
        statusBox.className = isError ? "projects-status is-error" : "projects-status";
        statusBox.setAttribute("role", isError ? "alert" : "status");
        statusBox.setAttribute("aria-live", "polite");

        const text = document.createElement("p");
        text.textContent = message;
        statusBox.appendChild(text);

        if (isError) {
            const retryButton = document.createElement("button");
            retryButton.type = "button";
            retryButton.className = "btn btn-secondary";
            retryButton.textContent = "Try Again";
            retryButton.addEventListener("click", loadProjects);
            statusBox.appendChild(retryButton);
        }

        projectsGrid.replaceChildren(statusBox);
    }

    function createProjectCard(project, index) {
        const isFeatured = project.featured === true;
        const card = document.createElement("article");
        card.className = isFeatured ? "project-card is-featured studio-reveal" : "project-card studio-reveal";

        const artBox = createArtworkBlock(project, index, { showFeaturedBadge: true });

        const bodyWrap = document.createElement("div");
        bodyWrap.className = "studio-project-body";

        const metaStack = document.createElement("div");
        const infoRow = document.createElement("div");
        infoRow.className = "project-info";

        const safeTitle = project.title || "Untitled Project";
        const safeCategory = typeof project.category === "string" ? project.category.trim() : "";
        const textGroup = document.createElement("div");

        if (safeCategory) {
            const categoryEl = document.createElement("span");
            categoryEl.className = "studio-project-category";
            categoryEl.textContent = safeCategory;
            textGroup.appendChild(categoryEl);
        }

        const title = document.createElement("h3");
        title.textContent = safeTitle;

        const description = document.createElement("p");
        description.textContent = project.description || "";

        textGroup.append(title, description);
        infoRow.appendChild(textGroup);
        metaStack.appendChild(infoRow);

        const tagsRow = createTagsRow(project.tags);
        if (tagsRow) {
            metaStack.appendChild(tagsRow);
        }

        const actionsRow = document.createElement("div");
        actionsRow.className = "studio-project-actions";

        const viewDetailsBtn = document.createElement("button");
        viewDetailsBtn.type = "button";
        viewDetailsBtn.className = "studio-project-link studio-project-link--primary";
        viewDetailsBtn.setAttribute("aria-label", `View details for ${safeTitle}`);
        viewDetailsBtn.textContent = "View Details ↗";
        viewDetailsBtn.addEventListener("click", () => openProjectModal(project, index, viewDetailsBtn));
        actionsRow.appendChild(viewDetailsBtn);

        const safeLiveUrl = getSafeHttpUrl(project.liveUrl);
        const safeRepoUrl = getSafeHttpUrl(project.repoUrl);

        if (safeLiveUrl) {
            actionsRow.appendChild(
                createExternalLink(safeLiveUrl, "Live Preview ↗", `Open live preview for ${safeTitle}`)
            );
        }
        if (safeRepoUrl) {
            actionsRow.appendChild(
                createExternalLink(safeRepoUrl, "Source Code ↗", `Open source code for ${safeTitle}`)
            );
        }

        bodyWrap.append(metaStack, actionsRow);
        card.append(artBox, bodyWrap);
        return card;
    }

    async function loadProjects() {
        if (!projectsGrid) {
            return;
        }

        const requestId = ++latestProjectsRequestId;
        showProjectsStatus("Loading projects...");
        if (archApiStatus) {
            archApiStatus.textContent = "API · Fetching /api/projects";
        }

        try {
            const response = await fetch("/api/projects");
            const payload = await parseJsonSafely(response);

            if (requestId !== latestProjectsRequestId) {
                return;
            }

            if (!response.ok) {
                if (archApiStatus) {
                    archApiStatus.textContent = `API · /api/projects (HTTP ${response.status})`;
                }
                const serverMessage = payload && payload.message
                    ? payload.message
                    : `Server returned HTTP ${response.status}.`;
                showProjectsStatus(
                    `Unable to load projects right now (${serverMessage}). Please try again.`,
                    { isError: true }
                );
                return;
            }

            if (!payload || !payload.success || !Array.isArray(payload.data)) {
                if (archApiStatus) {
                    archApiStatus.textContent = "API · /api/projects (Unexpected response)";
                }
                showProjectsStatus(
                    "Unable to load projects right now (unexpected server response). Please try again.",
                    { isError: true }
                );
                return;
            }

            if (archApiStatus) {
                archApiStatus.textContent = `API · GET /api/projects (${payload.data.length} loaded)`;
            }

            if (payload.data.length === 0) {
                showProjectsStatus("No projects to display yet.");
                return;
            }

            const fragment = document.createDocumentFragment();
            payload.data.forEach((project, index) => {
                fragment.appendChild(createProjectCard(project, index));
            });

            projectsGrid.replaceChildren(fragment);

            if (!prefersReducedMotion) {
                document.dispatchEvent(
                    new CustomEvent("studio:projects-rendered", {
                        detail: { container: projectsGrid }
                    })
                );
            }
        } catch {
            if (requestId !== latestProjectsRequestId) {
                return;
            }
            if (archApiStatus) {
                archApiStatus.textContent = "API · /api/projects (Network retry)";
            }
            showProjectsStatus(
                "Network error while loading projects. Please check your connection and try again.",
                { isError: true }
            );
        }
    }

    loadProjects();

    // ----------------------------------------------------------------------
    // Direct Contact Channel & One-Click Copy-to-Clipboard
    // ----------------------------------------------------------------------
    const directEmailCard = document.getElementById("directEmailCard");
    const directEmailValue = document.getElementById("directEmailValue");
    const copyEmailBtn = document.getElementById("copyEmailBtn");
    const copyEmailFeedback = document.getElementById("copyEmailFeedback");
    let copyFeedbackTimer = null;

    function getConfiguredContactEmail() {
        if (!directEmailCard) {
            return "";
        }
        const raw = (directEmailCard.dataset.contactEmail || "").trim();
        return raw && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(raw) ? raw : "";
    }

    function syncDirectEmailCard() {
        const email = getConfiguredContactEmail();
        if (directEmailValue) {
            directEmailValue.textContent =
                email || "Configure verified business email · Use inquiry form meanwhile";
        }
        if (copyEmailBtn) {
            copyEmailBtn.disabled = !email;
        }
    }

    async function copyTextWithFallback(text) {
        if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
            try {
                await navigator.clipboard.writeText(text);
                return true;
            } catch {
                // Fall back to execCommand when clipboard permissions deny writeText
            }
        }

        const helper = document.createElement("textarea");
        helper.value = text;
        helper.setAttribute("readonly", "");
        helper.className = "studio-sr-only-copy";
        document.body.appendChild(helper);
        helper.select();
        let copied = false;
        try {
            copied = document.execCommand("copy");
        } catch {
            copied = false;
        }
        helper.remove();
        return copied;
    }

    if (directEmailCard && copyEmailBtn) {
        syncDirectEmailCard();

        copyEmailBtn.addEventListener("click", async () => {
            const email = getConfiguredContactEmail();
            if (!email) {
                syncDirectEmailCard();
                return;
            }

            const copied = await copyTextWithFallback(email);
            if (copyFeedbackTimer) {
                window.clearTimeout(copyFeedbackTimer);
            }

            if (copyEmailFeedback) {
                copyEmailFeedback.textContent = copied
                    ? `Copied ${email} to clipboard.`
                    : "Unable to copy automatically. Please copy manually.";
                copyEmailFeedback.className = copied
                    ? "studio-copy-feedback is-success"
                    : "studio-copy-feedback is-error";
            }

            copyEmailBtn.textContent = copied ? "Copied ✓" : "Copy Email";
            copyFeedbackTimer = window.setTimeout(() => {
                copyEmailBtn.textContent = "Copy Email";
                if (copyEmailFeedback) {
                    copyEmailFeedback.textContent = "";
                    copyEmailFeedback.className = "studio-copy-feedback";
                }
            }, 3000);
        });
    }

    // ----------------------------------------------------------------------
    // Contact Form Submission (POST /api/contact) & Character Counter
    // ----------------------------------------------------------------------
    const contactForm = document.getElementById("contactForm");
    const nameInput = document.getElementById("contactName");
    const emailInput = document.getElementById("contactEmail");
    const subjectInput = document.getElementById("contactSubject");
    const scopeInput = document.getElementById("contactScope");
    const budgetInput = document.getElementById("contactBudget");
    const messageInput = document.getElementById("contactMessage");
    const messageCharCount = document.getElementById("messageCharCount");
    const submitBtn = document.getElementById("contactSubmitBtn");
    const formStatus = document.getElementById("formStatus");

    const fieldMap = {
        name: { input: nameInput, error: document.getElementById("nameError") },
        email: { input: emailInput, error: document.getElementById("emailError") },
        subject: { input: subjectInput, error: document.getElementById("subjectError") },
        scope: { input: scopeInput, error: document.getElementById("scopeError") },
        budget: { input: budgetInput, error: document.getElementById("budgetError") },
        message: { input: messageInput, error: document.getElementById("messageError") }
    };

    const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    const HAS_NEWLINE = /[\r\n]/;
    const ALLOWED_CONTACT_SCOPES = new Set([
        "Custom Website",
        "Full-Stack Web App",
        "Website Redesign / UI Upgrade",
        "Other"
    ]);
    const ALLOWED_CONTACT_BUDGETS = new Set([
        "< $500 / ₹25k",
        "$500 – $1,500 / ₹25k – ₹75k",
        "$1,500 – $3,000 / ₹75k – ₹1.5L",
        "$3,000+ / ₹1.5L+"
    ]);

    function updateMessageCharCount() {
        if (messageInput && messageCharCount) {
            messageCharCount.textContent = `${messageInput.value.length} / 2000`;
        }
    }

    if (messageInput) {
        updateMessageCharCount();
        messageInput.addEventListener("input", updateMessageCharCount);
    }

    function setFieldError(fieldName, errorMessage) {
        const entry = fieldMap[fieldName];
        if (!entry || !entry.input || !entry.error) {
            return;
        }
        entry.error.textContent = errorMessage;
        if (errorMessage) {
            entry.input.setAttribute("aria-invalid", "true");
        } else {
            entry.input.removeAttribute("aria-invalid");
        }
    }

    function focusFirstInvalidField(errors) {
        const firstField = Object.keys(errors).find((field) => fieldMap[field] && fieldMap[field].input);
        if (firstField) {
            fieldMap[firstField].input.focus();
        }
    }

    function clearFormFeedback() {
        Object.keys(fieldMap).forEach((field) => setFieldError(field, ""));
        if (formStatus) {
            formStatus.hidden = true;
            formStatus.className = "form-status";
            formStatus.textContent = "";
        }
    }

    function showFormStatus(message, type) {
        if (!formStatus) {
            return;
        }
        formStatus.textContent = message;
        formStatus.className = `form-status ${type === "success" ? "is-success" : "is-error"}`;
        formStatus.hidden = false;
    }

    function validateContactInputs(values) {
        const errors = {};

        if (!values.name) {
            errors.name = "Name is required.";
        } else if (HAS_NEWLINE.test(values.name)) {
            errors.name = "Name cannot contain line breaks.";
        } else if (values.name.length < 2 || values.name.length > 80) {
            errors.name = "Name must be between 2 and 80 characters.";
        }

        if (!values.email) {
            errors.email = "Email is required.";
        } else if (HAS_NEWLINE.test(values.email)) {
            errors.email = "Email cannot contain line breaks.";
        } else if (values.email.length > 254) {
            errors.email = "Email cannot exceed 254 characters.";
        } else if (!EMAIL_REGEX.test(values.email)) {
            errors.email = "Please provide a valid email address.";
        }

        if (HAS_NEWLINE.test(values.subject)) {
            errors.subject = "Subject cannot contain line breaks.";
        } else if (values.subject.length > 120) {
            errors.subject = "Subject cannot exceed 120 characters.";
        }

        if (values.scope && !ALLOWED_CONTACT_SCOPES.has(values.scope)) {
            errors.scope = "Please choose a valid project scope option.";
        }

        if (values.budget && !ALLOWED_CONTACT_BUDGETS.has(values.budget)) {
            errors.budget = "Please choose a valid estimated budget option.";
        }

        if (!values.message) {
            errors.message = "Message is required.";
        } else if (values.message.length < 10 || values.message.length > 2000) {
            errors.message = "Message must be between 10 and 2000 characters.";
        }

        return errors;
    }

    if (contactForm && nameInput && emailInput && subjectInput && messageInput && submitBtn) {
        const defaultSubmitText = submitBtn.textContent.trim();
        let isSubmitting = false;

        Object.entries(fieldMap).forEach(([fieldName, entry]) => {
            if (entry.input) {
                const evtName = entry.input.tagName === "SELECT" ? "change" : "input";
                entry.input.addEventListener(evtName, () => setFieldError(fieldName, ""));
            }
        });

        contactForm.addEventListener("submit", async (event) => {
            event.preventDefault();

            if (isSubmitting) {
                return;
            }

            clearFormFeedback();

            const values = {
                name: nameInput.value.trim(),
                email: emailInput.value.trim(),
                subject: subjectInput.value.trim(),
                scope: scopeInput ? scopeInput.value.trim() : "",
                budget: budgetInput ? budgetInput.value.trim() : "",
                message: messageInput.value.trim()
            };

            const clientErrors = validateContactInputs(values);
            if (Object.keys(clientErrors).length > 0) {
                Object.entries(clientErrors).forEach(([field, msg]) => setFieldError(field, msg));
                showFormStatus("Please fix the highlighted fields before sending.", "error");
                focusFirstInvalidField(clientErrors);
                return;
            }

            isSubmitting = true;
            submitBtn.disabled = true;
            submitBtn.setAttribute("aria-busy", "true");
            submitBtn.textContent = "Sending...";

            try {
                const response = await fetch("/api/contact", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify(values)
                });

                const payload = await parseJsonSafely(response);

                if (!response.ok || !payload || !payload.success) {
                    if (payload && payload.errors && typeof payload.errors === "object") {
                        Object.entries(payload.errors).forEach(([field, msg]) => {
                            setFieldError(field, msg);
                        });
                        focusFirstInvalidField(payload.errors);
                    }

                    const errorMessage = payload && payload.message
                        ? payload.message
                        : response.ok
                            ? "Unexpected response from server. Please try again."
                            : `Server error (${response.status}). Please try again later.`;

                    showFormStatus(errorMessage, "error");
                    return;
                }

                showFormStatus(
                    payload.message || "Thank you! Your message has been received.",
                    "success"
                );
                contactForm.reset();
                updateMessageCharCount();
            } catch {
                showFormStatus(
                    "Network error while sending your message. Please try again.",
                    "error"
                );
            } finally {
                isSubmitting = false;
                submitBtn.disabled = false;
                submitBtn.removeAttribute("aria-busy");
                submitBtn.textContent = defaultSubmitText;
            }
        });
    }

    // ----------------------------------------------------------------------
    // Global Motion & Canvas Hook
    // ----------------------------------------------------------------------
    const globalBgCanvas = document.getElementById("globalBgCanvas");
    if (globalBgCanvas) {
        document.dispatchEvent(
            new CustomEvent("studio:motion-ready", {
                detail: {
                    globalBgCanvas,
                    prefersReducedMotion
                }
            })
        );
    }
});
