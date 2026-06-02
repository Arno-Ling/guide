/**
 * MapPlanScreen — 主页面（深色科技风）
 *
 * 可拖动分割条：
 *   向上拖 → 聊天全屏（地图最小化）
 *   向下拖 → 地图全屏（聊天最小化）
 *   松手自动吸附到最近档位
 */

import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, FlatList,
  StyleSheet, Keyboard, SafeAreaView, StatusBar,
  Dimensions, PanResponder, ScrollView,
} from 'react-native';
import { WebView } from 'react-native-webview';
import { API_BASE_URL } from '../config/dev';
import { getValidAccessToken } from '../services/auth-client';
import { navigateWithAmap } from '../services/auto-navigate';

const { height: SCREEN_H } = Dimensions.get('window');
const DIVIDER_H = 36;
const STATUS_BAR_H = 44;
const USABLE_H = SCREEN_H - STATUS_BAR_H;

// 三个档位的地图高度
const SNAP = {
  map: USABLE_H - DIVIDER_H - 60,   // 地图全屏（聊天只剩标题+输入框）
  half: Math.floor(USABLE_H * 0.45), // 默认对半
  chat: 80,                           // 聊天全屏（地图最小化）
};

const C = {
  bg: '#0D1117', panel: '#161B22', input: '#21262D',
  border: '#30363D', primary: '#6366F1', cyan: '#22D3EE',
  text: '#F0F6FC', muted: '#8B949E',
};

interface ChatMessage { id: string; role: 'user' | 'ai'; content: string; }
interface WaypointPin { id: string; name: string; type: string; order: number; lat: number; lng: number; }

function buildMapHtml(waypoints: WaypointPin[]): string {
  const hour = new Date().getHours();
  const isDark = hour >= 18 || hour < 6; // 18:00-06:00 自动深色

  // 深色瓦片：CartoDB Dark Matter；浅色瓦片：CartoDB Positron
  const tileUrl = isDark
    ? 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png'
    : 'https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png';

  const colors: Record<string, string> = {
    attraction: '#F59E0B', lodging: '#8B5CF6',
    meal: '#EF4444', rest: '#22D3EE', transit: '#6366F1',
  };

  const markersJs = waypoints.map(wp => {
    const color = colors[wp.type] ?? '#6366F1';
    return `L.marker([${wp.lat},${wp.lng}],{icon:L.divIcon({className:'',html:'<div style="background:${color};color:#fff;padding:2px 8px;border-radius:10px;font-size:11px;font-weight:700;white-space:nowrap;box-shadow:0 2px 6px rgba(0,0,0,0.3);border:2px solid #fff">${wp.order+1}. ${wp.name}</div>',iconSize:[0,0],iconAnchor:[-5,20]})}).addTo(map);`;
  }).join('\n');

  const pathJs = ''; // 不画直线，只画 API 返回的真实路线

  const center = waypoints.length > 0 ? `[${waypoints[0].lat},${waypoints[0].lng}]` : '[35.86,104.19]';
  const zoom = waypoints.length > 0 ? 11 : 4;
  const fitBounds = waypoints.length > 1
    ? `map.fitBounds([${waypoints.map(w => `[${w.lat},${w.lng}]`).join(',')}],{padding:[30,30]});`
    : '';

  // 用高德路线规划 API 获取真实路径（通过云端代理避免跨域）
  const routeJs = waypoints.length > 1 ? `
(function(){
  var key='5d58cc605dedacebd85e3d1a558a023a';
  var wps=[${waypoints.map(w => `{lat:${w.lat},lng:${w.lng}}`).join(',')}];
  function drawRoute(from,to){
    var url='https://restapi.amap.com/v3/direction/driving?key='+key+'&origin='+from.lng+','+from.lat+'&destination='+to.lng+','+to.lat+'&extensions=base&strategy=0';
    var xhr=new XMLHttpRequest();
    xhr.open('GET',url,true);
    xhr.onload=function(){
      try{
        var data=JSON.parse(xhr.responseText);
        if(data.route&&data.route.paths&&data.route.paths[0]){
          var steps=data.route.paths[0].steps;
          var coords=[];
          for(var s=0;s<steps.length;s++){
            var pts=steps[s].polyline.split(';');
            for(var p=0;p<pts.length;p++){
              var ll=pts[p].split(',');
              coords.push([parseFloat(ll[1]),parseFloat(ll[0])]);
            }
          }
          if(coords.length>0){
            L.polyline(coords,{color:'#6366F1',weight:5,opacity:0.9}).addTo(map);
          }
        }
      }catch(e){}
    };
    xhr.send();
  }
  for(var i=0;i<wps.length-1;i++){
    drawRoute(wps[i],wps[i+1]);
  }
})();
` : '';

  return `<!DOCTYPE html><html><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1.0,user-scalable=no">
<link rel="stylesheet" href="https://cdn.bootcdn.net/ajax/libs/leaflet/1.9.4/leaflet.min.css"/>
<script src="https://cdn.bootcdn.net/ajax/libs/leaflet/1.9.4/leaflet.min.js"></script>
<style>*{margin:0;padding:0}html,body,#map{width:100%;height:100%}
.leaflet-control-attribution{display:none!important}
#theme-btn{position:absolute;top:10px;right:10px;z-index:1000;background:${isDark?'#161B22':'#fff'};border:1px solid ${isDark?'#30363D':'#ddd'};border-radius:20px;padding:6px 12px;font-size:12px;color:${isDark?'#F0F6FC':'#333'};cursor:pointer;box-shadow:0 2px 6px rgba(0,0,0,0.2)}
</style>
</head><body>
<div id="map"></div>
<button id="theme-btn" onclick="toggleTheme()">🌓 切换主题</button>
<script>
var isDark=${isDark};
var darkTile='https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png';
var lightTile='https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png';
var map=L.map('map',{center:${center},zoom:${zoom},zoomControl:false});
var tileLayer=L.tileLayer(isDark?darkTile:lightTile,{maxZoom:18,subdomains:'abcd'}).addTo(map);
${markersJs}
${pathJs}
${fitBounds}
${routeJs}
function toggleTheme(){
  isDark=!isDark;
  map.removeLayer(tileLayer);
  tileLayer=L.tileLayer(isDark?darkTile:lightTile,{maxZoom:18,subdomains:'abcd'}).addTo(map);
  var btn=document.getElementById('theme-btn');
  btn.style.background=isDark?'#161B22':'#fff';
  btn.style.color=isDark?'#F0F6FC':'#333';
  btn.style.borderColor=isDark?'#30363D':'#ddd';
}
</script></body></html>`;
}

export function MapPlanScreen(): React.JSX.Element {
  const [messages, setMessages] = useState<ChatMessage[]>([
    { id: '0', role: 'ai', content: '你好！我是你的 AI 旅行管家 ✨\n\n告诉我想去哪里、预算多少、几天出行，我来帮你规划最佳路线！' },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [waypoints, setWaypoints] = useState<WaypointPin[]>([]);
  const [mapHeight, setMapHeight] = useState(SNAP.half);
  const [keyboardHeight, setKeyboardHeight] = useState(0);
  const [inputFocused, setInputFocused] = useState(false);

  const flatListRef = useRef<FlatList>(null);
  const dragStartY = useRef(0);
  const dragStartMapH = useRef(SNAP.half);

  // 键盘监听
  useEffect(() => {
    const show = Keyboard.addListener('keyboardDidShow', (e) => {
      setKeyboardHeight(e.endCoordinates.height);
      setTimeout(() => flatListRef.current?.scrollToEnd({ animated: true }), 150);
    });
    const hide = Keyboard.addListener('keyboardDidHide', () => setKeyboardHeight(0));
    return () => { show.remove(); hide.remove(); };
  }, []);

  // PanResponder — 拖动分割条
  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderGrant: (_, gs) => {
        dragStartY.current = gs.y0;
        dragStartMapH.current = mapHeight;
      },
      onPanResponderMove: (_, gs) => {
        const newH = Math.max(SNAP.chat, Math.min(SNAP.map, dragStartMapH.current + gs.dy));
        setMapHeight(newH);
      },
      onPanResponderRelease: (_, gs) => {
        // 吸附到最近档位
        const finalH = dragStartMapH.current + gs.dy;
        const snapPoints = [SNAP.chat, SNAP.half, SNAP.map];
        const nearest = snapPoints.reduce((prev, curr) =>
          Math.abs(curr - finalH) < Math.abs(prev - finalH) ? curr : prev
        );
        setMapHeight(nearest);
        // 向下拖到地图全屏时关闭键盘
        if (nearest === SNAP.map) Keyboard.dismiss();
      },
    })
  ).current;

  const handleNavigate = async (wp: WaypointPin) => {
    await navigateWithAmap({
      destLat: wp.lat,
      destLng: wp.lng,
      destName: wp.name,
      mode: 'driving',
    });
  };

  const sendMessage = async () => {
    if (!input.trim() || loading) return;
    const text = input.trim();
    setInput('');
    Keyboard.dismiss(); // 发送后关闭键盘
    setMapHeight(SNAP.chat); // 聊天全屏展示
    const userMsg: ChatMessage = { id: Date.now().toString(), role: 'user', content: text };
    setMessages(prev => [...prev, userMsg]);
    setLoading(true);
    setTimeout(() => flatListRef.current?.scrollToEnd({ animated: true }), 50);

    try {
      const token = await getValidAccessToken();
      const res = await fetch(`${API_BASE_URL}/api/ai/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
        body: JSON.stringify({ message: text, history: messages.slice(-6).map(m => ({ role: m.role, content: m.content })) }),
      });
      let reply = ''; let newWps: WaypointPin[] = [];
      if (res.ok) {
        const data = await res.json() as { reply: string; waypoints?: WaypointPin[] };
        reply = data.reply;
        if (data.waypoints?.length) newWps = data.waypoints;
      } else { reply = localReply(text); newWps = localWaypoints(text); }
      setMessages(prev => [...prev, { id: (Date.now()+1).toString(), role: 'ai', content: reply }]);
      if (newWps.length) {
        setWaypoints(newWps);
        setMapHeight(SNAP.half); // 有路线时自动展示地图
      }
    } catch {
      setMessages(prev => [...prev, { id: (Date.now()+1).toString(), role: 'ai', content: '网络连接失败，请重试。' }]);
    } finally {
      setLoading(false);
      setTimeout(() => flatListRef.current?.scrollToEnd({ animated: true }), 100);
    }
  };

  const isMapFull = mapHeight >= SNAP.map - 10;
  const isChatFull = mapHeight <= SNAP.chat + 10;
  const hasInput = input.trim().length > 0;

  return (
    <SafeAreaView style={s.safe}>
      <StatusBar barStyle="light-content" backgroundColor={C.bg} />

      {/* 地图区域 */}
      <View style={[s.mapWrap, { height: mapHeight }]}>
        <WebView
          key={`map-${waypoints.length}-${waypoints[0]?.id ?? 'empty'}`}
          source={{ html: buildMapHtml(waypoints) }}
          style={s.webview}
          javaScriptEnabled domStorageEnabled
          originWhitelist={['*']} mixedContentMode="always"
          allowFileAccess allowUniversalAccessFromFileURLs
          onError={(e) => console.warn('WebView error:', JSON.stringify(e.nativeEvent))}
          onHttpError={(e) => console.warn('WebView HTTP error:', e.nativeEvent.statusCode, e.nativeEvent.url)}
          onMessage={(e) => console.log('WebView msg:', e.nativeEvent.data)}
        />
        {/* 地图最小化时显示提示 */}
        {isChatFull && (
          <View style={s.mapMinHint} pointerEvents="none">
            <Text style={s.mapMinText}>地图已最小化</Text>
          </View>
        )}
      </View>

      {/* ===== 可拖动分割条 ===== */}
      <View style={s.divider} {...panResponder.panHandlers}>
        <View style={s.dividerHandle} />
      </View>

      {/* 地图全屏时：悬浮聊天气泡 */}
      {isMapFull && (
        <TouchableOpacity
          style={s.floatBubble}
          onPress={() => setMapHeight(SNAP.half)}
          activeOpacity={0.85}
        >
          <View style={s.floatBubbleAvatar}><Text style={s.floatBubbleAvatarText}>🤖</Text></View>
          <Text style={s.floatBubbleText} numberOfLines={1}>
            {[...messages].reverse().find(m => m.role === 'ai')?.content.split('\n')[0] ?? '点击展开对话'}
          </Text>
          <Text style={s.floatBubbleArrow}>▲</Text>
        </TouchableOpacity>
      )}

      {/* 聊天面板（地图全屏时完全隐藏） */}
      {!isMapFull && (
      <View style={[s.chatPanel, { marginBottom: keyboardHeight }]}>
        {/* 标题栏 */}
        <View style={s.chatHeader}>
          <View style={s.chatHeaderLeft}>
            <View style={s.aiAvatar}><Text style={s.aiAvatarText}>🤖</Text></View>
            <Text style={s.chatTitle}>AI 旅行管家</Text>
          </View>
          {loading && <Text style={s.loadingText}>正在思考···</Text>}
        </View>

        {/* 消息列表（地图全屏时隐藏） */}
        {!isMapFull && (
          <FlatList
            ref={flatListRef}
            data={messages}
            keyExtractor={item => item.id}
            style={s.list}
            contentContainerStyle={s.listContent}
            keyboardShouldPersistTaps="handled"
            renderItem={({ item }) => (
              <View style={[s.row, item.role === 'user' ? s.rowRight : s.rowLeft]}>
                {item.role === 'ai' && <View style={s.msgAvatar}><Text style={s.msgAvatarText}>🤖</Text></View>}
                <View style={[s.bubble, item.role === 'user' ? s.userBubble : s.aiBubble]}>
                  <Text style={[s.bubbleText, item.role === 'user' ? s.userText : s.aiText]}>{item.content}</Text>
                </View>
              </View>
            )}
            ListFooterComponent={loading ? (
              <View style={[s.row, s.rowLeft]}>
                <View style={s.msgAvatar}><Text style={s.msgAvatarText}>🤖</Text></View>
                <View style={[s.bubble, s.aiBubble]}><Text style={[s.aiText, { letterSpacing: 4 }]}>···</Text></View>
              </View>
            ) : null}
          />
        )}

        {/* 快捷建议 */}
        {messages.length <= 1 && !isMapFull && (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={s.suggestions} contentContainerStyle={s.suggestionsContent}>
            {['北京3天', '西安古迹游', '成都美食', '云南自驾', '三亚海岛', '西藏自驾'].map(chip => (
              <TouchableOpacity key={chip} style={s.chip} onPress={() => setInput(chip)}>
                <Text style={s.chipText}>{chip}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        )}

        {/* 导航操作栏 — 有 waypoints 时显示 */}
        {waypoints.length > 0 && !isMapFull && (
          <View style={s.navBar}>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.navBarContent}>
              <TouchableOpacity
                style={s.startNavBtn}
                onPress={() => {
                  setMapHeight(SNAP.half); // 先展示地图看路线
                  handleNavigate(waypoints[0]); // 跳转高德导航到第一个点
                }}
                activeOpacity={0.7}
              >
                <Text style={s.startNavBtnText}>🚀 确认路线·开始导航</Text>
              </TouchableOpacity>
              {waypoints.slice(0, 5).map(wp => (
                <TouchableOpacity
                  key={wp.id}
                  style={s.navBtn}
                  onPress={() => handleNavigate(wp)}
                  activeOpacity={0.7}
                >
                  <Text style={s.navBtnIcon}>🧭</Text>
                  <Text style={s.navBtnText} numberOfLines={1}>{wp.name}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        )}

        {/* 输入框 */}
        <View style={s.inputArea}>
          <TextInput
            style={[s.input, inputFocused && s.inputFocused]}
            value={input}
            onChangeText={setInput}
            onFocus={() => setInputFocused(true)}
            onBlur={() => setInputFocused(false)}
            placeholder="输入你的旅行想法..."
            placeholderTextColor={C.muted}
            multiline maxLength={500}
            textAlignVertical="center"
          />
          <TouchableOpacity
            style={[s.sendBtn, hasInput && !loading ? s.sendBtnActive : s.sendBtnOff]}
            onPress={sendMessage} disabled={!hasInput || loading} activeOpacity={0.8}
          >
            <Text style={s.sendIcon}>↑</Text>
          </TouchableOpacity>
        </View>
      </View>
      )}
    </SafeAreaView>
  );
}

function localReply(msg: string): string {
  const m = msg.toLowerCase();
  if (m.includes('北京')) return '北京是个绝佳选择！🏛️\n\n推荐3日游：\n• Day 1：故宫 → 天安门 → 王府井\n• Day 2：八达岭长城 → 颐和园\n• Day 3：天坛 → 南锣鼓巷\n\n路线已标注在地图上！';
  if (m.includes('西安')) return '西安历史文化丰富！🏺\n\n推荐3日游：\n• Day 1：兵马俑 → 华清宫\n• Day 2：城墙骑行 → 回民街 → 大雁塔\n• Day 3：陕西历史博物馆 → 钟鼓楼\n\n路线已标注！';
  if (m.includes('成都')) return '成都，来了就不想走！🐼\n\n推荐3日游：\n• Day 1：大熊猫基地 → 宽窄巷子\n• Day 2：都江堰 → 青城山\n• Day 3：锦里 → 武侯祠 → 春熙路\n\n路线已标注！';
  return '请告诉我更多信息：\n• 想去哪个城市？\n• 计划几天？\n• 预算多少？';
}

function localWaypoints(msg: string): WaypointPin[] {
  const m = msg.toLowerCase();
  if (m.includes('北京')) return [
    { id:'1', name:'故宫', type:'attraction', order:0, lat:39.9163, lng:116.3972 },
    { id:'2', name:'天安门', type:'attraction', order:1, lat:39.9055, lng:116.3976 },
    { id:'3', name:'王府井', type:'meal', order:2, lat:39.9142, lng:116.4133 },
    { id:'4', name:'八达岭长城', type:'attraction', order:3, lat:40.3594, lng:116.0201 },
    { id:'5', name:'颐和园', type:'attraction', order:4, lat:39.9999, lng:116.2755 },
  ];
  if (m.includes('西安')) return [
    { id:'1', name:'兵马俑', type:'attraction', order:0, lat:34.3847, lng:109.2733 },
    { id:'2', name:'华清宫', type:'attraction', order:1, lat:34.3617, lng:109.2139 },
    { id:'3', name:'西安城墙', type:'attraction', order:2, lat:34.2658, lng:108.9540 },
    { id:'4', name:'回民街', type:'meal', order:3, lat:34.2667, lng:108.9400 },
    { id:'5', name:'大雁塔', type:'attraction', order:4, lat:34.2278, lng:108.9598 },
  ];
  if (m.includes('成都')) return [
    { id:'1', name:'大熊猫基地', type:'attraction', order:0, lat:30.7367, lng:104.1497 },
    { id:'2', name:'宽窄巷子', type:'attraction', order:1, lat:30.6667, lng:104.0500 },
    { id:'3', name:'都江堰', type:'attraction', order:2, lat:30.9988, lng:103.6170 },
    { id:'4', name:'锦里', type:'attraction', order:3, lat:30.6417, lng:104.0417 },
  ];
  return [];
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: C.bg },
  mapWrap: { overflow: 'hidden' },
  webview: { flex: 1 },
  mapMinHint: { ...StyleSheet.absoluteFillObject, justifyContent: 'center', alignItems: 'center', backgroundColor: 'rgba(13,17,23,0.7)' },
  mapMinText: { color: C.muted, fontSize: 13 },

  // 分割条
  divider: {
    height: DIVIDER_H,
    backgroundColor: C.panel,
    borderTopWidth: 1, borderBottomWidth: 1, borderColor: C.border,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
  },
  dividerHandle: {
    width: 48, height: 5, borderRadius: 3,
    backgroundColor: C.primary,
    shadowColor: C.primary, shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.8, shadowRadius: 6, elevation: 4,
  },

  // 地图全屏时悬浮气泡
  floatBubble: {
    position: 'absolute', bottom: 16, left: 16, right: 16,
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: C.panel,
    borderRadius: 24, paddingHorizontal: 14, paddingVertical: 10,
    borderWidth: 1, borderColor: C.primary,
    shadowColor: C.primary, shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.5, shadowRadius: 12, elevation: 8,
    gap: 10,
  },
  floatBubbleAvatar: {
    width: 28, height: 28, borderRadius: 14,
    backgroundColor: C.primary, justifyContent: 'center', alignItems: 'center',
  },
  floatBubbleAvatarText: { fontSize: 14 },
  floatBubbleText: { flex: 1, fontSize: 14, color: C.text },
  floatBubbleArrow: { fontSize: 12, color: C.muted },

  chatPanel: { flex: 1, backgroundColor: C.bg },
  chatHeader: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: 16, paddingVertical: 10,
    backgroundColor: C.panel, borderBottomWidth: 1, borderBottomColor: C.border,
  },
  chatHeaderLeft: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  aiAvatar: {
    width: 30, height: 30, borderRadius: 15, backgroundColor: C.primary,
    justifyContent: 'center', alignItems: 'center',
    shadowColor: C.primary, shadowOffset: { width: 0, height: 0 }, shadowOpacity: 0.6, shadowRadius: 6, elevation: 4,
  },
  aiAvatarText: { fontSize: 15 },
  chatTitle: { fontSize: 15, fontWeight: '700', color: C.text },
  loadingText: { fontSize: 12, color: C.cyan },

  list: { flex: 1 },
  listContent: { padding: 12, paddingBottom: 4 },
  row: { flexDirection: 'row', marginBottom: 12, alignItems: 'flex-end' },
  rowLeft: { justifyContent: 'flex-start' },
  rowRight: { justifyContent: 'flex-end' },
  msgAvatar: {
    width: 26, height: 26, borderRadius: 13, backgroundColor: C.primary,
    justifyContent: 'center', alignItems: 'center', marginRight: 6,
  },
  msgAvatarText: { fontSize: 13 },
  bubble: { maxWidth: '75%', borderRadius: 18, paddingHorizontal: 14, paddingVertical: 10 },
  userBubble: { backgroundColor: C.primary, borderBottomRightRadius: 4 },
  aiBubble: { backgroundColor: C.input, borderBottomLeftRadius: 4, borderWidth: 1, borderColor: C.border },
  bubbleText: { fontSize: 15, lineHeight: 22 },
  userText: { color: '#FFFFFF' },
  aiText: { color: C.text },

  suggestions: { maxHeight: 44 },
  suggestionsContent: { paddingHorizontal: 12, paddingVertical: 6, gap: 8 },
  chip: { backgroundColor: C.input, borderRadius: 16, paddingHorizontal: 14, paddingVertical: 7, borderWidth: 1, borderColor: C.primary },
  chipText: { fontSize: 13, color: C.cyan, fontWeight: '500' },

  inputArea: {
    flexDirection: 'row', alignItems: 'flex-end',
    paddingHorizontal: 12, paddingVertical: 10,
    backgroundColor: C.panel, borderTopWidth: 1, borderTopColor: C.border, gap: 8,
  },

  // 导航操作栏
  navBar: {
    backgroundColor: C.panel,
    borderTopWidth: 1, borderTopColor: C.border,
    paddingVertical: 8,
  },
  navBarContent: { paddingHorizontal: 12, gap: 8 },
  startNavBtn: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: C.primary,
    borderRadius: 20, paddingHorizontal: 16, paddingVertical: 10,
    shadowColor: C.primary, shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.6, shadowRadius: 8, elevation: 5,
  },
  startNavBtnText: { fontSize: 14, color: '#FFFFFF', fontWeight: '700' },
  navBtn: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: 'rgba(99,102,241,0.15)',
    borderWidth: 1, borderColor: C.primary,
    borderRadius: 20, paddingHorizontal: 12, paddingVertical: 8, gap: 6,
  },
  navBtnIcon: { fontSize: 14 },
  navBtnText: { fontSize: 13, color: C.cyan, fontWeight: '600', maxWidth: 80 },
  input: {
    flex: 1, minHeight: 42, maxHeight: 120,
    backgroundColor: C.input, borderRadius: 21,
    paddingHorizontal: 16, paddingVertical: 10,
    fontSize: 15, color: C.text, textAlignVertical: 'center',
    borderWidth: 1, borderColor: C.border,
  },
  inputFocused: {
    borderColor: C.primary,
    shadowColor: C.primary, shadowOffset: { width: 0, height: 0 }, shadowOpacity: 0.3, shadowRadius: 6, elevation: 3,
  },
  sendBtn: { width: 42, height: 42, borderRadius: 21, justifyContent: 'center', alignItems: 'center' },
  sendBtnActive: {
    backgroundColor: C.primary,
    shadowColor: C.primary, shadowOffset: { width: 0, height: 0 }, shadowOpacity: 0.7, shadowRadius: 10, elevation: 6,
  },
  sendBtnOff: { backgroundColor: C.border },
  sendIcon: { color: '#FFFFFF', fontSize: 20, fontWeight: '700' },
});
