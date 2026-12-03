"""Scans a whiteboard with a webcam and saves recognized text to Word."""

import cv2
import easyocr
from notes import DOCUMENT_PATH, append_note


def main() -> int:
    print("Starte Texterkennung für Deutsch und Englisch...")
    reader = easyocr.Reader(["de", "en"], gpu=False)

    camera = cv2.VideoCapture(0)
    if not camera.isOpened():
        camera.release()
        print("Fehler: Die Kamera konnte nicht geöffnet werden.")
        return 1

    print("\nTafel-Scanner gestartet!")
    print("S = Tafel scannen")
    print("Q = Programm beenden")

    try:
        while True:
            success, image = camera.read()
            if not success:
                print("Fehler: Es ist kein Kamerabild verfügbar.")
                return 1

            cv2.imshow("Tafel Scanner", image)
            key = cv2.waitKey(1) & 0xFF

            if key == ord("s"):
                print("\nErkenne Text...")
                grayscale_image = cv2.cvtColor(image, cv2.COLOR_BGR2GRAY)
                results = reader.readtext(grayscale_image)
                recognized_text = "\n".join(
                    entry[1] for entry in results
                ).strip()

                if not recognized_text:
                    print("Kein Text erkannt. Bitte erneut versuchen.")
                    continue

                try:
                    append_note(recognized_text)
                except OSError as error:
                    print(f"Fehler beim Speichern des Word-Dokuments: {error}")
                    return 1

                print("\nErkannter Text:")
                print(recognized_text)
                print(f"\nWord-Dokument gespeichert: {DOCUMENT_PATH}")

            elif key == ord("q"):
                break
    finally:
        camera.release()
        cv2.destroyAllWindows()

    print("\nProgramm beendet.")
    print(f"Deine Notizen sind in: {DOCUMENT_PATH}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
