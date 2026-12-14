"""Bounded file operations shared by the private suite verifiers."""

import asyncio
from contextlib import aclosing


async def run_file_io(fn, *args, **kwargs):
    # A cancelled verifier must drain its file operation before closing the
    # stream or removing the private directory from under the worker.
    worker = asyncio.create_task(asyncio.to_thread(fn, *args, **kwargs))
    try:
        return await asyncio.shield(worker)
    except asyncio.CancelledError:
        await asyncio.gather(worker, return_exceptions=True)
        raise


async def copy_trial_file(view, source, dest, *, limit):
    """Return bytes seen, stopping before writing a chunk over the limit."""
    size = 0
    with dest.open("wb") as sink:
        async with aclosing(view.iter_file(source)) as chunks:
            async for chunk in chunks:
                size += len(chunk)
                if size > limit:
                    break
                await run_file_io(sink.write, chunk)
    return size
