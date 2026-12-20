"""Polite HTTPS downloads: one shared session, a clear User-Agent, timeouts, https only."""

from __future__ import annotations

from pathlib import Path

import requests

USER_AGENT = "RunwayDataPipeline/0.1 (+https://github.com/vipulpin/runway)"
TIMEOUT_SECONDS = 120


class DownloadError(RuntimeError):
    """A download failed. The message names the URL and the reason."""


_session: requests.Session | None = None


def session() -> requests.Session:
    global _session
    if _session is None:
        _session = requests.Session()
        _session.headers["User-Agent"] = USER_AGENT
    return _session


def get(url: str) -> requests.Response:
    """GET a URL (following redirects) or raise DownloadError."""
    if not url.startswith("https://"):
        raise DownloadError(f"refusing non-https URL: {url}")
    try:
        response = session().get(url, timeout=TIMEOUT_SECONDS)
        response.raise_for_status()
    except requests.RequestException as err:
        raise DownloadError(f"could not download {url}: {err}") from err
    return response


def save(url: str, dest: Path) -> tuple[Path, str]:
    """Download `url` to `dest`. Returns (dest, url) for the manifest."""
    dest.parent.mkdir(parents=True, exist_ok=True)
    dest.write_bytes(get(url).content)
    return dest, url
