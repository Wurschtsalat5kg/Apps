# Tafel-Scanner

Der Tafel-Scanner liest Text von einer Tafel oder einem Whiteboard über die
Kamera aus und hängt ihn mit Datum und Uhrzeit an ein Word-Dokument an. Die
Texterkennung ist für Deutsch und Englisch eingerichtet. Du kannst ihn als
Webseite oder als Desktop-Programm verwenden.

## Voraussetzungen

- Python 3.10 oder neuer
- Eine angeschlossene und für das Betriebssystem freigegebene Webcam

## Installation

Öffne ein Terminal in diesem Ordner und installiere die Abhängigkeiten:

```bash
python -m venv .venv
```

Aktiviere die virtuelle Umgebung:

**Windows (PowerShell):**

```powershell
.\.venv\Scripts\Activate.ps1
```

**macOS oder Linux:**

```bash
source .venv/bin/activate
```

Installiere anschließend die benötigten Pakete:

```bash
python -m pip install -r requirements.txt
```

EasyOCR lädt beim ersten Start seine Sprachmodelle herunter. Dafür ist eine
Internetverbindung erforderlich. Die Erkennung läuft standardmäßig auf der CPU.

## Web-App starten

```bash
python app.py
```

Öffne anschließend <http://127.0.0.1:5000> im Browser und erlaube den Zugriff
auf die Kamera. Der Browser benötigt `localhost` oder eine sichere
HTTPS-Verbindung, um die Kamera freizugeben. Beim ersten Scan lädt EasyOCR
seine Sprachmodelle und startet deshalb möglicherweise etwas langsamer.

Die Web-App ist standardmäßig nur auf diesem Rechner erreichbar. Sie speichert
erkannte Notizen in `output/Tafel_Notizen.docx`; über **Word-Dokument
herunterladen** kannst du die Datei aus der Webseite laden.

## Desktop-Version starten

```bash
python scanner.py
```

Das Kamerafenster zeigt das aktuelle Bild. Drücke **S**, um den sichtbaren
Tafeltext zu erkennen, oder **Q**, um das Programm zu beenden. Beide Versionen
schreiben in dasselbe Word-Dokument.
