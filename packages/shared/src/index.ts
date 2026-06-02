// Source: design.md §3 数据模型 + §4.6 / §4.7 / §4.12.3 派生类型。
// 统一 re-export；全部 type-only，便于消费方 tree-shaking。

export type * from './types/trip';
export type * from './types/poi';
export type * from './types/booking';
export type * from './types/user';
export type * from './types/subscription';
export type * from './types/partner';
export type * from './types/guide';
export type * from './types/offline';
export type * from './types/device-control';
