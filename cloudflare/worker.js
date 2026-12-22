const ALLOWED_ORIGIN = "https://jeznach.dev";
const WEATHER_FIELDS = ["temperature", "humidity", "pressure", "battery"];

function corsHeaders(origin) {
  const headers = new Headers({
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization",
    "Vary": "Origin"
  });

  if (origin === ALLOWED_ORIGIN) {
    headers.set("Access-Control-Allow-Origin", ALLOWED_ORIGIN);
  }

  return headers;
}

function jsonResponse(request, body, status = 200, cacheControl = "no-store") {
  const headers = corsHeaders(request.headers.get("Origin"));
  headers.set("Content-Type", "application/json; charset=utf-8");
  headers.set("Cache-Control", cacheControl);
  headers.set("X-Content-Type-Options", "nosniff");

  return new Response(JSON.stringify(body), { status, headers });
}

function mapReading(row) {
  return {
    time: row.observed_at,
    temperature: row.temperature,
    humidity: row.humidity,
    pressure: row.pressure,
    battery: row.battery
  };
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const origin = request.headers.get("Origin");

    if (request.method === "OPTIONS") {
      return new Response(null, {
        status: 204,
        headers: corsHeaders(origin)
      });
    }

    if (request.method === "GET" && url.pathname === "/api/weather") {
      const hours = Number(url.searchParams.get("hours") || 24);
      if (!Number.isInteger(hours) || hours < 1 || hours > 168) {
        return jsonResponse(request, { error: "hours must be an integer from 1 to 168" }, 400);
      }

      const start = new Date(Date.now() - hours * 60 * 60 * 1000).toISOString();
      const historyLimit = hours * 2 + 10;
      const [latest, historyResult] = await Promise.all([
        env.DB.prepare(
          "SELECT observed_at, temperature, humidity, pressure, battery FROM weather_readings ORDER BY observed_at DESC LIMIT 1"
        ).first(),
        env.DB.prepare(
          "SELECT observed_at, temperature, humidity, pressure, battery FROM weather_readings WHERE observed_at >= ? ORDER BY observed_at ASC LIMIT ?"
        ).bind(start, historyLimit).all()
      ]);

      const history = (historyResult.results || []).map(mapReading);
      return jsonResponse(request, {
        latest: latest ? mapReading(latest) : null,
        history
      }, 200, "public, max-age=60");
    }

    if (request.method === "POST" && url.pathname === "/ingest") {
      if (!env.INGEST_TOKEN || request.headers.get("Authorization") !== `Bearer ${env.INGEST_TOKEN}`) {
        return jsonResponse(request, { error: "unauthorized" }, 401);
      }

      if (!(request.headers.get("Content-Type") || "").includes("application/json")) {
        return jsonResponse(request, { error: "Content-Type must be application/json" }, 415);
      }

      const contentLength = Number(request.headers.get("Content-Length") || 0);
      if (contentLength > 4096) {
        return jsonResponse(request, { error: "payload too large" }, 413);
      }

      let payload;
      try {
        payload = await request.json();
      } catch {
        return jsonResponse(request, { error: "invalid JSON" }, 400);
      }

      if (!payload || typeof payload.observedAt !== "string" || Number.isNaN(Date.parse(payload.observedAt))) {
        return jsonResponse(request, { error: "observedAt must be a valid timestamp" }, 400);
      }

      if (WEATHER_FIELDS.some((field) => typeof payload[field] !== "number" || !Number.isFinite(payload[field]))) {
        return jsonResponse(request, { error: "all weather fields must be finite numbers" }, 400);
      }

      const observedAt = new Date(payload.observedAt).toISOString();
      const latest = await env.DB.prepare(
        "SELECT observed_at FROM weather_readings ORDER BY observed_at DESC LIMIT 1"
      ).first();

      if (latest && observedAt < latest.observed_at) {
        return jsonResponse(request, { error: "reading is older than the latest stored sample" }, 409);
      }

      if (latest && observedAt === latest.observed_at) {
        return jsonResponse(request, { ok: true, stored: false, duplicate: true, observedAt });
      }

      await env.DB.prepare(
        "INSERT INTO weather_readings (observed_at, temperature, humidity, pressure, battery, received_at) VALUES (?, ?, ?, ?, ?, ?)"
      ).bind(
        observedAt,
        payload.temperature,
        payload.humidity,
        payload.pressure,
        payload.battery,
        new Date().toISOString()
      ).run();

      const retentionCutoff = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();
      await env.DB.prepare(
        "DELETE FROM weather_readings WHERE observed_at < ?"
      ).bind(retentionCutoff).run();

      return jsonResponse(request, { ok: true, stored: true, observedAt }, 201);
    }

    return jsonResponse(request, { error: "not found" }, 404);
  }
};
