import re

# Keep decimal points, fractions, signs and unit symbols attached to the
# number before normalizing prose. Avoid float rounding for long identifiers.
_QUANTITY = r'([+-]?[$£€]?(?:\.\d+|\d+(?:,\d{3})*(?:[./:]\d+)*)(?:\s*%)?)'
QUANTITY_MISMATCH = 'numeric value or unit differs'


def _quantity_parts(text):
    parts = re.split(_QUANTITY, text)
    for i, part in enumerate(parts):
        if i % 2 == 0:
            parts[i] = _normalize_str(part)  # noqa: F821 - port.py
        else:
            unit = '%' if part.endswith('%') else ''
            number = part.rstrip('%').rstrip().replace(',', '')
            if number.startswith('.'):
                number = '0' + number
            decimal = number.count('.') == 1
            if decimal and '/' not in number and ':' not in number:
                number = number.rstrip('0').rstrip('.')
            parts[i] = number + unit
    return parts


def _quantity_conflict(agent_args, oracle_args):
    original = _upstream_equality_checker  # noqa: F821 - port.py
    if 'content' not in oracle_args or not original(agent_args, oracle_args):
        return False
    # A bare amount can inherit a currency or percent unit from the
    # question. Leave that case for the usual semantic judge.
    expected = str(oracle_args['content']).strip()
    bare = expected.lstrip('$£€').rstrip('%')
    actual = str(agent_args['content'])
    return bare == expected or _quantity_parts(actual) != _quantity_parts(bare)


def _equality_checker(agent_args, oracle_args):
    for key, expected in oracle_args.items():
        if key not in agent_args:
            return False
        actual = agent_args[key]
        if str(actual) == str(expected):
            continue
        if key == 'content':
            if _quantity_parts(str(actual)) != _quantity_parts(str(expected)):
                return False
        elif normalize_arg(actual) != normalize_arg(expected):  # noqa: F821
            return False
    return True
