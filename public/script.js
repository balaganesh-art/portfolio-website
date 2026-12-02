document.addEventListener("DOMContentLoaded", () => {

    // Mobile navigation
    const menuToggle = document.getElementById("menuToggle");
    const navLinks = document.getElementById("navLinks");

    if (menuToggle && navLinks) {
        const closeMenu = () => {
            navLinks.classList.remove("active");
            menuToggle.setAttribute("aria-expanded", "false");
            menuToggle.textContent = "☰";
        };

        menuToggle.addEventListener("click", () => {
            const isOpen = navLinks.classList.toggle("active");

            menuToggle.setAttribute("aria-expanded", String(isOpen));
            menuToggle.textContent = isOpen ? "✕" : "☰";
        });

        // Close mobile menu after clicking a navigation link
        navLinks.querySelectorAll("a").forEach(link => {
            link.addEventListener("click", closeMenu);
        });

        // Close mobile menu on Escape key
        document.addEventListener("keydown", (event) => {
            if (event.key === "Escape" && navLinks.classList.contains("active")) {
                closeMenu();
                menuToggle.focus();
            }
        });

        // Close mobile menu when clicking outside
        document.addEventListener("click", (event) => {
            if (
                navLinks.classList.contains("active") &&
                !navLinks.contains(event.target) &&
                !menuToggle.contains(event.target)
            ) {
                closeMenu();
            }
        });

        // Reset menu state when resizing to desktop width (with legacy Safari fallback)
        const desktopQuery = window.matchMedia("(min-width: 601px)");
        const handleDesktopChange = (event) => {
            if (event.matches) {
                closeMenu();
            }
        };
        if (typeof desktopQuery.addEventListener === "function") {
            desktopQuery.addEventListener("change", handleDesktopChange);
        } else if (typeof desktopQuery.addListener === "function") {
            desktopQuery.addListener(handleDesktopChange);
        }
    }

    // Automatic copyright year
    const yearElement = document.getElementById("year");
    if (yearElement) {
        yearElement.textContent = new Date().getFullYear();
    }

    // Scroll reveal animations (avoid nesting on sections that contain reveal cards)
    const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let revealObserver = null;

    function revealElement(element) {
        element.classList.add("visible");
        if (revealObserver) {
            revealObserver.unobserve(element);
        }
    }

    function revealPassedElements() {
        document.querySelectorAll(".reveal:not(.visible)").forEach(element => {
            const rect = element.getBoundingClientRect();
            if (rect.top < window.innerHeight * 0.98) {
                revealElement(element);
            }
        });
    }

    if ("IntersectionObserver" in window && !prefersReducedMotion) {
        revealObserver = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting || entry.boundingClientRect.top < window.innerHeight) {
                    revealElement(entry.target);
                }
            });
        }, {
            threshold: 0.01
        });

        let scrollTicking = false;
        window.addEventListener("scroll", () => {
            if (!scrollTicking) {
                scrollTicking = true;
                window.requestAnimationFrame(() => {
                    revealPassedElements();
                    scrollTicking = false;
                });
            }
        }, { passive: true });
        window.addEventListener("hashchange", () => {
            window.requestAnimationFrame(revealPassedElements);
        });
    }

    function observeReveal(element) {
        if (!element || !revealObserver) {
            return;
        }
        element.classList.add("reveal");
        const rect = element.getBoundingClientRect();
        if (rect.top < window.innerHeight * 0.98) {
            element.classList.add("visible");
            return;
        }
        revealObserver.observe(element);
    }

    document.querySelectorAll(
        ".hero-content, .hero-visual, .about .section-content, .skills .section-content > h2, .skill-card, .projects .section-content > h2, .contact .section-content"
    ).forEach(observeReveal);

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

    // Dynamic projects loading (GET /api/projects)
    const projectsGrid = document.getElementById("projectsGrid");
    const ALLOWED_ART_THEMES = new Set(["art-one", "art-two", "art-three"]);
    let latestProjectsRequestId = 0;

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

    function showProjectsStatus(message, { isError = false } = {}) {
        if (!projectsGrid) {
            return;
        }

        const statusBox = document.createElement("div");
        statusBox.className = isError ? "projects-status is-error" : "projects-status";
        statusBox.setAttribute("role", isError ? "alert" : "status");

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
        const card = document.createElement("article");
        card.className = "project-card";

        const artTheme = ALLOWED_ART_THEMES.has(project.artTheme)
            ? project.artTheme
            : "art-one";

        const artBox = document.createElement("div");
        artBox.className = `project-art ${artTheme}`;

        const numberSpan = document.createElement("span");
        numberSpan.textContent = String(index + 1).padStart(2, "0");

        const shortLabel = document.createElement("strong");
        shortLabel.textContent = project.shortLabel || "PROJECT.";

        artBox.append(numberSpan, shortLabel);

        const infoRow = document.createElement("div");
        infoRow.className = "project-info";

        const textGroup = document.createElement("div");
        const title = document.createElement("h3");
        title.textContent = project.title || "Untitled Project";

        const description = document.createElement("p");
        description.textContent = project.description || "";

        textGroup.append(title, description);

        const targetUrl = getSafeHttpUrl(project.liveUrl) || getSafeHttpUrl(project.repoUrl);
        let actionEl;
        if (targetUrl) {
            actionEl = document.createElement("a");
            actionEl.href = targetUrl;
            actionEl.target = "_blank";
            actionEl.rel = "noopener noreferrer";
            actionEl.setAttribute("aria-label", `Open ${title.textContent}`);
            actionEl.textContent = "↗";
        } else {
            actionEl = document.createElement("span");
            actionEl.setAttribute("aria-hidden", "true");
            actionEl.textContent = "↗";
        }

        infoRow.append(textGroup, actionEl);

        const tagsRow = document.createElement("div");
        tagsRow.className = "project-tags";

        const tags = Array.isArray(project.tags) ? project.tags : [];
        tags.forEach(tagText => {
            if (typeof tagText === "string" && tagText.trim()) {
                const tagEl = document.createElement("span");
                tagEl.textContent = tagText.trim();
                tagsRow.appendChild(tagEl);
            }
        });

        card.append(artBox, infoRow, tagsRow);
        return card;
    }

    async function loadProjects() {
        if (!projectsGrid) {
            return;
        }

        const requestId = ++latestProjectsRequestId;
        showProjectsStatus("Loading projects...");

        try {
            const response = await fetch("/api/projects");
            const payload = await parseJsonSafely(response);

            if (requestId !== latestProjectsRequestId) {
                return;
            }

            if (!response.ok) {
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
                showProjectsStatus(
                    "Unable to load projects right now (unexpected server response). Please try again.",
                    { isError: true }
                );
                return;
            }

            if (payload.data.length === 0) {
                showProjectsStatus("No projects to display yet.");
                return;
            }

            const fragment = document.createDocumentFragment();
            const cards = payload.data.map((project, index) => {
                const card = createProjectCard(project, index);
                fragment.appendChild(card);
                return card;
            });

            projectsGrid.replaceChildren(fragment);
            cards.forEach(observeReveal);
        } catch {
            if (requestId !== latestProjectsRequestId) {
                return;
            }
            showProjectsStatus(
                "Network error while loading projects. Please check your connection and try again.",
                { isError: true }
            );
        }
    }

    loadProjects();

    // Contact form submission (POST /api/contact)
    const contactForm = document.getElementById("contactForm");
    const nameInput = document.getElementById("contactName");
    const emailInput = document.getElementById("contactEmail");
    const subjectInput = document.getElementById("contactSubject");
    const messageInput = document.getElementById("contactMessage");
    const submitBtn = document.getElementById("contactSubmitBtn");
    const formStatus = document.getElementById("formStatus");

    const fieldMap = {
        name: { input: nameInput, error: document.getElementById("nameError") },
        email: { input: emailInput, error: document.getElementById("emailError") },
        subject: { input: subjectInput, error: document.getElementById("subjectError") },
        message: { input: messageInput, error: document.getElementById("messageError") }
    };

    const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    const HAS_NEWLINE = /[\r\n]/;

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
        const firstField = Object.keys(errors).find(field => fieldMap[field] && fieldMap[field].input);
        if (firstField) {
            fieldMap[firstField].input.focus();
        }
    }

    function clearFormFeedback() {
        Object.keys(fieldMap).forEach(field => setFieldError(field, ""));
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
                entry.input.addEventListener("input", () => setFieldError(fieldName, ""));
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

});