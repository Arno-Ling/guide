/**
 * 自动导航服务 — 首次授权后自动跳转高德地图导航。
 *
 * 逻辑：
 * 1. 首次调用时检查本地授权状态
 * 2. 未授权 → 弹窗询问用户
 * 3. 用户同意 → 存储授权状态，跳转高德
 * 4. 已授权 → 直接跳转，不再询问
 */

import { Linking, Alert } from 'react-native';
import { MMKV } from 'react-native-mmkv';

// ---------- Storage ----------

const storage = new MMKV({ id: 'auto-navigate-permissions' });
const KEY_AMAP_AUTHORIZED = 'amap_auto_navigate_authorized';

// ---------- Types ----------

export interface NavigateParams {
  /** 目的地纬度 */
  destLat: number;
  /** 目的地经度 */
  destLng: number;
  /** 目的地名称 */
  destName: string;
  /** 出发地纬度（可选，不传则使用当前位置） */
  originLat?: number;
  /** 出发地经度 */
  originLng?: number;
  /** 出发地名称 */
  originName?: string;
  /** 导航模式：driving=驾车, transit=公交, walking=步行 */
  mode?: 'driving' | 'transit' | 'walking';
}

// ---------- Public API ----------

/**
 * 发起导航 — 首次需要用户授权，之后自动跳转。
 *
 * @returns true=成功跳转, false=用户拒绝或跳转失败
 */
export async function navigateWithAmap(params: NavigateParams): Promise<boolean> {
  const authorized = isAuthorized();

  if (authorized) {
    // 已授权，直接跳转
    return launchAmap(params);
  }

  // 未授权，弹窗询问
  return new Promise((resolve) => {
    Alert.alert(
      '导航授权',
      '是否允许智游伴侣自动打开高德地图进行导航？\n\n授权后，后续导航将自动跳转，无需再次确认。',
      [
        {
          text: '拒绝',
          style: 'cancel',
          onPress: () => resolve(false),
        },
        {
          text: '允许',
          onPress: async () => {
            grantAuthorization();
            const result = await launchAmap(params);
            resolve(result);
          },
        },
      ],
      { cancelable: false },
    );
  });
}

/**
 * 检查是否已授权自动导航。
 */
export function isAuthorized(): boolean {
  return storage.getBoolean(KEY_AMAP_AUTHORIZED) === true;
}

/**
 * 授予自动导航权限。
 */
export function grantAuthorization(): void {
  storage.set(KEY_AMAP_AUTHORIZED, true);
}

/**
 * 撤销自动导航权限（设置页面用）。
 */
export function revokeAuthorization(): void {
  storage.set(KEY_AMAP_AUTHORIZED, false);
}

// ---------- Internal ----------

/**
 * 调起高德地图导航。
 * 优先使用 amapuri:// 协议（App 内导航），失败则回退到 H5。
 */
async function launchAmap(params: NavigateParams): Promise<boolean> {
  const { destLat, destLng, destName, originLat, originLng, originName, mode = 'driving' } = params;

  const amapMode = mode === 'driving' ? '0' : mode === 'transit' ? '1' : '2';

  let url = `amapuri://route/plan?dlat=${destLat}&dlon=${destLng}&dname=${encodeURIComponent(destName)}&dev=0&t=${amapMode}`;

  if (originLat && originLng) {
    url += `&slat=${originLat}&slon=${originLng}`;
    if (originName) {
      url += `&sname=${encodeURIComponent(originName)}`;
    }
  }

  try {
    // 使用高德"直接开始导航"模式（navi），不是路线规划（route/plan）
    let url = `androidamap://navi?sourceApplication=travel_companion&lat=${destLat}&lon=${destLng}&poiname=${encodeURIComponent(destName)}&dev=0&style=2`;

    await Linking.openURL(url);
    return true;
  } catch (error) {
    console.error('[AutoNavigate] 跳转高德 App 失败:', error);
    // 只有在高德 App 完全无法打开时才提示用户安装
    Alert.alert(
      '未安装高德地图',
      '请先安装高德地图 App 才能使用导航功能。',
      [{ text: '知道了' }],
    );
    return false;
  }
}
