# Projekt 22 · Prism

## Pierwsze uruchomienie na Windowsie

1. Rozpakuj ZIP przez „Wyodrębnij wszystkie”. Wejdź do folderu ai-document-intelligence.
2. Kliknij dwa razy start_windows.bat. Potrzebujesz Pythona 3.12–3.14 z poleceniem py. Przy pierwszym uruchomieniu program pobierze biblioteki.
3. Zostaw okno terminala otwarte. Jeżeli przeglądarka nie otworzy się automatycznie, skopiuj z terminala adres http://127.0.0.1 z numerem portu.
4. Otworzy się fikcyjna faktura PDF. Kliknij numer wiersza pod kwotą brutto. Porównaj 14 760,00 PLN z podglądem. Sprawdź pozostałe pola.
5. Zaznacz „Porównałem pola z dokumentem źródłowym” i kliknij „Dodaj do rejestru”. Ponowne dodanie tej faktury powinno zostać zablokowane.
6. Wybierz „Błędna suma”. Brutto przekracza sumę netto i VAT o 100 zł. Zostaw tę fakturę poza rejestrem. Poprawiaj tylko błędy odczytu, zgodnie ze źródłem.
7. Kliknij „Eksportuj Excel”. Rejestr istnieje do odświeżenia lub zamknięcia karty. Zakończ program przez Ctrl+C w terminalu.

Używaj zaufanych, fikcyjnych danych. Przykłady możesz pobrać przyciskiem „Pobierz źródło”. Własny dokument musi mieć jedną stronę i do 5 MB.

## Odczyt skanów

Dla JPG, PNG i skanów PDF potrzebujesz programu Tesseract OCR. Wejdź na https://tesseract-ocr.github.io/tessdoc/Installation.html i znajdź sekcję Windows. Zainstaluj program w standardowym folderze oraz dane językowe eng i pol. Uruchom Prism ponownie. Kliknij „Skan PNG” i sprawdź, czy kwota brutto wynosi 6 150,00 PLN. Jeśli PDF ma błędną warstwę tekstową, zaznacz „Wymuś OCR” i wczytaj go ponownie.

## Opcjonalna AI

Jeśli masz Ollamę z poprzednich projektów, otwórz PowerShell i wpisz ollama list. Gdy brakuje modelu, wykonaj poniższe polecenie.

```powershell
ollama pull qwen2.5:3b
```

Jeżeli nie masz Ollamy, instalator znajdziesz na https://ollama.com/download/windows. Uruchom Ollamę, zaznacz „Uzupełnij przez Qwen” i ponownie wczytaj dokument. Cały odczytany tekst trafi do lokalnego modelu. Model proponuje wyłącznie brakujące wartości. Zawsze porównaj je z oryginałem.

## Testy i ćwiczenie

Po uruchomieniu Prism otwórz folder projektu w VS Code i w terminalu PowerShell wykonaj pierwsze polecenie. Drugie wymaga działającej Ollamy i modelu Qwen.

```powershell
.\.venv\Scripts\python.exe -m unittest -v
.\.venv\Scripts\python.exe -m tests.live
```

W pliku prism/review.py znajdź funkcję check. Odszukaj obliczenie diff. Dla przykładu z błędem policz 9940 − 8000 − 1840. Następnie w tests/test_prism.py odszukaj test_discrepancy i sprawdź, jak test wykrywa różnicę.
