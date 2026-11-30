import hashlib
import json
from pathlib import Path


class Release:

    def __init__(self, root: Path, check: bool):
        self.root = root
        self.check = check
        self.rows = []
        self.files = set()

    def write(self, name, data):
        path = self.root / name
        if self.check:
            if not path.is_file() or path.read_bytes() != data:
                raise ValueError(f"Release drift: {path}")
        else:
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_bytes(data)
        self.files.add(path)

    def asset(self, target, role, data):
        digest = hashlib.sha256(data).hexdigest()
        path = f"assets/sha256/{digest}"
        if self.root / path not in self.files:
            self.write(path, data)
        return dict(target=target,
                    role=role,
                    path=path,
                    sha256=digest,
                    size=len(data))

    def task(self, slug, upstream_id, instruction, *, catalog=None, **fields):
        path = f"tasks/{slug}/manifest.json"
        manifest = dict(schema_version=1,
                        dataset=self.root.name,
                        id=slug,
                        **fields)
        self.write(path, (json.dumps(manifest, indent=2) + "\n").encode())
        self.rows.append(
            dict(id=slug,
                 upstream_id=upstream_id,
                 instruction=instruction,
                 manifest=path,
                 **(catalog or {})))

    def finish(self):
        self.write(
            "index.jsonl", "".join(
                json.dumps(row, ensure_ascii=False) + "\n"
                for row in self.rows).encode())
        for directory in ("assets", "tasks"):
            for path in (self.root / directory).rglob("*"):
                if path.is_file() and path not in self.files:
                    raise ValueError(f"Stale release file: {path}")
