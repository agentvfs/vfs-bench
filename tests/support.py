import os
from contextlib import asynccontextmanager
from unittest.mock import patch

from aiohttp.test_utils import TestServer
from vfsbench import TrialConfig
from vfsbench._mock_server import Registry, application


@asynccontextmanager
async def mock_controller():
    """Start a private controller for one test and all its trials."""
    with patch.dict(os.environ, {"VFSBENCH_SERVER_TOKEN": "test"}):
        async with TestServer(application("test", Registry())) as server:
            yield TrialConfig(server_url=str(server.make_url("/")))
