import unittest
from io import BytesIO
from unittest.mock import patch

import httpx
from openpyxl import load_workbook

from prism.api import app
from prism.documents import demo, executable, extract
from prism.review import Fields, check, excel, proposals, register


def example(kind="invoice"):
    return Fields(**proposals(extract(demo(kind))[0], False)[0])


class Tests(unittest.IsolatedAsyncioTestCase):
    def test_pdf(self):
        item = example()
        self.assertEqual(item.number, "FV/204/2026")
        self.assertEqual(item.gross, "14760.00")
        self.assertFalse(check(item)[1])

    @unittest.skipUnless(executable(), "Tesseract not installed")
    def test_ocr(self):
        item = example("scan")
        self.assertEqual(item.gross, "6150.00")
        self.assertEqual(item.number, "FV/315/2026")
        self.assertFalse(check(item)[1])

    def test_offline(self):
        with patch("prism.documents.executable", return_value=None):
            with self.assertRaisesRegex(ValueError, "Tesseract"):
                example("scan")
            self.assertEqual(example().currency, "PLN")

    def test_discrepancy(self):
        item = example("error")
        self.assertIn("100.00", check(item)[1]["gross"])
        with self.assertRaises(ValueError):
            excel([item])

    def test_dupe(self):
        a = example()
        with self.assertRaisesRegex(ValueError, "Duplikat"):
            register([a, a.model_copy(update={"seller": "  lumen   STUDIO"})])

    def test_dates(self):
        item = example()
        item.due = "14.06.2026"
        self.assertIn("due", check(item)[1])
        item.issued = "2026-02-30"
        self.assertIn("issued", check(item)[1])

    def test_cents(self):
        a = example()
        a.net = "1 111,10"
        a.vat = "0,20"
        a.gross = "1.111,30"
        self.assertFalse(check(a)[1])
        for bad in ["12 34", "-100", "0.001", "1e10", "12PLN34"]:
            a.net = bad
            self.assertIn("net", check(a)[1])

    def test_sheet(self):
        a = example()
        a.seller = "=1+1"
        ws = load_workbook(BytesIO(excel([a]))).active
        self.assertEqual(ws["B2"].data_type, "s")
        self.assertEqual(ws["H2"].value, 14760)
        self.assertEqual(ws["C2"].value.year, 2026)

    def test_model(self):
        with patch("prism.review.httpx.Client") as c:
            c.return_value.__enter__.return_value.post.return_value.json.return_value = {
                "message": {"content": example().model_dump_json()}
            }
            v, refs, _ = proposals(["Company: Lumen Studio", "Numer: ABC"], True)
            self.assertEqual(refs["seller"], [1, "Qwen"])
            self.assertEqual(v["number"], "ABC")
            self.assertFalse(v["gross"])

    def test_ambiguous(self):
        self.assertFalse(proposals(["VAT: 10", "VAT: 20"], False)[0]["vat"])

    async def test_api(self):
        async with httpx.AsyncClient(
            transport=httpx.ASGITransport(app=app), base_url="http://localhost"
        ) as c:
            self.assertEqual((await c.post("/extract")).status_code, 403)
            c.headers["x-prism"] = "1"
            self.assertEqual(
                (await c.post("/extract", content=b"bad")).status_code, 422
            )
            self.assertEqual(
                (await c.post("/extract", content=b"x" * 5000001)).status_code, 413
            )
            d = (await c.get("/demo/invoice")).content
            item = (await c.post("/extract", content=d)).json()["fields"]
            self.assertEqual(
                (await c.post("/excel", json=[item, item])).status_code, 422
            )
            self.assertEqual((await c.post("/excel", json=[item])).status_code, 200)
