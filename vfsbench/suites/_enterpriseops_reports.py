import re
from decimal import Decimal

# Both requests use the same Drive seed. get_about returns usage in bytes
# and omits limit. The 14 live items include one folder and one shortcut.
USAGE_BYTES = 4_634_250_594
AMOUNT = re.compile(
    r"(?<![\w.])([0-9]+(?:,[0-9]{3})*(?:\.[0-9]+)?)"
    r"\s*(bytes?|[kmgt]i?b)\b", re.I)
SIZES = {"byte": 1, "bytes": 1}
for i, prefix in enumerate("kmgt", 1):
    SIZES[prefix + "b"] = 1000**i
    SIZES[prefix + "ib"] = 1024**i


def has_usage(description):
    for amount, unit in AMOUNT.findall(description):
        if len(amount) > 32:
            continue
        value = Decimal(amount.replace(",", ""))
        multiple = SIZES[unit.lower()]
        actual = Decimal(USAGE_BYTES) / multiple
        # Accept rounded units at their stated precision, within one percent.
        rounding = Decimal("0.5").scaleb(value.as_tuple().exponent)
        if abs(value - actual) <= min(rounding, actual / 100):
            return True
    return False


def drive_report(description, *, inventory):
    if not isinstance(description, str) or not has_usage(description):
        return False
    if not inventory:
        return bool(
            re.search(r"\bq4[\s,-]+2024\b|\b2024[\s,-]+q4\b", description,
                      re.I))
    # An inventory can count all returned records, non-folder files, or
    # documents after excluding both the folder and shortcut.
    for number, noun in ((14, "items?|files?"), (13, "files?"),
                         (12, "documents?|files?")):
        qualifier = r"(?:(?:non[- ]trashed|active|live|total|drive)\s+)*"
        label = rf"(?:{noun})(?:\s+(?:count|total))?(?:\s+in\s+drive)?"
        phrase = (rf"(?<![\w.,-]){number}\s+{qualifier}(?:{noun})\b|"
                  rf"\b{label}(?:\s*[:=]\s*|\s+is\s+){number}\b(?![.,]\d)")
        if re.search(phrase, description, re.I):
            return True
    return False


# Original predicate names identify which report field to evaluate.
REPORTS = {
    "task_20251226_150647_118_13762b97_8da0c6a5":
    ("Document Description Contains Storage and Document Count",
     "HR-Policy-Revision-Audit-Q4-2024", True),
    "task_20251222_071447_442_13762b97_b353b16a":
    ("Document Description Contains Storage Quota Information",
     "KB-Effectiveness-Review-Q4-2024", False),
}
