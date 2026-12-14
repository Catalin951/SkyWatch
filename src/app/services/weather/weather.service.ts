import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';

const FORECAST_URL = 'https://api.open-meteo.com/v1/forecast';
/** Open-Meteo accepts several coordinates in one request; keep URLs reasonably short. */
const MAX_POINTS_PER_REQUEST = 50;
const CACHE_TTL_MS = 10 * 60 * 1000;
/** A forecast hour further than this from the chosen time is not used. */
const MAX_TIME_GAP_S = 90 * 60;

export interface Coordinates {
  latitude: number;
  longitude: number;
}

interface HourlyCloudCover {
  /** Unix timestamps in seconds (requested with timeformat=unixtime). */
  time: number[];
  cloud_cover: (number | null)[];
}

interface ForecastResponse {
  hourly: HourlyCloudCover;
}

/** Picks the value for the forecast hour closest to `target`, or null when no hour is close enough. */
export function pickHourlyValue(times: number[], values: (number | null)[], target: Date): number | null {
  const targetS = target.getTime() / 1000;
  let bestIndex = -1;
  let bestGap = Infinity;
  times.forEach((time, index) => {
    const gap = Math.abs(time - targetS);
    if (gap < bestGap) {
      bestGap = gap;
      bestIndex = index;
    }
  });
  if (bestIndex < 0 || bestGap > MAX_TIME_GAP_S) {
    return null;
  }
  return values.at(bestIndex) ?? null;
}

/** Hourly cloud cover forecasts from Open-Meteo (T3). Clouds are never stored, only cached briefly. */
@Injectable({ providedIn: 'root' })
export class WeatherService {
  private readonly http = inject(HttpClient);
  private readonly cache = new Map<string, { fetchedAt: number; series: Promise<HourlyCloudCover[]> }>();

  /** Cloud cover in % at `date` for each point, in the same order; null where the forecast has no value. */
  async getCloudCover(points: Coordinates[], date: Date): Promise<(number | null)[]> {
    const values: (number | null)[] = [];
    for (let start = 0; start < points.length; start += MAX_POINTS_PER_REQUEST) {
      const chunk = points.slice(start, start + MAX_POINTS_PER_REQUEST);
      const series = await this.fetchSeries(chunk);
      values.push(...series.map((s) => pickHourlyValue(s.time, s.cloud_cover, date)));
    }
    return values;
  }

  private fetchSeries(points: Coordinates[]): Promise<HourlyCloudCover[]> {
    const params = new URLSearchParams({
      latitude: points.map((p) => p.latitude.toFixed(4)).join(','),
      longitude: points.map((p) => p.longitude.toFixed(4)).join(','),
      hourly: 'cloud_cover',
      timeformat: 'unixtime',
      past_days: '1',
      forecast_days: '7',
    });
    const url = `${FORECAST_URL}?${params}`;
    const cached = this.cache.get(url);
    if (cached && Date.now() - cached.fetchedAt < CACHE_TTL_MS) {
      return cached.series;
    }
    const series = firstValueFrom(this.http.get<ForecastResponse | ForecastResponse[]>(url)).then((response) =>
      // One location returns an object, several return an array.
      (Array.isArray(response) ? response : [response]).map((r) => r.hourly),
    );
    series.catch(() => this.cache.delete(url));
    this.cache.set(url, { fetchedAt: Date.now(), series });
    return series;
  }
}
