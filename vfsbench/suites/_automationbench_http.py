import asyncio
import json
import re
import secrets
import ssl
from contextlib import asynccontextmanager
from datetime import UTC, datetime, timedelta
from functools import cache
from pathlib import Path
from tempfile import TemporaryDirectory
from urllib.parse import urlsplit

from aiohttp import web
from cryptography import x509
from cryptography.hazmat.primitives import hashes, serialization
from cryptography.hazmat.primitives.asymmetric import ec
from cryptography.x509.oid import NameOID


@cache
def _catalog_routes(path):
    catalog = json.loads(path.read_bytes())
    services = {}
    routes = {}
    for line in catalog["lines"]:
        service, key, _ = line.split("\t", 2)
        # The catalog calls this API openai. The seeded world calls it chatgpt.
        if service == "openai":
            service = "chatgpt"
        endpoint = catalog["endpoints"][key]
        url = urlsplit(endpoint["url"])
        host = url.hostname
        if host:
            host = re.sub(r"\{[^}]+\}", "workspace", host)
            services.setdefault(service, set()).add(host)
            parts = re.split(r"\{[^}]+\}", url.path.rstrip("/"))
            pattern = re.compile("[^/]+".join(map(re.escape, parts)))
            query = {
                k: v
                for k, v in endpoint["parameters"].items()
                if v["location"] == "query"
            }
            routes.setdefault((host, endpoint["method"]), []).append(
                (pattern, query))
    # Match literal API paths before overlapping parameterized paths.
    for candidates in routes.values():
        candidates.sort(key=lambda entry: entry[0].pattern.count("[^/]+"))
    return services, routes


def service_routes(path, fixture):
    world = next(row["doc"] for row in fixture["doc"]
                 if row["name"] == "world")
    allowed = json.loads(world)["meta"].get("allowed_services")
    services, routes = _catalog_routes(path)
    connected = services if allowed is None else allowed
    # Drive and Calendar share a hostname. Keep the service names so the
    # workspace guide can select endpoints the task is allowed to use.
    return {name: services[name] for name in connected}, routes


def _query_params(request, candidates):
    path = request.rel_url.raw_path.rstrip("/")
    schema = next(
        (params for pattern, params in candidates if pattern.fullmatch(path)),
        {})
    params = {}
    for key in dict.fromkeys(request.query):
        spec = schema.get(key, {})
        kind = spec.get("type")
        values = request.query.getall(key)
        if kind == "boolean":
            booleans = {"false": False, "true": True}
            try:
                values = [booleans[value.lower()] for value in values]
            except KeyError:
                raise web.HTTPBadRequest(
                    text=f"Expected a boolean for {key}") from None
        elif kind == "integer":
            try:
                values = [int(value) for value in values]
            except ValueError:
                raise web.HTTPBadRequest(
                    text=f"Expected an integer for {key}") from None
        params[key] = values if kind == "array" or len(
            values) > 1 else values[0]
    return params


def _tls(hosts):
    key = ec.generate_private_key(ec.SECP256R1())
    name = x509.Name(
        [x509.NameAttribute(NameOID.COMMON_NAME, "AutomationBench")])
    now = datetime.now(UTC)
    names = x509.SubjectAlternativeName(
        [x509.DNSName(h) for h in sorted(hosts)])
    builder = x509.CertificateBuilder().subject_name(name).issuer_name(name)
    builder = builder.public_key(key.public_key())
    builder = builder.serial_number(x509.random_serial_number())
    builder = builder.not_valid_before(now - timedelta(minutes=5))
    builder = builder.not_valid_after(now + timedelta(days=7))
    cert = builder.add_extension(names,
                                 critical=False).sign(key, hashes.SHA256())
    pem = cert.public_bytes(serialization.Encoding.PEM)
    server = ssl.SSLContext(ssl.PROTOCOL_TLS_SERVER)
    with TemporaryDirectory() as directory:
        chain = Path(directory) / "chain.pem"
        chain.write_bytes(pem + key.private_bytes(
            serialization.Encoding.PEM, serialization.PrivateFormat.PKCS8,
            serialization.NoEncryption()))
        server.load_cert_chain(chain)
    return server, pem.decode("ascii")


@asynccontextmanager
async def provider_api(hosts, catalog, fetch):
    token = secrets.token_urlsafe(32)

    async def handle(request):
        if request.headers.get("Authorization") != "Bearer " + token:
            raise web.HTTPUnauthorized()
        host = request.url.host
        if host not in hosts:
            raise web.HTTPNotFound()
        args = {
            "method": request.method,
            "url": "https://" + host + request.rel_url.raw_path
        }
        if request.query:
            candidates = catalog.get((host, request.method), ())
            args["params"] = json.dumps(_query_params(request, candidates))
        if request.can_read_body:
            args["body"] = await request.text()
        result = await fetch(args)
        try:
            parsed = json.loads(result)
        except ValueError:
            return web.Response(text=result)
        error = None
        if isinstance(parsed, dict):
            error = parsed.get("error",
                               parsed if "message" in parsed else None)
        status = error.get("code") if isinstance(error, dict) else None
        if not isinstance(status, int) or not 400 <= status <= 599:
            status = 200
        return web.Response(text=result,
                            content_type="application/json",
                            status=status)

    app = web.Application(client_max_size=16 << 20)
    app.router.add_route("*", "/{path:.*}", handle)
    runner = web.AppRunner(app, access_log=None)
    await runner.setup()
    try:
        tls, pem = await asyncio.to_thread(_tls, hosts)
        routes = {}
        for port, context in [(80, None), (443, tls)]:
            before = set(runner.addresses)
            site = web.TCPSite(runner, "127.0.0.1", 0, ssl_context=context)
            await site.start()
            (bound, ) = set(runner.addresses) - before
            address = f"{bound[0]}:{bound[1]}"
            routes.update({f"{host}:{port}": address for host in hosts})
        yield routes, token, pem
    finally:
        await runner.cleanup()
