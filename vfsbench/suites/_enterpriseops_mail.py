import base64
import binascii
from email import policy
from email.parser import BytesParser


def mail_part(message):
    payload = {
        "mimeType": message.get_content_type(),
        "headers": [{
            "name": k,
            "value": str(v)
        } for k, v in message.items()]
    }
    if filename := message.get_filename():
        payload["filename"] = filename
    if message.is_multipart():
        payload["parts"] = [mail_part(part) for part in message.iter_parts()]
        payload["body"] = {"size": 0, "data": ""}
    else:
        body = message.get_payload(decode=True) or b""
        payload["body"] = {
            "size": len(body),
            "data": base64.urlsafe_b64encode(body).decode().rstrip("=")
        }
    return payload


def decode_raw(raw):
    if not isinstance(raw, str) or not raw:
        raise ValueError(
            "Supply exactly one raw RFC 2822 message or a payload")
    try:
        data = base64.b64decode(raw + "=" * (-len(raw) % 4),
                                altchars=b"-_",
                                validate=True)
    except (ValueError, binascii.Error) as exc:
        raise ValueError("Invalid base64url mail") from exc
    message = BytesParser(policy=policy.default).parsebytes(data)
    if not message.keys():
        raise ValueError("Raw email contains no headers")
    return mail_part(message)


def install():
    """Add raw MIME decoding to the send route of the pinned Email image."""
    from pathlib import Path

    router = Path("/app/app/api/messages/router.py")
    source = router.read_text()
    start = source.index("async def send_message(")
    end = source.index("\n@router.", start)
    route = source[start:end]
    marker = "        elif request.simpleMessage:"
    if route.count(marker) != 1:
        raise RuntimeError("Unexpected pinned Email send route")
    raw_branch = """        elif request.raw:
            from vfsbench_mime import decode_raw
            try:
                normalized_payload = decode_raw(request.raw)
                part = MessagePartModel(**normalized_payload)
                validate_message_headers(part)
                if find_invalid_header_emails(part):
                    raise ValueError("Invalid raw email address")
            except ValueError as exc:
                raise HTTPException(status_code=400, detail=str(exc)) from exc
"""
    router.write_text(source[:start] +
                      route.replace(marker, raw_branch + marker) +
                      source[end:])


if __name__ == "__main__":
    install()
