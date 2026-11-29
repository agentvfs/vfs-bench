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
def _catalog_hosts(path):
    catalog = json.loads(path.read_bytes())
    services = {}
    for line in catalog["lines"]:
        service, key, _ = line.split("\t", 2)
        # The catalog calls this API openai. The seeded world calls it chatgpt.
        if service == "openai":
            service = "chatgpt"
        endpoint = catalog["endpoints"][key]
        host = urlsplit(endpoint["url"]).hostname
        if host:
            host = re.sub(r"\{[^}]+\}", "workspace", host)
            services.setdefault(service, set()).add(host)
    return services


def service_hosts(path, fixture):
    world = next(row["doc"] for row in fixture["doc"]
                 if row["name"] == "world")
    allowed = json.loads(world)["meta"].get("allowed_services")
    services = _catalog_hosts(path)
    connected = services if allowed is None else allowed
    return set().union(*(services[service] for service in connected))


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
async def provider_api(hosts, fetch):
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
            params = {}
            for key in dict.fromkeys(request.query):
                values = request.query.getall(key)
                params[key] = values if len(values) > 1 else values[0]
            args["params"] = json.dumps(params)
        if request.can_read_body:
            args["body"] = await request.text()
        result = await fetch(args)
        try:
            parsed = json.loads(result)
        except ValueError:
            return web.Response(text=result)
        error = parsed.get("error") if isinstance(parsed, dict) else None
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
