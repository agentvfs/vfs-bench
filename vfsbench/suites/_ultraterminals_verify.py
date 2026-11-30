import importlib.util
import sys
from pathlib import Path


def main():
    root = Path.cwd()
    tests = root / "tests"
    spec = importlib.util.spec_from_file_location("upstream_grade",
                                                  tests / "grade.py")
    grader = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(grader)
    # Several original spreadsheet checks import helpers from __main__.
    sys.modules["__main__"] = grader
    grader.TESTS = tests
    grader.OUT = root / "outputs"
    grader.LOGS = root / "logs"
    grader.main()


if __name__ == "__main__":
    main()
