from mirage.vfs.slack import SlackVFS


class LiveSlackVFS(SlackVFS):
    CONFIG_CLS = "mirage.vfs.slack:SlackConfig"
    # The mock can replace a post under the same channel, day, and timestamp.
    # Fetch message bodies on read so the verifier sees the current history.
    caches_reads = False
