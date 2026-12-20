from prism.review import proposals

if __name__ == "__main__":
    fields, refs, note = proposals(
        ["Vendor name: Lumen Studio", "Invoice ID: FV/204/2026", "Netto: 12000,00"],
        True,
    )
    print(note, refs)
    if fields["seller"] != "Lumen Studio" or fields["net"] != "12000.00":
        raise SystemExit("Check Ollama, model and extracted fields.")
    print("Local model OK")
