/**
 * 节假日数据客户端。
 *
 * 使用免费的节假日 API：https://timor.tech/api/holiday
 * 返回法定节假日、调休、工作日信息。
 */

export interface HolidayInfo {
  date: string;
  name: string;
  isHoliday: boolean;
  isWorkday: boolean;
  holidayName?: string;
}

export interface UpcomingHoliday {
  name: string;
  startDate: string;
  endDate: string;
  days: number;
  daysUntil: number;
}

/**
 * 获取未来 60 天内的节假日信息。
 */
export async function getUpcomingHolidays(): Promise<UpcomingHoliday[]> {
  try {
    const today = new Date();
    const year = today.getFullYear();

    const res = await fetch(
      `https://timor.tech/api/holiday/year/${year}`,
      { signal: AbortSignal.timeout(5000) },
    );

    if (!res.ok) return getMockHolidays();

    const data = await res.json() as {
      holiday?: Record<string, { name: string; holiday: boolean; wage: number; date: string }>;
    };

    if (!data.holiday) return getMockHolidays();

    // 找出连续假期
    const holidays = Object.entries(data.holiday)
      .filter(([, v]) => v.holiday)
      .map(([, v]) => ({ date: v.date, name: v.name }))
      .sort((a, b) => a.date.localeCompare(b.date));

    // 合并连续假期
    const merged: UpcomingHoliday[] = [];
    let current: { name: string; start: string; end: string; dates: string[] } | null = null;

    for (const h of holidays) {
      const daysUntil = Math.floor(
        (new Date(h.date).getTime() - today.getTime()) / (1000 * 60 * 60 * 24),
      );

      if (daysUntil < 0 || daysUntil > 60) continue;

      if (!current || h.name !== current.name) {
        if (current) {
          merged.push({
            name: current.name,
            startDate: current.start,
            endDate: current.end,
            days: current.dates.length,
            daysUntil: Math.floor(
              (new Date(current.start).getTime() - today.getTime()) / (1000 * 60 * 60 * 24),
            ),
          });
        }
        current = { name: h.name, start: h.date, end: h.date, dates: [h.date] };
      } else {
        current.end = h.date;
        current.dates.push(h.date);
      }
    }

    if (current) {
      merged.push({
        name: current.name,
        startDate: current.start,
        endDate: current.end,
        days: current.dates.length,
        daysUntil: Math.floor(
          (new Date(current.start).getTime() - today.getTime()) / (1000 * 60 * 60 * 24),
        ),
      });
    }

    return merged;
  } catch {
    return getMockHolidays();
  }
}

/**
 * 根据用户身份推荐可用时间窗口。
 */
export function getAvailableTimeWindows(
  userType: 'worker' | 'student' | 'freelance',
  holidays: UpcomingHoliday[],
): Array<{ label: string; startDate: string; endDate: string; days: number; reason: string }> {
  const windows: Array<{ label: string; startDate: string; endDate: string; days: number; reason: string }> = [];

  // 节假日窗口
  for (const h of holidays) {
    if (h.days >= 2) {
      windows.push({
        label: h.name,
        startDate: h.startDate,
        endDate: h.endDate,
        days: h.days,
        reason: `${h.name}假期，共 ${h.days} 天，距今 ${h.daysUntil} 天`,
      });
    }
  }

  // 周末窗口（上班族/学生）
  if (userType !== 'freelance') {
    const today = new Date();
    for (let i = 0; i < 30; i++) {
      const d = new Date(today);
      d.setDate(d.getDate() + i);
      if (d.getDay() === 6) { // 周六
        const sunday = new Date(d);
        sunday.setDate(sunday.getDate() + 1);
        windows.push({
          label: '周末',
          startDate: d.toISOString().slice(0, 10),
          endDate: sunday.toISOString().slice(0, 10),
          days: 2,
          reason: `周末两天，适合短途出行`,
        });
        break; // 只取最近一个周末
      }
    }
  }

  return windows.slice(0, 5);
}

function getMockHolidays(): UpcomingHoliday[] {
  const today = new Date();
  const nextMonth = new Date(today);
  nextMonth.setDate(nextMonth.getDate() + 20);

  return [
    {
      name: '端午节',
      startDate: nextMonth.toISOString().slice(0, 10),
      endDate: new Date(nextMonth.getTime() + 2 * 86400000).toISOString().slice(0, 10),
      days: 3,
      daysUntil: 20,
    },
  ];
}
