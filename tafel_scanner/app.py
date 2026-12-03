"""Local web application for scanning a whiteboard with a browser camera."""

from threading import Lock

import cv2
import easyocr
import numpy as np
from flask import Flask, jsonify, render_template, request, send_file
from werkzeug.exceptions import RequestEntityTooLarge

from notes import DOCUMENT_PATH, append_note


app = Flask(__name__)
app.config["MAX_CONTENT_LENGTH"] = 10 * 1024 * 1024

_reader = None
_ocr_lock = Lock()


def recognize_text(image: np.ndarray) -> str:
    """Run OCR, initializing the language models only when the first scan arrives."""
    global _reader

    with _ocr_lock:
        if _reader is None:
            print("Lade Texterkennung für Deutsch und Englisch...")
            _reader = easyocr.Reader(["de", "en"], gpu=False)

        results = _reader.readtext(image)

    return "\n".join(entry[1] for entry in results).strip()


@app.get("/")
def index():
    return render_template("index.html", has_notes=DOCUMENT_PATH.is_file())


@app.post("/api/scan")
def scan():
    uploaded_image = request.files.get("image")
    if uploaded_image is None:
        return jsonify(error="Es wurde kein Bild übertragen."), 400

    image_bytes = uploaded_image.read()
    if not image_bytes:
        return jsonify(error="Das übertragene Bild ist leer."), 400

    image = cv2.imdecode(np.frombuffer(image_bytes, dtype=np.uint8), cv2.IMREAD_COLOR)
    if image is None:
        return jsonify(error="Die Bilddatei konnte nicht gelesen werden."), 400

    grayscale_image = cv2.cvtColor(image, cv2.COLOR_BGR2GRAY)
    recognized_text = recognize_text(grayscale_image)
    if not recognized_text:
        return jsonify(error="Kein Text erkannt. Bitte erneut versuchen."), 422

    try:
        timestamp = append_note(recognized_text)
    except OSError:
        app.logger.exception("Das Word-Dokument konnte nicht gespeichert werden.")
        return jsonify(error="Das Word-Dokument konnte nicht gespeichert werden."), 500

    return jsonify(
        text=recognized_text,
        timestamp=timestamp.strftime("%d.%m.%Y %H:%M"),
    )


@app.get("/download")
def download_notes():
    if not DOCUMENT_PATH.is_file():
        return jsonify(error="Es wurden noch keine Notizen gespeichert."), 404

    return send_file(
        DOCUMENT_PATH,
        as_attachment=True,
        download_name=DOCUMENT_PATH.name,
    )


@app.errorhandler(RequestEntityTooLarge)
def request_too_large(_error):
    return jsonify(error="Das Bild ist zu groß. Bitte ein kleineres Bild aufnehmen."), 413


if __name__ == "__main__":
    print("Webseite gestartet: http://127.0.0.1:5000")
    app.run(host="127.0.0.1", port=5000, debug=False)
