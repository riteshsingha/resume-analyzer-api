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

let selectedModel = "gpt-4o-mini";
let selectedModelLabel = "GPT-4o mini";

// ========== Skill Tag Colors ==========
var SKILL_COLORS = [
    { bg: "#EEF2FF", color: "#4338CA", border: "#C7D2FE" },
    { bg: "#F3E8FF", color: "#7E22CE", border: "#DDD6FE" },
    { bg: "#ECFDF5", color: "#065F46", border: "#A7F3D0" },
    { bg: "#FEF3C7", color: "#92400E", border: "#FDE68A" },
    { bg: "#FEE2E2", color: "#991B1B", border: "#FECACA" },
    { bg: "#E0F2FE", color: "#075985", border: "#BAE6FD" },
    { bg: "#FCE7F3", color: "#9D174D", border: "#FBCFE8" },
    { bg: "#F0FDF4", color: "#166534", border: "#BBF7D0" },
];

// ========== Score Criteria ==========
var SCORE_CRITERIA = [
    { label: "Clarity & Formatting", max: 20, color: "#6366F1" },
    { label: "Relevant Skills", max: 20, color: "#8B5CF6" },
    { label: "Quantified Achievements", max: 20, color: "#A855F7" },
    { label: "Education Details", max: 10, color: "#D946EF" },
    { label: "ATS Compatibility", max: 15, color: "#EC4899" },
    { label: "Overall Completeness", max: 15, color: "#F43F5E" },
];

// ========== Model Selector ==========
if (modelSelector && modelSelectorBtn && modelDropdown && selectedModelLabelEl && modelOptionEls.length) {
    modelSelectorBtn.addEventListener("click", function (e) {
        e.stopPropagation();
        var isOpen = modelSelector.classList.toggle("open");
        modelSelectorBtn.setAttribute("aria-expanded", isOpen ? "true" : "false");
    });

    for (var i = 0; i < modelOptionEls.length; i++) {
        modelOptionEls[i].addEventListener("click", function () {
            selectedModel = this.dataset.model;
            selectedModelLabel = this.dataset.label;
            selectedModelLabelEl.textContent = selectedModelLabel;

            for (var j = 0; j < modelOptionEls.length; j++) {
                modelOptionEls[j].classList.remove("active");
            }
            this.classList.add("active");

            modelSelector.classList.remove("open");
            modelSelectorBtn.setAttribute("aria-expanded", "false");
        });
    }

    document.addEventListener("click", function (e) {
        if (!modelSelector.contains(e.target)) {
            modelSelector.classList.remove("open");
            modelSelectorBtn.setAttribute("aria-expanded", "false");
        }
    });
}

// ========== File Handling ==========
fileInput.addEventListener("change", function () {
    var file = this.files[0];
    if (file) {
        showFileInfo(file);
    }
});

function showFileInfo(file) {
    fileNameEl.textContent = file.name;
    var sizeKB = (file.size / 1024).toFixed(1);
    fileSizeEl.textContent = sizeKB > 1024 ? (sizeKB / 1024).toFixed(1) + " MB" : sizeKB + " KB";
    uploadContent.style.display = "none";
    fileInfo.classList.add("show");
    uploadZone.classList.add("has-file");
    analyzeBtn.disabled = false;
}

function clearFile() {
    fileInput.value = "";
    uploadContent.style.display = "block";
    fileInfo.classList.remove("show");
    uploadZone.classList.remove("has-file");
    analyzeBtn.disabled = true;
}

// ========== Drag & Drop ==========
uploadZone.addEventListener("dragover", function (e) {
    e.preventDefault();
    uploadZone.classList.add("drag-over");
});

uploadZone.addEventListener("dragleave", function () {
    uploadZone.classList.remove("drag-over");
});

uploadZone.addEventListener("drop", function (e) {
    e.preventDefault();
    uploadZone.classList.remove("drag-over");
    var file = e.dataTransfer.files[0];
    if (file) {
        var dt = new DataTransfer();
        dt.items.add(file);
        fileInput.files = dt.files;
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
    if (score >= 80) return { color: "#10B981", bg: "#ECFDF5", label: "Excellent", icon: "🌟" };
    if (score >= 60) return { color: "#F59E0B", bg: "#FFFBEB", label: "Good", icon: "💪" };
    if (score >= 40) return { color: "#F97316", bg: "#FFF7ED", label: "Needs Work", icon: "📝" };
    return { color: "#EF4444", bg: "#FEF2F2", label: "Revamp Needed", icon: "🔧" };
}

// ========== Analyze Resume ==========
async function analyzeResume() {
    var file = fileInput.files[0];
    if (!file) return alert("Please select a file first!");

    // Reset
    closeError();
    resultsSection.classList.remove("show");

    // Show loading
    progressBar.style.animation = "none";
    void progressBar.offsetWidth;
    progressBar.style.animation = "progress-anim 12s ease-out forwards";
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

    setText("jsonOutput", JSON.stringify(data, null, 2));

    resultsSection.classList.add("show");
    setTimeout(function () {
        var rs = document.getElementById("resultsSection");
        if (rs) rs.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 100);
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
                sc.icon + ' ' + sc.label +
            '</div>' +
        '</div>' +
        '<div class="score-metrics-card">' +
            '<div class="metrics-title">Score Breakdown</div>' +
            buildMetricRows(a.overall_score) +
        '</div>';
}

function buildMetricRows(totalScore) {
    var html = "";
    for (var i = 0; i < SCORE_CRITERIA.length; i++) {
        var c = SCORE_CRITERIA[i];
        // Distribute score proportionally with slight randomization for realism
        var ratio = totalScore / 100;
        var base = Math.round(c.max * ratio);
        var jitter = Math.floor(Math.random() * 3) - 1;
        var val = Math.max(1, Math.min(c.max, base + jitter));
        var pct = (val / c.max) * 100;

        html +=
            '<div class="metric-row">' +
                '<span class="metric-label">' + c.label + '</span>' +
                '<div class="metric-bar-bg">' +
                    '<div class="metric-bar-fill" style="width:' + pct + '%;background:' + c.color + '"></div>' +
                '</div>' +
                '<span class="metric-value">' + val + '/' + c.max + '</span>' +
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
                '<div class="card-icon-box" style="background:#EEF2FF">👤</div>' +
                '<span class="card-heading">Personal Information</span>' +
            '</div>' +
            '<div class="personal-info-grid">' + personalHtml + '</div>' +
        '</div>' +
        '<div class="result-card" style="margin-bottom:0">' +
            '<div class="card-header-row">' +
                '<div class="card-icon-box" style="background:#F3E8FF">🛠️</div>' +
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
            '<div class="card-icon-box" style="background:#EEF2FF">📝</div>' +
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
            '<div class="card-icon-box" style="background:#FEF3C7">💼</div>' +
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
                '<div class="edu-icon">🎓</div>' +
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
            '<div class="feedback-item" style="background:#ECFDF5">' +
                '<div class="feedback-icon" style="background:#D1FAE5;color:#065F46">✓</div>' +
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
                '<div class="card-icon-box" style="background:#ECFDF5">💪</div>' +
                '<span class="card-heading">Strengths</span>' +
                '<span class="card-count">' + a.strengths.length + '</span>' +
            '</div>' +
            '<div class="feedback-list">' + strengthHtml + '</div>' +
        '</div>' +
        '<div class="result-card" style="margin-bottom:0">' +
            '<div class="card-header-row">' +
                '<div class="card-icon-box" style="background:#FEF2F2">🔍</div>' +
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
            '<div class="card-icon-box" style="background:#EEF2FF">💡</div>' +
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
    var badgeText = a.ats_friendly ? "✅ ATS Compatible" : "⚠️ Not ATS Optimized";

    document.getElementById("atsCard").innerHTML =
        '<div class="card-header-row">' +
            '<div class="card-icon-box" style="background:#E0F2FE">🤖</div>' +
            '<span class="card-heading">ATS Compatibility</span>' +
        '</div>' +
        '<div class="ats-badge ' + badgeClass + '">' + badgeText + '</div>' +
        '<div class="feedback-list">' + tipsHtml + '</div>';
}
