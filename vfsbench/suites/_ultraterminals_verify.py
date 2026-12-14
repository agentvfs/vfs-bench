import importlib.util
import re
import shutil
import sys
from contextlib import ExitStack
from functools import partial
from io import BytesIO
from pathlib import Path
from tempfile import TemporaryDirectory
from types import SimpleNamespace
from xml.etree import ElementTree as ET
from zipfile import ZIP_DEFLATED, ZipFile


class CalculatedSheet:

    def __init__(self, values, formats):
        self.values = values
        self.formats = formats

    def __getitem__(self, key):
        from formulon import ExcelError
        from openpyxl.styles.numbers import is_date_format, is_timedelta_format
        from openpyxl.utils.datetime import from_excel

        # The original grader reads openpyxl's typed cell.value.
        value = self.values.get_value(key)
        if isinstance(value, ExcelError):
            value = str(value)
        elif type(value) is float:
            # Calc serializes fractional results to 15 significant digits in
            # XLSX. The grader sees that decimal after openpyxl reads it.
            if not value.is_integer():
                value = float(format(value, ".15g"))
            fmt = self.formats[key].number_format
            if is_date_format(fmt):
                try:
                    value = from_excel(value,
                                       self.formats.parent.epoch,
                                       timedelta=is_timedelta_format(fmt))
                except (OverflowError, ValueError):
                    # Match openpyxl's handling of out-of-range dates.
                    value = "#VALUE!"
        return SimpleNamespace(value=value)


class CalculatedWorkbook:

    def __init__(self, book, formats):
        self.book = book
        self.formats = formats
        self.sheetnames = formats.sheetnames

    def __getitem__(self, key):
        return CalculatedSheet(self.book.sheet(key), self.formats[key])

    def close(self):
        self.book.close()
        self.formats.close()


_SHEET = "{http://schemas.openxmlformats.org/spreadsheetml/2006/main}"
_NUMBER = re.compile(
    r"[+-]?(?:[0-9]+(?:\.[0-9]*)?|\.[0-9]+)(?:[eE][+-]?[0-9]+)?")
MAX_RECOVERY_BYTES = 64 * 1024 * 1024


def _recover_sheet(source):
    from defusedxml.ElementTree import iterparse

    stack = []
    root = None
    changed = False
    try:
        for event, node in iterparse(source,
                                     events=("start", "end"),
                                     forbid_dtd=True):
            if event == "start":
                stack.append(node)
                if root is None:
                    root = node
                continue
            stack.pop()
            if node.tag != _SHEET + "c" or node.get("t", "n") != "n":
                continue
            value = node.find(_SHEET + "v")
            formula = node.find(_SHEET + "f")
            if value is None or not value.text or formula is not None:
                continue
            text = value.text.strip()
            # Calc reads the leading decimal in a numeric cell, or zero for
            # a nonnumeric label. It preserves NaN.
            if text.lower() != "nan" and not _NUMBER.fullmatch(text):
                match = _NUMBER.match(text)
                value.text = match[0] if match else "0"
                changed = True
    except ET.ParseError:
        # Calc commits completed cells on the affected sheet, then stops
        # at the XML error. Later worksheets are still read normally.
        ancestors = [node.tag for node in stack[:2]]
        if ancestors != [_SHEET + "worksheet", _SHEET + "sheetData"]:
            raise
        if len(stack) > 2 and stack[2].tag != _SHEET + "row":
            raise
        if len(stack) > 3:
            stack[2].remove(stack[3])
        changed = True
    return ET.tostring(root, encoding="utf-8") if changed else None


def _recover_workbook(path, dest):
    changed = False
    with ZipFile(path) as source, ZipFile(dest, "w", ZIP_DEFLATED) as output:
        entries = source.infolist()
        # Recovery has to inflate even parts that the normal reader can skip.
        if sum(entry.file_size for entry in entries) > MAX_RECOVERY_BYTES:
            return False
        for entry in entries:
            part = Path(entry.filename)
            with source.open(entry) as member:
                if part.parent == Path(
                        "xl/worksheets") and part.suffix == ".xml":
                    repaired = _recover_sheet(member)
                    if repaired is not None:
                        output.writestr(entry.filename, repaired)
                        changed = True
                        continue
                    member.seek(0)
                with output.open(entry.filename, "w") as target:
                    shutil.copyfileobj(member, target)
    return changed


def load_workbook(path, tmp, *, resources):
    import openpyxl

    try:
        formats = openpyxl.load_workbook(path)
    except (ET.ParseError, ValueError) as error:
        worksheet_error = "could not read worksheets" in str(error)
        if isinstance(error, ValueError) and not worksheet_error:
            raise
        with TemporaryDirectory(dir=tmp) as directory:
            repaired = Path(directory) / "workbook.xlsx"
            if not _recover_workbook(path, repaired):
                raise
            return _calculate(repaired, openpyxl.load_workbook(repaired),
                              resources)
    return _calculate(path, formats, resources)


def _invalid_union(items):
    from openpyxl.formula.tokenizer import Token

    # A comma in an argument list separates values. Inside a grouping
    # parenthesis it instead joins references, which cannot be literals.
    stack = []
    union = scalar = False
    for item in items:
        if item.subtype == Token.OPEN:
            stack.append((item, union, scalar))
            union = scalar = False
        elif item.subtype == Token.CLOSE:
            opener, union, outer_scalar = stack.pop()
            if opener.type == Token.FUNC:
                scalar = opener.value.upper() not in ("INDEX(", "OFFSET(",
                                                      "INDIRECT(", "CHOOSE(")
            scalar = scalar or outer_scalar
        elif item.type == Token.OP_IN and item.value == ",":
            union = True
        elif item.type != Token.WSPACE and item.subtype != Token.RANGE:
            scalar = True
        if scalar and union:
            return True
    return False


def _close_formula_groups(formula):
    from openpyxl.formula.tokenizer import Token, Tokenizer, TokenizerError

    if "(" not in formula:
        return None
    may_union = "," in formula and re.search(r"[^\w.]\s*\(", formula)
    if not may_union and not any(c in formula for c in (
            "'", '"', "[")) and formula.count("(") == formula.count(")"):
        return None
    try:
        tokens = Tokenizer(formula)
    except IndexError:
        # A closing parenthesis with no opening group is a Calc syntax error.
        return "=#VALUE!" if formula.rstrip().endswith(")") else None
    except TokenizerError:
        return None
    if may_union and _invalid_union(tokens.items):
        return "=#VALUE!"
    groups = tokens.token_stack
    if not groups or any(t.type not in (Token.FUNC, Token.PAREN)
                         for t in groups):
        return None
    last = next(t for t in reversed(tokens.items) if t.type != Token.WSPACE)
    if last.type in (Token.OP_IN, Token.SEP):
        return "=#VALUE!"
    if last.type not in (Token.OPERAND,
                         Token.OP_POST) and last.subtype != Token.CLOSE:
        return None
    return formula + ")" * len(groups)


def _calculate(path, formats, resources):
    resources.callback(formats.close)
    # Iterate stored cells only. iter_rows() materializes empty cells across
    # the bounding rectangle of a sparse worksheet.
    if not formats._external_links and all(
            not sheet.tables and not sheet._pivots and all(
                cell.data_type != "f" for cell in sheet._cells.values())
            for sheet in formats.worksheets):
        return formats

    import formulon

    try:
        book = formulon.Workbook.load(path)
    except formulon.InvalidFileError as error:
        # Normalize legacy package declarations, namespaced worksheet roots
        # and incomplete shared-formula groups through openpyxl.
        if not any(
                reason in str(error)
                for reason in ("no workbook content-type override",
                               "sheet doc: missing <worksheet> root",
                               "shared formula: slave references unknown si")):
            raise
        normalized = BytesIO()
        formats.save(normalized)
        book = formulon.Workbook.load(normalized.getvalue())
    resources.callback(book.close)
    # Calc closes unfinished groups at the end of an imported formula.
    # Apply the correction only to the in-memory calculation model.
    for sheet in formats.worksheets:
        for cell in sheet._cells.values():
            if cell.data_type == "f" and isinstance(cell.value, str):
                repaired = _close_formula_groups(cell.value)
                if repaired:
                    try:
                        book.sheet(sheet.title).set_formula(
                            cell.coordinate, repaired)
                    except formulon.FormulaSyntaxError:
                        continue
    book.recalc_full()
    return CalculatedWorkbook(book, formats)


def main():
    root = Path.cwd()
    tests = root / "tests"
    spec = importlib.util.spec_from_file_location("upstream_grade",
                                                  tests / "grade.py")
    grader = importlib.util.module_from_spec(spec)
    with ExitStack() as resources:
        if sys.argv[1:] == ["formulon"]:
            sys.modules["_vfsbench_spreadsheet"] = SimpleNamespace(
                load=partial(load_workbook, resources=resources))
        spec.loader.exec_module(grader)
        # Several original spreadsheet checks import helpers from __main__.
        sys.modules["__main__"] = grader
        grader.TESTS = tests
        grader.OUT = root / "outputs"
        grader.LOGS = root / "logs"
        grader.main()


if __name__ == "__main__":
    main()
