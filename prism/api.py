from pathlib import Path

from fastapi import FastAPI, HTTPException, Request
from fastapi.responses import JSONResponse, Response
from fastapi.staticfiles import StaticFiles
from starlette.concurrency import run_in_threadpool
from starlette.middleware.trustedhost import TrustedHostMiddleware

from .documents import LIMIT, demo, executable, extract
from .review import FIELDS, Fields, check, excel, proposals, register

app = FastAPI(docs_url=None, redoc_url=None, openapi_url=None)
app.add_middleware(TrustedHostMiddleware, allowed_hosts=["127.0.0.1", "localhost"])


@app.middleware("http")
async def local(request: Request, next_call):
    if request.method == "POST" and request.headers.get("x-prism") != "1":
        return JSONResponse({"detail": "Prism only"}, 403)
    res = await next_call(request)
    res.headers["Cache-Control"] = "no-store"
    res.headers["Content-Security-Policy"] = (
        "default-src 'self'; img-src 'self' data:; frame-ancestors 'none'; object-src 'none'; base-uri 'none'"
    )
    return res


@app.exception_handler(ValueError)
async def error(request, exc):
    return JSONResponse({"detail": str(exc)}, 422)


@app.get("/settings")
def settings():
    return {"fields": FIELDS, "ocr": bool(executable())}


@app.get("/demo/{kind}")
def example(kind: str):
    return Response(
        demo(kind), media_type="image/png" if kind == "scan" else "application/pdf"
    )


def process(raw, force, ai):
    lines, method, preview = extract(raw, force)
    fields, refs, note = proposals(lines, ai)
    return {
        "lines": lines,
        "method": method,
        "preview": preview,
        "fields": fields,
        "refs": refs,
        "note": note,
    }


@app.post("/extract")
async def upload(request: Request, force: bool = False, ai: bool = False):
    data = bytearray()
    async for part in request.stream():
        if len(data) + len(part) > LIMIT:
            raise HTTPException(413, "Limit pliku to 5 MB.")
        data.extend(part)
    return await run_in_threadpool(process, bytes(data), force, ai)


@app.post("/check")
def validate(item: Fields):
    values, errors = check(item)
    return {"values": values, "errors": errors}


@app.post("/register")
def approve(items: list[Fields]):
    return register(items)


@app.post("/excel")
def export(items: list[Fields]):
    return Response(
        excel(items),
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers={"Content-Disposition": 'attachment; filename="Prism.xlsx"'},
    )


app.mount("/", StaticFiles(directory=Path(__file__).parent / "web", html=True))
