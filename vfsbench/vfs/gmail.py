from mirage.vfs.gmail import GmailVFS


class LiveGmailVFS(GmailVFS):
    CONFIG_CLS = "mirage.vfs.gmail:GmailConfig"
    # Read bodies from the mock so each delivered read has a verifier event.
    # Mirage can still reuse directory entries within a fresh listing.
    caches_reads = False
