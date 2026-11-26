"""Create an editable, ATS-friendly DOCX resume using a single-column layout."""

from io import BytesIO

from docx import Document
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.shared import Inches, Pt, RGBColor

from app.models.schemas import ResumeDraft


def _clean(value: str | None) -> str:
    return (value or "").strip()


def _add_section_heading(document: Document, title: str) -> None:
    paragraph = document.add_paragraph()
    paragraph.paragraph_format.space_before = Pt(12)
    paragraph.paragraph_format.space_after = Pt(4)
    run = paragraph.add_run(title.upper())
    run.bold = True
    run.font.name = "Arial"
    run.font.size = Pt(11)
    run.font.color.rgb = RGBColor(168, 32, 85)


def build_resume_docx(resume: ResumeDraft) -> bytes:
    """Return a clean Word document with standard headings and no layout tables."""
    document = Document()
    section = document.sections[0]
    section.top_margin = Inches(0.62)
    section.bottom_margin = Inches(0.62)
    section.left_margin = Inches(0.72)
    section.right_margin = Inches(0.72)

    normal = document.styles["Normal"]
    normal.font.name = "Arial"
    normal.font.size = Pt(9.5)
    normal.font.color.rgb = RGBColor(38, 35, 36)
    normal.paragraph_format.space_after = Pt(3)

    info = resume.personal_info
    name = _clean(info.name)
    if name:
        paragraph = document.add_paragraph()
        paragraph.alignment = WD_ALIGN_PARAGRAPH.CENTER
        paragraph.paragraph_format.space_after = Pt(2)
        run = paragraph.add_run(name)
        run.bold = True
        run.font.name = "Arial"
        run.font.size = Pt(19)
        run.font.color.rgb = RGBColor(168, 32, 85)

    contact = [_clean(value) for value in (info.location, info.email, info.phone, info.linkedin) if _clean(value)]
    if contact:
        paragraph = document.add_paragraph(" | ".join(contact))
        paragraph.alignment = WD_ALIGN_PARAGRAPH.CENTER
        paragraph.paragraph_format.space_after = Pt(6)

    if _clean(resume.summary):
        _add_section_heading(document, "Professional Summary")
        document.add_paragraph(_clean(resume.summary))

    if resume.experience:
        _add_section_heading(document, "Experience")
        for item in resume.experience:
            title = " — ".join(value for value in (_clean(item.role), _clean(item.company)) if value)
            paragraph = document.add_paragraph()
            paragraph.paragraph_format.space_before = Pt(4)
            if title:
                run = paragraph.add_run(title)
                run.bold = True
            if _clean(item.duration):
                duration = paragraph.add_run("  |  " + _clean(item.duration))
                duration.italic = True
            for highlight in item.highlights:
                if _clean(highlight):
                    bullet = document.add_paragraph(style="List Bullet")
                    bullet.paragraph_format.left_indent = Inches(0.2)
                    bullet.paragraph_format.first_line_indent = Inches(-0.12)
                    bullet.paragraph_format.space_after = Pt(1)
                    bullet.add_run(_clean(highlight))

    if resume.certifications:
        _add_section_heading(document, "Certifications")
        for certification in resume.certifications:
            if _clean(certification):
                document.add_paragraph(_clean(certification), style="List Bullet")

    if resume.achievements:
        _add_section_heading(document, "Achievements & Recognition")
        for achievement in resume.achievements:
            if _clean(achievement):
                document.add_paragraph(_clean(achievement), style="List Bullet")

    if resume.skills:
        _add_section_heading(document, "Technical Skills")
        document.add_paragraph(" | ".join(skill.strip() for skill in resume.skills if skill.strip()))

    if resume.education:
        _add_section_heading(document, "Education")
        for item in resume.education:
            institution_line = " — ".join(value for value in (_clean(item.degree), _clean(item.institution)) if value)
            paragraph = document.add_paragraph()
            if institution_line:
                run = paragraph.add_run(institution_line)
                run.bold = True
            details = [value for value in (_clean(item.year), ("GPA: " + _clean(item.gpa)) if _clean(item.gpa) else "") if value]
            if details:
                paragraph.add_run("  |  " + "  |  ".join(details))

    buffer = BytesIO()
    document.save(buffer)
    return buffer.getvalue()
