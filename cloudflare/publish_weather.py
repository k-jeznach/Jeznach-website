import json
import math
import os
import sys
from urllib.error import HTTPError, URLError
from urllib.parse import quote, urlsplit
from urllib.request import HTTPRedirectHandler, Request, build_opener, urlopen


FIELDS = ("temperature", "humidity", "pressure", "battery")
LOCAL_API_BASE = os.environ.get("WEATHER_LOCAL_API_BASE", "http://127.0.0.1:5000").rstrip("/")


class RejectRedirects(HTTPRedirectHandler):
    def redirect_request(self, request, response, code, message, headers, new_url):
        return None


worker_opener = build_opener(RejectRedirects())


def fetch_latest(field):
    request = Request(
        f"{LOCAL_API_BASE}/api/{quote(field)}",
        headers={"Accept": "application/json"}
    )
    with urlopen(request, timeout=15) as response:
        points = json.load(response)

    if not isinstance(points, list) or not points:
        raise ValueError(f"No data returned for {field}")

    point = points[-1]
    if not isinstance(point, dict) or not isinstance(point.get("time"), str):
        raise ValueError(f"Invalid latest point returned for {field}")

    try:
        value = float(point["value"])
    except (KeyError, TypeError, ValueError) as error:
        raise ValueError(f"Invalid value returned for {field}") from error

    if not math.isfinite(value):
        raise ValueError(f"Non-finite value returned for {field}")

    return point["time"], value


def main():
    ingest_url = os.environ.get("WEATHER_INGEST_URL", "").strip()
    ingest_token = os.environ.get("WEATHER_INGEST_TOKEN", "").strip()
    parsed_ingest_url = urlsplit(ingest_url)

    if (
        parsed_ingest_url.scheme != "https" or
        not parsed_ingest_url.hostname or
        not parsed_ingest_url.hostname.endswith(".workers.dev") or
        parsed_ingest_url.username or
        parsed_ingest_url.password
    ):
        raise ValueError("WEATHER_INGEST_URL must be an HTTPS workers.dev URL without embedded credentials")
    if not ingest_token:
        raise ValueError("WEATHER_INGEST_TOKEN is required")

    points = {field: fetch_latest(field) for field in FIELDS}
    timestamps = {point[0] for point in points.values()}
    if len(timestamps) != 1:
        raise ValueError("Weather fields do not share the same measurement timestamp")

    observed_at = timestamps.pop()
    payload = {
        "observedAt": observed_at,
        **{field: points[field][1] for field in FIELDS}
    }
    request = Request(
        ingest_url,
        data=json.dumps(payload, allow_nan=False).encode("utf-8"),
        headers={
            "Authorization": f"Bearer {ingest_token}",
            "Content-Type": "application/json",
            "Accept": "application/json",
            "User-Agent": "JeznachWeatherPublisher/1.0"
        },
        method="POST"
    )

    try:
        with worker_opener.open(request, timeout=20) as response:
            result = json.load(response)
    except HTTPError as error:
        raise RuntimeError(f"Weather Worker rejected the reading (HTTP {error.code})") from error
    except URLError as error:
        raise RuntimeError(f"Could not reach the Weather Worker: {error.reason}") from error

    if not isinstance(result, dict) or result.get("ok") is not True:
        raise RuntimeError("Weather Worker returned an unexpected response")

    outcome = "already published" if result.get("duplicate") else "published"
    print(f"Reading {observed_at}: {outcome}")


if __name__ == "__main__":
    try:
        main()
    except (OSError, ValueError, RuntimeError) as error:
        print(f"Weather publisher failed: {error}", file=sys.stderr)
        sys.exit(1)
