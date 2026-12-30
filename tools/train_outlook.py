"""Train the station outlook model and print its coefficients as JavaScript.

Ground truth: half-hourly METAR reports from Gdansk airport (EPGD), which note
actual precipitation and cloud. Only temperature, humidity and pressure are used
as inputs, so the result runs on the station's own readings.

    pip install numpy
    python tools/train_outlook.py CACHE_DIR

Paste the output over COEFFICIENTS in weather/outlook-model.js. The feature order
here must match featuresAt() in that file.
"""
import csv
import datetime as dt
import re
import sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from urllib.request import urlretrieve

import numpy as np

YEARS = range(2021, 2027)
TEST_FROM = 2025
LATITUDE, LONGITUDE = 54.38, 18.46
URL = (
    "https://mesonet.agron.iastate.edu/cgi-bin/request/asos.py?station=EPGD"
    "&data=tmpc&data=dwpc&data=wxcodes&data=metar&tz=Etc/UTC&format=onlycomma&latlon=no"
    "&missing=M&trace=T&report_type=3&report_type=4"
    "&year1={0}&month1=1&day1=1&year2={1}&month2=1&day2=1"
)
PRECIPITATION = re.compile(r"^[+-]?(SH|TS|FZ)?(RA|DZ|SN|SG|PL|GR|GS|UP)")
START = dt.datetime(YEARS[0], 1, 1)
N = (dt.datetime(YEARS[-1] + 1, 1, 1) - START).days * 48


def load(cache):
    cache.mkdir(parents=True, exist_ok=True)

    def download(year):
        path = cache / f"epgd-{year}.csv"
        if not path.exists():
            urlretrieve(URL.format(year, year + 1), path)
        return path

    temperature, dew_point, pressure, wet, cloudy = (np.full(N, np.nan) for _ in range(5))
    with ThreadPoolExecutor(2) as pool:
        paths = list(pool.map(download, YEARS))
    for path in paths:
        with open(path, newline="") as file:
            for row in csv.DictReader(file):
                i = round((dt.datetime.fromisoformat(row["valid"]) - START).total_seconds() / 1800)
                qnh = re.search(r" Q(\d{4})", row["metar"])
                if not 0 <= i < N or not qnh or "M" in (row["tmpc"], row["dwpc"]) or np.isfinite(pressure[i]):
                    continue
                temperature[i], dew_point[i] = float(row["tmpc"]), float(row["dwpc"])
                pressure[i] = int(qnh[1]) + 0.5  # METAR rounds QNH down
                wet[i] = any(PRECIPITATION.match(code) for code in row["wxcodes"].split())
                sky = re.findall(r" (CAVOK|NSC|NCD|SKC|FEW|SCT|BKN|OVC|VV)", row["metar"].split(" TEMPO")[0])
                if sky:
                    cloudy[i] = bool({"BKN", "OVC", "VV"} & set(sky))
    humidity = 100 * np.exp(17.625 * dew_point / (243.04 + dew_point) - 17.625 * temperature / (243.04 + temperature))
    return fill(temperature), fill(humidity), fill(pressure), wet, cloudy


def fill(values):
    """Interpolate gaps of up to two hours; leave longer ones missing."""
    known, index = np.isfinite(values), np.arange(N)
    result = np.interp(index, index[known], values[known])
    before = np.maximum.accumulate(np.where(known, index, -99))
    after = np.minimum.accumulate(np.where(known, index, N + 99)[::-1])[::-1]
    result[after - before > 5] = np.nan
    return result


def lag(values, steps):
    result = np.full(N, np.nan)
    result[steps:] = values[:-steps]
    return result


def rolling(values, function):
    result = np.full(N, np.nan)
    result[23:] = function(np.lib.stride_tricks.sliding_window_view(values, 24), axis=1)
    return result


def sun_and_season():
    day = np.arange(N) / 48 + 1
    hour = (np.arange(N) / 2) % 24
    year = 365.25
    declination = np.radians(-23.44) * np.cos(2 * np.pi * (day + 10) / year)
    b = 2 * np.pi * (day - 81) / year
    equation = 9.87 * np.sin(2 * b) - 7.53 * np.cos(b) - 1.5 * np.sin(b)
    angle = np.radians(15 * (hour + LONGITUDE / 15 + equation / 60 - 12))
    latitude = np.radians(LATITUDE)
    sine = np.sin(latitude) * np.sin(declination) + np.cos(latitude) * np.cos(declination) * np.cos(angle)
    return sine, np.cos(2 * np.pi * (day - 15) / year)


def build_features(temperature, humidity, pressure, sine, season):
    t, rh, p = ((x + lag(x, 1) + lag(x, 2)) / 3 for x in (temperature, humidity, pressure))
    sun = np.maximum(sine, 0)
    dp3, dt3 = p - lag(p, 6), t - lag(t, 6)
    spread = (rolling(t, np.max) - rolling(t, np.min)) / 5
    return np.column_stack([
        rh / 10, np.maximum(rh - 80, 0) / 10, np.maximum(rh - 92, 0) / 10,
        (p - 1013) / 10, dp3, np.maximum(-dp3, 0), (p - lag(p, 12)) / 2, (p - lag(p, 24)) / 4,
        (rh - lag(rh, 6)) / 10, (rh - lag(rh, 24)) / 10, rolling(rh, np.mean) / 10,
        dt3, spread, t / 10, season, sun,
        t / 10 * season, dt3 * sun, rh / 10 * season, rh / 10 * sun, spread * sun,
    ])


def fit(x, y):
    mean, deviation = x.mean(0), x.std(0)
    z = np.c_[np.ones(len(x)), (x - mean) / deviation]
    weights, ridge = np.zeros(z.shape[1]), np.eye(z.shape[1])
    ridge[0, 0] = 0
    for _ in range(12):
        p = 1 / (1 + np.exp(-z @ weights))
        weights += np.linalg.solve((z * (p * (1 - p))[:, None]).T @ z + ridge, z.T @ (y - p) - ridge @ weights)
    slopes = weights[1:] / deviation
    return np.r_[weights[0] - slopes @ mean, slopes]


def predict(x, weights):
    return 1 / (1 + np.exp(-weights[0] - x @ weights[1:]))


def auc(y, p):
    rank = np.empty(len(p))
    rank[np.argsort(p)] = np.arange(1, len(p) + 1)
    positive = y.sum()
    return (rank[y == 1].sum() - positive * (positive + 1) / 2) / positive / (len(y) - positive)


def main():
    temperature, humidity, pressure, wet, cloudy = load(Path(sys.argv[1]))
    sine, season = sun_and_season()
    x = build_features(temperature, humidity, pressure, sine, season)
    future = np.vstack([np.r_[wet[k:], np.full(k, np.nan)] for k in range(1, 7)])
    rain_next = np.where(np.isfinite(future).any(0), np.nan_to_num(future).max(0), np.nan)
    everywhere = np.ones(N, bool)
    day = sine > np.sin(np.radians(5))
    test = np.arange(N) >= (dt.datetime(TEST_FROM, 1, 1) - START).days * 48

    print("  const COEFFICIENTS = {")
    for name, y, mask in (
        ("rainNow", np.fmax(wet, lag(wet, 1)), everywhere),
        ("rainNext", rain_next, everywhere),
        ("cloudDay", cloudy, day),
        ("cloudNight", cloudy, ~day),
    ):
        usable = np.isfinite(x).all(1) & np.isfinite(y) & mask
        held_out = usable & test
        score = auc(y[held_out], predict(x[held_out], fit(x[usable & ~test], y[usable & ~test])))
        print(f"{name}: AUC {score:.3f} on {TEST_FROM}+ when trained on earlier years", file=sys.stderr)
        print(f"    {name}: [{', '.join(f'{value:.4g}' for value in fit(x[usable], y[usable]))}],")
    print("  };")


if __name__ == "__main__":
    main()
