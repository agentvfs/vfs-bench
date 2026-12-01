OFFICE = ("officecli", "office")


def in_process_cli(name):
    # The release and the pinned checkout both accept the office provider.
    provider = "office" if name == "officecli" else name
    return {"cli": provider, "machine": "in_process"}
