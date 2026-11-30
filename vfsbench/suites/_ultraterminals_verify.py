import importlib.util
import sys
from contextlib import ExitStack
from functools import partial
from io import BytesIO
from pathlib import Path
from types import SimpleNamespace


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


def load_workbook(path, _tmp, *, resources):
    import openpyxl

    formats = openpyxl.load_workbook(path)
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
