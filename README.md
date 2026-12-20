# Prism | AI Document Intelligence

An invoice review prototype for accounts payable teams. Compare a source page with extracted fields, investigate discrepancies and export a reviewed Excel register. The Polish interface includes three fictional documents generated locally.

[Windows guide in Polish](START_PL.md)

## Run

On Windows with the Python launcher, double-click **start_windows.bat**. Alternatively use Python 3.12–3.14 and an active virtual environment in the project directory.

```sh
python -m pip install -r requirements.txt
python -m prism
```

Open the loopback address in the terminal if needed. Stop with Ctrl+C. Internet access is needed for initial package installation. Text PDFs work without Tesseract or Ollama.

## Acceptance walkthrough

| Example | What to verify | Expected outcome |
| --- | --- | --- |
| Faktura PDF | Inspect line references and compare the preview | PLN 12,000 + 2,760 = 14,760 |
| Same invoice again | Confirm it a second time | Duplicate supplier and number blocked |
| Skan PNG | Run actual OCR with Tesseract installed | PLN 5,000 + 1,150 = 6,150 |
| Błędna suma | Compare gross with net plus VAT | PLN 100 discrepancy blocks approval |

For each valid example, check the review box and choose **Dodaj do rejestru**. Download the workbook via **Eksportuj Excel**. The first two distinct valid invoices produce two data rows. Do not edit a genuinely incorrect source merely to make it balance. Request a corrected document.

## Design

1. FastAPI accepts a single page in PDF, PNG or JPEG format. PDFium renders the preview and extracts embedded text. Blank text or **Wymuś OCR** triggers Tesseract on the rendered page.
2. Anchored Polish and English labels identify header fields. Ambiguous repeated labels are left for review. Dates and amounts are normalized. The source link indicates the extracted text line, not a physical page coordinate.
3. Optional Qwen 2.5 3B proposes missing values via Ollama's structured chat endpoint on 127.0.0.1. A proposal must appear verbatim on exactly one extracted line and cannot overwrite a rule match. This evidence check cannot establish semantic correctness. If Ollama fails, the interface indicates fallback.
4. Python Decimal checks that gross equals net plus VAT. The date order, required fields and supported currency are checked independently. Editing clears the review checkbox.
5. The browser keeps the register in memory. The API revalidates the submitted register before creating an XLSX with typed amounts, dates and literal text. A duplicate key uses supplier name and invoice number with case and whitespace normalization. It is not a legal entity identifier.

## Optional dependencies

- [Tesseract installation](https://tesseract-ocr.github.io/tessdoc/Installation.html). Install English and optionally Polish language data. Use PATH or the standard Windows Program Files installation. On Ubuntu install tesseract-ocr, tesseract-ocr-eng and tesseract-ocr-pol.
- [Ollama](https://ollama.com/download/windows). Start the local service and run **ollama pull qwen2.5:3b**. Enable **Uzupełnij przez Qwen** before loading a file. The full extracted text goes to the local model. On clean examples the rule engine may already cover every field.

## Verification

Run **python -m unittest -v**. Tests use synthetic documents and a mocked chat response. The OCR test requires Tesseract and is skipped when absent. GitHub Actions installs Tesseract on Ubuntu and runs Python tests on Ubuntu and Windows. **python -m tests.live** runs a separate opt-in check against a real local Qwen model.

## Boundaries

Trusted fictional inputs only. Single page, 5 MB input, 16 MP raster limit, 18,000 extracted characters, 100 records per session. Supports PLN, EUR, USD and GBP, positive invoices and nonnegative tax. No line-item tax verification, credit notes, vendor authentication, accounting entries or payments. OCR can fail on rotated scans, unfamiliar layouts and multi-column documents. Review all fields manually.

The server binds to loopback. There is no authentication or durable approval log. The review checkbox is a UI safeguard. Reloading clears the register. Downloaded files remain on disk. Keep real financial records out of the demo and the repository.
