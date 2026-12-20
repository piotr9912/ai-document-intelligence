const $ = (id) => document.getElementById(id);
let labels,
  source,
  items = [],
  busy = false,
  valid = false,
  version = 0,
  download;
function node(tag, text) {
  const n = document.createElement(tag);
  n.textContent = text;
  return n;
}
function message(s) {
  $("status").textContent = s;
}
async function request(path, body, raw = false) {
  const r = await fetch(path, {
    method: "POST",
    headers: {
      "X-Prism": "1",
      "Content-Type": raw ? "application/octet-stream" : "application/json",
    },
    body: raw ? body : JSON.stringify(body),
  });
  if (!r.ok) {
    const d = await r.json();
    throw Error(
      typeof d.detail === "string"
        ? d.detail
        : "Sprawdź dane i długość pól (do 120 znaków).",
    );
  }
  return path === "/excel" ? r.blob() : r.json();
}
function toggle() {
  document.querySelectorAll("button,input").forEach((n) => (n.disabled = busy));
  $("approve").disabled = busy || !valid || !$("review").checked;
  $("export").disabled = busy || !items.length;
  $("export").textContent = "Eksportuj Excel (" + items.length + ")";
  $("zoom").disabled = busy || !source;
}
async function task(fn) {
  if (busy) return;
  busy = true;
  toggle();
  try {
    await fn();
  } catch (err) {
    message(err.message);
  } finally {
    busy = false;
    toggle();
  }
}
function read() {
  return Object.fromEntries(
    Object.keys(labels).map((k) => [k, $("v" + k).value]),
  );
}
function evidence(i) {
  $("details").open = true;
  document
    .querySelectorAll("li")
    .forEach((li, j) => li.classList.toggle("active", j === i - 1));
  $("lines").children[i - 1].scrollIntoView({ block: "center" });
}
async function validate() {
  const token = ++version;
  valid = false;
  $("review").checked = false;
  toggle();
  const values = read();
  try {
    const r = await request("/check", values);
    if (token !== version) return;
    for (const k in labels) {
      $("v" + k).classList.toggle("invalid", !!r.errors[k]);
      $("e" + k).textContent = r.errors[k] || "";
      const ref = source.refs[k];
      $("r" + k).textContent =
        values[k] !== source.fields[k]
          ? "Korekta ręczna"
          : ref
            ? ref[1] + " · wiersz " + ref[0]
            : "Uzupełnij pole";
    }
    valid = !Object.keys(r.errors).length;
    $("badge").textContent = valid ? "Kwoty zgodne" : "Do sprawdzenia";
    $("balance").textContent = valid
      ? "✓  " +
        r.values.net +
        " + " +
        r.values.vat +
        " = " +
        r.values.gross +
        " " +
        r.values.currency
      : r.errors.gross || "Popraw oznaczone pola.";
    for (const id of ["balance", "badge"])
      $(id).classList.toggle("bad", !valid);
    toggle();
  } catch (err) {
    if (token === version) message(err.message);
  }
}
function openDoc(kind, file) {
  task(async () => {
    message("Odczytuję dokument…");
    const blob = file || (await (await fetch("/demo/" + kind)).blob());
    if (blob.size > 5000000)
      throw Error("Plik przekracza 5 MB. Poprzedni widok pozostaje bez zmian.");
    let result;
    try {
      result = await request(
        "/extract?force=" + $("force").checked + "&ai=" + $("ai").checked,
        blob,
        true,
      );
    } catch (e) {
      throw Error(e.message + " Poprzedni widok pozostaje bez zmian.");
    }
    source = result;
    if (download) URL.revokeObjectURL(download);
    download = URL.createObjectURL(blob);
    $("download").href = download;
    $("download").download =
      file?.name || "Prism-" + kind + (kind === "scan" ? ".png" : ".pdf");
    document
      .querySelectorAll("[data-kind]")
      .forEach((b) => b.classList.toggle("chosen", kind === b.dataset.kind));
    $("image").hidden = false;
    $("image").src = "data:image/jpeg;base64," + source.preview;
    $("image").classList.remove("large");
    $("zoom").textContent = "Powiększ";
    $("lines").replaceChildren(...source.lines.map((l) => node("li", l)));
    $("details").open = false;
    $("method").textContent = source.method;
    $("form").replaceChildren();
    for (const [k, name] of Object.entries(labels)) {
      const group = node("div", "");
      group.className = "field";
      const label = node("label", name);
      label.htmlFor = "v" + k;
      const input = node("input", "");
      input.id = "v" + k;
      input.maxLength = 120;
      input.value = source.fields[k];
      input.oninput = validate;
      const ref = node("button", "");
      ref.id = "r" + k;
      ref.onclick = () =>
        source.refs[k] ? evidence(source.refs[k][0]) : input.focus();
      const err = node("small", "");
      err.id = "e" + k;
      group.append(label, input, ref, err);
      $("form").append(group);
    }
    message(
      (file?.name || "Przykład · dane fikcyjne") +
        " · " +
        source.lines.length +
        " wierszy. " +
        source.note,
    );
    await validate();
  });
}
function render() {
  $("number").textContent = items.length;
  $("empty").hidden = items.length > 0;
  $("list").replaceChildren();
  items.forEach((v, i) => {
    const row = $("list").insertRow();
    for (const key of ["number", "seller", "due", "gross", "currency"])
      row.insertCell().textContent = v[key];
    const del = node("button", "Usuń");
    del.onclick = () => {
      if (confirm("Usunąć " + v.number + " z rejestru?")) {
        items.splice(i, 1);
        render();
        toggle();
      }
    };
    row.insertCell().append(del);
  });
}
$("review").onchange = toggle;
$("approve").onclick = () =>
  task(async () => {
    items = await request("/register", [...items, read()]);
    $("review").checked = false;
    render();
    message(
      "Dodano do rejestru · " +
        items.at(-1).number +
        ". Pobierz Excel przed zamknięciem strony.",
    );
  });
$("export").onclick = () =>
  task(async () => {
    const url = URL.createObjectURL(await request("/excel", items));
    const a = node("a", "");
    a.href = url;
    a.download = "Prism-rejestr.xlsx";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
  });
$("pick").onclick = () => $("file").click();
$("file").onchange = (e) => {
  const f = e.target.files[0];
  e.target.value = "";
  if (f) openDoc(null, f);
};
$("zoom").onclick = () => {
  $("zoom").textContent = $("image").classList.toggle("large")
    ? "Dopasuj"
    : "Powiększ";
};
for (const id of ["force", "ai"])
  $(id).onchange = () =>
    message(
      "Opcje dotyczą następnego odczytu. Wczytaj dokument ponownie." +
        ($("ai").checked ? " Tekst trafi do lokalnej Ollamy." : ""),
    );
fetch("/settings")
  .then((r) => r.json())
  .then((s) => {
    labels = s.fields;
    $("ocr").textContent = s.ocr ? "●  OCR wykryty" : "OCR · brak Tesseract";
    document
      .querySelectorAll("[data-kind]")
      .forEach((b) => (b.onclick = () => openDoc(b.dataset.kind)));
    openDoc("invoice");
  })
  .catch(() => message("Nie udało się uruchomić aplikacji."));
