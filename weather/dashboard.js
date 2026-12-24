(() => {
  const endpoint = document.querySelector('meta[name="weather-api-url"]').content.trim();
  if (!endpoint) return;

  const fields = {
    temperature: { digits: 1, unit: "°C" },
    humidity: { digits: 1, unit: "%" },
    pressure: { digits: 1, unit: "hPa" },
    battery: { digits: 2, unit: "V" }
  };
  const stationLocation = { latitude: 54.38, longitude: 18.46 };
  const snapshotLabel = document.querySelector(".snapshot-label");
  const snapshotText = document.querySelector(".snapshot-text");
  const telemetryNote = document.getElementById("telemetry-note");
  const pixelWeatherCard = document.querySelector(".pixel-weather-card");
  const pixelSun = document.getElementById("pixel-sun");
  const pixelMoonLitPath = document.getElementById("pixel-moon-lit-path");
  const pixelMoonClipPath = document.getElementById("pixel-moon-clip-path");
  const pixelConditionLabel = document.getElementById("pixel-condition-label");
  const pixelTemperature = document.getElementById("pixel-temperature");
  const pixelOutlookSummary = document.getElementById("pixel-outlook-summary");
  const pixelOutlookDetail = document.getElementById("pixel-outlook-detail");
  const pixelSceneDescription = document.getElementById("pixel-scene-description");
  const pixelMoonPhase = document.getElementById("pixel-moon-phase");
  const pixelHistoryPanel = document.getElementById("pixel-history");
  const pixelTemperatureHistory = document.getElementById("pixel-temperature-history");

  function isValidReading(reading) {
    return reading &&
      typeof reading.time === "string" &&
      !Number.isNaN(Date.parse(reading.time)) &&
      Object.keys(fields).every((field) => Number.isFinite(reading[field]));
  }

  function formatValue(value, field) {
    return Number(value).toFixed(fields[field].digits);
  }

  function updateCurrentReadings(reading) {
    Object.keys(fields).forEach((field) => {
      const value = document.querySelector(`.reading[data-field="${field}"] strong`);
      value.textContent = formatValue(reading[field], field);
    });
  }

  function pressureTrend(history, latest) {
    const latestTime = Date.parse(latest.time);
    const targetTime = latestTime - 3 * 60 * 60 * 1000;
    const baseline = history.reduce((closest, reading) => {
      const readingTime = Date.parse(reading.time);
      if (readingTime >= latestTime) return closest;
      return !closest || Math.abs(readingTime - targetTime) < Math.abs(Date.parse(closest.time) - targetTime)
        ? reading
        : closest;
    }, null);

    if (!baseline) return null;
    const elapsedHours = (latestTime - Date.parse(baseline.time)) / (60 * 60 * 1000);
    if (elapsedHours < 1.5 || elapsedHours > 4.5) return null;
    return (latest.pressure - baseline.pressure) / elapsedHours * 3;
  }

  // NOAA's solar-event approximation returns UTC times, so CET and CEST need no manual offset.
  function solarEventTimestamp(timestamp, isSunrise) {
    const date = new Date(timestamp);
    const year = date.getUTCFullYear();
    const month = date.getUTCMonth();
    const day = date.getUTCDate();
    const dayOfYear = Math.floor((Date.UTC(year, month, day) - Date.UTC(year, 0, 0)) / 86400000);
    const longitudeHour = stationLocation.longitude / 15;
    const approximateTime = dayOfYear + ((isSunrise ? 6 : 18) - longitudeHour) / 24;
    const meanAnomaly = 0.9856 * approximateTime - 3.289;
    const radians = (degrees) => degrees * Math.PI / 180;
    const degrees = (radiansValue) => radiansValue * 180 / Math.PI;
    const trueLongitude = (meanAnomaly +
      1.916 * Math.sin(radians(meanAnomaly)) +
      0.02 * Math.sin(2 * radians(meanAnomaly)) +
      282.634 + 360) % 360;
    const ascension = (degrees(Math.atan(0.91764 * Math.tan(radians(trueLongitude)))) + 360) % 360;
    const longitudeQuadrant = Math.floor(trueLongitude / 90) * 90;
    const ascensionQuadrant = Math.floor(ascension / 90) * 90;
    const rightAscension = (ascension + longitudeQuadrant - ascensionQuadrant) / 15;
    const sinDeclination = 0.39782 * Math.sin(radians(trueLongitude));
    const cosDeclination = Math.cos(Math.asin(sinDeclination));
    const cosHourAngle = (
      Math.cos(radians(90.833)) - sinDeclination * Math.sin(radians(stationLocation.latitude))
    ) / (cosDeclination * Math.cos(radians(stationLocation.latitude)));
    if (cosHourAngle < -1 || cosHourAngle > 1) return null;

    const hourAngle = degrees(Math.acos(cosHourAngle));
    const localMeanTime = (isSunrise ? 360 - hourAngle : hourAngle) / 15 +
      rightAscension - 0.06571 * approximateTime - 6.622;
    const utcHour = (localMeanTime - longitudeHour + 48) % 24;
    return Date.UTC(year, month, day) + utcHour * 60 * 60 * 1000;
  }

  function updateMoonPhase(timestamp) {
    const synodicMonth = 29.530588853 * 24 * 60 * 60 * 1000;
    const knownNewMoon = Date.UTC(2000, 0, 6, 18, 14);
    const age = ((Date.parse(timestamp) - knownNewMoon) % synodicMonth + synodicMonth) % synodicMonth;
    const fraction = age / synodicMonth;
    const waxing = fraction < 0.5;
    const angle = fraction * Math.PI * 2;
    const rawTerminator = waxing ? Math.cos(angle) : -Math.cos(angle);
    const terminator = Math.abs(rawTerminator) < 1e-8 ? 0 : rawTerminator;
    const phaseIndex = Math.floor((fraction * 8 + 0.5) % 8);
    const phaseNames = [
      "New moon",
      "Waxing crescent",
      "First quarter",
      "Waxing gibbous",
      "Full moon",
      "Waning gibbous",
      "Last quarter",
      "Waning crescent"
    ];

    const center = 26;
    const radius = 25;
    const terminatorSweep = terminator > 0 ? 0 : 1;
    const terminatorArc = terminator === 0
      ? `L ${center} ${center - radius}`
      : `A ${Math.abs(terminator) * radius} ${radius} 0 0 ${terminatorSweep} ${center} ${center - radius}`;
    const path = `M ${center} ${center - radius} A ${radius} ${radius} 0 0 ${waxing ? 1 : 0} ${center} ${center + radius} ${terminatorArc} Z`;
    pixelMoonLitPath.setAttribute("d", path);
    pixelMoonClipPath.setAttribute("d", path);

    pixelMoonPhase.textContent = `Moon phase · ${phaseNames[phaseIndex]}`;
    return phaseNames[phaseIndex];
  }

  function updateSolarScene(timestamp) {
    const moonPhase = updateMoonPhase(timestamp);
    const measuredAt = Date.parse(timestamp);
    const sunrise = solarEventTimestamp(timestamp, true);
    const sunset = solarEventTimestamp(timestamp, false);
    if (sunrise === null || sunset === null) {
      pixelWeatherCard.dataset.phase = "day";
      return { light: "Day", moon: moonPhase };
    }

    const hour = 60 * 60 * 1000;
    let phase;
    if (measuredAt < sunrise - hour || measuredAt >= sunset + 1.5 * hour) {
      phase = "night";
    } else if (measuredAt < sunrise + 0.75 * hour) {
      phase = "dawn";
    } else if (measuredAt < sunset - hour) {
      phase = "day";
    } else if (measuredAt < sunset + 0.33 * hour) {
      phase = "sunset";
    } else {
      phase = "dusk";
    }

    const sunlightProgress = Math.max(0, Math.min(1, (measuredAt - sunrise) / (sunset - sunrise)));
    const sunX = 225 + sunlightProgress * 125;
    const sunY = 180 - Math.sin(sunlightProgress * Math.PI) * 125;
    pixelWeatherCard.dataset.phase = phase;
    pixelSun.setAttribute("transform", `translate(${sunX.toFixed(1)} ${sunY.toFixed(1)})`);
    return {
      light: {
        dawn: "Sunrise",
        day: "Day",
        sunset: "Sunset",
        dusk: "Twilight",
        night: "Night"
      }[phase],
      moon: moonPhase
    };
  }

  function updatePixelOutlook(latest, history) {
    const { light, moon } = updateSolarScene(latest.time);
    const pressureChange = pressureTrend(history, latest);
    const humidity = latest.humidity;
    const humidityText = `${formatValue(humidity, "humidity")}%`;
    let condition = "steady";
    let label = "No strong signal";
    let summary;
    let detail;

    if (pressureChange !== null && pressureChange <= -1.5 && humidity >= 80) {
      condition = "rain-risk";
      label = "Unsettled";
      summary = `Pressure is falling (${pressureChange.toFixed(1)} hPa per 3 hours); unsettled weather may be developing.`;
      detail = `Humidity is ${humidityText}. The station does not measure rainfall or wind, so rain cannot be confirmed.`;
    } else if (pressureChange !== null && pressureChange <= -1.5) {
      condition = "cloudy";
      label = "Pressure falling";
      summary = `Pressure is falling (${pressureChange.toFixed(1)} hPa per 3 hours); conditions may become unsettled.`;
      detail = `Humidity is ${humidityText}. This indicates a trend, not a confirmed change in sky or rainfall.`;
    } else if (humidity >= 90) {
      condition = "damp";
      label = "Very humid";
      summary = "Very humid air; damp or misty conditions are possible.";
      detail = pressureChange !== null
        ? `Pressure changed by ${pressureChange.toFixed(1)} hPa per 3 hours. Humidity alone cannot confirm fog.`
        : "Not enough readings to estimate a pressure trend. Humidity alone cannot confirm fog.";
    } else if (pressureChange !== null && pressureChange >= 1.5) {
      condition = "improving";
      label = "Pressure rising";
      summary = `Pressure is rising (${pressureChange.toFixed(1)} hPa per 3 hours); conditions may be stabilising.`;
      detail = `Humidity is ${humidityText}. The station does not measure cloud cover, rainfall or wind.`;
    } else {
      label = "Conditions stable";
      summary = pressureChange !== null
        ? "No strong short-term change in station pressure."
        : "Not enough readings yet to estimate a pressure trend.";
      detail = pressureChange !== null
        ? `Pressure changed by ${pressureChange.toFixed(1)} hPa per 3 hours. The station does not measure cloud cover, rainfall or wind.`
        : "This is an indication, not a forecast; more station readings are needed.";
    }

    const sceneCondition = {
      Unsettled: "an unsettled trend",
      "Pressure falling": "falling pressure",
      "Very humid": "very humid air",
      "Pressure rising": "rising pressure",
      "Conditions stable": "stable conditions"
    }[label];
    pixelWeatherCard.dataset.condition = condition;
    pixelConditionLabel.textContent = `${light} · ${label}`;
    pixelTemperature.textContent = formatValue(latest.temperature, "temperature");
    pixelOutlookSummary.textContent = summary;
    pixelOutlookDetail.textContent = detail;
    pixelSceneDescription.textContent = `${light} forest scene at the measurement time. Station indication: ${sceneCondition}. Moon phase: ${moon}. Rainfall is not measured.`;
  }

  function updatePixelTemperatureHistory(history, latest) {
    const samples = history.slice();
    if (!samples.some((reading) => reading.time === latest.time)) samples.push(latest);

    const latestTime = Date.parse(latest.time);
    const buckets = Array.from({ length: 24 }, () => []);
    samples.forEach((reading) => {
      const hoursAgo = (latestTime - Date.parse(reading.time)) / (60 * 60 * 1000);
      if (hoursAgo >= 0 && hoursAgo < 24) {
        buckets[23 - Math.floor(hoursAgo)].push(reading.temperature);
      }
    });

    const hourlyValues = buckets.map((values) => values.length
      ? values.reduce((sum, value) => sum + value, 0) / values.length
      : null);
    const presentValues = hourlyValues.filter((value) => value !== null);
    const minimum = Math.min(...presentValues);
    const maximum = Math.max(...presentValues);
    const span = maximum - minimum;
    const grid = pixelTemperatureHistory.querySelector(".pixel-history-grid");
    pixelTemperatureHistory.replaceChildren(grid);

    hourlyValues.forEach((value, index) => {
      if (value === null) return;
      const height = span ? 7 + (value - minimum) / span * 54 : 34;
      const bar = document.createElementNS("http://www.w3.org/2000/svg", "rect");
      bar.setAttribute("x", (16 + index / 23 * 728).toFixed(1));
      bar.setAttribute("y", (79 - height).toFixed(1));
      bar.setAttribute("width", "14");
      bar.setAttribute("height", height.toFixed(1));
      bar.setAttribute("class", index === 23 ? "pixel-history-bar is-current" : "pixel-history-bar");
      bar.setAttribute("aria-hidden", "true");
      pixelTemperatureHistory.append(bar);
    });

    pixelHistoryPanel.hidden = false;
  }

  function updateChart(field, history) {
    const panel = document.querySelector(`.chart-panel[data-field="${field}"]`);
    const svg = panel.querySelector("svg");
    const values = history.map((reading) => reading[field]);
    const minimum = Math.min(...values);
    const maximum = Math.max(...values);
    const span = maximum - minimum || 1;
    const left = 16;
    const right = 624;
    const top = 18;
    const bottom = 168;
    const points = history.map((reading, index) => {
      const x = history.length === 1 ? (left + right) / 2 : left + index / (history.length - 1) * (right - left);
      const y = bottom - (reading[field] - minimum) / span * (bottom - top);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    });

    const line = svg.querySelector(".chart-line");
    line.setAttribute("points", points.join(" "));
    svg.querySelector(".chart-area").setAttribute(
      "points",
      `${left},${bottom} ${points.join(" ")} ${right},${bottom}`
    );
    const marker = svg.querySelector(".chart-point");
    if (history.length === 1) {
      const [x, y] = points[0].split(",");
      const point = marker || document.createElementNS("http://www.w3.org/2000/svg", "circle");
      point.classList.add("chart-point");
      point.setAttribute("cx", x);
      point.setAttribute("cy", y);
      point.setAttribute("r", "4");
      point.setAttribute("fill", getComputedStyle(line).stroke);
      point.setAttribute("aria-hidden", "true");
      if (!marker) svg.append(point);
    } else if (marker) {
      marker.remove();
    }
    svg.setAttribute("aria-label", `${field} trend over the last 24 hours`);
    panel.querySelector(".range-min").textContent = `Min ${formatValue(minimum, field)} ${fields[field].unit}`;
    panel.querySelector(".range-max").textContent = `Max ${formatValue(maximum, field)} ${fields[field].unit}`;
  }

  function displayUpdateTime(timestamp) {
    return new Date(timestamp).toLocaleTimeString("en-GB", {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      timeZone: "Europe/Warsaw",
      timeZoneName: "short"
    });
  }

  async function refreshDashboard() {
    try {
      const url = new URL(endpoint);
      url.searchParams.set("hours", "24");
      const response = await fetch(url, {
        headers: { Accept: "application/json" },
        cache: "no-store"
      });

      if (!response.ok) throw new Error(`Weather API returned HTTP ${response.status}`);
      const payload = await response.json();
      if (!isValidReading(payload.latest) || !Array.isArray(payload.history) || payload.history.length === 0) {
        throw new Error("Weather API returned no valid readings");
      }

      const history = payload.history
        .filter(isValidReading)
        .sort((a, b) => Date.parse(a.time) - Date.parse(b.time));
      if (history.length === 0) throw new Error("Weather API returned no valid history");

      updateCurrentReadings(payload.latest);
      Object.keys(fields).forEach((field) => updateChart(field, history));
      updatePixelOutlook(payload.latest, history);
      updatePixelTemperatureHistory(history, payload.latest);
      snapshotLabel.classList.remove("is-error");
      snapshotLabel.classList.add("is-live");
      snapshotText.textContent = `Latest reading · ${displayUpdateTime(payload.latest.time)}`;
      telemetryNote.textContent = "Live readings from the station. The dashboard refreshes automatically and displays the most recent 24 hours.";
    } catch (error) {
      snapshotLabel.classList.remove("is-live");
      snapshotLabel.classList.add("is-error");
      snapshotText.textContent = "Live data unavailable · showing sample snapshot";
      pixelWeatherCard.dataset.condition = "steady";
      pixelWeatherCard.dataset.phase = "day";
      pixelSun.setAttribute("transform", "translate(380 65)");
      pixelMoon.replaceChildren();
      pixelMoonPhase.textContent = "Moon phase unavailable";
      pixelConditionLabel.textContent = "Station data unavailable";
      pixelTemperature.textContent = "--";
      pixelOutlookSummary.textContent = "A weather trend could not be estimated because live readings are unavailable.";
      pixelOutlookDetail.textContent = "No external weather forecast is used.";
      pixelSceneDescription.textContent = "Weather station readings are unavailable; no forecast is shown.";
      pixelHistoryPanel.hidden = true;
      telemetryNote.textContent = "The live endpoint could not be reached. Values and charts shown are the sample snapshot.";
      console.error("Could not refresh the weather dashboard:", error);
    }
  }

  refreshDashboard();
  window.setInterval(refreshDashboard, 5 * 60 * 1000);
})();
