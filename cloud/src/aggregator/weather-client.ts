/**
 * 天气数据客户端 — 和风天气 API。
 *
 * 免费版支持：7天预报、实时天气、空气质量
 * 文档：https://dev.qweather.com/docs/api/
 *
 * 注意：需要在 .env 中配置 QWEATHER_API_KEY
 * 免费申请：https://dev.qweather.com/
 */

const QWEATHER_KEY = process.env.QWEATHER_API_KEY || '';
const BASE_URL = 'https://devapi.qweather.com/v7';

export interface DailyForecast {
  date: string;
  tempMax: number;
  tempMin: number;
  textDay: string;
  textNight: string;
  windSpeedDay: string;
  humidity: string;
  uvIndex: string;
  aqi?: number;
  aqiLevel?: string;
  comfortScore: number; // 0-100，越高越舒适
}

export interface WeatherSummary {
  city: string;
  forecasts: DailyForecast[];
  bestDays: string[]; // 推荐出行日期
  worstDays: string[]; // 不推荐日期
  recommendation: string;
}

/**
 * 获取城市未来7天天气预报。
 * 如果没有 API Key，返回模拟数据。
 */
export async function getWeatherForecast(
  cityName: string,
  lat?: number,
  lng?: number,
): Promise<WeatherSummary> {
  if (!QWEATHER_KEY) {
    return getMockWeather(cityName);
  }

  try {
    // 先查城市 ID
    const location = lat && lng ? `${lng},${lat}` : cityName;
    const forecastUrl = `${BASE_URL}/weather/7d?location=${encodeURIComponent(location)}&key=${QWEATHER_KEY}&lang=zh`;
    const airUrl = `${BASE_URL}/air/5d?location=${encodeURIComponent(location)}&key=${QWEATHER_KEY}&lang=zh`;

    const [forecastRes, airRes] = await Promise.allSettled([
      fetch(forecastUrl).then(r => r.json()),
      fetch(airUrl).then(r => r.json()),
    ]);

    const forecastData = forecastRes.status === 'fulfilled' ? forecastRes.value as {
      daily?: Array<{
        fxDate: string; tempMax: string; tempMin: string;
        textDay: string; textNight: string; windSpeedDay: string; humidity: string; uvIndex: string;
      }>;
    } : null;

    const airData = airRes.status === 'fulfilled' ? airRes.value as {
      daily?: Array<{ fxDate: string; aqi: string; category: string }>;
    } : null;

    if (!forecastData?.daily) {
      return getMockWeather(cityName);
    }

    const airMap = new Map<string, { aqi: number; category: string }>();
    airData?.daily?.forEach(d => {
      airMap.set(d.fxDate, { aqi: Number(d.aqi), category: d.category });
    });

    const forecasts: DailyForecast[] = forecastData.daily.map(d => {
      const air = airMap.get(d.fxDate);
      const tempAvg = (Number(d.tempMax) + Number(d.tempMin)) / 2;
      const comfortScore = computeComfortScore(
        tempAvg, Number(d.humidity), air?.aqi ?? 50, d.textDay,
      );

      return {
        date: d.fxDate,
        tempMax: Number(d.tempMax),
        tempMin: Number(d.tempMin),
        textDay: d.textDay,
        textNight: d.textNight,
        windSpeedDay: d.windSpeedDay,
        humidity: d.humidity,
        uvIndex: d.uvIndex,
        aqi: air?.aqi,
        aqiLevel: air?.category,
        comfortScore,
      };
    });

    return buildSummary(cityName, forecasts);
  } catch {
    return getMockWeather(cityName);
  }
}

// ---------- Helpers ----------

function computeComfortScore(
  tempAvg: number,
  humidity: number,
  aqi: number,
  weather: string,
): number {
  let score = 100;

  // 温度舒适度（18-25°C 最佳）
  if (tempAvg < 5 || tempAvg > 35) score -= 30;
  else if (tempAvg < 10 || tempAvg > 30) score -= 15;
  else if (tempAvg < 15 || tempAvg > 28) score -= 5;

  // 湿度（40-70% 最佳）
  if (humidity > 85 || humidity < 20) score -= 20;
  else if (humidity > 75 || humidity < 30) score -= 10;

  // 空气质量
  if (aqi > 200) score -= 30;
  else if (aqi > 150) score -= 20;
  else if (aqi > 100) score -= 10;

  // 天气状况
  if (weather.includes('暴雨') || weather.includes('大雪') || weather.includes('台风')) score -= 40;
  else if (weather.includes('中雨') || weather.includes('大雨') || weather.includes('雨夹雪')) score -= 20;
  else if (weather.includes('小雨') || weather.includes('阴')) score -= 10;
  else if (weather.includes('晴') || weather.includes('多云')) score += 5;

  return Math.max(0, Math.min(100, score));
}

function buildSummary(city: string, forecasts: DailyForecast[]): WeatherSummary {
  const sorted = [...forecasts].sort((a, b) => b.comfortScore - a.comfortScore);
  const bestDays = sorted.slice(0, 3).map(d => d.date);
  const worstDays = sorted.slice(-2).map(d => d.date);

  const avgScore = forecasts.reduce((s, d) => s + d.comfortScore, 0) / forecasts.length;
  let recommendation = '';

  if (avgScore >= 75) recommendation = `近期${city}天气非常适合出行，空气清新，温度舒适。`;
  else if (avgScore >= 55) recommendation = `近期${city}天气总体不错，建议选择晴天出行。`;
  else recommendation = `近期${city}天气一般，建议关注天气变化，做好防雨/防晒准备。`;

  return { city, forecasts, bestDays, worstDays, recommendation };
}

function getMockWeather(city: string): WeatherSummary {
  const today = new Date();
  const forecasts: DailyForecast[] = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(today);
    d.setDate(d.getDate() + i);
    const dateStr = d.toISOString().slice(0, 10);
    const temp = 18 + Math.floor(Math.random() * 10);
    const weathers = ['晴', '多云', '小雨', '晴', '多云', '晴', '晴'];
    return {
      date: dateStr,
      tempMax: temp + 5,
      tempMin: temp - 3,
      textDay: weathers[i],
      textNight: weathers[i],
      windSpeedDay: '10',
      humidity: String(50 + Math.floor(Math.random() * 20)),
      uvIndex: '5',
      aqi: 50 + Math.floor(Math.random() * 30),
      aqiLevel: '良',
      comfortScore: 70 + Math.floor(Math.random() * 20),
    };
  });

  return buildSummary(city, forecasts);
}
