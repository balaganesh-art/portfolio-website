document.addEventListener("DOMContentLoaded", () => {
    // Elements: header & views
    const adminUserEmailEl = document.getElementById("adminUserEmail");
    const logoutBtn = document.getElementById("logoutBtn");
    const checkingView = document.getElementById("checkingView");
    const loginView = document.getElementById("loginView");
    const dashboardView = document.getElementById("dashboardView");
    const dashboardAlert = document.getElementById("dashboardAlert");

    // Elements: login
    const loginForm = document.getElementById("loginForm");
    const loginEmailInput = document.getElementById("loginEmail");
    const loginPasswordInput = document.getElementById("loginPassword");
    const loginEmailError = document.getElementById("loginEmailError");
    const loginPasswordError = document.getElementById("loginPasswordError");
    const loginSubmitBtn = document.getElementById("loginSubmitBtn");
    const loginStatus = document.getElementById("loginStatus");

    // Elements: tabs & panels
    const tabButtons = Array.from(document.querySelectorAll('[role="tab"]'));
    const tabPanels = {
        overview: document.getElementById("panelOverview"),
        inbox: document.getElementById("panelInbox"),
        projects: document.getElementById("panelProjects")
    };

    // Elements: overview
    const statTotalMessages = document.getElementById("statTotalMessages");
    const statNewMessages = document.getElementById("statNewMessages");
    const statTotalProjects = document.getElementById("statTotalProjects");
    const statFeaturedProjects = document.getElementById("statFeaturedProjects");
    const overviewMessagesList = document.getElementById("overviewMessagesList");
    const overviewGoInboxBtn = document.getElementById("overviewGoInboxBtn");
    const overviewGoProjectsBtn = document.getElementById("overviewGoProjectsBtn");
    const overviewRefreshBtn = document.getElementById("overviewRefreshBtn");

    // Elements: inbox
    const filterButtons = Array.from(document.querySelectorAll(".admin-filter-btn"));
    const refreshMessagesBtn = document.getElementById("refreshMessagesBtn");
    const inboxFeedback = document.getElementById("inboxFeedback");
    const inboxLayout = document.querySelector(".admin-inbox-layout");
    const messagesList = document.getElementById("messagesList");
    const messageDetailPanel = document.getElementById("messageDetailPanel");
    const messageDetailContent = document.getElementById("messageDetailContent");
    const closeMessageDetailBtn = document.getElementById("closeMessageDetailBtn");
    const messagesPagination = document.getElementById("messagesPagination");
    const prevPageBtn = document.getElementById("prevPageBtn");
    const nextPageBtn = document.getElementById("nextPageBtn");
    const paginationInfo = document.getElementById("paginationInfo");

    // Elements: projects
    const projectFormEyebrow = document.getElementById("projectFormEyebrow");
    const projectFormHeading = document.getElementById("projectFormHeading");
    const cancelProjectEditBtn = document.getElementById("cancelProjectEditBtn");
    const projectForm = document.getElementById("projectForm");
    const projectSubmitBtn = document.getElementById("projectSubmitBtn");
    const projectFormStatus = document.getElementById("projectFormStatus");
    const refreshProjectsBtn = document.getElementById("refreshProjectsBtn");
    const projectsAdminFeedback = document.getElementById("projectsAdminFeedback");
    const adminProjectsList = document.getElementById("adminProjectsList");

    const projectFields = {
        title: { input: document.getElementById("projectTitle"), error: document.getElementById("projectTitleError") },
        category: { input: document.getElementById("projectCategory"), error: document.getElementById("projectCategoryError") },
        shortLabel: { input: document.getElementById("projectShortLabel"), error: document.getElementById("projectShortLabelError") },
        displayOrder: { input: document.getElementById("projectOrder"), error: document.getElementById("projectOrderError") },
        description: { input: document.getElementById("projectDescription"), error: document.getElementById("projectDescriptionError") },
        artTheme: { input: document.getElementById("projectArtTheme"), error: document.getElementById("projectArtThemeError") },
        tags: { input: document.getElementById("projectTags"), error: document.getElementById("projectTagsError") },
        liveUrl: { input: document.getElementById("projectLiveUrl"), error: document.getElementById("projectLiveUrlError") },
        repoUrl: { input: document.getElementById("projectRepoUrl"), error: document.getElementById("projectRepoUrlError") },
        imageUrl: { input: document.getElementById("projectImageUrl"), error: document.getElementById("projectImageUrlError") },
        featured: { input: document.getElementById("projectFeatured"), error: null }
    };
    const clearProjectImageBtn = document.getElementById("clearProjectImageBtn");
    const projectImagePreviewWrap = document.getElementById("projectImagePreviewWrap");
    const projectImagePreview = document.getElementById("projectImagePreview");
    const projectImagePreviewStatus = document.getElementById("projectImagePreviewStatus");

    // Constants & in-memory state (no localStorage or sessionStorage)
    const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    const ALLOWED_ART_THEMES = new Set(["art-one", "art-two", "art-three"]);
    const ALLOWED_STATUSES = new Set(["new", "read", "replied"]);
    const INTEGER_REGEX = /^\d+$/;
    const MUTATING_METHODS = new Set(["POST", "PATCH", "PUT", "DELETE"]);
    const DEFAULT_LOGIN_BTN_TEXT = loginSubmitBtn ? loginSubmitBtn.textContent.trim() : "Sign In ↗";
    const DEFAULT_PROJECT_BTN_TEXT = projectSubmitBtn ? projectSubmitBtn.textContent.trim() : "Save Project ↗";

    let csrfToken = "";
    let currentAdminEmail = "";
    let activeTab = "overview";
    let isLoggingIn = false;
    let isSavingProject = false;
    let latestOverviewRequestId = 0;
    let latestMessagesRequestId = 0;
    let latestMessageDetailRequestId = 0;
    let latestProjectsRequestId = 0;
    let lastMessageDetailTrigger = null;

    const inboxState = {
        page: 1,
        limit: 10,
        status: "",
        totalItems: 0,
        totalPages: 0,
        hasNextPage: false,
        hasPrevPage: false,
        messages: [],
        selectedMessageId: "",
        confirmDeleteId: ""
    };

    const projectsState = {
        items: [],
        editingId: "",
        confirmDeleteId: ""
    };

    // Helpers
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

    function formatDate(isoString) {
        if (!isoString) {
            return "";
        }
        const date = new Date(isoString);
        if (Number.isNaN(date.getTime())) {
            return "";
        }
        return date.toLocaleString(undefined, {
            year: "numeric",
            month: "short",
            day: "numeric",
            hour: "2-digit",
            minute: "2-digit"
        });
    }

    function setBanner(element, message, type) {
        if (!element) {
            return;
        }
        if (!message) {
            element.hidden = true;
            element.className = "form-status";
            element.textContent = "";
            return;
        }
        element.textContent = message;
        element.className = `form-status ${type === "success" ? "is-success" : "is-error"}`;
        element.hidden = false;
    }

    function setFieldState(inputEl, errorEl, errorMessage) {
        if (errorEl) {
            errorEl.textContent = errorMessage || "";
        }
        if (inputEl) {
            if (errorMessage) {
                inputEl.setAttribute("aria-invalid", "true");
            } else {
                inputEl.removeAttribute("aria-invalid");
            }
        }
    }

    function setButtonBusy(button, isBusy, busyLabel, defaultLabel) {
        if (!button) {
            return;
        }
        button.disabled = isBusy;
        if (isBusy) {
            button.setAttribute("aria-busy", "true");
            button.textContent = busyLabel;
        } else {
            button.removeAttribute("aria-busy");
            button.textContent = defaultLabel;
        }
    }

    function renderStatusBox(container, message, { isError = false, onRetry = null } = {}) {
        if (!container) {
            return;
        }
        const box = document.createElement("div");
        box.className = isError ? "admin-empty-box is-error" : "admin-empty-box";
        box.setAttribute("role", isError ? "alert" : "status");

        const p = document.createElement("p");
        p.textContent = message;
        box.appendChild(p);

        if (isError && typeof onRetry === "function") {
            const retryBtn = document.createElement("button");
            retryBtn.type = "button";
            retryBtn.className = "btn btn-secondary btn-sm";
            retryBtn.textContent = "Try Again";
            retryBtn.addEventListener("click", onRetry);
            box.appendChild(retryBtn);
        }

        container.replaceChildren(box);
    }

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

    async function fetchCsrfToken() {
        try {
            const response = await fetch("/api/auth/csrf-token", {
                method: "GET",
                credentials: "same-origin"
            });
            const payload = await parseJsonSafely(response);
            if (response.ok && payload && payload.success && typeof payload.csrfToken === "string") {
                csrfToken = payload.csrfToken;
                return csrfToken;
            }
        } catch {
            return "";
        }
        return "";
    }

    function clearInMemoryDashboardState() {
        csrfToken = "";
        currentAdminEmail = "";
        latestOverviewRequestId += 1;
        latestMessagesRequestId += 1;
        latestMessageDetailRequestId += 1;
        latestProjectsRequestId += 1;
        lastMessageDetailTrigger = null;

        inboxState.page = 1;
        inboxState.status = "";
        inboxState.totalItems = 0;
        inboxState.totalPages = 0;
        inboxState.hasNextPage = false;
        inboxState.hasPrevPage = false;
        inboxState.messages = [];
        inboxState.selectedMessageId = "";
        inboxState.confirmDeleteId = "";

        projectsState.items = [];
        projectsState.editingId = "";
        projectsState.confirmDeleteId = "";

        if (messagesList) messagesList.replaceChildren();
        if (overviewMessagesList) overviewMessagesList.replaceChildren();
        if (adminProjectsList) adminProjectsList.replaceChildren();
        if (messageDetailContent) messageDetailContent.replaceChildren();
        if (messageDetailPanel) messageDetailPanel.hidden = true;
        if (inboxLayout) inboxLayout.classList.remove("has-detail");
        if (messagesPagination) messagesPagination.hidden = true;

        resetProjectForm();
        setBanner(dashboardAlert, "");
        setBanner(inboxFeedback, "");
        setBanner(projectsAdminFeedback, "");
    }

    function showCheckingScreen() {
        if (checkingView) checkingView.hidden = false;
        if (loginView) loginView.hidden = true;
        if (dashboardView) dashboardView.hidden = true;
        if (logoutBtn) logoutBtn.hidden = true;
        if (adminUserEmailEl) {
            adminUserEmailEl.hidden = true;
            adminUserEmailEl.textContent = "";
        }
    }

    function showLoginScreen(bannerMessage = "", bannerType = "error") {
        if (checkingView) checkingView.hidden = true;
        if (loginView) loginView.hidden = false;
        if (dashboardView) dashboardView.hidden = true;
        if (logoutBtn) logoutBtn.hidden = true;
        if (adminUserEmailEl) {
            adminUserEmailEl.hidden = true;
            adminUserEmailEl.textContent = "";
        }
        setBanner(loginStatus, bannerMessage, bannerType);
    }

    function showDashboardScreen() {
        if (checkingView) checkingView.hidden = true;
        if (loginView) loginView.hidden = true;
        if (dashboardView) dashboardView.hidden = false;
        if (logoutBtn) logoutBtn.hidden = false;
        if (adminUserEmailEl) {
            adminUserEmailEl.textContent = currentAdminEmail;
            adminUserEmailEl.hidden = false;
        }
        setBanner(loginStatus, "");
    }

    async function handleSessionExpired(message = "Your session expired. Please sign in again.") {
        clearInMemoryDashboardState();
        showLoginScreen(message, "error");
        await fetchCsrfToken();
        if (loginEmailInput) {
            loginEmailInput.focus();
        }
    }

    async function apiRequest(url, { method = "GET", body, handle401 = true } = {}) {
        const upperMethod = method.toUpperCase();
        const headers = {};

        if (MUTATING_METHODS.has(upperMethod)) {
            if (!csrfToken) {
                await fetchCsrfToken();
            }
            if (!csrfToken) {
                return {
                    ok: false,
                    status: 0,
                    payload: { success: false, message: "Unable to verify security token. Please refresh." }
                };
            }
            headers["X-CSRF-Token"] = csrfToken;
        }

        const fetchOptions = {
            method: upperMethod,
            credentials: "same-origin",
            headers
        };

        if (body !== undefined) {
            headers["Content-Type"] = "application/json";
            fetchOptions.body = JSON.stringify(body);
        }

        const response = await fetch(url, fetchOptions);
        const payload = await parseJsonSafely(response);

        if (response.status === 401 && handle401) {
            await handleSessionExpired();
            return {
                ok: false,
                status: 401,
                expired: true,
                payload
            };
        }

        return {
            ok: response.ok,
            status: response.status,
            payload
        };
    }

    // Tab switching
    function switchTab(tabKey) {
        activeTab = tabKey;

        tabButtons.forEach((btn) => {
            const targetKey = btn.id.replace("tab", "").toLowerCase();
            const isSelected = targetKey === tabKey;
            btn.classList.toggle("is-active", isSelected);
            btn.setAttribute("aria-selected", String(isSelected));
            btn.tabIndex = isSelected ? 0 : -1;
        });

        Object.entries(tabPanels).forEach(([key, panel]) => {
            if (panel) {
                panel.hidden = key !== tabKey;
            }
        });
    }

    tabButtons.forEach((btn, index) => {
        btn.addEventListener("click", () => {
            const targetKey = btn.id.replace("tab", "").toLowerCase();
            switchTab(targetKey);
        });

        btn.addEventListener("keydown", (event) => {
            if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") {
                return;
            }
            event.preventDefault();
            const nextIndex =
                event.key === "ArrowRight"
                    ? (index + 1) % tabButtons.length
                    : (index - 1 + tabButtons.length) % tabButtons.length;
            const nextBtn = tabButtons[nextIndex];
            nextBtn.focus();
            nextBtn.click();
        });
    });

    // Overview loading
    function renderOverviewMessages(messages) {
        if (!overviewMessagesList) {
            return;
        }
        if (!Array.isArray(messages) || messages.length === 0) {
            renderStatusBox(overviewMessagesList, "No contact submissions received yet.");
            return;
        }

        const fragment = document.createDocumentFragment();
        messages.forEach((msg) => {
            const card = document.createElement("article");
            card.className = "admin-message-card";

            const top = document.createElement("div");
            top.className = "admin-message-top";

            const left = document.createElement("div");
            const sender = document.createElement("div");
            sender.className = "admin-message-sender";
            sender.textContent = msg.name || "Unknown";

            const meta = document.createElement("div");
            meta.className = "admin-message-meta";
            meta.textContent = `${msg.email || ""} • ${formatDate(msg.createdAt)}`;
            left.append(sender, meta);

            const pill = document.createElement("span");
            const safeStatus = ALLOWED_STATUSES.has(msg.status) ? msg.status : "new";
            pill.className = `admin-status-pill status-${safeStatus}`;
            pill.textContent = safeStatus;

            top.append(left, pill);

            const preview = document.createElement("p");
            preview.className = "admin-message-body";
            const rawText = msg.subject ? `${msg.subject} — ${msg.message || ""}` : (msg.message || "");
            preview.textContent = rawText.length > 140 ? `${rawText.slice(0, 140)}...` : rawText;

            card.append(top, preview);
            fragment.appendChild(card);
        });

        overviewMessagesList.replaceChildren(fragment);
    }

    async function loadOverview() {
        const requestId = ++latestOverviewRequestId;
        renderStatusBox(overviewMessagesList, "Loading overview...");

        try {
            const [allRes, unreadRes, projectsRes] = await Promise.all([
                apiRequest("/api/admin/messages?page=1&limit=3"),
                apiRequest("/api/admin/messages?page=1&limit=1&status=new"),
                apiRequest("/api/admin/projects")
            ]);

            if (requestId !== latestOverviewRequestId) {
                return;
            }

            if (allRes.expired || unreadRes.expired || projectsRes.expired) {
                return;
            }

            if (allRes.ok && allRes.payload && allRes.payload.success) {
                const total = allRes.payload.pagination ? allRes.payload.pagination.totalItems : 0;
                if (statTotalMessages) statTotalMessages.textContent = String(total);
                renderOverviewMessages(allRes.payload.data);
            } else {
                renderStatusBox(overviewMessagesList, "Could not load recent messages.", {
                    isError: true,
                    onRetry: loadOverview
                });
            }

            if (unreadRes.ok && unreadRes.payload && unreadRes.payload.success) {
                const unread = unreadRes.payload.pagination ? unreadRes.payload.pagination.totalItems : 0;
                if (statNewMessages) statNewMessages.textContent = String(unread);
            }

            if (projectsRes.ok && projectsRes.payload && projectsRes.payload.success) {
                const items = Array.isArray(projectsRes.payload.data) ? projectsRes.payload.data : [];
                const featuredCount = items.filter((item) => item.featured === true).length;
                if (statTotalProjects) statTotalProjects.textContent = String(items.length);
                if (statFeaturedProjects) statFeaturedProjects.textContent = String(featuredCount);
            }
        } catch {
            if (requestId !== latestOverviewRequestId) {
                return;
            }
            renderStatusBox(overviewMessagesList, "Network error loading overview.", {
                isError: true,
                onRetry: loadOverview
            });
        }
    }

    // Inbox management
    function focusElementSafely(element) {
        if (!element || typeof element.focus !== "function") {
            return;
        }
        if (element.tabIndex < 0 && !element.hasAttribute("tabindex")) {
            element.tabIndex = -1;
        }
        element.focus();
    }

    function closeMessageDetail({ restoreFocus = false } = {}) {
        latestMessageDetailRequestId += 1;
        const closedMessageId = inboxState.selectedMessageId;
        inboxState.selectedMessageId = "";
        if (messageDetailPanel) messageDetailPanel.hidden = true;
        if (inboxLayout) inboxLayout.classList.remove("has-detail");
        if (messageDetailContent) messageDetailContent.replaceChildren();

        if (restoreFocus) {
            let restoredTrigger =
                lastMessageDetailTrigger && lastMessageDetailTrigger.isConnected
                    ? lastMessageDetailTrigger
                    : null;

            if (!restoredTrigger && closedMessageId && messagesList && typeof messagesList.querySelectorAll === "function") {
                restoredTrigger =
                    Array.from(messagesList.querySelectorAll("button[data-details-id]")).find(
                        (btn) => btn.getAttribute("data-details-id") === closedMessageId && btn.isConnected
                    ) || null;
            }

            if (restoredTrigger) {
                restoredTrigger.focus();
            } else if (refreshMessagesBtn && refreshMessagesBtn.isConnected) {
                refreshMessagesBtn.focus();
            } else if (messagesList && messagesList.isConnected) {
                focusElementSafely(messagesList);
            }
        }
        lastMessageDetailTrigger = null;
    }

    function createQualifierPillsRow(msg) {
        const scopeValue = typeof msg.scope === "string" && msg.scope.trim() ? msg.scope.trim() : "";
        const budgetValue = typeof msg.budget === "string" && msg.budget.trim() ? msg.budget.trim() : "";

        const pillsWrap = document.createElement("div");
        pillsWrap.className = "admin-qualifier-pills";

        const scopePill = document.createElement("span");
        scopePill.className = scopeValue ? "admin-qualifier-pill" : "admin-qualifier-pill is-empty";
        scopePill.textContent = scopeValue ? `Scope: ${scopeValue}` : "Scope: Not specified";

        const budgetPill = document.createElement("span");
        budgetPill.className = budgetValue ? "admin-qualifier-pill" : "admin-qualifier-pill is-empty";
        budgetPill.textContent = budgetValue ? `Budget: ${budgetValue}` : "Budget: Not specified";

        pillsWrap.append(scopePill, budgetPill);
        return pillsWrap;
    }

    function renderMessageDetail(msg) {
        if (!messageDetailPanel || !messageDetailContent || !inboxLayout) {
            return;
        }

        const fields = [
            ["Name", msg.name || ""],
            ["Email", msg.email || ""],
            ["Subject", msg.subject || "(No subject)"],
            ["Project Scope", typeof msg.scope === "string" && msg.scope.trim() ? msg.scope.trim() : "Not specified"],
            ["Estimated Budget", typeof msg.budget === "string" && msg.budget.trim() ? msg.budget.trim() : "Not specified"],
            ["Status", msg.status || "new"],
            ["Received", formatDate(msg.createdAt)],
            ["Message", msg.message || ""]
        ];

        const fragment = document.createDocumentFragment();
        const detailPills = createQualifierPillsRow(msg);
        fragment.appendChild(detailPills);

        fields.forEach(([labelText, valueText]) => {
            const row = document.createElement("div");
            row.className = "admin-detail-row";

            const label = document.createElement("span");
            label.className = "admin-detail-label";
            label.textContent = labelText;

            const value = document.createElement("p");
            value.className = labelText === "Message" ? "admin-message-body" : "";
            value.textContent = valueText;

            row.append(label, value);
            fragment.appendChild(row);
        });

        messageDetailContent.replaceChildren(fragment);
        messageDetailPanel.hidden = false;
        inboxLayout.classList.add("has-detail");
    }

    async function loadMessageDetail(id, triggerEl = null) {
        if (!messageDetailPanel || !messageDetailContent || !inboxLayout) {
            return;
        }

        const requestId = ++latestMessageDetailRequestId;
        if (triggerEl) {
            lastMessageDetailTrigger = triggerEl;
        }

        inboxState.selectedMessageId = id;
        renderStatusBox(messageDetailContent, "Loading message details...");
        messageDetailPanel.hidden = false;
        inboxLayout.classList.add("has-detail");
        focusElementSafely(messageDetailPanel);

        try {
            const res = await apiRequest(`/api/admin/messages/${encodeURIComponent(id)}`);
            if (requestId !== latestMessageDetailRequestId) {
                return;
            }
            if (res.expired) {
                return;
            }
            if (!res.ok || !res.payload || !res.payload.success || !res.payload.data) {
                renderStatusBox(
                    messageDetailContent,
                    (res.payload && res.payload.message) || "Failed to load message details.",
                    { isError: true, onRetry: () => loadMessageDetail(id, triggerEl) }
                );
                return;
            }
            renderMessageDetail(res.payload.data);
            focusElementSafely(messageDetailPanel);
        } catch {
            if (requestId !== latestMessageDetailRequestId) {
                return;
            }
            renderStatusBox(messageDetailContent, "Network error loading message details.", {
                isError: true,
                onRetry: () => loadMessageDetail(id, triggerEl)
            });
        }
    }

    async function handleStatusChange(id, newStatus, selectEl) {
        setBanner(inboxFeedback, "");
        selectEl.disabled = true;

        try {
            const res = await apiRequest(
                `/api/admin/messages/${encodeURIComponent(id)}/status`,
                {
                    method: "PATCH",
                    body: { status: newStatus }
                }
            );
            if (res.expired) {
                return;
            }
            if (!res.ok || !res.payload || !res.payload.success) {
                setBanner(
                    inboxFeedback,
                    (res.payload && res.payload.message) || "Unable to update status.",
                    "error"
                );
                await loadMessages();
                return;
            }

            setBanner(inboxFeedback, res.payload.message || "Message status updated.", "success");
            await Promise.all([loadMessages(), loadOverview()]);
            if (inboxState.selectedMessageId === id && res.payload.data) {
                renderMessageDetail(res.payload.data);
            }
        } catch {
            setBanner(inboxFeedback, "Network error updating message status.", "error");
        } finally {
            selectEl.disabled = false;
        }
    }

    async function handleDeleteMessage(id, confirmBtn) {
        let shouldRestoreErrorFocus = false;
        setBanner(inboxFeedback, "");
        setButtonBusy(confirmBtn, true, "Deleting...", "Confirm Delete");

        try {
            const res = await apiRequest(`/api/admin/messages/${encodeURIComponent(id)}`, {
                method: "DELETE"
            });
            if (res.expired) {
                return;
            }
            if (!res.ok || !res.payload || !res.payload.success) {
                setBanner(
                    inboxFeedback,
                    (res.payload && res.payload.message) || "Unable to delete message.",
                    "error"
                );
                shouldRestoreErrorFocus = true;
                return;
            }

            inboxState.confirmDeleteId = "";
            if (inboxState.selectedMessageId === id) {
                closeMessageDetail();
            }

            if (inboxState.messages.length === 1 && inboxState.page > 1) {
                inboxState.page -= 1;
            }

            setBanner(inboxFeedback, res.payload.message || "Message deleted.", "success");
            await Promise.all([loadMessages(), loadOverview()]);
            focusElementSafely(inboxFeedback);
        } catch {
            setBanner(inboxFeedback, "Network error deleting message.", "error");
            shouldRestoreErrorFocus = true;
        } finally {
            setButtonBusy(confirmBtn, false, "Deleting...", "Confirm Delete");
            if (shouldRestoreErrorFocus) {
                if (confirmBtn && confirmBtn.isConnected && !confirmBtn.disabled) {
                    confirmBtn.focus();
                } else {
                    focusElementSafely(inboxFeedback);
                }
            }
        }
    }

    function renderMessagesList({ focusId = "", focusAction = "" } = {}) {
        if (!messagesList) {
            return;
        }

        if (inboxState.messages.length === 0) {
            renderStatusBox(
                messagesList,
                inboxState.status
                    ? `No ${inboxState.status} messages found.`
                    : "No contact messages found."
            );
            if (messagesPagination) messagesPagination.hidden = true;
            return;
        }

        const fragment = document.createDocumentFragment();
        let focusTargetEl = null;

        inboxState.messages.forEach((msg) => {
            const card = document.createElement("article");
            card.className = "admin-message-card";

            const top = document.createElement("div");
            top.className = "admin-message-top";

            const senderWrap = document.createElement("div");
            const senderName = document.createElement("h3");
            senderName.className = "admin-message-sender";
            senderName.textContent = msg.name || "Unknown";

            const meta = document.createElement("p");
            meta.className = "admin-message-meta";
            meta.textContent = `${msg.email || ""} • ${formatDate(msg.createdAt)}`;
            senderWrap.append(senderName, meta);

            const statusPill = document.createElement("span");
            const safeStatus = ALLOWED_STATUSES.has(msg.status) ? msg.status : "new";
            statusPill.className = `admin-status-pill status-${safeStatus}`;
            statusPill.textContent = safeStatus;

            top.append(senderWrap, statusPill);
            card.appendChild(top);

            if (msg.subject) {
                const subject = document.createElement("p");
                subject.className = "admin-message-subject";
                subject.textContent = msg.subject;
                card.appendChild(subject);
            }

            card.appendChild(createQualifierPillsRow(msg));

            const body = document.createElement("p");
            body.className = "admin-message-body";
            body.textContent = msg.message || "";
            card.appendChild(body);

            const actions = document.createElement("div");
            actions.className = "admin-card-actions";

            const detailsBtn = document.createElement("button");
            detailsBtn.type = "button";
            detailsBtn.className = "btn btn-secondary btn-sm";
            detailsBtn.setAttribute("data-details-id", String(msg._id || ""));
            detailsBtn.textContent = "View Details";
            detailsBtn.addEventListener("click", () => loadMessageDetail(msg._id, detailsBtn));

            const statusSelect = document.createElement("select");
            statusSelect.className = "admin-status-select";
            statusSelect.setAttribute("aria-label", `Status for message from ${msg.name || "visitor"}`);
            ["new", "read", "replied"].forEach((optValue) => {
                const opt = document.createElement("option");
                opt.value = optValue;
                opt.textContent = optValue.charAt(0).toUpperCase() + optValue.slice(1);
                opt.selected = safeStatus === optValue;
                statusSelect.appendChild(opt);
            });
            statusSelect.addEventListener("change", (event) => {
                handleStatusChange(msg._id, event.target.value, statusSelect);
            });

            const deleteBtn = document.createElement("button");
            deleteBtn.type = "button";
            deleteBtn.className = "btn btn-danger btn-sm";
            deleteBtn.textContent = "Delete";
            deleteBtn.addEventListener("click", () => {
                inboxState.confirmDeleteId = msg._id;
                renderMessagesList({ focusId: msg._id, focusAction: "confirm-cancel" });
            });
            if (focusId === msg._id && focusAction === "delete") {
                focusTargetEl = deleteBtn;
            }

            actions.append(detailsBtn, statusSelect, deleteBtn);
            card.appendChild(actions);

            if (inboxState.confirmDeleteId === msg._id) {
                const confirmBar = document.createElement("div");
                confirmBar.className = "admin-confirm-bar";
                confirmBar.setAttribute("role", "group");
                confirmBar.setAttribute("aria-label", "Confirm message deletion");

                const promptText = document.createElement("span");
                promptText.textContent = "Delete this message permanently?";

                const confirmBtn = document.createElement("button");
                confirmBtn.type = "button";
                confirmBtn.className = "btn btn-danger btn-sm";
                confirmBtn.textContent = "Confirm Delete";
                confirmBtn.addEventListener("click", () => handleDeleteMessage(msg._id, confirmBtn));

                const cancelBtn = document.createElement("button");
                cancelBtn.type = "button";
                cancelBtn.className = "btn btn-secondary btn-sm";
                cancelBtn.textContent = "Cancel";
                cancelBtn.addEventListener("click", () => {
                    inboxState.confirmDeleteId = "";
                    renderMessagesList({ focusId: msg._id, focusAction: "delete" });
                });
                if (focusId === msg._id && focusAction === "confirm-cancel") {
                    focusTargetEl = cancelBtn;
                } else if (focusId === msg._id && focusAction === "confirm-delete") {
                    focusTargetEl = confirmBtn;
                }

                confirmBar.append(promptText, confirmBtn, cancelBtn);
                card.appendChild(confirmBar);
            }

            fragment.appendChild(card);
        });

        messagesList.replaceChildren(fragment);

        if (focusTargetEl && focusTargetEl.isConnected) {
            focusTargetEl.focus();
        }

        if (messagesPagination && prevPageBtn && nextPageBtn && paginationInfo) {
            const showPagination = inboxState.totalPages > 1 || inboxState.page > 1;
            messagesPagination.hidden = !showPagination;
            prevPageBtn.disabled = !inboxState.hasPrevPage;
            nextPageBtn.disabled = !inboxState.hasNextPage;
            paginationInfo.textContent = `Page ${inboxState.page} of ${Math.max(inboxState.totalPages, 1)} (${inboxState.totalItems} total)`;
        }
    }

    async function loadMessages() {
        if (!messagesList) {
            return;
        }

        const requestId = ++latestMessagesRequestId;
        renderStatusBox(messagesList, "Loading messages...");
        if (messagesPagination) messagesPagination.hidden = true;

        const params = new URLSearchParams({
            page: String(inboxState.page),
            limit: String(inboxState.limit)
        });
        if (inboxState.status) {
            params.set("status", inboxState.status);
        }

        try {
            const res = await apiRequest(`/api/admin/messages?${params.toString()}`);
            if (requestId !== latestMessagesRequestId) {
                return;
            }
            if (res.expired) {
                return;
            }
            if (!res.ok || !res.payload || !res.payload.success || !Array.isArray(res.payload.data)) {
                renderStatusBox(
                    messagesList,
                    (res.payload && res.payload.message) || "Unable to load contact messages.",
                    { isError: true, onRetry: loadMessages }
                );
                return;
            }

            const pg = res.payload.pagination || {};
            inboxState.messages = res.payload.data;
            inboxState.totalItems = Number(pg.totalItems || 0);
            inboxState.totalPages = Number(pg.totalPages || 0);
            inboxState.hasNextPage = Boolean(pg.hasNextPage);
            inboxState.hasPrevPage = Boolean(pg.hasPrevPage);

            renderMessagesList();
        } catch {
            if (requestId !== latestMessagesRequestId) {
                return;
            }
            renderStatusBox(messagesList, "Network error loading messages.", {
                isError: true,
                onRetry: loadMessages
            });
        }
    }

    filterButtons.forEach((btn) => {
        btn.addEventListener("click", () => {
            const nextStatus = btn.getAttribute("data-status") || "";
            inboxState.status = nextStatus;
            inboxState.page = 1;
            inboxState.confirmDeleteId = "";

            filterButtons.forEach((other) => {
                const active = other === btn;
                other.classList.toggle("is-active", active);
                other.setAttribute("aria-pressed", String(active));
            });

            closeMessageDetail();
            loadMessages();
        });
    });

    if (refreshMessagesBtn) {
        refreshMessagesBtn.addEventListener("click", loadMessages);
    }

    if (closeMessageDetailBtn) {
        closeMessageDetailBtn.addEventListener("click", () => closeMessageDetail({ restoreFocus: true }));
    }

    if (prevPageBtn) {
        prevPageBtn.addEventListener("click", () => {
            if (inboxState.hasPrevPage && inboxState.page > 1) {
                inboxState.page -= 1;
                loadMessages();
            }
        });
    }

    if (nextPageBtn) {
        nextPageBtn.addEventListener("click", () => {
            if (inboxState.hasNextPage) {
                inboxState.page += 1;
                loadMessages();
            }
        });
    }

    // Project management
    function updateProjectImagePreview(rawUrl = "") {
        const trimmed = typeof rawUrl === "string" ? rawUrl.trim() : "";

        if (clearProjectImageBtn) {
            clearProjectImageBtn.disabled = trimmed.length === 0;
        }

        if (!projectImagePreviewWrap || !projectImagePreview) {
            return;
        }

        if (!trimmed) {
            projectImagePreviewWrap.hidden = true;
            projectImagePreview.removeAttribute("src");
            if (projectImagePreviewStatus) {
                projectImagePreviewStatus.textContent = "";
                projectImagePreviewStatus.className = "admin-muted";
            }
            return;
        }

        const safeUrl = trimmed.length <= 500 ? getSafeImageSrc(trimmed) : "";
        if (!safeUrl) {
            projectImagePreviewWrap.hidden = true;
            projectImagePreview.removeAttribute("src");
            setFieldState(
                projectFields.imageUrl.input,
                projectFields.imageUrl.error,
                trimmed.length > 500
                    ? "Image URL cannot exceed 500 characters."
                    : "Image URL must start with http://, https://, or /images/"
            );
            return;
        }

        projectImagePreviewWrap.hidden = false;
        projectImagePreview.hidden = false;
        if (projectImagePreviewStatus) {
            projectImagePreviewStatus.textContent = "Loading preview...";
            projectImagePreviewStatus.className = "admin-muted";
        }
        projectImagePreview.src = safeUrl;
    }

    if (projectImagePreview) {
        projectImagePreview.addEventListener("load", () => {
            if (!projectImagePreview.getAttribute("src")) {
                return;
            }
            projectImagePreview.hidden = false;
            if (projectImagePreviewStatus) {
                projectImagePreviewStatus.textContent = "Preview loaded";
                projectImagePreviewStatus.className = "admin-muted admin-preview-ok";
            }
        });

        projectImagePreview.addEventListener("error", () => {
            if (!projectImagePreview.getAttribute("src")) {
                return;
            }
            projectImagePreview.hidden = true;
            if (projectImagePreviewStatus) {
                projectImagePreviewStatus.textContent = "Could not load image from this URL";
                projectImagePreviewStatus.className = "admin-muted admin-preview-error";
            }
        });
    }

    function clearProjectFormErrors() {
        Object.keys(projectFields).forEach((key) => {
            const entry = projectFields[key];
            setFieldState(entry.input, entry.error, "");
        });
        setBanner(projectFormStatus, "");
    }

    function resetProjectForm() {
        projectsState.editingId = "";
        if (projectForm) projectForm.reset();
        if (projectFields.displayOrder.input) projectFields.displayOrder.input.value = "0";
        if (projectFields.artTheme.input) projectFields.artTheme.input.value = "art-one";
        if (projectFormEyebrow) projectFormEyebrow.textContent = "CREATE PROJECT";
        if (projectFormHeading) projectFormHeading.textContent = "Add New Project";
        if (cancelProjectEditBtn) cancelProjectEditBtn.hidden = true;
        if (projectSubmitBtn) projectSubmitBtn.textContent = DEFAULT_PROJECT_BTN_TEXT;
        updateProjectImagePreview("");
        clearProjectFormErrors();
    }

    function populateProjectForm(project) {
        projectsState.editingId = project._id;
        if (projectFields.title.input) projectFields.title.input.value = project.title || "";
        if (projectFields.category.input) projectFields.category.input.value = project.category || "";
        if (projectFields.shortLabel.input) projectFields.shortLabel.input.value = project.shortLabel || "";
        if (projectFields.displayOrder.input) projectFields.displayOrder.input.value = String(project.displayOrder ?? 0);
        if (projectFields.description.input) projectFields.description.input.value = project.description || "";
        if (projectFields.artTheme.input) {
            projectFields.artTheme.input.value = ALLOWED_ART_THEMES.has(project.artTheme) ? project.artTheme : "art-one";
        }
        if (projectFields.tags.input) {
            projectFields.tags.input.value = Array.isArray(project.tags) ? project.tags.join(", ") : "";
        }
        if (projectFields.liveUrl.input) projectFields.liveUrl.input.value = project.liveUrl || "";
        if (projectFields.repoUrl.input) projectFields.repoUrl.input.value = project.repoUrl || "";
        if (projectFields.imageUrl.input) projectFields.imageUrl.input.value = project.imageUrl || "";
        if (projectFields.featured.input) projectFields.featured.input.checked = Boolean(project.featured);

        if (projectFormEyebrow) projectFormEyebrow.textContent = "EDIT PROJECT";
        if (projectFormHeading) projectFormHeading.textContent = `Edit: ${project.title || "Project"}`;
        if (cancelProjectEditBtn) cancelProjectEditBtn.hidden = false;
        if (projectSubmitBtn) projectSubmitBtn.textContent = "Update Project ↗";

        clearProjectFormErrors();
        updateProjectImagePreview(project.imageUrl || "");
        if (projectFields.title.input) projectFields.title.input.focus();
    }

    function validateProjectFormInputs() {
        const errors = {};

        const title = projectFields.title.input.value.trim();
        const category = projectFields.category.input ? projectFields.category.input.value.trim() : "";
        const shortLabel = projectFields.shortLabel.input.value.trim();
        const description = projectFields.description.input.value.trim();
        const artTheme = projectFields.artTheme.input.value.trim();
        const rawOrder = projectFields.displayOrder.input.value.trim();
        const rawTags = projectFields.tags.input.value;
        const liveUrl = projectFields.liveUrl.input.value.trim();
        const repoUrl = projectFields.repoUrl.input.value.trim();
        const imageUrl = projectFields.imageUrl.input ? projectFields.imageUrl.input.value.trim() : "";
        const featured = Boolean(projectFields.featured.input.checked);

        if (!title || title.length > 100) {
            errors.title = "Title must be between 1 and 100 characters.";
        }
        if (/[\r\n]/.test(category)) {
            errors.category = "Category cannot contain line breaks.";
        } else if (category.length > 80) {
            errors.category = "Category cannot exceed 80 characters.";
        }
        if (!shortLabel || shortLabel.length > 20) {
            errors.shortLabel = "Card label must be between 1 and 20 characters.";
        }
        if (!description || description.length > 300) {
            errors.description = "Description must be between 1 and 300 characters.";
        }
        if (!ALLOWED_ART_THEMES.has(artTheme)) {
            errors.artTheme = "Choose a valid card gradient theme.";
        }

        let displayOrder = 0;
        if (!INTEGER_REGEX.test(rawOrder)) {
            errors.displayOrder = "Display order must be an integer between 0 and 10000.";
        } else {
            displayOrder = Number.parseInt(rawOrder, 10);
            if (displayOrder < 0 || displayOrder > 10000) {
                errors.displayOrder = "Display order must be between 0 and 10000.";
            }
        }

        const tags = rawTags
            .split(",")
            .map((t) => t.trim())
            .filter(Boolean);

        if (tags.length > 15) {
            errors.tags = "A project cannot have more than 15 tags.";
        } else if (tags.some((t) => t.length > 30)) {
            errors.tags = "Each tag must be 30 characters or fewer.";
        }

        if (liveUrl.length > 500 || (liveUrl && !getSafeHttpUrl(liveUrl))) {
            errors.liveUrl = "Live URL must start with http:// or https://";
        }
        if (repoUrl.length > 500 || (repoUrl && !getSafeHttpUrl(repoUrl))) {
            errors.repoUrl = "Repository URL must start with http:// or https://";
        }
        if (imageUrl.length > 500 || (imageUrl && !getSafeImageSrc(imageUrl))) {
            errors.imageUrl = "Image URL must start with http://, https://, or /images/";
        }

        return {
            errors,
            payload: {
                title,
                category,
                shortLabel,
                description,
                tags,
                artTheme,
                displayOrder,
                liveUrl,
                repoUrl,
                imageUrl,
                featured
            }
        };
    }

    async function handleStartEditProject(id, editBtn) {
        setBanner(projectsAdminFeedback, "");
        setButtonBusy(editBtn, true, "Loading...", "Edit");

        try {
            const res = await apiRequest(`/api/admin/projects/${encodeURIComponent(id)}`);
            if (res.expired) {
                return;
            }
            if (!res.ok || !res.payload || !res.payload.success || !res.payload.data) {
                setBanner(
                    projectsAdminFeedback,
                    (res.payload && res.payload.message) || "Unable to load project details.",
                    "error"
                );
                return;
            }
            populateProjectForm(res.payload.data);
        } catch {
            setBanner(projectsAdminFeedback, "Network error loading project details.", "error");
        } finally {
            setButtonBusy(editBtn, false, "Loading...", "Edit");
        }
    }

    async function handleDeleteProject(id, confirmBtn) {
        let shouldRestoreErrorFocus = false;
        setBanner(projectsAdminFeedback, "");
        setButtonBusy(confirmBtn, true, "Deleting...", "Confirm Delete");

        try {
            const res = await apiRequest(`/api/admin/projects/${encodeURIComponent(id)}`, {
                method: "DELETE"
            });
            if (res.expired) {
                return;
            }
            if (!res.ok || !res.payload || !res.payload.success) {
                setBanner(
                    projectsAdminFeedback,
                    (res.payload && res.payload.message) || "Unable to delete project.",
                    "error"
                );
                shouldRestoreErrorFocus = true;
                return;
            }

            projectsState.confirmDeleteId = "";
            if (projectsState.editingId === id) {
                resetProjectForm();
            }

            setBanner(projectsAdminFeedback, res.payload.message || "Project deleted.", "success");
            await Promise.all([loadAdminProjects(), loadOverview()]);
            focusElementSafely(projectsAdminFeedback);
        } catch {
            setBanner(projectsAdminFeedback, "Network error deleting project.", "error");
            shouldRestoreErrorFocus = true;
        } finally {
            setButtonBusy(confirmBtn, false, "Deleting...", "Confirm Delete");
            if (shouldRestoreErrorFocus) {
                if (confirmBtn && confirmBtn.isConnected && !confirmBtn.disabled) {
                    confirmBtn.focus();
                } else {
                    focusElementSafely(projectsAdminFeedback);
                }
            }
        }
    }

    function renderAdminProjectsList({ focusId = "", focusAction = "" } = {}) {
        if (!adminProjectsList) {
            return;
        }

        if (projectsState.items.length === 0) {
            renderStatusBox(adminProjectsList, "No projects found. Add your first project using the form.");
            return;
        }

        const fragment = document.createDocumentFragment();
        let focusTargetEl = null;

        projectsState.items.forEach((project) => {
            const item = document.createElement("article");
            item.className = "admin-project-item";

            const top = document.createElement("div");
            top.className = "admin-project-top";

            const header = document.createElement("div");
            header.className = "admin-project-header";

            const swatch = document.createElement("span");
            const safeTheme = ALLOWED_ART_THEMES.has(project.artTheme) ? project.artTheme : "art-one";
            swatch.className = `admin-project-swatch ${safeTheme}`;
            swatch.textContent = project.shortLabel || "PROJECT.";

            const titleGroup = document.createElement("div");
            const title = document.createElement("h3");
            title.className = "admin-message-sender";
            title.textContent = project.title || "Untitled";

            const meta = document.createElement("p");
            meta.className = "admin-message-meta";
            meta.textContent = project.category
                ? `Order: ${project.displayOrder ?? 0} • ${project.category}`
                : `Order: ${project.displayOrder ?? 0}`;
            titleGroup.append(title, meta);

            header.append(swatch, titleGroup);
            top.appendChild(header);

            if (project.featured) {
                const featuredPill = document.createElement("span");
                featuredPill.className = "admin-status-pill status-new";
                featuredPill.textContent = "Featured";
                top.appendChild(featuredPill);
            }

            item.appendChild(top);

            const desc = document.createElement("p");
            desc.className = "admin-message-body";
            desc.textContent = project.description || "";
            item.appendChild(desc);

            if (Array.isArray(project.tags) && project.tags.length > 0) {
                const tagsRow = document.createElement("div");
                tagsRow.className = "project-tags";
                project.tags.forEach((tagText) => {
                    const tag = document.createElement("span");
                    tag.textContent = tagText;
                    tagsRow.appendChild(tag);
                });
                item.appendChild(tagsRow);
            }

            const safeLive = getSafeHttpUrl(project.liveUrl);
            const safeRepo = getSafeHttpUrl(project.repoUrl);
            const safeImage = getSafeImageSrc(project.imageUrl);
            if (safeLive || safeRepo || safeImage) {
                const linksRow = document.createElement("div");
                linksRow.className = "admin-project-links";
                if (safeLive) {
                    const a = document.createElement("a");
                    a.href = safeLive;
                    a.target = "_blank";
                    a.rel = "noopener noreferrer";
                    a.textContent = "Live URL ↗";
                    linksRow.appendChild(a);
                }
                if (safeRepo) {
                    const a = document.createElement("a");
                    a.href = safeRepo;
                    a.target = "_blank";
                    a.rel = "noopener noreferrer";
                    a.textContent = "Repository ↗";
                    linksRow.appendChild(a);
                }
                if (safeImage) {
                    const a = document.createElement("a");
                    a.href = safeImage;
                    a.target = "_blank";
                    a.rel = "noopener noreferrer";
                    a.textContent = "Screenshot URL ↗";
                    linksRow.appendChild(a);
                }
                item.appendChild(linksRow);
            }

            const actions = document.createElement("div");
            actions.className = "admin-card-actions";

            const editBtn = document.createElement("button");
            editBtn.type = "button";
            editBtn.className = "btn btn-secondary btn-sm";
            editBtn.textContent = "Edit";
            editBtn.addEventListener("click", () => handleStartEditProject(project._id, editBtn));

            const deleteBtn = document.createElement("button");
            deleteBtn.type = "button";
            deleteBtn.className = "btn btn-danger btn-sm";
            deleteBtn.textContent = "Delete";
            deleteBtn.addEventListener("click", () => {
                projectsState.confirmDeleteId = project._id;
                renderAdminProjectsList({ focusId: project._id, focusAction: "confirm-cancel" });
            });
            if (focusId === project._id && focusAction === "delete") {
                focusTargetEl = deleteBtn;
            }

            actions.append(editBtn, deleteBtn);
            item.appendChild(actions);

            if (projectsState.confirmDeleteId === project._id) {
                const confirmBar = document.createElement("div");
                confirmBar.className = "admin-confirm-bar";
                confirmBar.setAttribute("role", "group");
                confirmBar.setAttribute("aria-label", "Confirm project deletion");

                const promptText = document.createElement("span");
                promptText.textContent = "Delete this project permanently?";

                const confirmBtn = document.createElement("button");
                confirmBtn.type = "button";
                confirmBtn.className = "btn btn-danger btn-sm";
                confirmBtn.textContent = "Confirm Delete";
                confirmBtn.addEventListener("click", () => handleDeleteProject(project._id, confirmBtn));

                const cancelBtn = document.createElement("button");
                cancelBtn.type = "button";
                cancelBtn.className = "btn btn-secondary btn-sm";
                cancelBtn.textContent = "Cancel";
                cancelBtn.addEventListener("click", () => {
                    projectsState.confirmDeleteId = "";
                    renderAdminProjectsList({ focusId: project._id, focusAction: "delete" });
                });
                if (focusId === project._id && focusAction === "confirm-cancel") {
                    focusTargetEl = cancelBtn;
                } else if (focusId === project._id && focusAction === "confirm-delete") {
                    focusTargetEl = confirmBtn;
                }

                confirmBar.append(promptText, confirmBtn, cancelBtn);
                item.appendChild(confirmBar);
            }

            fragment.appendChild(item);
        });

        adminProjectsList.replaceChildren(fragment);

        if (focusTargetEl && focusTargetEl.isConnected) {
            focusTargetEl.focus();
        }
    }

    async function loadAdminProjects() {
        if (!adminProjectsList) {
            return;
        }

        const requestId = ++latestProjectsRequestId;
        renderStatusBox(adminProjectsList, "Loading projects...");

        try {
            const res = await apiRequest("/api/admin/projects");
            if (requestId !== latestProjectsRequestId) {
                return;
            }
            if (res.expired) {
                return;
            }
            if (!res.ok || !res.payload || !res.payload.success || !Array.isArray(res.payload.data)) {
                renderStatusBox(
                    adminProjectsList,
                    (res.payload && res.payload.message) || "Unable to load projects.",
                    { isError: true, onRetry: loadAdminProjects }
                );
                return;
            }

            projectsState.items = res.payload.data;
            renderAdminProjectsList();
        } catch {
            if (requestId !== latestProjectsRequestId) {
                return;
            }
            renderStatusBox(adminProjectsList, "Network error loading projects.", {
                isError: true,
                onRetry: loadAdminProjects
            });
        }
    }

    Object.entries(projectFields).forEach(([fieldName, entry]) => {
        if (entry.input && entry.error) {
            entry.input.addEventListener("input", () => {
                setFieldState(entry.input, entry.error, "");
                if (fieldName === "imageUrl") {
                    updateProjectImagePreview(entry.input.value);
                }
            });
        }
    });

    if (clearProjectImageBtn && projectFields.imageUrl.input) {
        clearProjectImageBtn.addEventListener("click", () => {
            projectFields.imageUrl.input.value = "";
            setFieldState(projectFields.imageUrl.input, projectFields.imageUrl.error, "");
            updateProjectImagePreview("");
            projectFields.imageUrl.input.focus();
        });
    }

    if (cancelProjectEditBtn) {
        cancelProjectEditBtn.addEventListener("click", resetProjectForm);
    }

    if (refreshProjectsBtn) {
        refreshProjectsBtn.addEventListener("click", loadAdminProjects);
    }

    if (projectForm) {
        projectForm.addEventListener("submit", async (event) => {
            event.preventDefault();
            if (isSavingProject) {
                return;
            }

            clearProjectFormErrors();
            const { errors, payload } = validateProjectFormInputs();

            if (Object.keys(errors).length > 0) {
                Object.entries(errors).forEach(([field, msg]) => {
                    const entry = projectFields[field];
                    if (entry) setFieldState(entry.input, entry.error, msg);
                });
                setBanner(projectFormStatus, "Please fix the highlighted project fields.", "error");
                const firstKey = Object.keys(errors).find((k) => projectFields[k] && projectFields[k].input);
                if (firstKey) projectFields[firstKey].input.focus();
                return;
            }

            const isEditing = Boolean(projectsState.editingId);
            const targetUrl = isEditing
                ? `/api/admin/projects/${encodeURIComponent(projectsState.editingId)}`
                : "/api/admin/projects";
            const method = isEditing ? "PATCH" : "POST";
            const activeDefaultLabel = isEditing ? "Update Project ↗" : DEFAULT_PROJECT_BTN_TEXT;

            isSavingProject = true;
            setButtonBusy(projectSubmitBtn, true, isEditing ? "Updating..." : "Saving...", activeDefaultLabel);

            try {
                const res = await apiRequest(targetUrl, {
                    method,
                    body: payload
                });
                if (res.expired) {
                    return;
                }

                if (!res.ok || !res.payload || !res.payload.success) {
                    if (res.payload && res.payload.errors && typeof res.payload.errors === "object") {
                        Object.entries(res.payload.errors).forEach(([field, msg]) => {
                            const entry = projectFields[field];
                            if (entry) setFieldState(entry.input, entry.error, msg);
                        });
                        const firstServerField = Object.keys(res.payload.errors).find(
                            (k) => projectFields[k] && projectFields[k].input
                        );
                        if (firstServerField) projectFields[firstServerField].input.focus();
                    }
                    setBanner(
                        projectFormStatus,
                        (res.payload && res.payload.message) || `Failed to save project (HTTP ${res.status}).`,
                        "error"
                    );
                    return;
                }

                const successMsg = res.payload.message || (isEditing ? "Project updated." : "Project created.");
                resetProjectForm();
                setBanner(projectFormStatus, successMsg, "success");
                await Promise.all([loadAdminProjects(), loadOverview()]);
            } catch {
                setBanner(projectFormStatus, "Network error while saving project.", "error");
            } finally {
                isSavingProject = false;
                const currentLabel = projectsState.editingId ? "Update Project ↗" : DEFAULT_PROJECT_BTN_TEXT;
                setButtonBusy(projectSubmitBtn, false, "Saving...", currentLabel);
            }
        });
    }

    // Overview quick-navigation buttons
    if (overviewGoInboxBtn) {
        overviewGoInboxBtn.addEventListener("click", () => switchTab("inbox"));
    }
    if (overviewGoProjectsBtn) {
        overviewGoProjectsBtn.addEventListener("click", () => switchTab("projects"));
    }
    if (overviewRefreshBtn) {
        overviewRefreshBtn.addEventListener("click", () => {
            Promise.all([loadOverview(), loadMessages(), loadAdminProjects()]);
        });
    }

    // Login & Logout
    if (loginEmailInput) {
        loginEmailInput.addEventListener("input", () => setFieldState(loginEmailInput, loginEmailError, ""));
    }
    if (loginPasswordInput) {
        loginPasswordInput.addEventListener("input", () => setFieldState(loginPasswordInput, loginPasswordError, ""));
    }

    if (loginForm) {
        loginForm.addEventListener("submit", async (event) => {
            event.preventDefault();
            if (isLoggingIn) {
                return;
            }

            setFieldState(loginEmailInput, loginEmailError, "");
            setFieldState(loginPasswordInput, loginPasswordError, "");
            setBanner(loginStatus, "");

            const email = loginEmailInput.value.trim().toLowerCase();
            const password = loginPasswordInput.value;

            let hasError = false;
            if (!email) {
                setFieldState(loginEmailInput, loginEmailError, "Email is required.");
                hasError = true;
            } else if (email.length > 254 || !EMAIL_REGEX.test(email)) {
                setFieldState(loginEmailInput, loginEmailError, "Please enter a valid email address.");
                hasError = true;
            }

            if (!password) {
                setFieldState(loginPasswordInput, loginPasswordError, "Password is required.");
                hasError = true;
            }

            if (hasError) {
                setBanner(loginStatus, "Please enter your email and password.", "error");
                if (loginEmailError.textContent) loginEmailInput.focus();
                else loginPasswordInput.focus();
                return;
            }

            isLoggingIn = true;
            setButtonBusy(loginSubmitBtn, true, "Signing in...", DEFAULT_LOGIN_BTN_TEXT);

            try {
                const res = await apiRequest("/api/auth/login", {
                    method: "POST",
                    body: { email, password },
                    handle401: false
                });

                if (!res.ok || !res.payload || !res.payload.success) {
                    if (res.status === 403) {
                        await fetchCsrfToken();
                    }
                    setBanner(
                        loginStatus,
                        (res.payload && res.payload.message) || `Sign in failed (HTTP ${res.status}).`,
                        "error"
                    );
                    return;
                }

                // Update rotated in-memory CSRF token immediately after login
                if (res.payload.data && typeof res.payload.data.csrfToken === "string") {
                    csrfToken = res.payload.data.csrfToken;
                } else {
                    await fetchCsrfToken();
                }

                currentAdminEmail = (res.payload.data && res.payload.data.email) || email;
                loginForm.reset();
                showDashboardScreen();
                switchTab("overview");
                await Promise.all([loadOverview(), loadMessages(), loadAdminProjects()]);
            } catch {
                setBanner(loginStatus, "Network error while signing in. Please try again.", "error");
            } finally {
                isLoggingIn = false;
                setButtonBusy(loginSubmitBtn, false, "Signing in...", DEFAULT_LOGIN_BTN_TEXT);
            }
        });
    }

    if (logoutBtn) {
        logoutBtn.addEventListener("click", async () => {
            setButtonBusy(logoutBtn, true, "Logging out...", "Log Out");
            try {
                await apiRequest("/api/auth/logout", {
                    method: "POST",
                    handle401: false
                });
            } catch {
                // Clear local UI state even if network failed
            } finally {
                setButtonBusy(logoutBtn, false, "Logging out...", "Log Out");
                clearInMemoryDashboardState();
                showLoginScreen("You have been logged out.", "success");
                await fetchCsrfToken();
                if (loginEmailInput) {
                    loginEmailInput.focus();
                }
            }
        });
    }

    // Boot sequence
    async function initAdminDashboard() {
        showCheckingScreen();

        try {
            const [meRes] = await Promise.all([
                apiRequest("/api/auth/me", { method: "GET", handle401: false }),
                fetchCsrfToken()
            ]);

            if (meRes.ok && meRes.payload && meRes.payload.success && meRes.payload.data) {
                currentAdminEmail = meRes.payload.data.email || "";
                showDashboardScreen();
                switchTab("overview");
                await Promise.all([loadOverview(), loadMessages(), loadAdminProjects()]);
                return;
            }

            if (meRes.status === 401) {
                showLoginScreen();
                return;
            }

            showLoginScreen(
                (meRes.payload && meRes.payload.message) || "Unable to verify session. Please sign in.",
                "error"
            );
        } catch {
            showLoginScreen("Network error checking session. Please sign in.", "error");
        }
    }

    initAdminDashboard();
});
