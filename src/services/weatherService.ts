/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface WeatherForecastDay {
  date: string;
  tempMax: number;
  tempMin: number;
  code: number;
}

export interface WeatherData {
  location: string;
  country: string;
  temperature: number;
  humidity: number;
  windSpeedKmh: number;
  weatherCode: number;
  condition: string;
  units: 'C' | 'F';
  fetchedAt: string;
  forecast: WeatherForecastDay[];
}

const WMO_LABELS: Record<number, string> = {
  0: 'Clear sky',
  1: 'Mainly clear',
  2: 'Partly cloudy',
  3: 'Overcast',
  45: 'Fog',
  48: 'Depositing rime fog',
  51: 'Light drizzle',
  53: 'Moderate drizzle',
  55: 'Dense drizzle',
  61: 'Slight rain',
  63: 'Moderate rain',
  65: 'Heavy rain',
  71: 'Light snow',
  73: 'Moderate snow',
  75: 'Heavy snow',
  80: 'Rain showers',
  81: 'Moderate showers',
  82: 'Heavy showers',
  95: 'Thunderstorm',
};

export function describeWeatherCode(code: number): string {
  return WMO_LABELS[code] ?? 'Variable conditions';
}

export async function fetchWeatherForCity(
  city: string,
  units: 'C' | 'F' = 'C',
  signal?: AbortSignal
): Promise<WeatherData> {
  const query = city.trim();
  if (!query) {
    throw new Error('Enter a city name to load weather data.');
  }

  const geoUrl = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(query)}&count=1&language=en&format=json`;
  const geoRes = await fetch(geoUrl, { signal });
  if (!geoRes.ok) {
    throw new Error('Weather geocoding service returned an error.');
  }
  const geoJson = (await geoRes.json()) as {
    results?: { name: string; country?: string; latitude: number; longitude: number }[];
  };

  const hit = geoJson.results?.[0];
  if (!hit) {
    throw new Error(`No location found for "${query}".`);
  }

  const tempUnit = units === 'F' ? 'fahrenheit' : 'celsius';
  const forecastUrl = `https://api.open-meteo.com/v1/forecast?latitude=${hit.latitude}&longitude=${hit.longitude}&current=temperature_2m,relative_humidity_2m,wind_speed_10m,weather_code&daily=weather_code,temperature_2m_max,temperature_2m_min&temperature_unit=${tempUnit}&timezone=auto&forecast_days=4`;
  const wxRes = await fetch(forecastUrl, { signal });
  if (!wxRes.ok) {
    throw new Error('Weather forecast service returned an error.');
  }
  const wxJson = (await wxRes.json()) as {
    current?: {
      temperature_2m: number;
      relative_humidity_2m: number;
      wind_speed_10m: number;
      weather_code: number;
    };
    daily?: {
      time: string[];
      weather_code: number[];
      temperature_2m_max: number[];
      temperature_2m_min: number[];
    };
  };

  if (!wxJson.current) {
    throw new Error('Weather response did not include current conditions.');
  }

  const forecast: WeatherForecastDay[] = [];
  if (wxJson.daily?.time) {
    for (let i = 1; i < Math.min(4, wxJson.daily.time.length); i++) {
      forecast.push({
        date: wxJson.daily.time[i],
        tempMax: Math.round(wxJson.daily.temperature_2m_max[i] ?? 0),
        tempMin: Math.round(wxJson.daily.temperature_2m_min[i] ?? 0),
        code: wxJson.daily.weather_code[i] ?? 0,
      });
    }
  }

  return {
    location: hit.name,
    country: hit.country ?? '',
    temperature: Math.round(wxJson.current.temperature_2m),
    humidity: Math.round(wxJson.current.relative_humidity_2m),
    windSpeedKmh: Math.round(wxJson.current.wind_speed_10m),
    weatherCode: wxJson.current.weather_code,
    condition: describeWeatherCode(wxJson.current.weather_code),
    units,
    fetchedAt: new Date().toISOString(),
    forecast,
  };
}
