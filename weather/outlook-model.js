// Short-term outlook computed only from the station's own readings.
// Logistic models trained on half-hourly Gdańsk airport reports (2021–2026) by tools/train_outlook.py.
// Held-out 2025–2026 AUC: rain now 0.84, rain within 3 h 0.80, low cloud 0.88.
window.WeatherOutlook = (() => {
  const COEFFICIENTS = {
    rainNow: [-5.346, 0.7834, 0.5693, -1.095, -0.5797, 0.4485, 0.496, -0.05075, -0.2118, 0.4971, -0.0616, -0.3756, 0.2536, -1.16, 0.0657, 1.18, 2.033, -0.04073, -0.851, -0.09417, -0.03396, 1.204],
    rainNext: [-3.23, 0.4953, 0.2671, -0.7616, -0.6597, 0.2787, 0.5146, -0.0547, -0.09167, 0.2665, -0.04007, -0.2295, 0.2036, -1.021, 0.1179, 0.1976, 0.8338, -0.05414, -0.5048, 0.01586, 0.02365, 1.163],
    cloudDay: [-5.045, 0.7426, 0.1771, 0.4292, -0.187, -0.02208, 0.1776, 0.3399, -0.2513, 0.06791, -0.1672, -0.1483, -0.2889, -1.394, -0.1174, 0.1883, 1.681, 0.3314, 0.1489, 0.05681, 0.2622, 0.2598],
    cloudNight: [-4.514, 0.4422, 0.08863, 0.9935, -0.05326, 0.5614, 0.3012, 0.02335, -0.423, 0.4945, -0.09499, 0.1595, 0.6456, -1.306, 0.2509, 0.2597, -3.661, 0.03422, -4.871, 0.06706, 0.05373, -1.871],
  };
  const STEP = 30 * 60 * 1000;
  const STEPS = 26; // 12 hours of lags plus the two extra samples used for smoothing
  const MAX_GAP = 2.5 * 60 * 60 * 1000;
  const TRAINING_START = Date.UTC(2021, 0, 1);
  const LATITUDE = 54.38 * Math.PI / 180;
  const LONGITUDE = 18.46;

  // The panel is only visible through battery voltage. Voltage also moves by about -2.15 mV per °C,
  // which is removed first; what remains varies by about 2 mV (6 mV at most) when nothing is charging.
  const BATTERY_MV_PER_DEGREE = 2.15;
  const CHARGING_RISE_MV = 10;

  function sunAndSeason(time) {
    const elapsedDays = (time - TRAINING_START) / 86400000;
    const day = elapsedDays + 1;
    const hour = (elapsedDays % 1) * 24;
    const declination = -23.44 * Math.PI / 180 * Math.cos(2 * Math.PI * (day + 10) / 365.25);
    const b = 2 * Math.PI * (day - 81) / 365.25;
    const equationOfTime = 9.87 * Math.sin(2 * b) - 7.53 * Math.cos(b) - 1.5 * Math.sin(b);
    const hourAngle = 15 * (hour + LONGITUDE / 15 + equationOfTime / 60 - 12) * Math.PI / 180;
    return {
      sine: Math.sin(LATITUDE) * Math.sin(declination) +
        Math.cos(LATITUDE) * Math.cos(declination) * Math.cos(hourAngle),
      season: Math.cos(2 * Math.PI * (day - 15) / 365.25)
    };
  }

  // Readings at 0, 30, 60… minutes before the latest one, or null when the record has a long gap.
  function resample(readings, latestTime) {
    const grid = [];
    let after = readings.length - 1;
    for (let step = 0; step <= STEPS; step += 1) {
      const time = latestTime - step * STEP;
      while (after > 0 && readings[after - 1].at >= time) after -= 1;
      const next = readings[after];
      const previous = next.at === time ? next : readings[after - 1];
      if (!previous || next.at - previous.at > MAX_GAP) return null;
      const share = next === previous ? 0 : (time - previous.at) / (next.at - previous.at);
      const mix = (field) => previous[field] + (next[field] - previous[field]) * share;
      grid.push({
        temperature: mix("temperature"),
        humidity: mix("humidity"),
        pressure: mix("pressure"),
        battery: mix("battery")
      });
    }
    return grid;
  }

  function smooth(grid, field) {
    return grid.slice(0, STEPS - 1).map((_, index) =>
      (grid[index][field] + grid[index + 1][field] + grid[index + 2][field]) / 3);
  }

  function probability(weights, features) {
    const score = features.reduce((sum, value, index) => sum + value * weights[index + 1], weights[0]);
    return 1 / (1 + Math.exp(-score));
  }

  function predict(history, latest) {
    const latestTime = Date.parse(latest.time);
    const readings = history
      .map((reading) => ({ ...reading, at: Date.parse(reading.time) }))
      .filter((reading) => reading.at < latestTime);
    readings.push({ ...latest, at: latestTime });
    const grid = resample(readings, latestTime);
    if (!grid) return null;

    const t = smooth(grid, "temperature");
    const rh = smooth(grid, "humidity");
    const p = smooth(grid, "pressure");
    const { sine, season } = sunAndSeason(latestTime);
    const sun = Math.max(sine, 0);
    const temperatureChange = t[0] - t[6];
    const pressureChange = p[0] - p[6];
    const recentTemperatures = t.slice(0, 24);
    const spread = (Math.max(...recentTemperatures) - Math.min(...recentTemperatures)) / 5;
    const meanHumidity = rh.slice(0, 24).reduce((sum, value) => sum + value, 0) / 24;

    const features = [
      rh[0] / 10, Math.max(rh[0] - 80, 0) / 10, Math.max(rh[0] - 92, 0) / 10,
      (p[0] - 1013) / 10, pressureChange, Math.max(-pressureChange, 0), (p[0] - p[12]) / 2, (p[0] - p[24]) / 4,
      (rh[0] - rh[6]) / 10, (rh[0] - rh[24]) / 10, meanHumidity / 10,
      temperatureChange, spread, t[0] / 10, season, sun,
      t[0] / 10 * season, temperatureChange * sun, rh[0] / 10 * season, rh[0] / 10 * sun, spread * sun
    ];

    const rainNow = probability(COEFFICIENTS.rainNow, features);
    const isDay = sine > Math.sin(5 * Math.PI / 180);
    const compensated = (index) => grid[index].battery * 1000 + BATTERY_MV_PER_DEGREE * grid[index].temperature;
    return {
      rainNow,
      rainNext: Math.max(rainNow, probability(COEFFICIENTS.rainNext, features)),
      cloud: probability(isDay ? COEFFICIENTS.cloudDay : COEFFICIENTS.cloudNight, features),
      // A flat voltage proves nothing (winter sun, full battery), so only a clear rise counts.
      panelCharging: sine > 0 && compensated(0) - compensated(3) >= CHARGING_RISE_MV,
      pressureChange,
      humidityChange: rh[0] - rh[6]
    };
  }

  return { predict };
})();
