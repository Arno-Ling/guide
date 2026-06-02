# 需求文档：智游伴侣·AI 自驾旅行管家（移动端）

## 1. 引言

### 1.1 项目概述

**智游伴侣**（Travel_Companion_App）是一款面向消费者的 AI 驱动旅行管家移动应用（iOS / Android），基于 React Native 跨平台开发，后端复用桌面版核心引擎。产品核心价值主张是：**"替用户做完脏活累活，只留确认键"**，通过 AI 代替用户思考、规划、决策和执行，把出行全流程（从预算规划到返程）浓缩为若干次"确认"动作。

### 1.2 要解决的核心问题

传统出行规划和同类 AI 产品存在以下痛点：

1. **决策负担重**：用户需要自行在携程、美团、飞猪、去哪儿、高德、百度等多个平台之间切换、比较、决策。
2. **信息割裂**：官方信息与真实用户评价分散，商家刷分现象普遍，缺乏可信的综合信息源。
3. **个性化不足**：大众化攻略无法匹配用户体能、偏好、预算、时间等多维约束。
4. **突发情况响应慢**：行程中出现天气、路况、体力、心情变化时，重新规划成本极高。
5. **线下导游体系固化**：讲解内容陈旧单一、存在强制消费、无法个性化。

### 1.3 竞品分析与差异化

| 维度 | 同类产品（千问等 MCP 接入型） | 智游伴侣 |
|------|----------------------------|----------|
| 交互深度 | 对话 + 建议，决策仍由用户 | 代替用户思考和决策，用户只按"确认" |
| 生态范围 | 局限于母公司生态 | 跨平台整合携程、美团、飞猪、去哪儿、高德、百度等 |
| 权限模型 | 仅简单操作（点外卖、导航） | 获取较高可控权限，执行全流程代办 |
| 信息源 | 官网或单一平台 | 正史 + 文献 + 多平台真实用户评价 + 小众口碑挖掘 |
| 个性化 | 通用推荐 | 结合本地偏好、体能、预算、情境的深度个性化 |
| 合作生态 | 无 | 房车厂、车企智驾、限行临时通行证等深度合作 |
| 讲解能力 | 无或简单 POI 介绍 | 对话式景点讲解，比线下导游更全面 |

### 1.4 产品定位

借鉴"互联网+"思想，打造**"OpenClaw+"**——把面向科技公司和开发者的 OpenClaw 模式，重构为面向消费者的可消费级产品。产品核心宣传点有两个：

1. **全流程代办能力**（主宣传点）
2. **安全保障能力**（次宣传点，依托位置与摄像头权限）

### 1.5 范围

本需求文档覆盖移动端 App 首个可交付版本的功能边界，包括：行程规划、跨平台预订、导航出行、对话式讲解、安全保障、个性化、动态重规划、用户分级与付费模式、合作生态接入、非功能性需求。

---

## 2. 术语表（Glossary）

- **Travel_Companion_App**：智游伴侣移动端应用整体系统，包含移动端 UI 与云端服务。
- **Mobile_Client**：运行在用户 iOS / Android 设备上的 React Native 客户端。
- **Cloud_Service**：承载 AI 决策、数据聚合、任务编排的 Node.js 云端服务。
- **Decision_Engine**：云端 AI 决策引擎，负责行程规划、动态重规划、推荐排序。
- **Data_Aggregator**：跨平台数据聚合器，从携程、美团、飞猪、去哪儿、高德、百度等外部服务拉取并归一化数据。
- **Review_Analyzer**：评价分析器，聚合多来源用户评价并识别疑似刷分内容。
- **Booking_Executor**：预订执行器，基于深度链接跳转到 OTA App 完成预订并回收结果。
- **Deep_Link_Handler**：深度链接处理器，负责调起外部 App 与解析回传参数。
- **Navigation_Service**：导航服务，优先调起高德 / 百度 / 系统地图 App 进行驾车或公交导航。
- **Dynamic_Replanner**：动态重规划器，在行程执行中根据触发事件调整计划。
- **Voice_Guide**：对话式景点讲解器，基于正史、文献、多元资料生成个性化讲解。
- **Safety_Module**：安全模块，基于位置与摄像头权限提供紧急救助与本地化建议。
- **Preference_Store**：用户偏好存储，存储在本地设备端以节省云端资源并保护隐私。
- **Subscription_Manager**：订阅与计费管理模块，负责用户分级、额度、按次付费计费。
- **Partner_Integrator**：合作方集成器，对接房车厂、车企智驾、限行通行证申请等合作接口。
- **Offline_Manager**：离线数据管理器，负责行程、POI、地图瓦片的下载与同步。
- **OTA**：Online Travel Agency，在线旅行代理商（携程、美团、飞猪、去哪儿等）。
- **POI**：Point of Interest，兴趣点（景点、餐厅、酒店、咖啡店等）。
- **Trip_Plan**：行程计划对象，包含预算、出行方式、途经点、预订项、时间线。
- **Waypoint**：途经点，行程中的一个地理节点及其关联信息（POI、预订、讲解）。
- **Confirmation_Action**：确认动作，用户对 AI 生成方案执行的一次点击确认。
- **Long_Trip**：长途旅行，跨省或行程天数 ≥ 3 天的旅行（用于用户额度计算）。
- **Short_Trip**：短途旅行，同城或行程天数 ≤ 2 天的旅行（用于用户额度计算）。
- **Free_Tier**：基础用户等级，提供有限额度的免费或低价服务。
- **Mid_Tier**：中级付费用户等级，提供多次规划、评价推荐、企业合作权益。
- **Premium_Tier**：顶级付费用户等级，提供全定制服务。
- **Pay_Per_Use**：按次付费模式，每次规划单独计费。
- **Token_Cost_Pass_Through**：Token 成本透传，初期调用第三方大模型时由用户承担对应 token 费用。

---

## 3. 用户角色与用户故事（User Stories）

### 3.1 用户角色定义

- **Free_User**：免费 / 低价基础用户
- **Mid_Tier_User**：中级付费用户
- **Premium_User**：顶级付费用户
- **Pay_Per_Use_User**：按次付费用户（过免费期后）
- **New_User**：初次使用、尚未订阅的用户
- **Traveler**：任一正在使用行程服务的用户统称

### 3.2 核心用户故事

- **US-01**：作为 New_User，我希望只输入目的地和预算就能得到一份完整行程，这样我不用自己跑多个 App 比较。
- **US-02**：作为 Traveler，我希望 AI 替我决定出行方式（自驾 / 打车 / 公交 / 飞机 / 火车），这样我不用动脑。
- **US-03**：作为自驾 Traveler，我希望看到最佳出发时机、路线、油量预估和自动导航，这样我专心开车。
- **US-04**：作为使用公共交通的 Traveler，我希望知道下一班车的时间，这样我不会错过。
- **US-05**：作为 Traveler，我希望景点评价来自真实用户而不是刷分，这样我能做出放心选择。
- **US-06**：作为 Traveler，我希望能一键预订门票和酒店，这样我不用重复填写信息。
- **US-07**：作为 Traveler，我希望行程可以随时更改（提前回家、临时休息、叫车回酒店），这样我不被计划束缚。
- **US-08**：作为 Traveler，我希望推荐能根据我的体能、步行耐力、爬山能力来调整，这样我不会累到。
- **US-09**：作为 Traveler，我希望 AI 提示我带多少水，这样我不用自己估算。
- **US-10**：作为 Traveler，我希望看到小众"苍蝇馆"和尚无评价的餐厅推荐，这样我能有新发现。
- **US-11**：作为房车用户，我希望 AI 结合房车参数设计专属方案并避开限行，这样房车不再是摆设。
- **US-12**：作为去北京旅游的 Traveler，我希望 AI 帮我申请临时通行证，这样我不用自己跑流程。
- **US-13**：作为 Traveler，我希望在景点得到对话式讲解，这样比线下导游更全面也不被强制购物。
- **US-14**：作为 Traveler，我希望 App 在紧急情况下快速联系救助，这样出行更安全。
- **US-15**：作为 Traveler，我希望 App 根据我的实时位置像本地人一样推荐周边，这样我有沉浸体验。
- **US-16**：作为 Traveler，我希望得到基于网评的性价比购物建议但不被强制，这样我可以自由选择。
- **US-17**：作为 Traveler，我希望有打卡拍照方案和背景音乐推荐，这样我的体验更有仪式感。
- **US-18**：作为 Free_User，我希望在额度内免费体验产品，这样我可以在付费前评估价值。
- **US-19**：作为 Mid_Tier_User，我希望得到抄底机票、优惠券和更广的信息源，这样我的付费值回票价。
- **US-20**：作为 Premium_User，我希望所有细节都被全定制，这样我的旅行独一无二。
- **US-21**：作为 Pay_Per_Use_User，我希望每次规划都按定制程度付费，这样支出透明可控。
- **US-22**：作为 Traveler，我希望我的偏好存在本地设备，这样我的隐私得到保护。
- **US-23**：作为 Traveler，我希望在弱网或无网时仍能查看行程和离线地图，这样我不担心信号。

---

## 4. 功能需求

### 4.1 需求模块划分

- Requirement 1：行程规划（Trip Planning）
- Requirement 2：跨平台预订（Cross-Platform Booking）
- Requirement 3：导航与出行（Navigation & Transport）
- Requirement 4：评价与信息聚合（Reviews & Information）
- Requirement 5：对话式景点讲解（Voice Guide）
- Requirement 6：动态重规划（Dynamic Replanning）
- Requirement 7：安全与紧急救助（Safety）
- Requirement 8：个性化与本地偏好（Personalization）
- Requirement 9：购物与性价比推荐（Shopping）
- Requirement 10：打卡、拍照、音乐等细分体验（Micro-Experience）
- Requirement 11：用户分级与付费模式（Subscription & Billing）
- Requirement 12：合作生态（Partner Ecosystem）
- Requirement 13：离线支持（Offline Support）
- Requirement 14：深度链接集成（Deep Link）
- Requirement 15：非功能性需求（Performance / Security / Privacy / Usability）

---

### Requirement 1：行程规划（Trip Planning）

**User Story:** 作为 Traveler，我想只输入预算、目的地和出行时间就能得到从出发到返程的全流程计划，这样我不必再跨多个 App 比较决策。

#### Acceptance Criteria

1. WHEN Traveler 在 Mobile_Client 提交目的地、出行时间、预算和偏好，THE Decision_Engine SHALL 在 30 秒内生成包含出行方式、日程、途经点、预订建议的 Trip_Plan。
2. WHEN 生成 Trip_Plan，THE Decision_Engine SHALL 覆盖从出发到返程的完整链路，包括交通、住宿、景点、餐饮、休憩节点。
3. WHEN Trip_Plan 包含多种出行方式候选项（自驾 / 打车 / 公交 / 飞机 / 火车），THE Decision_Engine SHALL 基于预算、时间、偏好选出一个推荐项并附带理由。
4. WHEN Traveler 查看生成的 Trip_Plan，THE Mobile_Client SHALL 提供"一键确认"入口以进入执行阶段。
5. IF 输入的预算不足以完成任一候选方案，THEN THE Decision_Engine SHALL 返回可负担的降级方案并在返回结果中明确标注预算差额。
6. WHERE Traveler 指定了体能等级（步行 / 爬山耐力），THE Decision_Engine SHALL 在行程强度和单日活动数量上做对应调整。
7. WHEN Trip_Plan 生成完成，THE Decision_Engine SHALL 为每个活动节点给出建议携水量（单位：毫升）。

---

### Requirement 2：跨平台预订（Cross-Platform Booking）

**User Story:** 作为 Traveler，我想通过 App 直接完成机票、火车票、酒店、门票的预订，这样我不必在多个 OTA 之间来回切换。

#### Acceptance Criteria

1. WHEN Trip_Plan 包含预订项（机票 / 火车票 / 酒店 / 门票），THE Booking_Executor SHALL 为每一项生成对应 OTA（携程 / 美团 / 飞猪 / 去哪儿）的深度链接。
2. WHEN Traveler 点击某一预订项，THE Deep_Link_Handler SHALL 调起对应 OTA App 并预填参数（商品 ID、日期、人数）。
3. IF 目标 OTA App 未安装，THEN THE Deep_Link_Handler SHALL 回退打开对应 OTA 的 H5 页面。
4. WHEN OTA 完成下单并回跳到 Travel_Companion_App，THE Deep_Link_Handler SHALL 解析回传参数并更新预订项状态为"已预订"。
5. WHEN Traveler 授权自动抢票服务，THE Booking_Executor SHALL 在车票 / 机票开售时按预设条件自动提交订单。
6. WHERE Traveler 处于 Mid_Tier_User 或 Premium_User 等级，THE Booking_Executor SHALL 在预订流程中应用可用的企业合作优惠券和特价票。
7. IF 深度链接调起失败超过 2 次，THEN THE Deep_Link_Handler SHALL 提示用户并在界面中展示手动操作指引。

---

### Requirement 3：导航与出行（Navigation & Transport）

**User Story:** 作为 Traveler，我想让 App 自动处理路线、时机、导航和公共交通查询，这样出行过程不用动脑。

#### Acceptance Criteria

1. WHEN Traveler 选择自驾方案，THE Navigation_Service SHALL 提供推荐路线、推荐出发时间和油量预估。
2. WHEN Traveler 点击开始导航，THE Navigation_Service SHALL 优先调起高德地图 App 并传入途经点与终点参数。
3. IF 高德地图 App 不可用，THEN THE Navigation_Service SHALL 依次回退到百度地图 App 与系统地图 App。
4. WHEN Traveler 选择公共交通方案，THE Data_Aggregator SHALL 返回下一班次时刻表、换乘路径和预计到达时间。
5. WHEN Traveler 处于行程执行中并请求"叫车回酒店"，THE Booking_Executor SHALL 生成打车深度链接并将酒店地址作为终点。
6. WHERE Travel_Companion_App 与合作车企的智驾系统已连接，THE Navigation_Service SHALL 把路线下发给车机执行。
7. WHEN Traveler 的车辆为房车，THE Navigation_Service SHALL 调用高德地图的限行数据，规划避开限行区域的路线。

---

### Requirement 4：评价与信息聚合（Reviews & Information）

**User Story:** 作为 Traveler，我想看到跨平台真实用户评价并且不被商家刷分误导，这样我能做出放心选择。

#### Acceptance Criteria

1. WHEN Traveler 查看任一 POI，THE Data_Aggregator SHALL 聚合来自至少 3 个外部来源（如美团、大众点评、携程、小红书等）的评价与评分。
2. WHEN Review_Analyzer 检测到疑似刷分评价，THE Review_Analyzer SHALL 在返回给 Mobile_Client 的数据中将其单独标注为"低可信"。
3. THE Data_Aggregator SHALL 在 POI 详情中同时展示官方介绍、正史 / 文献引用与真实用户评价。
4. WHERE 某个 POI 暂无任何用户评价，THE Decision_Engine SHALL 将其标记为"小众待验证"并可推荐给 Traveler 以收集反馈。
5. WHEN Traveler 对推荐的小众 POI 提交反馈，THE Review_Analyzer SHALL 将反馈归档并用于后续推荐权重调整。

---

### Requirement 5：对话式景点讲解（Voice Guide）

**User Story:** 作为 Traveler，我想在景点得到比线下导游更全面且可以反复追问的讲解，这样我能深入了解背景。

#### Acceptance Criteria

1. WHEN Traveler 到达某个已讲解 POI 的地理范围内，THE Voice_Guide SHALL 自动推送一次讲解内容入口。
2. WHEN Traveler 启动讲解，THE Voice_Guide SHALL 基于正史、文献、多元资料生成讲解文本，并展示所引用资料的来源列表。
3. WHEN Traveler 在讲解中追问具体问题，THE Voice_Guide SHALL 在讲解上下文内给出追问回答。
4. IF 某个 POI 在资料库中缺失权威资料，THEN THE Voice_Guide SHALL 返回"暂无权威资料"提示而不虚构内容。
5. THE Voice_Guide SHALL 不包含强制消费引导或合作商家推销内容。

---

### Requirement 6：动态重规划（Dynamic Replanning）

**User Story:** 作为 Traveler，我想随时修改行程，累了就找附近风景好的咖啡店休息，计划要变就变，这样我不被死计划束缚。

#### Acceptance Criteria

1. WHEN Traveler 在行程中请求"提前回家"，THE Dynamic_Replanner SHALL 在 10 秒内生成新的返程方案并提示需要取消或改签的预订项。
2. WHEN Traveler 在行程中请求"找附近咖啡店休息"，THE Data_Aggregator SHALL 返回当前位置周边 2 公里内综合评分靠前的咖啡店并支持"风景好 / 有特色"筛选。
3. WHEN 实时路况、天气、或 Traveler 体能预算发生显著变化，THE Dynamic_Replanner SHALL 主动提示建议调整并等待 Traveler 的 Confirmation_Action。
4. WHEN Traveler 确认重规划结果，THE Decision_Engine SHALL 更新 Trip_Plan 并推送至已订阅该行程的所有会话。
5. IF 重规划会导致已付费预订项损失，THEN THE Dynamic_Replanner SHALL 在确认界面上明确列出预计损失金额。

---

### Requirement 7：安全与紧急救助（Safety）

**User Story:** 作为 Traveler，我希望位置和摄像头权限首先被用于我的安全，这样我在陌生地方更放心。

#### Acceptance Criteria

1. WHEN Mobile_Client 首次请求位置或摄像头权限，THE Mobile_Client SHALL 明确告知权限的第一用途为"用户安全保障"。
2. WHEN Traveler 触发紧急救助功能，THE Safety_Module SHALL 在 5 秒内将当前位置与用户预设紧急联系人同步，并提供一键拨打 110 / 120 入口。
3. WHILE Traveler 处于行程执行状态，THE Safety_Module SHALL 按隐私设置对位置进行最低频次（≥ 30 秒间隔）的更新以支持本地化建议。
4. IF Traveler 在行程中超过预设时间未移动且未主动操作 App，THEN THE Safety_Module SHALL 发送关怀提示并询问是否需要救助。
5. THE Safety_Module SHALL 允许 Traveler 随时关闭位置与摄像头权限且不影响除安全与实时推荐外的其它功能可用性。

---

### Requirement 8：个性化与本地偏好（Personalization）

**User Story:** 作为 Traveler，我希望 AI 记住我的偏好但把数据放在本地，这样我既省云端资源又保护隐私。

#### Acceptance Criteria

1. THE Preference_Store SHALL 把 Traveler 的偏好、体能、预算历史、饮食禁忌等数据默认存储在本地设备端。
2. WHEN Cloud_Service 需要个性化输入，THE Mobile_Client SHALL 在请求中仅附带本次会话所必需的偏好字段。
3. WHEN Traveler 的实时位置更新，THE Decision_Engine SHALL 基于位置、偏好、时段给出"像本地人一样"的生活建议。
4. WHERE Traveler 启用了跨设备同步，THE Preference_Store SHALL 在用户授权下通过端到端加密同步偏好数据。
5. WHEN Traveler 请求删除个性化数据，THE Preference_Store SHALL 在 24 小时内从本地与任何已授权的云端备份中移除相关数据。

---

### Requirement 9：购物与性价比推荐（Shopping）

**User Story:** 作为 Traveler，我想得到基于网评的性价比建议但不被强制购物，这样我有选择自由。

#### Acceptance Criteria

1. WHEN Traveler 在 POI 或商户页面查看商品，THE Decision_Engine SHALL 基于跨平台评价给出"性价比评分"与"质量评分"两个维度的参考。
2. THE Travel_Companion_App SHALL 不在讲解、导航、行程中强制引导至任何合作商家。
3. WHEN Traveler 接受购物建议，THE Booking_Executor SHALL 通过深度链接跳转到用户选择的购买渠道而非固定渠道。
4. IF 推荐商品缺少足够评价样本（< 10 条），THEN THE Decision_Engine SHALL 在推荐中标注"样本不足"。

---

### Requirement 10：打卡、拍照、音乐等细分体验（Micro-Experience）

**User Story:** 作为 Traveler，我希望旅行更有仪式感，有打卡点、拍照方案、合适背景音乐，这样记忆更深刻。

#### Acceptance Criteria

1. WHEN Traveler 到达已登记打卡点，THE Mobile_Client SHALL 提供拍照机位建议、构图参考和建议时段。
2. WHEN Traveler 启用音乐推荐，THE Decision_Engine SHALL 根据 POI 类型与时间段推荐一组背景音乐并提供跳转第三方音乐 App 的入口。
3. WHERE Traveler 关闭了打卡建议功能，THE Mobile_Client SHALL 不再推送任何打卡相关的主动提醒。

---

### Requirement 11：用户分级与付费模式（Subscription & Billing）

**User Story:** 作为不同支付意愿的用户，我想清楚看到自己等级下能做什么、花多少钱，这样我可以自由选择升级或按次付费。

#### Acceptance Criteria

##### 11.A 用户分级（方案一）

1. THE Subscription_Manager SHALL 维护三个等级：Free_Tier、Mid_Tier、Premium_Tier。
2. WHERE Traveler 处于 Free_Tier，THE Subscription_Manager SHALL 允许其在计费周期内使用 1 次 Long_Trip 规划或 2 次 Short_Trip 规划。
3. WHERE Traveler 处于 Free_Tier，THE Decision_Engine SHALL 以公开网络数据为主要数据源，生成大众化行程。
4. WHERE Traveler 处于 Mid_Tier，THE Subscription_Manager SHALL 允许其在计费周期内进行多次规划。
5. WHERE Traveler 处于 Mid_Tier，THE Decision_Engine SHALL 启用 Review_Analyzer 加权推荐并接入更广的信息来源。
6. WHERE Traveler 处于 Mid_Tier，THE Booking_Executor SHALL 优先展示企业合作优惠券、特价机票、抄底价机票。
7. WHERE Traveler 处于 Mid_Tier，THE Subscription_Manager SHALL 在初期按 Token_Cost_Pass_Through 向用户计收第三方大模型调用费用。
8. WHERE Traveler 处于 Premium_Tier，THE Decision_Engine SHALL 提供覆盖交通、住宿、餐饮、讲解、购物、音乐等所有模块的全定制方案。
9. WHERE Travel_Companion_App 已切换至自研大模型，THE Subscription_Manager SHALL 停止向 Premium_Tier 透传第三方 token 费用并按固定订阅价计费。

##### 11.B 按次付费（方案二）

10. WHERE Traveler 选择 Pay_Per_Use 模式，THE Subscription_Manager SHALL 在 Free_Tier 额度用尽后对每次规划单独计费。
11. WHEN Traveler 发起一次 Pay_Per_Use 规划，THE Subscription_Manager SHALL 在规划前展示费用预估，且费用随定制程度（选项维度数量、约束复杂度、数据源范围）提升而提升。
12. WHEN Traveler 取消 Pay_Per_Use 规划，THE Subscription_Manager SHALL 仅就已产生的第三方调用成本计费。

##### 11.C 账号学习效应

13. WHEN Traveler 的历史使用次数增加，THE Decision_Engine SHALL 基于 Preference_Store 数据减少向 Traveler 展示的待决策项数量。

##### 11.D 通用计费约束

14. THE Subscription_Manager SHALL 在每次计费前在 Mobile_Client 上展示费用明细和确认入口。
15. IF Traveler 在同一等级下超出额度，THEN THE Subscription_Manager SHALL 提示 Traveler 升级等级或切换为 Pay_Per_Use。

---

### Requirement 12：合作生态（Partner Ecosystem）

**User Story:** 作为 Traveler（尤其是房车用户），我希望 App 能打通车企、房车厂、地图、政府通行证等合作资源，这样旅行体验全面升级。

#### Acceptance Criteria

1. WHERE Traveler 已绑定合作房车厂提供的车辆信息，THE Partner_Integrator SHALL 在行程规划中纳入房车尺寸、功耗、营地偏好等参数。
2. WHERE Traveler 绑定的车辆属于合作车企并开启智驾授权，THE Partner_Integrator SHALL 将 Navigation_Service 生成的路线下发到车机智驾系统。
3. WHEN Traveler 的目的地存在限行政策（如北京），THE Partner_Integrator SHALL 调用高德地图的限行数据并自动向合作渠道提交临时通行证申请。
4. WHEN Traveler 授权自动抢票抢机票，THE Partner_Integrator SHALL 调用合作 OTA 的接口并使用用户授权的身份信息完成预订。
5. IF 合作接口不可用，THEN THE Partner_Integrator SHALL 回退到公开渠道并在 Mobile_Client 上说明原因。

---

### Requirement 13：离线支持（Offline Support）

**User Story:** 作为 Traveler，我希望在山区、弱网或无网环境下仍能查看行程和基础地图，这样我不会因信号中断寸步难行。

#### Acceptance Criteria

1. WHEN Traveler 在线确认 Trip_Plan，THE Offline_Manager SHALL 自动缓存该行程的计划详情、POI 数据与途经点地图瓦片。
2. WHILE Mobile_Client 处于离线状态，THE Mobile_Client SHALL 能读取最近一次缓存的 Trip_Plan 与 POI 详情。
3. WHEN 网络恢复，THE Offline_Manager SHALL 按同步队列的顺序将离线期间产生的变更同步至 Cloud_Service。
4. IF 离线期间数据与云端发生冲突，THEN THE Offline_Manager SHALL 采用"最近修改时间优先"策略并在 UI 中提示冲突。

---

### Requirement 14：深度链接集成（Deep Link）

**User Story:** 作为 Traveler，我希望 App 能可靠跳转到携程、美团、飞猪、去哪儿等 OTA 并在完成后回到智游伴侣，这样整个流程无缝衔接。

#### Acceptance Criteria

1. THE Deep_Link_Handler SHALL 支持以下 OTA 深度链接协议：`ctrip://`、`imeituan://`、`taobao://`（飞猪）、`qunar://`。
2. WHEN Deep_Link_Handler 调起外部 App，THE Deep_Link_Handler SHALL 传入对应预订项 ID、日期、人数等必要参数。
3. WHEN 外部 App 通过回跳 URL 返回结果，THE Deep_Link_Handler SHALL 解析订单号与状态并更新本地 Trip_Plan。
4. IF 外部 App 不可调起，THEN THE Deep_Link_Handler SHALL 回退到对应 OTA 的 H5 页面。

---

## 5. 非功能性需求（Requirement 15）

**User Story:** 作为 Traveler 与运营方，我希望 App 在性能、安全、隐私、可用性上达到专业消费级标准，这样我愿意长期使用。

#### Acceptance Criteria

##### 15.A 性能

1. THE Mobile_Client SHALL 在主流机型上冷启动时间不超过 3 秒。
2. WHEN Traveler 请求生成 Trip_Plan，THE Cloud_Service SHALL 在 95% 的请求中于 30 秒内返回首个可用方案。
3. WHEN Traveler 在列表页滚动，THE Mobile_Client SHALL 保持 ≥ 55 FPS 的渲染帧率（启用 `FlatList` 优化）。
4. THE Mobile_Client SHALL 把空闲状态下的位置更新频率控制在 ≥ 30 秒一次以控制电量消耗。

##### 15.B 安全

5. THE Mobile_Client SHALL 通过 Keychain（iOS）/ Keystore（Android）等安全存储保存用户 token。
6. THE Mobile_Client SHALL 对 Cloud_Service 的 API 调用启用 HTTPS 并对关键域名启用 SSL Pinning。
7. IF Mobile_Client 检测到证书不匹配，THEN THE Mobile_Client SHALL 拒绝请求并记录事件。

##### 15.C 隐私

8. THE Preference_Store SHALL 默认把用户偏好数据保存在设备本地而非云端。
9. WHEN Cloud_Service 处理 Traveler 请求，THE Cloud_Service SHALL 在非必要时不持久化用户位置历史。
10. WHEN Traveler 请求数据删除，THE Preference_Store 与 Cloud_Service SHALL 在 24 小时内完成删除并返回删除回执。
11. THE Mobile_Client SHALL 在请求每一项敏感权限前展示中文"权限用途说明"。

##### 15.D 可用性

12. THE Mobile_Client SHALL 使用简体中文作为默认语言并支持无障碍标签以适配屏幕阅读器。
13. WHEN Traveler 面对 AI 生成的方案，THE Mobile_Client SHALL 在单屏内展示"一键确认"主操作并提供修改入口。
14. WHEN AI 调用或第三方接口失败，THE Error_Handler SHALL 在 Mobile_Client 上展示用户可读的中文错误说明与恢复建议，而非技术堆栈。

##### 15.E 跨平台与部署

15. THE Travel_Companion_App SHALL 在 iOS 15+ 与 Android 10+ 上均可正常运行。
16. THE Cloud_Service SHALL 以 Docker 容器形式部署并支持水平扩展。

---

## 6. 商业模式与付费模式总览

本节对 Requirement 11 做管理层视角的补充说明，不替代验收标准。

### 6.1 方案一：三级分级订阅

| 等级 | 定价方向 | 额度 | 数据源 | 定制程度 | 特权 |
|------|----------|------|--------|----------|------|
| Free_Tier | 免费 / 低价 | 每计费周期 1 次 Long_Trip 或 2 次 Short_Trip | 公开网络数据 | 大众化 | 无 |
| Mid_Tier | 付费订阅 | 多次 | 公开数据 + 评价分析 + 合作数据 | 较高 | 优惠券、特价 / 抄底机票；初期 Token_Cost_Pass_Through |
| Premium_Tier | 高端付费 | 不限 | 全量 + 定制来源 | 全定制 | 自研模型后固定订阅，不透传 token |

### 6.2 方案二：按次付费（Pay_Per_Use）

- 过了 Free_Tier 免费期后，每次规划单独计费。
- 费用随定制程度（约束维度、数据源范围、实时性）阶梯上升。
- 使用次数越多，AI 越"懂"用户，Traveler 需要人工判断的内容越少，整体单次价值上升。

### 6.3 两种方案的关系

- 方案一（订阅制）和方案二（按次付费）**并行提供**。
- Traveler 可以在 Subscription_Manager 中自由切换模式。
- 超出订阅额度的请求可以选择升级等级或临时切换为 Pay_Per_Use。

---

## 7. 合作生态总览

本节为 Requirement 12 的策略性说明，便于商务与产品对齐。

- **OTA 平台**：携程、美团、飞猪、去哪儿等——用于深度链接预订与企业合作特价。
- **地图与出行**：高德、百度——用于路线、限行、公交、导航与智驾联动。
- **车企**：合作整车厂——用于车机智驾路线下发。
- **房车厂**：合作加工厂——用于房车参数、营地偏好、专属方案设计，把房车从"摆设"变成"辅助旅行的产品"。
- **政府 / 城市服务**：临时通行证（如北京）等政务合作。
- **AI 模型供应方**：初期第三方大模型（GPT / Claude 等），后期自研大模型以降低长期成本。

---

## 8. 需求可追溯性（概要）

- Requirement 1–10 对应用户愿景中的"全流程代办"与"具体场景（北京旅游）"。
- Requirement 11 对应用户愿景中的"用户分级方案一 / 方案二"，两种付费模式均被显式覆盖。
- Requirement 12 对应用户愿景中的"合作模式创新"。
- Requirement 7 与 15.C 对应用户愿景中的"权限与安全"作为第二宣传点。
- Requirement 4、5、9 对应用户愿景中的"信息源优势"与"区别于线下导游"。
- Requirement 13 与 15 对应设计文档中的离线与性能优化章节。
- Requirement 14 对应设计文档中的深度链接章节。

