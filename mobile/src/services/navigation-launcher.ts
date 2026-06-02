/**
 * 地图 App 调起 — 优先级：amapuri:// → baidumap:// → 系统地图。
 *
 * Validates: Requirements 3.2, 3.3
 */

import { Linking, Platform } from 'react-native';

// ---------- Types ----------

export interface NavigationTarget {
  lat: number;
  lng: number;
  name: string;
}

export type LaunchResult =
  | { success: true; app: string }
  | { success: false; reason: string };

// ---------- Map App Configs ----------

interface MapApp {
  name: string;
  scheme: string;
  buildUrl: (dest: NavigationTarget, origin?: NavigationTarget) => string;
}

const MAP_APPS: MapApp[] = [
  {
    name: '高德地图',
    scheme: 'amapuri://',
    buildUrl: (dest, origin) => {
      let url = `amapuri://route/plan?dlat=${dest.lat}&dlon=${dest.lng}&dname=${encodeURIComponent(dest.name)}&dev=0&t=0`;
      if (origin) {
        url += `&slat=${origin.lat}&slon=${origin.lng}&sname=${encodeURIComponent(origin.name)}`;
      }
      return url;
    },
  },
  {
    name: '百度地图',
    scheme: 'baidumap://',
    buildUrl: (dest, origin) => {
      let url = `baidumap://map/direction?destination=latlng:${dest.lat},${dest.lng}|name:${encodeURIComponent(dest.name)}&coord_type=gcj02&mode=driving`;
      if (origin) {
        url += `&origin=latlng:${origin.lat},${origin.lng}|name:${encodeURIComponent(origin.name)}`;
      }
      return url;
    },
  },
];

// ---------- Public API ----------

/**
 * 按优先级尝试调起地图 App 进行导航。
 * 优先级：高德 → 百度 → 系统地图
 */
export async function launchNavigation(
  destination: NavigationTarget,
  origin?: NavigationTarget,
): Promise<LaunchResult> {
  // 按优先级尝试
  for (const app of MAP_APPS) {
    try {
      const canOpen = await Linking.canOpenURL(app.scheme);
      if (canOpen) {
        const url = app.buildUrl(destination, origin);
        await Linking.openURL(url);
        return { success: true, app: app.name };
      }
    } catch {
      // 继续尝试下一个
    }
  }

  // 回退到系统地图
  return launchSystemMap(destination);
}

/**
 * 调起系统默认地图。
 */
async function launchSystemMap(destination: NavigationTarget): Promise<LaunchResult> {
  try {
    let url: string;

    if (Platform.OS === 'ios') {
      url = `maps://?daddr=${destination.lat},${destination.lng}&dirflg=d`;
    } else {
      url = `geo:${destination.lat},${destination.lng}?q=${destination.lat},${destination.lng}(${encodeURIComponent(destination.name)})`;
    }

    await Linking.openURL(url);
    return { success: true, app: '系统地图' };
  } catch {
    return { success: false, reason: '无法打开任何地图应用' };
  }
}

/**
 * 检测已安装的地图 App。
 */
export async function detectInstalledMapApps(): Promise<string[]> {
  const installed: string[] = [];

  for (const app of MAP_APPS) {
    try {
      const canOpen = await Linking.canOpenURL(app.scheme);
      if (canOpen) installed.push(app.name);
    } catch {
      // skip
    }
  }

  return installed;
}
