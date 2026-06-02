/**
 * React Native 自动链接配置。
 *
 * react-native-background-geolocation 是付费商业库（Transistor Software），
 * 需要配置私有 Maven 仓库和 License Key，Phase 1~3 暂不使用。
 * Task 14.6（地理围栏触发）接入时移除此排除项并配置 License。
 */
module.exports = {
  dependencies: {
    'react-native-background-geolocation': {
      platforms: {
        android: null, // 暂时禁用 Android autolinking
        ios: null,
      },
    },
  },
};
