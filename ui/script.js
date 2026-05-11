// ==========================================
//  Resume Analyzer — Frontend Logic
// ==========================================

// API Endpoint — Change this if your server runs on a different port
const API_URL = "http://localhost:8000/api/v1/analyze";

// ========== DOM Elements ==========
const fileInput = document.getElementById("fileInput");
const analyzeBtn = document.getElementById("analyzeBtn");
const uploadCard = document.getElementById("uploadCard");
const selectedFile = document.getElementById("selectedFile");
const fileNameSpan = document.getElementById("fileName");
const loadingContainer = document.getElementById("loadingContainer");
const errorCard = document.getElementById("errorCard");
const errorMsg = document.getElementById("errorMsg");
const resultsContainer = document.getElementById("resultsContainer");

// ========== Skill Tag Color Palette ==========
const TAG_COLORS = [
    { bg: "#E8D5F5", color: "#6B4F8A" },
    { bg: "#C5E8FF", color: "#3A6B8C" },
    { bg: "#FFD6E0", color: "#8C3A5A" },
    { bg: "#D4F5D4", color: "#3A7D44" },
    { bg: "#FFF5CC", color: "#8C7A2A" },
    { bg: "#FFE5CC", color: "#8C5A2A" },
    { bg: "#C5F0E0", color: "#2A7D5A" },
];

// ========== File Selection ==========
fileInput.addEventListener("change", function () {
    const file = this.files[0];
    if (file) {
        fileNameSpan.textContent = "📄 " + file.name;
        selectedFile.classList.add("show");
        analyzeBtn.disabled = false;
    }
});

function clearFile() {
    fileInput.value = "";
    selectedFile.classList.remove("show");
    analyzeBtn.disabled = true;
}

// ========== Drag & Drop ==========
uploadCard.addEventListener("dragover", function (e) {
    e.preventDefault();
    uploadCard.classList.add("drag-over");
});

uploadCard.addEventListener("dragleave", function () {
    uploadCard.classList.remove("drag-over");
});

uploadCard.addEventListener("drop", function (e) {
    e.preventDefault();
    uploadCard.classList.remove("drag-over");
    const file = e.dataTransfer.files[0];
    if (file) {
        const dt = new DataTransfer();
        dt.items.add(file);
        fileInput.files = dt.files;
        fileInput.dispatchEvent(new Event("change"));
    }
});

// ========== Score Color Helper ==========
function getScoreColor(score) {
    if (score >= 80) return { color: "#3A7D44", bg: "#D4F5D4", label: "Excellent! 🌟" };
    if (score >= 60) return { color: "#B8860B", bg: "#FFF5CC", label: "Good — Room to Grow 💪" };
    if (score >= 40) return { color: "#D2691E", bg: "#FFE5CC", label: "Needs Improvement 📝" };
    return { color: "#C44A4A", bg: "#FFD6E0", label: "Major Revamp Needed 🔧" };
}

// ========== Show Error ==========
function showError(msg) {
    errorMsg.textContent = msg;
    errorCard.classList.add("show");
}

// ========== Hide All Result Sections ==========
function resetUI() {
    loadingContainer.classList.remove("show");
    resultsContainer.classList.remove("show");
    errorCard.classList.remove("show");
}

// ========== Main: Analyze Resume ==========
async function analyzeResume() {
    const file = fileInput.files[0];
    if (!file) {
        alert("Please select a file first!");
        return;
    }

    // Show loading, hide previous results
    resetUI();
    loadingContainer.classList.add("show");
    analyzeBtn.disabled = true;

    const formData = new FormData();
    formData.append("file", file);

    try {
        const response = await fetch(API_URL, {
            method: "POST",
            body: formData,
        });

        const data = await response.json();
        loadingContainer.classList.remove("show");

        if (data.success && data.analysis) {
            renderResults(data);
        } else {
            showError(data.error || "Unknown error occurred.");
        }
    } catch (err) {
        loadingContainer.classList.remove("show");
        showError("Connection failed: " + err.message + ". Make sure the server is running.");
    }

    analyzeBtn.disabled = false;
}

// ========== Render All Results ==========
function renderResults(data) {
    const a = data.analysis;

    renderScore(a);
    renderSummary(a);
    renderInfoGrid(a);
    renderExperience(a);
    renderEducation(a);
    renderFeedback(a);
    renderSuggestions(a);
    renderATS(a);
    renderJSON(data);

    // Show results & scroll
    resultsContainer.classList.add("show");
    document.getElementById("scoreSection").scrollIntoView({
        behavior: "smooth",
        block: "start",
    });
}

// ========== Render: Score Ring ==========
function renderScore(a) {
    const sc = getScoreColor(a.overall_score);
    const circumference = 2 * Math.PI * 60;
    const offset = circumference - (a.overall_score / 100) * circumference;

    document.getElementById("scoreSection").innerHTML =
        '<div class="score-label">Overall Resume Score</div>' +
        '<div class="score-ring-wrapper">' +
            '<svg width="150" height="150">' +
                '<circle class="score-ring-bg" cx="75" cy="75" r="60"/>' +
                '<circle class="score-ring-fill" cx="75" cy="75" r="60"' +
                    ' stroke="' + sc.color + '"' +
                    ' stroke-dasharray="' + circumference + '"' +
                    ' stroke-dashoffset="' + offset + '"/>' +
            '</svg>' +
            '<div class="score-value" style="color:' + sc.color + '">' + a.overall_score + '</div>' +
        '</div>' +
        '<div class="score-verdict" style="background:' + sc.bg + ';color:' + sc.color + '">' + sc.label + '</div>';
}

// ========== Render: Summary ==========
function renderSummary(a) {
    document.getElementById("summaryCard").innerHTML =
        '<div class="card-header">' +
            '<div class="card-icon" style="background:var(--pastel-purple)">📝</div>' +
            '<div class="card-title">Professional Summary</div>' +
        '</div>' +
        '<div class="summary-text">' + a.summary + '</div>';
}

// ========== Render: Personal Info + Skills ==========
function renderInfoGrid(a) {
    var pi = a.personal_info;
    var fields = [
        { label: "Name", value: pi.name },
        { label: "Email", value: pi.email },
        { label: "Phone", value: pi.phone },
        { label: "Location", value: pi.location },
        { label: "LinkedIn", value: pi.linkedin },
    ];

    var personalItems = "";
    for (var i = 0; i < fields.length; i++) {
        if (fields[i].value) {
            personalItems +=
                '<div class="personal-item">' +
                    '<div class="label">' + fields[i].label + '</div>' +
                    '<div class="value">' + fields[i].value + '</div>' +
                '</div>';
        }
    }

    var skillTags = "";
    for (var i = 0; i < a.skills.length; i++) {
        var tc = TAG_COLORS[i % TAG_COLORS.length];
        skillTags += '<span class="tag" style="background:' + tc.bg + ';color:' + tc.color + '">' + a.skills[i] + '</span>';
    }

    document.getElementById("infoGrid").innerHTML =
        '<div class="info-card">' +
            '<div class="card-header">' +
                '<div class="card-icon" style="background:var(--pastel-blue)">👤</div>' +
                '<div class="card-title">Personal Information</div>' +
            '</div>' +
            '<div class="personal-grid">' + personalItems + '</div>' +
        '</div>' +
        '<div class="info-card">' +
            '<div class="card-header">' +
                '<div class="card-icon" style="background:var(--pastel-mint)">🛠️</div>' +
                '<div class="card-title">Skills (' + a.skills.length + ')</div>' +
            '</div>' +
            '<div class="tags-container">' + skillTags + '</div>' +
        '</div>';
}

// ========== Render: Experience ==========
function renderExperience(a) {
    var expItems = "";
    for (var i = 0; i < a.experience.length; i++) {
        var e = a.experience[i];
        var highlights = "";
        for (var j = 0; j < e.highlights.length; j++) {
            highlights += '<div class="exp-highlight">' + e.highlights[j] + '</div>';
        }
        expItems +=
            '<div class="exp-item">' +
                '<div class="exp-role">' + e.role + '</div>' +
                '<div class="exp-company">' + e.company + '</div>' +
                '<div class="exp-duration">📅 ' + e.duration + '</div>' +
                highlights +
            '</div>';
    }

    document.getElementById("experienceCard").innerHTML =
        '<div class="card-header">' +
            '<div class="card-icon" style="background:var(--pastel-orange)">💼</div>' +
            '<div class="card-title">Experience (' + a.experience.length + ')</div>' +
        '</div>' +
        (expItems || '<p style="color:var(--text-secondary)">No experience data found</p>');
}

// ========== Render: Education ==========
function renderEducation(a) {
    var eduItems = "";
    for (var i = 0; i < a.education.length; i++) {
        var e = a.education[i];
        var gpaText = e.gpa ? " &nbsp;|&nbsp; GPA: " + e.gpa : "";
        eduItems +=
            '<div class="exp-item">' +
                '<div class="exp-role">' + e.degree + '</div>' +
                '<div class="exp-company">' + e.institution + '</div>' +
                '<div class="exp-duration">📅 ' + (e.year || "N/A") + gpaText + '</div>' +
            '</div>';
    }

    document.getElementById("educationCard").innerHTML =
        '<div class="card-header">' +
            '<div class="card-icon" style="background:var(--pastel-yellow)">🎓</div>' +
            '<div class="card-title">Education (' + a.education.length + ')</div>' +
        '</div>' +
        (eduItems || '<p style="color:var(--text-secondary)">No education data found</p>');
}

// ========== Render: Strengths + Weaknesses ==========
function renderFeedback(a) {
    var strengthItems = "";
    for (var i = 0; i < a.strengths.length; i++) {
        strengthItems +=
            '<div class="list-item" style="background:#EAFBEA">' +
                '<span class="item-icon">💚</span> ' + a.strengths[i] +
            '</div>';
    }

    var weaknessItems = "";
    for (var i = 0; i < a.weaknesses.length; i++) {
        weaknessItems +=
            '<div class="list-item" style="background:#FFF0F0">' +
                '<span class="item-icon">💛</span> ' + a.weaknesses[i] +
            '</div>';
    }

    document.getElementById("feedbackGrid").innerHTML =
        '<div class="info-card">' +
            '<div class="card-header">' +
                '<div class="card-icon" style="background:var(--pastel-green)">💪</div>' +
                '<div class="card-title">Strengths</div>' +
            '</div>' +
            strengthItems +
        '</div>' +
        '<div class="info-card">' +
            '<div class="card-header">' +
                '<div class="card-icon" style="background:var(--pastel-pink)">🔍</div>' +
                '<div class="card-title">Weaknesses</div>' +
            '</div>' +
            weaknessItems +
        '</div>';
}

// ========== Render: Suggestions ==========
function renderSuggestions(a) {
    var suggItems = "";
    for (var i = 0; i < a.improvement_suggestions.length; i++) {
        suggItems +=
            '<div class="list-item" style="background:#F8F0FF">' +
                '<span class="item-icon">💡</span> ' + a.improvement_suggestions[i] +
            '</div>';
    }

    document.getElementById("suggestionsCard").innerHTML =
        '<div class="card-header">' +
            '<div class="card-icon" style="background:var(--pastel-purple)">🚀</div>' +
            '<div class="card-title">Improvement Suggestions</div>' +
        '</div>' +
        suggItems;
}

// ========== Render: ATS ==========
function renderATS(a) {
    var atsTips = "";
    for (var i = 0; i < a.ats_tips.length; i++) {
        atsTips +=
            '<div class="list-item" style="background:#F0F8FF">' +
                '<span class="item-icon">📌</span> ' + a.ats_tips[i] +
            '</div>';
    }

    var badgeClass = a.ats_friendly ? "pass" : "fail";
    var badgeText = a.ats_friendly ? "✅ ATS Friendly" : "❌ Not ATS Friendly";

    document.getElementById("atsSection").innerHTML =
        '<div class="card-header">' +
            '<div class="card-icon" style="background:var(--pastel-blue)">🤖</div>' +
            '<div class="card-title">ATS Compatibility</div>' +
        '</div>' +
        '<div class="ats-badge ' + badgeClass + '">' + badgeText + '</div>' +
        atsTips;
}

// ========== Render: Full JSON ==========
function renderJSON(data) {
    document.getElementById("jsonOutput").textContent = JSON.stringify(data, null, 2);
}