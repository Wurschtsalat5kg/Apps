"""Shared Word-document storage for the desktop and web scanners."""

from datetime import datetime
from pathlib import Path
from threading import Lock

from docx import Document


PROJECT_DIR = Path(__file__).resolve().parent
OUTPUT_DIR = PROJECT_DIR / "output"
DOCUMENT_PATH = OUTPUT_DIR / "Tafel_Notizen.docx"
_document_lock = Lock()


def append_note(text: str) -> datetime:
    """Append recognized text to the Word document and return its timestamp."""
    timestamp = datetime.now()

    with _document_lock:
        OUTPUT_DIR.mkdir(parents=True, exist_ok=True)
        if DOCUMENT_PATH.exists():
            document = Document(DOCUMENT_PATH)
        else:
            document = Document()
            document.add_heading("Meine Tafelnotizen", level=0)

        document.add_heading(timestamp.strftime("%d.%m.%Y %H:%M"), level=2)
        document.add_paragraph(text)
        document.save(DOCUMENT_PATH)

    return timestamp
