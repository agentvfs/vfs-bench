Container files:

- /workspace/fixtures/capture.bin — binary stream of protocol packets
- /workspace/fixtures/protocol_spec.md — protocol specification

Write /workspace/decode.py that parses all packets from capture.bin
and outputs /workspace/decoded.jsonl (one JSON object per line).

The spec may be incomplete in places — examine the actual binary data
to resolve any ambiguities.
