import { db } from "@/lib/db";

export interface WeatherSnapshot {
  location: string;
  latitude: number;
  longitude: number;
  tempC: number;
  precipitationMm: number;
  isRaining: boolean;
  conditionLabel: string;
  source: "open-meteo" | "fallback";
  cached: boolean;
  cacheKey: string;
  attribution: string;
}

const CITY_PRESETS: Record<
  string,
  { name: string; lat: number; lon: number; tempC: number; rainMm: number; label: string }
> = {
  london: { name: "London", lat: 51.5072, lon: -0.1276, tempC: 15, rainMm: 2.4, label: "Light rain" },
  "new york": { name: "New York", lat: 40.7128, lon: -74.006, tempC: 20, rainMm: 0, label: "Partly cloudy" },
  tokyo: { name: "Tokyo", lat: 35.6762, lon: 139.6503, tempC: 22, rainMm: 0, label: "Clear sky" },
  mumbai: { name: "Mumbai", lat: 19.076, lon: 72.8777, tempC: 28, rainMm: 0, label: "Warm & humid" },
  stockholm: { name: "Stockholm", lat: 59.3293, lon: 18.0686, tempC: 6, rainMm: 0.4, label: "Crisp & brisk" },
  seattle: { name: "Seattle", lat: 47.6062, lon: -122.3321, tempC: 14, rainMm: 3.1, label: "Steady drizzle" },
  paris: { name: "Paris", lat: 48.8566, lon: 2.3522, tempC: 18, rainMm: 0, label: "Overcast" },
};

function wmoToLabel(code: number, rainMm: number): string {
  if (rainMm > 0.1 || (code >= 51 && code <= 67) || (code >= 80 && code <= 99)) return "Rain / showers";
  if (code >= 71 && code <= 77) return "Snow / cold";
  if (code === 0) return "Clear sky";
  if (code <= 3) return "Partly cloudy";
  if (code === 45 || code === 48) return "Foggy";
  return "Cloudy";
}

function buildCacheKey(location: string): string {
  const hourBucket = new Date().toISOString().slice(0, 13); // YYYY-MM-DDTHH (UTC hourly cache)
  return `${location.trim().toLowerCase()}:${hourBucket}`;
}

/**
 * Fetches live weather via keyless Open-Meteo (free for non-commercial use with attribution),
 * cached per location + UTC hour inside PostgreSQL `WeatherCache`.
 */
export async function getWeatherForLocation(rawLocation: string): Promise<WeatherSnapshot> {
  const location = rawLocation.trim() || "New York";
  const cacheKey = buildCacheKey(location);

  const existing = await db.weatherCache.findUnique({ where: { cacheKey } });
  if (existing) {
    return {
      location: existing.location,
      latitude: existing.latitude,
      longitude: existing.longitude,
      tempC: existing.tempC,
      precipitationMm: existing.precipitationMm,
      isRaining: existing.isRaining,
      conditionLabel: existing.conditionLabel,
      source: existing.source === "open-meteo" ? "open-meteo" : "fallback",
      cached: true,
      cacheKey,
      attribution: "Weather data by Open-Meteo.com (CC BY 4.0, non-commercial free tier)",
    };
  }

  try {
    const geoUrl = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(
      location
    )}&count=1&language=en&format=json`;
    const geoRes = await fetch(geoUrl, { signal: AbortSignal.timeout(5000) });
    if (!geoRes.ok) throw new Error("Geocoding failed");
    const geoData = (await geoRes.json()) as {
      results?: Array<{ name: string; country?: string; latitude: number; longitude: number }>;
    };
    const hit = geoData.results?.[0];
    if (!hit) throw new Error("City not found");

    const wxUrl = `https://api.open-meteo.com/v1/forecast?latitude=${hit.latitude}&longitude=${hit.longitude}&current=temperature_2m,precipitation,rain,weather_code&timezone=auto`;
    const wxRes = await fetch(wxUrl, { signal: AbortSignal.timeout(5000) });
    if (!wxRes.ok) throw new Error("Forecast failed");
    const wxData = (await wxRes.json()) as {
      current?: {
        temperature_2m?: number;
        precipitation?: number;
        rain?: number;
        weather_code?: number;
      };
    };

    const tempC = Math.round((wxData.current?.temperature_2m ?? 20) * 10) / 10;
    const precipitationMm = Math.max(
      wxData.current?.precipitation ?? 0,
      wxData.current?.rain ?? 0
    );
    const code = wxData.current?.weather_code ?? 1;
    const isRaining = precipitationMm > 0.1 || (code >= 51 && code <= 67) || (code >= 80 && code <= 99);
    const label = wmoToLabel(code, precipitationMm);
    const displayLocation = hit.country ? `${hit.name}, ${hit.country}` : hit.name;

    await db.weatherCache.upsert({
      where: { cacheKey },
      create: {
        cacheKey,
        location: displayLocation,
        latitude: hit.latitude,
        longitude: hit.longitude,
        tempC,
        precipitationMm,
        isRaining,
        conditionLabel: label,
        source: "open-meteo",
      },
      update: {
        tempC,
        precipitationMm,
        isRaining,
        conditionLabel: label,
        source: "open-meteo",
        fetchedAt: new Date(),
      },
    });

    return {
      location: displayLocation,
      latitude: hit.latitude,
      longitude: hit.longitude,
      tempC,
      precipitationMm,
      isRaining,
      conditionLabel: label,
      source: "open-meteo",
      cached: false,
      cacheKey,
      attribution: "Weather data by Open-Meteo.com (CC BY 4.0, non-commercial free tier)",
    };
  } catch {
    const preset =
      CITY_PRESETS[location.toLowerCase()] ?? CITY_PRESETS["new york"];
    await db.weatherCache.upsert({
      where: { cacheKey },
      create: {
        cacheKey,
        location: preset.name,
        latitude: preset.lat,
        longitude: preset.lon,
        tempC: preset.tempC,
        precipitationMm: preset.rainMm,
        isRaining: preset.rainMm > 0.1,
        conditionLabel: `${preset.label} (offline estimate)`,
        source: "fallback",
      },
      update: {},
    });

    return {
      location: preset.name,
      latitude: preset.lat,
      longitude: preset.lon,
      tempC: preset.tempC,
      precipitationMm: preset.rainMm,
      isRaining: preset.rainMm > 0.1,
      conditionLabel: `${preset.label} (offline estimate)`,
      source: "fallback",
      cached: false,
      cacheKey,
      attribution: "Open-Meteo unavailable; using offline city estimate",
    };
  }
}
