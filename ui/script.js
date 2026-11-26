// ==========================================
//  ResumeAI — Frontend Logic (Revamped)
// ==========================================

const API_URL = "/api/v1/analyze";

// ========== DOM Elements ==========
const fileInput = document.getElementById("fileInput");
const analyzeBtn = document.getElementById("analyzeBtn");
const uploadZone = document.getElementById("uploadZone");
const uploadContent = document.getElementById("uploadContent");
const fileInfo = document.getElementById("fileInfo");
const fileNameEl = document.getElementById("fileName");
const fileSizeEl = document.getElementById("fileSize");
const loadingOverlay = document.getElementById("loadingOverlay");
const progressBar = document.getElementById("progressBar");
const errorBanner = document.getElementById("errorBanner");
const errorMsg = document.getElementById("errorMsg");
const resultsSection = document.getElementById("resultsSection");
const modelSelector = document.getElementById("modelSelector");
const modelSelectorBtn = document.getElementById("modelSelectorBtn");
const modelDropdown = document.getElementById("modelDropdown");
const selectedModelLabelEl = document.getElementById("selectedModelLabel");
const modelOptionEls = document.querySelectorAll(".model-option");
const themeToggle = document.getElementById("themeToggle");
const themeToggleLabel = document.getElementById("themeToggleLabel");

let selectedModel = "gpt-4o-mini";
let selectedModelLabel = "GPT-4o mini";
let latestAnalysis = null;
let latestResumeDraft = null;

// ========== Light / Dark Theme ==========
function applyTheme(theme, savePreference) {
    var isDark = theme === "dark";
    document.documentElement.dataset.theme = isDark ? "dark" : "light";
    document.documentElement.style.colorScheme = isDark ? "dark" : "light";
    var themeColorMeta = document.querySelector('meta[name="theme-color"]');
    if (themeColorMeta) themeColorMeta.content = isDark ? "#151214" : "#f7f5f2";

    if (themeToggle) {
        themeToggle.setAttribute("aria-checked", isDark ? "true" : "false");
        themeToggle.setAttribute("aria-label", isDark ? "Switch to light mode" : "Switch to dark mode");
    }
    if (themeToggleLabel) {
        themeToggleLabel.textContent = isDark ? "Dark" : "Light";
    }
    if (latestAnalysis) {
        renderScoreOverview(latestAnalysis);
    }
    if (savePreference) {
        try {
            localStorage.setItem("resume-analyzer-theme", isDark ? "dark" : "light");
        } catch (storageError) {
            console.warn("[ResumeAI] Theme preference could not be saved:", storageError);
        }
    }
}

applyTheme(document.documentElement.dataset.theme === "dark" ? "dark" : "light", false);
if (themeToggle) {
    themeToggle.addEventListener("click", function () {
        applyTheme(document.documentElement.dataset.theme === "dark" ? "light" : "dark", true);
    });
}

// ========== Skill Tag Colors ==========
var SKILL_COLORS = [
    { bg: "#F8EAF0", color: "#7C183E", border: "#E8C4D2" },
];

// ========== Score Criteria ==========
var SCORE_CRITERIA = [
    { label: "Clarity & Formatting", max: 20, color: "#1E3A5F" },
    { label: "Relevant Skills", max: 20, color: "#1E3A5F" },
    { label: "Quantified Achievements", max: 20, color: "#1E3A5F" },
    { label: "Education Details", max: 10, color: "#1E3A5F" },
    { label: "ATS Compatibility", max: 15, color: "#1E3A5F" },
    { label: "Overall Completeness", max: 15, color: "#1E3A5F" },
];

// ========== Model Selector ==========
if (modelSelector && modelSelectorBtn && modelDropdown && selectedModelLabelEl && modelOptionEls.length) {
    function setModelMenuOpen(isOpen, focusIndex) {
        modelSelector.classList.toggle("open", isOpen);
        modelSelectorBtn.setAttribute("aria-expanded", isOpen ? "true" : "false");
        if (typeof focusIndex === "number") {
            modelOptionEls[focusIndex].focus();
        }
    }

    function focusModelOption(index) {
        var count = modelOptionEls.length;
        var nextIndex = (index + count) % count;
        modelOptionEls[nextIndex].focus();
    }

    modelSelectorBtn.addEventListener("click", function (e) {
        e.stopPropagation();
        setModelMenuOpen(!modelSelector.classList.contains("open"));
    });

    modelSelectorBtn.addEventListener("keydown", function (e) {
        if (e.key === "ArrowDown" || e.key === "ArrowUp") {
            e.preventDefault();
            setModelMenuOpen(true, e.key === "ArrowDown" ? 0 : modelOptionEls.length - 1);
        }
    });

    for (var i = 0; i < modelOptionEls.length; i++) {
        modelOptionEls[i].addEventListener("click", function () {
            selectedModel = this.dataset.model;
            selectedModelLabel = this.dataset.label;
            selectedModelLabelEl.textContent = selectedModelLabel;

            for (var j = 0; j < modelOptionEls.length; j++) {
                modelOptionEls[j].classList.remove("active");
                modelOptionEls[j].setAttribute("aria-checked", "false");
                modelOptionEls[j].tabIndex = -1;
            }
            this.classList.add("active");
            this.setAttribute("aria-checked", "true");
            this.tabIndex = 0;

            setModelMenuOpen(false);
            modelSelectorBtn.focus();
        });

        modelOptionEls[i].addEventListener("keydown", function (e) {
            var currentIndex = Array.prototype.indexOf.call(modelOptionEls, e.currentTarget);
            if (e.key === "ArrowDown" || e.key === "ArrowUp") {
                e.preventDefault();
                focusModelOption(currentIndex + (e.key === "ArrowDown" ? 1 : -1));
            } else if (e.key === "Home" || e.key === "End") {
                e.preventDefault();
                focusModelOption(e.key === "Home" ? 0 : modelOptionEls.length - 1);
            } else if (e.key === "Escape") {
                e.preventDefault();
                setModelMenuOpen(false);
                modelSelectorBtn.focus();
            }
        });
    }

    document.addEventListener("click", function (e) {
        if (!modelSelector.contains(e.target)) {
            setModelMenuOpen(false);
        }
    });

    document.addEventListener("keydown", function (e) {
        if (e.key === "Escape" && modelSelector.classList.contains("open")) {
            setModelMenuOpen(false);
            modelSelectorBtn.focus();
        }
    });
}

// Keep the navigation state in sync with the section in view.
var navLinks = document.querySelectorAll(".nav-link[href^='#']");
var navSections = [
    document.getElementById("upload"),
    document.getElementById("how-it-works"),
    document.getElementById("resultsSection"),
].filter(Boolean);

function setActiveNav(targetId) {
    var linkTarget = targetId === "resultsSection" ? "upload" : targetId;
    for (var i = 0; i < navLinks.length; i++) {
        var isActive = navLinks[i].getAttribute("href") === "#" + linkTarget;
        navLinks[i].classList.toggle("active", isActive);
        if (isActive) navLinks[i].setAttribute("aria-current", "location");
        else navLinks[i].removeAttribute("aria-current");
    }
}

for (var i = 0; i < navLinks.length; i++) {
    navLinks[i].addEventListener("click", function () {
        setActiveNav(this.getAttribute("href").slice(1));
    });
}

if ("IntersectionObserver" in window) {
    var navObserver = new IntersectionObserver(function (entries) {
        var visibleSections = entries.filter(function (entry) { return entry.isIntersecting; });
        if (visibleSections.length) {
            visibleSections.sort(function (a, b) { return b.intersectionRatio - a.intersectionRatio; });
            setActiveNav(visibleSections[0].target.id);
        }
    }, { rootMargin: "-24% 0px -64% 0px", threshold: [0, .2, .5] });

    navSections.forEach(function (section) { navObserver.observe(section); });
}

// The example report tabs make the product preview explorable without uploading a file.
var previewTabs = Array.prototype.slice.call(document.querySelectorAll(".preview-tab"));
var previewPanels = previewTabs.map(function (tab) {
    return document.getElementById(tab.getAttribute("aria-controls"));
});

function activatePreviewTab(index, moveFocus) {
    if (!previewTabs.length) return;
    var activeIndex = (index + previewTabs.length) % previewTabs.length;
    previewTabs.forEach(function (tab, tabIndex) {
        var selected = tabIndex === activeIndex;
        tab.setAttribute("aria-selected", selected ? "true" : "false");
        tab.tabIndex = selected ? 0 : -1;
        previewPanels[tabIndex].hidden = !selected;
    });
    if (moveFocus) previewTabs[activeIndex].focus();
}

previewTabs.forEach(function (tab, index) {
    tab.addEventListener("click", function () { activatePreviewTab(index, false); });
    tab.addEventListener("keydown", function (e) {
        var nextIndex = index;
        if (e.key === "ArrowRight") nextIndex += 1;
        else if (e.key === "ArrowLeft") nextIndex -= 1;
        else if (e.key === "Home") nextIndex = 0;
        else if (e.key === "End") nextIndex = previewTabs.length - 1;
        else return;

        e.preventDefault();
        activatePreviewTab(nextIndex, true);
    });
});

// Workflow shortcuts connect each step to the matching control.
document.querySelectorAll(".step-action").forEach(function (button) {
    button.addEventListener("click", function () {
        var action = button.dataset.stepAction;
        if (action === "upload") {
            fileInput.click();
        } else if (action === "model") {
            modelSelectorBtn.scrollIntoView({
                behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
                block: "center"
            });
            if (!modelSelector.classList.contains("open")) modelSelectorBtn.click();
            var selectedOption = modelDropdown.querySelector('[aria-checked="true"]');
            if (selectedOption) selectedOption.focus();
        } else if (action === "analyze") {
            analyzeResume();
        }
    });
});

// ========== File Handling ==========
fileInput.addEventListener("change", function () {
    var file = this.files[0];
    if (file) {
        if (validateFile(file)) {
            closeError();
            showFileInfo(file);
        } else {
            this.value = "";
            resetFileSelection();
        }
    }
});

function validateFile(file) {
    var extension = file.name.split(".").pop().toLowerCase();
    if (["pdf", "docx", "txt"].indexOf(extension) === -1) {
        showError("Choose a PDF, DOCX, or TXT file.");
        return false;
    }
    if (file.size > 5 * 1024 * 1024) {
        showError("This file is larger than 5 MB. Choose a smaller resume.");
        return false;
    }
    return true;
}

function showFileInfo(file) {
    fileNameEl.textContent = file.name;
    var sizeKB = (file.size / 1024).toFixed(1);
    fileSizeEl.textContent = sizeKB > 1024 ? (sizeKB / 1024).toFixed(1) + " MB" : sizeKB + " KB";
    uploadContent.style.display = "none";
    fileInfo.classList.add("show");
    uploadZone.classList.add("has-file");
    analyzeBtn.disabled = false;
}

function resetFileSelection() {
    fileInput.value = "";
    uploadContent.style.display = "block";
    fileInfo.classList.remove("show");
    uploadZone.classList.remove("has-file");
    analyzeBtn.disabled = true;
}

function clearFile() {
    resetFileSelection();
    closeError();
    fileInput.focus();
}

// ========== Drag & Drop ==========
uploadZone.addEventListener("dragover", function (e) {
    e.preventDefault();
    if (e.dataTransfer) e.dataTransfer.dropEffect = "copy";
    uploadZone.classList.add("drag-over");
});

uploadZone.addEventListener("dragleave", function () {
    uploadZone.classList.remove("drag-over");
});

uploadZone.addEventListener("drop", function (e) {
    e.preventDefault();
    uploadZone.classList.remove("drag-over");
    var file = e.dataTransfer.files[0];
    if (file && validateFile(file)) {
        var dt = new DataTransfer();
        dt.items.add(file);
        fileInput.files = dt.files;
        closeError();
        showFileInfo(file);
    }
});

// ========== Error Handling ==========
function showError(msg) {
    errorMsg.textContent = msg;
    errorBanner.classList.add("show");
}

function closeError() {
    errorBanner.classList.remove("show");
}

// ========== Score Helpers ==========
function getScoreInfo(score) {
    var isDark = document.documentElement.dataset.theme === "dark";
    if (isDark) {
        if (score >= 80) return { color: "#ef9cba", bg: "#3a1e2c", label: "Strong" };
        if (score >= 60) return { color: "#e7c77c", bg: "#3b321d", label: "Developing" };
        if (score >= 40) return { color: "#e7c77c", bg: "#3b321d", label: "Needs attention" };
        return { color: "#f19a94", bg: "#402422", label: "Needs substantial work" };
    }
    if (score >= 80) return { color: "#A82055", bg: "#F8EAF0", label: "Strong" };
    if (score >= 60) return { color: "#8B641D", bg: "#F7F1E4", label: "Developing" };
    if (score >= 40) return { color: "#8B641D", bg: "#F7F1E4", label: "Needs attention" };
    return { color: "#B33A3A", bg: "#F9EEEE", label: "Needs substantial work" };
}

// ========== Analyze Resume ==========
async function analyzeResume() {
    var file = fileInput.files[0];
    if (!file) {
        showError("Choose a resume file before starting the analysis.");
        fileInput.focus();
        return;
    }

    // Reset
    closeError();
    resultsSection.classList.remove("show");

    // Show loading
    progressBar.style.animation = "none";
    void progressBar.offsetWidth;
    progressBar.style.animation = "analysis-scan 1.2s ease-in-out infinite";
    loadingOverlay.classList.add("show");
    analyzeBtn.disabled = true;

    var formData = new FormData();
    formData.append("file", file);
    formData.append("model", selectedModel);

    var data = null;

    // ---- Network / API call ----
    try {
        var response = await fetch(API_URL, { method: "POST", body: formData });

        var rawText = await response.text();
        try {
            data = JSON.parse(rawText);
        } catch (parseErr) {
            console.error("[ResumeAI] Server did not return JSON. Raw response:", rawText);
            loadingOverlay.classList.remove("show");
            analyzeBtn.disabled = false;
            showError("Server returned a non-JSON response (HTTP " + response.status + "). See console for details.");
            return;
        }

        if (!response.ok) {
            console.error("[ResumeAI] API error response:", data);
            loadingOverlay.classList.remove("show");
            analyzeBtn.disabled = false;
            showError("API error " + response.status + ": " + (data && (data.detail || data.error) ? (data.detail || data.error) : "Request failed."));
            return;
        }
    } catch (networkErr) {
        console.error("[ResumeAI] Network/fetch failure:", networkErr);
        loadingOverlay.classList.remove("show");
        analyzeBtn.disabled = false;
        showError("Connection failed: " + networkErr.message + ". Is the server running?");
        return;
    }

    loadingOverlay.classList.remove("show");

    if (!data || !data.success || !data.analysis) {
        console.warn("[ResumeAI] API responded but payload is unusable:", data);
        showError((data && data.error) || "Analysis failed. Please try again.");
        analyzeBtn.disabled = false;
        return;
    }

    // ---- Rendering (separate from network error path) ----
    try {
        renderResults(data);
    } catch (renderErr) {
        console.error("[ResumeAI] Render failure. Payload was:", data);
        console.error("[ResumeAI] Render error:", renderErr);
        showError("Failed to render results: " + renderErr.message + ". Open DevTools Console for details.");
    }

    analyzeBtn.disabled = false;
}

// ========== Render Results ==========
function setText(id, value) {
    var el = document.getElementById(id);
    if (!el) {
        throw new Error("Missing DOM element with id '" + id + "'. Your index.html may be out of date — hard-refresh the page (Ctrl+F5).");
    }
    el.textContent = value == null ? "" : value;
}

function setHTML(id, value) {
    var el = document.getElementById(id);
    if (!el) {
        throw new Error("Missing DOM element with id '" + id + "'. Your index.html may be out of date — hard-refresh the page (Ctrl+F5).");
    }
    el.innerHTML = value;
    return el;
}

function renderResults(data) {
    var a = data.analysis;
    latestAnalysis = a;

    setText("metaFileName", data.filename);
    setText("metaDate", new Date().toLocaleDateString("en-IN", {
        day: "numeric", month: "short", year: "numeric"
    }));

    renderScoreOverview(a);
    renderBreakdown(a);
    renderPersonalAndSkills(a);
    renderSummary(a);
    renderExperience(a);
    renderEducation(a);
    renderFeedback(a);
    renderSuggestions(a);
    renderATS(a);
    latestResumeDraft = data.improved_resume || null;
    renderImprovedResume(latestResumeDraft);
    addResultCardToggles();

    setText("jsonOutput", JSON.stringify(data, null, 2));

    resultsSection.classList.add("show");
    setTimeout(function () {
        var rs = document.getElementById("resultsSection");
        var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        if (rs) rs.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
    }, 100);
}

function createDraftField(container, labelText, value, path, multiline) {
    var field = document.createElement("label");
    field.className = "resume-draft-field";
    var label = document.createElement("span");
    label.textContent = labelText;
    var input = document.createElement(multiline ? "textarea" : "input");
    input.className = "resume-draft-input";
    input.dataset.draftPath = path;
    input.value = Array.isArray(value) ? value.join("\n") : (value || "");
    if (multiline) input.rows = Math.max(3, Math.min(8, String(input.value).split("\n").length + 1));
    field.append(label, input);
    container.appendChild(field);
}

function createDraftGroup(container, title) {
    var group = document.createElement("fieldset");
    group.className = "resume-draft-group";
    var legend = document.createElement("legend");
    legend.textContent = title;
    group.appendChild(legend);
    container.appendChild(group);
    return group;
}

function renderImprovedResume(draft) {
    var card = document.getElementById("improvedResumeCard");
    var editor = document.getElementById("improvedResumeEditor");
    if (!card || !editor || !draft) {
        if (card) card.hidden = true;
        return;
    }
    card.hidden = false;
    editor.replaceChildren();

    var contact = createDraftGroup(editor, "Contact information");
    [
        ["Name", "name"], ["Email", "email"], ["Phone", "phone"],
        ["Location", "location"], ["LinkedIn", "linkedin"]
    ].forEach(function (field) {
        createDraftField(contact, field[0], draft.personal_info && draft.personal_info[field[1]], "personal_info." + field[1], false);
    });

    var summary = createDraftGroup(editor, "Professional summary");
    createDraftField(summary, "Summary", draft.summary, "summary", true);

    if ((draft.experience || []).length) {
        var experienceGroup = createDraftGroup(editor, "Experience");
        (draft.experience || []).forEach(function (item, index) {
        var roleGroup = document.createElement("div");
        roleGroup.className = "resume-draft-role";
        experienceGroup.appendChild(roleGroup);
        createDraftField(roleGroup, "Role", item.role, "experience." + index + ".role", false);
        createDraftField(roleGroup, "Company", item.company, "experience." + index + ".company", false);
        createDraftField(roleGroup, "Dates", item.duration, "experience." + index + ".duration", false);
        createDraftField(roleGroup, "Achievements (one per line)", item.highlights || [], "experience." + index + ".highlights", true);
        });
    }

    var certifications = createDraftGroup(editor, "Certifications");
    createDraftField(certifications, "One certification per line", draft.certifications || [], "certifications", true);
    var achievements = createDraftGroup(editor, "Achievements & recognition");
    createDraftField(achievements, "One achievement per line", draft.achievements || [], "achievements", true);
    var skills = createDraftGroup(editor, "Skills");
    createDraftField(skills, "One skill per line", draft.skills || [], "skills", true);

    if ((draft.education || []).length) {
        var education = createDraftGroup(editor, "Education");
        (draft.education || []).forEach(function (item, index) {
        var educationItem = document.createElement("div");
        educationItem.className = "resume-draft-role";
        education.appendChild(educationItem);
        createDraftField(educationItem, "Degree", item.degree, "education." + index + ".degree", false);
        createDraftField(educationItem, "Institution", item.institution, "education." + index + ".institution", false);
        createDraftField(educationItem, "Year", item.year, "education." + index + ".year", false);
        createDraftField(educationItem, "GPA", item.gpa, "education." + index + ".gpa", false);
        });
    }
}

function getReviewedResumeDraft() {
    var draft = JSON.parse(JSON.stringify(latestResumeDraft));
    document.querySelectorAll("[data-draft-path]").forEach(function (input) {
        var path = input.dataset.draftPath.split(".");
        var value = input.value;
        if (input.tagName === "TEXTAREA" && (path[0] === "skills" || path[0] === "certifications" || path[0] === "achievements" || path[0] === "experience" && path[2] === "highlights")) {
            value = value.split("\n").map(function (item) { return item.trim(); }).filter(Boolean);
        }
        var target = draft;
        for (var i = 0; i < path.length - 1; i++) target = target[path[i]];
        target[path[path.length - 1]] = value;
    });
    return draft;
}

var downloadResumeBtn = document.getElementById("downloadResumeBtn");
if (downloadResumeBtn) {
    downloadResumeBtn.addEventListener("click", async function () {
        if (!latestResumeDraft) return;
        var status = document.getElementById("resumeDownloadStatus");
        downloadResumeBtn.disabled = true;
        status.textContent = "Preparing your editable DOCX…";
        try {
            var reviewedDraft = getReviewedResumeDraft();
            var response = await fetch("/api/v1/resume-docx", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ resume: reviewedDraft })
            });
            if (!response.ok) {
                var error = await response.json().catch(function () { return {}; });
                throw new Error(error.detail || "The resume file could not be created.");
            }
            var blob = await response.blob();
            var url = URL.createObjectURL(blob);
            var link = document.createElement("a");
            link.href = url;
            link.download = ((reviewedDraft.personal_info && reviewedDraft.personal_info.name) || "improved")
                .trim().replace(/[^a-z0-9_-]+/gi, "-").replace(/^-|-$/g, "") + "-resume.docx";
            document.body.appendChild(link);
            link.click();
            link.remove();
            window.setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
            status.textContent = "Your reviewed resume has been downloaded.";
        } catch (error) {
            status.textContent = error.message + " Please try again.";
        } finally {
            downloadResumeBtn.disabled = false;
        }
    });
}

function addResultCardToggles() {
    resultsSection.querySelectorAll(".result-card").forEach(function (card) {
        var header = card.querySelector(":scope > .card-header-row");
        var heading = header && header.querySelector(".card-heading");
        if (!header || !heading || header.querySelector(".result-card-toggle")) return;

        var toggle = document.createElement("button");
        toggle.className = "result-card-toggle";
        toggle.type = "button";
        toggle.setAttribute("aria-expanded", "true");
        toggle.setAttribute("aria-label", "Collapse " + heading.textContent);
        toggle.innerHTML = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="m6 9 6 6 6-6" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';
        toggle.addEventListener("click", function () {
            var isExpanded = toggle.getAttribute("aria-expanded") === "true";
            toggle.setAttribute("aria-expanded", isExpanded ? "false" : "true");
            toggle.setAttribute("aria-label", (isExpanded ? "Expand " : "Collapse ") + heading.textContent);
            card.classList.toggle("is-collapsed", isExpanded);
        });
        header.appendChild(toggle);
    });
}

// ========== Score Overview ==========
function renderScoreOverview(a) {
    var sc = getScoreInfo(a.overall_score);
    var r = 68;
    var circumference = 2 * Math.PI * r;
    var offset = circumference - (a.overall_score / 100) * circumference;

    document.getElementById("scoreOverview").innerHTML =
        '<div class="score-ring-card">' +
            '<div class="score-ring-wrapper">' +
                '<svg viewBox="0 0 160 160">' +
                    '<circle class="score-ring-bg" cx="80" cy="80" r="' + r + '"/>' +
                    '<circle class="score-ring-fill" cx="80" cy="80" r="' + r + '"' +
                        ' stroke="' + sc.color + '"' +
                        ' stroke-dasharray="' + circumference + '"' +
                        ' stroke-dashoffset="' + offset + '"/>' +
                '</svg>' +
                '<div class="score-number">' +
                    '<span class="score-big" style="color:' + sc.color + '">' + a.overall_score + '</span>' +
                    '<span class="score-max">/ 100</span>' +
                '</div>' +
            '</div>' +
            '<div class="score-verdict-text" style="background:' + sc.bg + ';color:' + sc.color + '">' +
                sc.label +
            '</div>' +
        '</div>' +
        '<div class="score-metrics-card">' +
            '<div class="metrics-title">Score criteria by weight</div>' +
            buildMetricRows() +
        '</div>';
}

function buildMetricRows() {
    var html = "";
    var maxWeight = Math.max.apply(null, SCORE_CRITERIA.map(function (criterion) { return criterion.max; }));
    for (var i = 0; i < SCORE_CRITERIA.length; i++) {
        var c = SCORE_CRITERIA[i];
        var pct = (c.max / maxWeight) * 100;

        html +=
            '<div class="metric-row">' +
                '<span class="metric-label">' + c.label + '</span>' +
                '<div class="metric-bar-bg">' +
                    '<div class="metric-bar-fill" role="img" aria-label="Maximum weight: ' + c.max + ' points" style="width:' + pct + '%;background:' + c.color + '"></div>' +
                '</div>' +
                '<span class="metric-value">' + c.max + ' pts</span>' +
            '</div>';
    }
    return html;
}

// ========== Breakdown Card ==========
function renderBreakdown(a) {
    // Not needed separately since it's integrated in score overview
    document.getElementById("breakdownCard").innerHTML = "";
}

// ========== Personal Info + Skills ==========
function renderPersonalAndSkills(a) {
    var pi = a.personal_info;
    var fields = [
        { label: "Name", value: pi.name },
        { label: "Email", value: pi.email },
        { label: "Phone", value: pi.phone },
        { label: "Location", value: pi.location },
        { label: "LinkedIn", value: pi.linkedin },
    ];

    var personalHtml = "";
    for (var i = 0; i < fields.length; i++) {
        if (fields[i].value) {
            personalHtml +=
                '<div class="p-info-item">' +
                    '<div class="p-info-label">' + fields[i].label + '</div>' +
                    '<div class="p-info-value">' + fields[i].value + '</div>' +
                '</div>';
        }
    }

    var skillsHtml = "";
    for (var i = 0; i < a.skills.length; i++) {
        var sc = SKILL_COLORS[i % SKILL_COLORS.length];
        skillsHtml += '<span class="skill-tag" style="background:' + sc.bg + ';color:' + sc.color + ';border-color:' + sc.border + '">' + a.skills[i] + '</span>';
    }

    document.getElementById("personalSkillsGrid").innerHTML =
        '<div class="result-card" style="margin-bottom:0">' +
            '<div class="card-header-row">' +
                '<div class="card-icon-box" aria-hidden="true">01</div>' +
                '<span class="card-heading">Personal Information</span>' +
            '</div>' +
            '<div class="personal-info-grid">' + personalHtml + '</div>' +
        '</div>' +
        '<div class="result-card" style="margin-bottom:0">' +
            '<div class="card-header-row">' +
                '<div class="card-icon-box" aria-hidden="true">02</div>' +
                '<span class="card-heading">Skills</span>' +
                '<span class="card-count">' + a.skills.length + ' found</span>' +
            '</div>' +
            '<div class="skills-wrap">' + skillsHtml + '</div>' +
        '</div>';
}

// ========== Summary ==========
function renderSummary(a) {
    document.getElementById("summaryCard").innerHTML =
        '<div class="card-header-row">' +
            '<div class="card-icon-box" aria-hidden="true">03</div>' +
            '<span class="card-heading">Professional Summary</span>' +
        '</div>' +
        '<div class="summary-block">' + a.summary + '</div>';
}

// ========== Experience ==========
function renderExperience(a) {
    var timelineHtml = "";
    for (var i = 0; i < a.experience.length; i++) {
        var e = a.experience[i];
        var highlights = "";
        for (var j = 0; j < e.highlights.length; j++) {
            highlights += "<li>" + e.highlights[j] + "</li>";
        }
        timelineHtml +=
            '<div class="timeline-item">' +
                '<div class="timeline-dot"></div>' +
                '<div class="timeline-role">' + e.role + '</div>' +
                '<div class="timeline-company">' + e.company + '</div>' +
                '<div class="timeline-duration">' + e.duration + '</div>' +
                '<ul class="timeline-highlights">' + highlights + '</ul>' +
            '</div>';
    }

    document.getElementById("experienceCard").innerHTML =
        '<div class="card-header-row">' +
            '<div class="card-icon-box" aria-hidden="true">04</div>' +
            '<span class="card-heading">Experience</span>' +
            '<span class="card-count">' + a.experience.length + ' roles</span>' +
        '</div>' +
        '<div class="timeline">' +
            (timelineHtml || '<p style="color:#9CA3AF;font-size:0.88rem">No experience data extracted</p>') +
        '</div>';
}

// ========== Education ==========
function renderEducation(a) {
    var eduHtml = "";
    for (var i = 0; i < a.education.length; i++) {
        var e = a.education[i];
        var gpa = e.gpa ? " &bull; GPA: " + e.gpa : "";
        eduHtml +=
            '<div class="edu-item">' +
                '<div class="edu-icon" aria-hidden="true">05</div>' +
                '<div>' +
                    '<div class="edu-degree">' + e.degree + '</div>' +
                    '<div class="edu-institution">' + e.institution + '</div>' +
                    '<div class="edu-year">' + (e.year || "N/A") + gpa + '</div>' +
                '</div>' +
            '</div>';
    }

    document.getElementById("educationCard").innerHTML =
        '<div class="card-header-row">' +
            '<div class="card-icon-box" style="background:#FEF3C7">🎓</div>' +
            '<span class="card-heading">Education</span>' +
            '<span class="card-count">' + a.education.length + '</span>' +
        '</div>' +
        (eduHtml || '<p style="color:#9CA3AF;font-size:0.88rem">No education data extracted</p>');
}

// ========== Strengths + Weaknesses ==========
function renderFeedback(a) {
    var strengthHtml = "";
    for (var i = 0; i < a.strengths.length; i++) {
        strengthHtml +=
            '<div class="feedback-item" style="background:#F8EAF0">' +
                '<div class="feedback-icon" style="background:#E8C4D2;color:#7C183E">✓</div>' +
                '<span>' + a.strengths[i] + '</span>' +
            '</div>';
    }

    var weaknessHtml = "";
    for (var i = 0; i < a.weaknesses.length; i++) {
        weaknessHtml +=
            '<div class="feedback-item" style="background:#FEF2F2">' +
                '<div class="feedback-icon" style="background:#FEE2E2;color:#991B1B">!</div>' +
                '<span>' + a.weaknesses[i] + '</span>' +
            '</div>';
    }

    document.getElementById("feedbackGrid").innerHTML =
        '<div class="result-card" style="margin-bottom:0">' +
            '<div class="card-header-row">' +
                '<div class="card-icon-box" aria-hidden="true">06</div>' +
                '<span class="card-heading">Strengths</span>' +
                '<span class="card-count">' + a.strengths.length + '</span>' +
            '</div>' +
            '<div class="feedback-list">' + strengthHtml + '</div>' +
        '</div>' +
        '<div class="result-card" style="margin-bottom:0">' +
            '<div class="card-header-row">' +
                '<div class="card-icon-box" aria-hidden="true">07</div>' +
                '<span class="card-heading">Areas to Improve</span>' +
                '<span class="card-count">' + a.weaknesses.length + '</span>' +
            '</div>' +
            '<div class="feedback-list">' + weaknessHtml + '</div>' +
        '</div>';
}

// ========== Suggestions ==========
function renderSuggestions(a) {
    var sugHtml = "";
    for (var i = 0; i < a.improvement_suggestions.length; i++) {
        sugHtml +=
            '<div class="feedback-item" style="background:#EEF2FF">' +
                '<div class="feedback-icon" style="background:#E0E7FF;color:#4338CA">' + (i + 1) + '</div>' +
                '<span>' + a.improvement_suggestions[i] + '</span>' +
            '</div>';
    }

    document.getElementById("suggestionsCard").innerHTML =
        '<div class="card-header-row">' +
            '<div class="card-icon-box" aria-hidden="true">08</div>' +
            '<span class="card-heading">Improvement Suggestions</span>' +
            '<span class="card-count">' + a.improvement_suggestions.length + ' tips</span>' +
        '</div>' +
        '<div class="feedback-list">' + sugHtml + '</div>';
}

// ========== ATS ==========
function renderATS(a) {
    var tipsHtml = "";
    for (var i = 0; i < a.ats_tips.length; i++) {
        tipsHtml +=
            '<div class="feedback-item" style="background:#F0F9FF">' +
                '<div class="feedback-icon" style="background:#E0F2FE;color:#075985">→</div>' +
                '<span>' + a.ats_tips[i] + '</span>' +
            '</div>';
    }

    var badgeClass = a.ats_friendly ? "ats-pass" : "ats-fail";
    var badgeText = a.ats_friendly ? "ATS compatible" : "ATS needs attention";

    document.getElementById("atsCard").innerHTML =
        '<div class="card-header-row">' +
            '<div class="card-icon-box" aria-hidden="true">09</div>' +
            '<span class="card-heading">ATS Compatibility</span>' +
        '</div>' +
        '<div class="ats-badge ' + badgeClass + '">' + badgeText + '</div>' +
        '<div class="feedback-list">' + tipsHtml + '</div>';
}
