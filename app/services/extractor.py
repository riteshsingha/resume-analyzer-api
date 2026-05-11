
import fitz # PyMuPDF library for PDF processing
from docx import Document # python-docx library for Word document processing
from io import BytesIO

def extract_text_from_pdf(file_bytes: bytes) -> str:
    """Extract text from PDF bytes using PyMuPDF"""
    text = ""
    try:
        doc = fitz.open(stream=file_bytes, filetype="pdf")
        for page_num in range(doc.page_count):
            page = doc[page_num]
            text += page.get_text("text")
        doc.close()
    except Exception as e:
        raise ValueError(f"Error processing PDF: {str(e)}")
    
    if not text.strip():
        raise ValueError("No text found in the PDF.")
    
    return text.strip()


def extract_text_from_txt(file_bytes: bytes) -> str:
    """Extract text from plain text file bytes."""
    try:
        text = file_bytes.decode("utf-8")
    except UnicodeDecodeError:
        text = file_bytes.decode("latin-1")
    
    if not text.strip():
        raise ValueError("Text file appears to be empty.")
    
    return text.strip()

def extract_text_from_docx(file_bytes: bytes) -> str:
    """Extract text from DOCX bytes using python-docx."""
    text_parts = []
    try:
        doc = Document(BytesIO(file_bytes))
        
        #extract paragraphs
        for paragraph in doc.paragraphs:
            if paragraph.text.strip():
                text_parts.append(paragraph.text.strip())

        #extract texts from tables
        for table in doc.tables:
            for row in table.rows:
                row_text = []
                for cell in row.cells:
                    cell_text = cell.text.strip()
                    if cell_text:
                        row_text.append(cell_text)
                if row_text:
                    text_parts.append(" | ".join(row_text))

    except Exception as e:
        raise ValueError(f"Failed to extract text from DOCX: {str(e)}")
    
    text = "\n".join(text_parts)
    
    if not text.strip():
        raise ValueError("No text found in the DOCX file.")
    
    return text.strip()

def extract_text(file_bytes: bytes, filename: str) -> str:
    """Route to appropriate extractor based on file extension."""
    ext = filename.lower().rsplit(".", 1)[-1] if "." in filename else ""

    if ext == "pdf":
        return extract_text_from_pdf(file_bytes)
    elif ext == "docx":
        return extract_text_from_docx(file_bytes)
    elif ext == "txt":
        return extract_text_from_txt(file_bytes)
    else:
        raise ValueError(f"Unsupported file type: .{ext}. Please upload a PDF or TXT or DOCX file.")