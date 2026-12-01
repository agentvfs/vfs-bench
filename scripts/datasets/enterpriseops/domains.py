import hashlib
import json
import zipfile

import pyarrow.parquet as pq

HF_REVISION = "c8e538eae8a6205294f0a86675fefdc1fac408f6"
GIT_REVISION = "271f2c357f763376997dfd16807fcde2474ae41b"


def source(state, path, target, url):
    with (state / path).open("rb") as stream:
        digest = hashlib.file_digest(stream, "sha256").hexdigest()
    return dict(target=target,
                role="fixture",
                sha256=digest,
                size=(state / path).stat().st_size,
                url=url,
                path="vfs-bench-2/state/enterpriseops/" + path)


def export_domains(state, port, release, asset, emit, encode):
    specs = {
        p.stem: json.loads(p.read_bytes())
        for p in (port / "tools").glob("*.json")
    }
    archive = source(
        state, "src/gym_dbs.zip", "mock/seeds.zip",
        "https://raw.githubusercontent.com/ServiceNow/EnterpriseOps-Gym/"
        f"{GIT_REVISION}/gym_dbs.zip")
    with zipfile.ZipFile(state / "src/gym_dbs.zip") as seeds:
        members = set(seeds.namelist())
    rows, pins, missing_tools = [], {}, {}
    domains = ("calendar", "drive", "email", "hr", "hybrid", "itsm", "teams")
    for domain in domains:
        path = state / "hf/oracle" / f"{domain}.parquet"
        table = source(
            state, f"hf/oracle/{path.name}", "mock/tasks.parquet",
            "https://huggingface.co/datasets/ServiceNow-AI/EnterpriseOps-Gym/"
            f"resolve/{HF_REVISION}/oracle/{domain}-00000-of-00001.parquet")
        pins[domain] = table["sha256"]
        for row in pq.read_table(path).to_pylist():
            slug = row["task_id"]
            configs = json.loads(row["gym_servers_config"])
            names = [cfg["mcp_server_name"] for cfg in configs]
            known = {t["name"] for name in names for t in specs[name]["tools"]}
            missing = sorted(set(row["selected_tools"]) - known)
            if missing:
                missing_tools[slug] = missing
            checks = json.loads(row["verifiers"])
            if not checks or any(v["verifier_type"] != "database_state" or (
                    v.get("gym_name") and v["gym_name"] not in names)
                                 for v in checks):
                raise ValueError(f"Unsupported verifier in {slug}")
            if any(cfg["seed_database_file"] not in members
                   for cfg in configs):
                raise ValueError(f"Missing database in {slug}")
            manifest = dict(schema_version=1,
                            dataset="enterpriseops",
                            id=slug,
                            upstream_revision=HF_REVISION,
                            domain=domain,
                            services=names,
                            agent_timeout_sec=1800,
                            verifier_timeout_sec=600,
                            assets=[
                                asset("prompt/system.md", "system_prompt",
                                      row["system_prompt"].encode())
                            ],
                            source_assets=[table, archive])
            path_in_release = f"tasks/{slug}/manifest.json"
            emit(release / path_in_release, encode(manifest))
            rows.append(
                json.dumps(dict(id=slug,
                                upstream_id=slug,
                                domain=domain,
                                manifest=path_in_release,
                                system_prompt_file="prompt/system.md",
                                instruction=row["user_prompt"]),
                           ensure_ascii=False))
    return rows, dict(seeds=archive["sha256"], domains=pins), missing_tools
