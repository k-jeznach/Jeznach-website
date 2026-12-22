(() => {
  const endpoint = document.querySelector('meta[name="weather-api-url"]').content.trim();
  if (!endpoint) return;

  const fields = {
    temperature: { digits: 1, unit: "°C" },
    humidity: { digits: 1, unit: "%" },
    pressure: { digits: 1, unit: "hPa" },
    battery: { digits: 2, unit: "V" }
  };
  const snapshotLabel = document.querySelector(".snapshot-label");
  const snapshotText = document.querySelector(".snapshot-text");
  const telemetryNote = document.getElementById("telemetry-note");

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
      snapshotLabel.classList.remove("is-error");
      snapshotLabel.classList.add("is-live");
      snapshotText.textContent = `Latest reading · ${displayUpdateTime(payload.latest.time)}`;
      telemetryNote.textContent = "Live readings from the station. The dashboard refreshes automatically and displays the most recent 24 hours.";
    } catch (error) {
      snapshotLabel.classList.remove("is-live");
      snapshotLabel.classList.add("is-error");
      snapshotText.textContent = "Live data unavailable · showing sample snapshot";
      telemetryNote.textContent = "The live endpoint could not be reached. Values and charts shown are the sample snapshot.";
      console.error("Could not refresh the weather dashboard:", error);
    }
  }

  refreshDashboard();
  window.setInterval(refreshDashboard, 5 * 60 * 1000);
})();
