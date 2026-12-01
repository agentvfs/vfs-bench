import csv
import io
import json

from mirage.commands.cli.types import CLI, CLIHandler
from mirage.commands.spec.types import Argument, CommandSpec
from mirage.io.types import IOResult, materialize


async def convert(accessor, paths, texts, ctx):
    result = IOResult()
    try:
        if paths and paths[0].raw_path != "-":
            data = await ctx.vfs.read(paths[0])
        else:
            data = await materialize(ctx.stdin)
    except OSError as error:
        return None, IOResult(exit_code=1,
                              stderr=f"csv2json: {error}\n".encode())
    lines = ctx.flags.get("newline_delimited", False)

    async def output():
        try:
            with io.TextIOWrapper(io.BytesIO(data),
                                  encoding="utf-8-sig",
                                  newline="") as stream:
                reader = csv.DictReader(stream, restval="", strict=True)
                headers = reader.fieldnames or []
                if len(headers) != len(set(headers)):
                    raise csv.Error("duplicate column names in header")
                if not lines:
                    yield b"["
                chunk = bytearray()
                first = True
                for values in reader:
                    if None in values:
                        raise csv.Error(
                            f"extra fields at line {reader.line_num}")
                    if not lines and not first:
                        chunk.extend(b",")
                    chunk.extend(
                        json.dumps(values,
                                   ensure_ascii=False,
                                   separators=(",", ":")).encode())
                    if lines:
                        chunk.extend(b"\n")
                    first = False
                    if len(chunk) >= 65536:
                        yield bytes(chunk)
                        chunk.clear()
                if chunk:
                    yield bytes(chunk)
                if not lines:
                    yield b"]\n"
        except (csv.Error, UnicodeError) as error:
            result.exit_code = 1
            result.stderr = f"csv2json: {error}\n".encode()

    return output(), result


CSV2JSON = CLI(spec=CommandSpec(
    name="csv2json",
    description="Convert CSV rows to JSON objects with string values.",
    arguments=(
        Argument("-n",
                 "--newline-delimited",
                 action="store_true",
                 help="Emit one JSON object per line."),
        Argument("FILE",
                 type="path",
                 nargs="?",
                 help="Input file (default: stdin)."),
    )),
               handlers={"": CLIHandler(fn=convert)})
