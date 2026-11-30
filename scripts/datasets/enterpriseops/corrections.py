from copy import deepcopy

# These six pinned tasks use SQLite COUNT(*) with quoted integer expectations.
COUNT_TASKS = {
    "task_20260107_162554_472_accab84d_41d2e871",
    "task_20260108_160928_699_391f1eff_905701cb",
    "task_20260121_143201_590_1afb323a_5a03bf03",
    "task_20260121_145409_648_1afb323a_4e203caa",
    "task_20260121_150447_596_1afb323a_0a1e4085",
    "task_20260121_163208_054_1afb323a_7f40ee66",
}
GLOBEX = "task_20251201_164641_724_109c89c0_1b29acb9"
ACME = "task_20260106_192119_816_ad5a67e3_87a5a87c"
KLEIN = "task_20251210_002938_761_897c3e0b_f075229a"


def handover_checks():
    # The pinned seed ends at case 1232. These seven open cases belonged to
    # the departing contact when the task started.
    new_case = """account_id = 4 AND contact_id = 3 AND case_id > 1232
        AND priority = 'moderate'"""
    checks = [
        ("Open cases reassigned to Derek Blake", """
            SELECT COUNT(*) FROM customer_case
            WHERE case_id IN (77, 78, 82, 83, 93, 97, 98)
              AND account_id = 4 AND contact_id = 3
              AND state IN ('new', 'in_progress', 'pending')""", 7),
        ("No open case retains the former contact", """
            SELECT COUNT(*) FROM customer_case WHERE account_id = 4
              AND contact_id = 2
              AND state IN ('new', 'in_progress', 'pending')""", 0),
        ("Derek Blake is the sole active primary contact", """
            SELECT COUNT(*) FROM contact WHERE account_id = 4
              AND contact_id = 3
              AND is_primary = 1 AND active = 1 AND NOT EXISTS (
                  SELECT 1 FROM contact WHERE account_id = 4
                    AND contact_id <> 3 AND is_primary = 1)""", 1),
        ("Former primary contact deactivated", """
            SELECT COUNT(*) FROM contact WHERE account_id = 4
              AND contact_id = 2
              AND active = 0 AND is_primary = 0""", 1),
        ("Former portal user deactivated", """
            SELECT COUNT(*) FROM "user" WHERE user_id = 347 AND active = 0""",
         1),
        ("New handover case registered", f"""
            SELECT COUNT(*) = 1 AND MIN(state) = 'new' AS valid
            FROM customer_case WHERE {new_case}""", 1),
        ("Derek notified on the handover case", f"""
            SELECT COUNT(*) FROM notification
            WHERE email = 'derek.blake7@globex.com' AND type = 'update'
              AND case_id IN (SELECT case_id FROM customer_case
                              WHERE {new_case})""", 1),
    ]
    return [
        dict(verifier_type="database_state",
             name=name,
             gym_name="sn-csm-server",
             validation_config=dict(query=" ".join(sql.split()),
                                    expected_value=value,
                                    comparison_type="equals"))
        for name, sql, value in checks
    ]


def corrected_verifiers(task_id, original):
    if task_id == GLOBEX:
        return handover_checks()
    if task_id not in COUNT_TASKS | {ACME, KLEIN}:
        return None

    checks = deepcopy(original)
    if task_id in COUNT_TASKS:
        for check in checks:
            config = check["validation_config"]
            value = config["expected_value"]
            if (config["comparison_type"] != "equals"
                    or not isinstance(value, str) or not value.isdecimal()
                    or not config["query"].strip().upper().startswith(
                        "SELECT COUNT(*)")):
                raise ValueError(f"Unexpected count check in {task_id}")
            config["expected_value"] = int(value)
    elif task_id == ACME:
        check = checks[2]
        check["name"] = "Triage group had five other open cases"
        check["description"] = ("Count open cases in the receiving group "
                                "apart from incoming case 53.")
        check["validation_config"][
            "query"] = """SELECT COUNT(*) FROM customer_case
            WHERE assignment_group_id = 3 AND case_id <> 53
              AND state NOT IN ('closed', 'canceled', 'resolved')"""
    else:
        # Both simulators can start the timer while leaving the case new,
        # as requested. The original last check demanded an unnecessary update.
        checks.pop(8)
        state = checks[2]
        state["name"] = "Case remains in initial registration state"
        state["description"] = ("The newly registered case stays new "
                                "while its response timer runs.")
        config = state["validation_config"]
        config["query"] = config["query"].replace("state = 'in_progress'",
                                                  "state = 'new'")
        # The pinned seed includes an older case (1212) with the exact same
        # account, product and description. Scope every check to new cases.
        for check in checks:
            config = check["validation_config"]
            query = config["query"].strip().removesuffix(";")
            key = "cc.case_id" if "customer_case cc" in query else "case_id"
            config["query"] = f"{query} AND {key} > 1232;"
    return checks
