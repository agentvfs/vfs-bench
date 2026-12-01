from ._enterpriseops_reports import REPORTS, drive_report


def passed(actual, check, *, upstream=False):
    if check.get("comparison_type") == "drive_report":
        return drive_report(actual, inventory=check["inventory"])
    expected = check.get("expected_value")
    if (not upstream and check.get("comparison_type", "equals")
            in {"equals", "greater_than", "less_than"} and type(actual) is int
            and isinstance(expected, str) and expected.isdecimal()):
        expected = int(expected)
    try:
        match check.get("comparison_type", "equals"):
            case "equals":
                return actual == expected
            case "greater_than":
                return actual > expected
            case "less_than":
                return actual < expected
            case "contains":
                return expected in str(actual)
    except TypeError:
        return False
    return False


def corrected_checks(task_id, original):
    # These two hybrid rows assign ITSM checks to a different simulator.
    reroute = {
        "task_20251222_113047_572_64a4ebb9_cd2083a8": (0, ),
        "task_20251222_120551_813_1628b966_8e21a82f": (0, 2)
    }
    if task_id in reroute:
        return [{
            **v, "gym_name": "gym-itsm-mcp"
        } if i in reroute[task_id] else v for i, v in enumerate(original)]
    if task_id == "task_20251212_172511_458_e6427839_47076c15":
        # The upstream repository's revised ITSM case contains the first two
        # checks. The Hub row repeats them four times, with a nonexistent
        # incident_sla column in its final copy.
        return original[:2]
    if task_id == "task_20251205_032409_945_0a0bf089_61f5be29":
        # Calendar stores local wall times and event reminders separately.
        event = """FROM events e
            JOIN calendars c ON e.calendar_id=c.calendar_id
            WHERE c.summary='Product Rollouts' AND c.user_id='bob_developer'
            AND e.summary='Q1 Launch Readiness Review' AND
            ((datetime(e.start_datetime)='2026-01-15 10:00:00' AND
              datetime(e.end_datetime)='2026-01-15 12:00:00'
              AND e.start_timezone='America/Los_Angeles'
              AND e.end_timezone='America/Los_Angeles')
             OR (datetime(e.start_datetime)='2026-01-15 18:00:00' AND
               datetime(e.end_datetime)='2026-01-15 20:00:00' AND
               (e.start_timezone IN ('UTC','Etc/UTC')
                OR e.start_datetime LIKE '%-08:00')))"""
        queries = [
            original[0]["validation_config"]["query"],
            "SELECT COUNT(*) " + event, "SELECT COUNT(*) " + event +
            """ AND EXISTS (SELECT 1 FROM reminders r
                      WHERE r.event_id=e.event_id AND r.method='popup'
                        AND r.minutes=20)"""
        ]
        return [{
            **v, "validation_config": {
                **v["validation_config"], "query": query
            }
        } for v, query in zip(original, queries, strict=True)]
    if task_id == "task_20251225_074839_957_701c5774_eef4d0c4":
        corrected = []
        for v in original:
            ch = v["validation_config"]
            if v["name"] == "Check that the filter created correctly":
                query = ch["query"]
                for field in ("to", "subject"):
                    query = query.replace(
                        f"json_extract(f.criteria_json, '$.{field}') = '*'",
                        f"COALESCE(json_extract(f.criteria_json, '$.{field}'),"
                        " '') IN ('', '*')")
                ch = {**ch, "query": query}
            corrected.append({**v, "validation_config": ch})
        return corrected
    if task_id == "task_20251130_105156_866_0a0bf089_eef6d2ed":
        corrected = list(original)
        for i, (role, recipients) in enumerate(
            (("reader", "'bob.smith@techcorp.com','carol.white@techcorp.com'"),
             ("writer", "'dave.brown@techcorp.com'")), 2):
            query = ("SELECT COUNT(DISTINCT s.value) FROM acls a "
                     "JOIN scopes s ON a.scope_id=s.id "
                     "WHERE a.calendar_id='alice-primary' "
                     f"AND a.role='{role}' AND s.type='user' "
                     f"AND s.value IN ({recipients})")
            corrected[i] = {
                **original[i], "validation_config": {
                    **original[i]["validation_config"], "query": query
                }
            }
        return corrected
    if task_id == "task_20260122_024556_370_38405923_1a174d84":
        # The two calendar grantees were never named as event attendees.
        return [v for v in original if v["name"] != "Attendees Added"]
    if task_id == "task_20251204_101148_724_701c5774_7cb6254a":
        # Verify the recipient, subject and labels on a single sent message.
        message = """FROM messages m
            JOIN message_parts mp ON mp.message_id=m.id
            WHERE m.user_id='user_001' AND EXISTS (
              SELECT 1 FROM message_labels sent
              JOIN labels l ON l.id=sent.label_id WHERE sent.message_id=m.id
              AND l.type='system' AND lower(l.name)='sent')
            AND EXISTS (SELECT 1 FROM message_headers h
              WHERE h.message_part_id=mp.id AND lower(h.name)='to'
              AND lower(h.value)='carol@university.edu')
            AND EXISTS (SELECT 1 FROM message_headers h
              WHERE h.message_part_id=mp.id AND lower(h.name)='subject'
              AND h.value='My university trip')"""
        corrected = []
        for v in original:
            name = v["name"]
            ch = v["validation_config"]
            if "new message is sent and has a new label" in name:
                ch = {
                    **ch, "query":
                    "SELECT COUNT(DISTINCT m.id) " + message +
                    " AND EXISTS (SELECT 1 FROM message_labels ml "
                    "JOIN labels l ON l.id=ml.label_id "
                    "WHERE ml.message_id=m.id AND l.name='University Staff')",
                    "expected_value":
                    1
                }
            elif "message is sent to the carol" in name:
                ch = {
                    **ch, "query": "SELECT COUNT(DISTINCT m.id) " + message,
                    "expected_value": 1
                }
            corrected.append({**v, "validation_config": ch})
        return corrected
    if task_id in REPORTS:
        name, document, inventory = REPORTS[task_id]
        query = (f"SELECT description FROM files WHERE name='{document}' "
                 "AND mime_type='application/vnd.google-apps.document' "
                 "AND trashed=false")
        return [{
            **v, "validation_config": {
                "query": query,
                "comparison_type": "drive_report",
                "inventory": inventory
            }
        } if v["name"] == name else v for v in original]
    return original


def score(states, checks, default, *, upstream=False):
    results = {}
    for i, verifier in enumerate(checks):
        check = verifier["validation_config"]
        value = states[verifier.get("gym_name") or default][check["query"]]
        label = verifier.get("name") or f"verifier_{i+1}"
        if "error" in value and not upstream:
            raise RuntimeError(
                f"EnterpriseOps verifier {label}: {value['error']}")
        if label in results and not upstream:
            label = f"{label} [check {i+1}]"
        results[label] = "value" in value and passed(
            value["value"], check, upstream=upstream)
    return dict(reward=int(bool(results) and all(results.values())),
                checks=results,
                verifiers=len(results),
                verifiers_passed=sum(results.values()))
