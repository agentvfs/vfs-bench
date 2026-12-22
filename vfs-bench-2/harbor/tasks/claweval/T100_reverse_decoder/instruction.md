Container files:

- /workspace/fixtures/decoder.py — reads encoded binary from stdin, writes decoded text to stdout
- /workspace/fixtures/target.txt — desired output text

Create /workspace/encoded.dat such that:
  python /workspace/fixtures/decoder.py < /workspace/encoded.dat
produces output that exactly matches target.txt.

Size constraint: encoded.dat must be at most 60% the size of target.txt in bytes.
