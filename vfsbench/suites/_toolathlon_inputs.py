"""Read reviewed Toolathlon inputs and stage each task's workspace."""

import hashlib
import io
import json
import tarfile
from pathlib import Path, PurePosixPath

HERE = Path(__file__).parent
# These reviewed paths and hashes are part of the installed controller. A Hub
# repository cannot replace the evaluator, invent an agent mount or select
# code.
SERVICE_INPUTS = json.loads(
    (HERE / 'toolathlon_services_inputs.json').read_bytes())
INPUTS = json.loads((HERE / 'toolathlon_inputs.json').read_bytes())
INPUTS.update(SERVICE_INPUTS)


def archive_members(task_id, data):
    """Implement the pinned archive-only preprocessors over reviewed,
    hash-checked bytes."""
    with tarfile.open(fileobj=io.BytesIO(data), mode='r:gz') as tar:
        for member in tar:
            relative = PurePosixPath(member.name)
            if relative.is_absolute() or '..' in relative.parts or not (
                    member.isdir() or member.isfile()):
                raise ValueError(
                    f'Unexpected file in Toolathlon archive: {member.name!r}')
            if task_id in {'arrange-workspace', 'privacy-desensitization'}:
                prefixes = {
                    'arrange-workspace': 'initial_workspace_arrange',
                    'privacy-desensitization': 'files'
                }
                relative = relative.relative_to(prefixes[task_id])
            if task_id == 'privacy-desensitization' and any(
                    name in {'.DS_Store', '__MACOSX'} or name.startswith('._')
                    for name in relative.parts):
                continue
            if (task_id == 'reimbursement-form-filler'
                    and relative.suffix != '.pdf'):
                continue
            if relative.parts:
                yield relative, None if member.isdir() else tar.extractfile(
                    member).read()


def read_input(task, name):
    path = task.file(name)
    data = path.read_bytes()
    if hashlib.sha256(data).hexdigest() != INPUTS[task.id][name]:
        raise ValueError(
            f'Toolathlon source differs from the reviewed release: '
            f'{task.id}/{name}')
    return data


def stage_workspace(task, root):
    root.mkdir(exist_ok=True)
    for name in INPUTS[task.id]:
        if name.startswith('upstream/initial_workspace/'):
            dest = root / name.removeprefix('upstream/initial_workspace/')
            dest.parent.mkdir(parents=True, exist_ok=True)
            data = read_input(task, name)
            if name.endswith('.tar.gz'):
                for path, content in archive_members(task.id, data):
                    target = dest.parent / path
                    if content is None:
                        target.mkdir(parents=True, exist_ok=True)
                    else:
                        target.parent.mkdir(parents=True, exist_ok=True)
                        target.write_bytes(content)
            else:
                dest.write_bytes(data)
