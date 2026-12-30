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
  const pixelConditionLabel = document.getElementById("pixel-condition-label");
  const pixelTemperature = document.getElementById("pixel-temperature");
  const pixelOutlookSummary = document.getElementById("pixel-outlook-summary");
  const pixelOutlookDetail = document.getElementById("pixel-outlook-detail");
  const pixelScene = document.getElementById("pixel-scene");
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

    pixelMoonPhase.textContent = `Moon phase · ${phaseNames[phaseIndex]}`;
    return { name: phaseNames[phaseIndex], fraction };
  }

  function updateSolarScene(timestamp) {
    const moonPhase = updateMoonPhase(timestamp);
    const measuredAt = Date.parse(timestamp);
    const sunrise = solarEventTimestamp(timestamp, true);
    const sunset = solarEventTimestamp(timestamp, false);
    if (sunrise === null || sunset === null) {
      return { phase: "day", light: "Day", moon: moonPhase, sun: { x: 115, y: 38 } };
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
    return {
      phase,
      sun: { x: 90 + sunlightProgress * 60, y: 74 - Math.sin(sunlightProgress * Math.PI) * 36 },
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

  // Thresholds favour catching rain over avoiding false alarms: at 40%, about half of the alerts verify.
  function describeOutlook(outlook, temperature) {
    const percent = (value) => `${Math.round(value * 100)}%`;
    const snow = temperature <= 1;
    const precipitation = snow ? "Snow" : "Rain";

    let sky = outlook.cloud >= 0.5 ? 2 : outlook.cloud >= 0.25 ? 1 : 0;
    if (outlook.panelCharging) sky = Math.max(0, sky - 1);
    const skyText = ["mostly clear", "partly cloudy", "overcast"][sky];

    let condition = ["clear", "partly", "cloudy"][sky];
    let label = ["Mostly clear", "Partly cloudy", "Overcast"][sky];
    let summary = `${precipitation} looks unlikely in the next 3 hours (${percent(outlook.rainNext)} chance).`;
    if (outlook.rainNow >= 0.45) {
      condition = snow ? "snow" : "rain";
      label = `${precipitation} likely`;
      summary = `It may be ${snow ? "snowing" : "raining"} right now (${percent(outlook.rainNow)}), with a ${percent(outlook.rainNext)} chance of ${snow ? "snow" : "rain"} in the next 3 hours.`;
    } else if (outlook.rainNext >= 0.4) {
      condition = "rain-risk";
      label = `${precipitation} possible soon`;
      summary = `${precipitation} is possible in the next 3 hours (${percent(outlook.rainNext)} chance).`;
    } else if (outlook.rainNext >= 0.25) {
      summary = `Probably dry for the next 3 hours, but some ${snow ? "snow" : "rain"} cannot be ruled out (${percent(outlook.rainNext)} chance).`;
    }

    const signed = (value) => `${value < 0 ? "−" : "+"}${Math.abs(value).toFixed(1)}`;
    const detail = `Sky: probably ${skyText}${outlook.panelCharging ? ", the solar panel is charging" : ""}. ` +
      `Over 3 hours: pressure ${signed(outlook.pressureChange)} hPa, humidity ${signed(outlook.humidityChange)}%. ` +
      "Estimated from station readings; rain and cloud are not measured directly.";
    return { condition, label, summary, detail };
  }

  function updatePixelOutlook(latest, history) {
    const { phase, light, moon, sun } = updateSolarScene(latest.time);
    const outlook = window.WeatherOutlook.predict(history, latest);
    const { condition, label, summary, detail } = outlook
      ? describeOutlook(outlook, latest.temperature)
      : {
        condition: "partly",
        label: "Not enough data",
        summary: "Not enough station readings to estimate the next three hours.",
        detail: "The estimate needs about 13 hours of readings without long gaps."
      };

    window.PixelWeatherScene.update({
      condition,
      phase,
      intensity: outlook ? outlook.rainNow : 0,
      sun,
      moon: moon.fraction
    });
    pixelConditionLabel.textContent = `${light} · ${label}`;
    pixelTemperature.textContent = formatValue(latest.temperature, "temperature");
    pixelOutlookSummary.textContent = summary;
    pixelOutlookDetail.textContent = detail;
    pixelScene.setAttribute("aria-label", `${light} forest scene at the measurement time. Station estimate: ${label.toLowerCase()}. Moon phase: ${moon.name}. Rain and cloud are not measured directly.`);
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
      window.PixelWeatherScene.update({ condition: "partly", phase: "day", intensity: 0, sun: { x: 115, y: 38 } });
      pixelMoonPhase.textContent = "Moon phase unavailable";
      pixelConditionLabel.textContent = "Station data unavailable";
      pixelTemperature.textContent = "--";
      pixelOutlookSummary.textContent = "A weather trend could not be estimated because live readings are unavailable.";
      pixelOutlookDetail.textContent = "No external weather forecast is used.";
      pixelScene.setAttribute("aria-label", "Forest scene. Weather station readings are unavailable; no forecast is shown.");
      pixelHistoryPanel.hidden = true;
      telemetryNote.textContent = "The live endpoint could not be reached. Values and charts shown are the sample snapshot.";
      console.error("Could not refresh the weather dashboard:", error);
    }
  }

  refreshDashboard();
  window.setInterval(refreshDashboard, 5 * 60 * 1000);
})();
