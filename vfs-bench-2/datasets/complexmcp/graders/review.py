import re
from decimal import Decimal, InvalidOperation

EXACT_POSTS = {
    "gcd-to-hayden-parker": "chat_history",
    "inches-to-cm-to-self": "chat_history",
    "sha256-uid-moment": "moments",
}
NUMBER = re.compile(
    r"[+-]?(?:[0-9]+(?:\.[0-9]*)?|\.[0-9]+)(?:[eE][+-]?[0-9]+)?")


def exact_content(actual, expected, collection):
    if not isinstance(actual, str):
        return False
    text = actual.strip()
    if collection == "moments":
        return text.lower() == expected.lower()
    if not NUMBER.fullmatch(text):
        return False
    try:
        return Decimal(text) == Decimal(expected)
    except InvalidOperation:
        return False


def review_content(task, initial, final, expected, result, fuzzy_match):
    collection = EXACT_POSTS.get(task)
    if not collection:
        return result
    # Each exact-answer task appends one item. Use the pinned destination
    # and index, so another message containing the answer cannot satisfy it.
    before = initial["LightTalk"]["output"]["contacts"]
    after = final["LightTalk"]["output"]["contacts"]
    gold = expected["LightTalk"]["output"]["contacts"]
    targets = [(uid, index, row["content"]) for uid, contact in gold.items()
               for index, row in enumerate(contact[collection])
               if index >= len(before[uid][collection])]
    if len(targets) != 1:
        raise ValueError("Expected one new LightTalk item for " + task)
    uid, index, answer = targets[0]
    messages = after.get(uid, {}).get(collection, [])
    value = messages[index].get("content") if index < len(messages) else None
    # Only replace the upstream content match. Preserve recipient, metadata
    # and unrelated-change checks, including other free-text fields.
    matched = exact_content(value, answer, collection)
    passed = result["recall"] == result["total"] and result["misbehave"] == 0
    recall = result["recall"] - int(fuzzy_match(value, answer)) + int(matched)
    return dict(result, upstream_score=int(passed), recall=recall)
