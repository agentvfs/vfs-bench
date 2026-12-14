# Shared by CPython and Monty with the pinned evaluator's functions in scope.
import itertools
import unicodedata


def header_name(value):
    return unicodedata.normalize("NFKC", value).strip().lower()


def column_bindings(headers, columns):
    names = [header_name(column.gold_name) for column in columns]
    bound = {}
    for index, header in enumerate(headers):
        name = header_name(header)
        if not name or names.count(name) != 1:
            continue
        gold_index = names.index(name)
        if gold_index in bound:
            # Two columns claiming the same unique field are contradictory.
            return None
        bound[gold_index] = index
    return bound


def labeled_mapping(config, prediction, gold_path, upstream):
    bound = column_bindings(prediction.headers, config.columns)
    if bound is None:
        return None
    if all(upstream[g]["prediction_index"] == p for g, p in bound.items()):
        return upstream

    # A different valid mapping can exist for equal or rounded columns.
    # Re-evaluate only permutations of the remaining, unnamed fields.
    indices = range(len(config.columns))
    free = [i for i in indices if i not in bound]
    available = [i for i in indices if i not in bound.values()]
    gold = read_strict_csv(gold_path, participant_output=False)  # noqa: F821
    expected = normalize_gold_rows(gold, config)  # noqa: F821
    matrix = precompute_prediction_columns(prediction, config)  # noqa: F821
    for order in itertools.permutations(available):
        mapping = dict(bound)
        mapping.update(zip(free, order))
        permutation = tuple(mapping[i] for i in indices)
        rows = rows_for_permutation(  # noqa: F821
            matrix, permutation, len(prediction.rows))
        if rows is not None and relations_equal(  # noqa: F821
                expected,
                rows,
                order_sensitive=config.order_sensitive):
            return [
                dict(gold_index=i, prediction_index=mapping[i])
                for i in indices
            ]
    return None


def reviewed_result(*, config, prediction_path, gold_path):
    result = evaluate_task(  # noqa: F821
        config=config,
        prediction_path=prediction_path,
        gold_path=gold_path).to_dict()
    result["upstream_score"] = result["score"]
    if result["passed"] and len(config.columns) > 1:
        prediction = read_strict_csv(  # noqa: F821
            prediction_path, participant_output=True)
        mapping = labeled_mapping(config, prediction, gold_path,
                                  result["column_mapping"])
        result["column_mapping"] = mapping
        if mapping is None:
            result.update(passed=False,
                          score=0,
                          error_code="header_mismatch",
                          error="Values disagree with named columns")
    return result
