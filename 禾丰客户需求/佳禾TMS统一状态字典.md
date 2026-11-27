# 佳禾甲方 TMS · 统一状态字典（订单 / 运单共用）

> 用途：全系统唯一状态表。管理端 / 承运商端 / 司机端的页面文字、统计卡、筛选页签都按本字典映射，禁止各端自造"待派车"或另起别名。
> 定稿：2026-11-20｜老爷六次纠偏 + 第7次「去看代码」后定稿。
>
> **权威来源（最终，代码实证，不再是截图）：**
> - 后端 `RuoYi-Vue-master/ruoyi-system/src/main/resources/mapper/system/TmsOrderMapper.xml` 的 `selectOrderStat`（第362~378行）：12 个状态计数 `split / loadPlan / dispatch / arrive / loading / depart / delivery / unload / sign / receiptSubmit / receiptConfirm / done`，另有 `total` 与 3 个 `intent`（assign/auction/grab）计数。
> - 前端 `天枢平台资料库/甲方TMS/厂外运输管理/厂外普货运输原型.html` 第365~369行 `const NODES`：12 个节点的中文名与键。
> - `厂外订单管理-UI改版样板.html` 第892~896行 `var NODES`：同上，两处互证。
>
> **结论：状态 = 12 个执行节点（订单/运单共用）；成交方式（指派/竞价/抢单）是 `intent` 字段 + 顶部 Tab，与状态是两个维度。** 佳禾纯指派＝`intent` 只有 assign，但 12 个状态照用。此前 V1~V7 全部作废。

---

## 一、一句话结论

**照代码 `NODES` 逐字抄，12 个状态，一个不多一个不少：**

> 待分单 → 待配载 → 待派车 → 待到车 → 待装车 → 待发车 → 待到货 → 待卸货 → 待签收 → 待回单提交 → 待回单确认 → 已完成

- ✅ **待到车、待装车是真实态**：位置在待派车**之后**（待派车→待到车→待装车→待发车），物理顺序合理——"派车→车到→装车→发车"。此前 V4~V7 把它们当废弃命名删掉，是把代码数组的顺序解读错了。
- ❌ **没有"待竞价""待指派"这两个状态**：这两个从来不是状态，是成交方式（intent）的 Tab，历史版本读图读错才当成状态，彻底作废。
- ❌ **没有"承运商待接单"**：甲方指派即下达，承运商不接单、不拒单。
- **成交方式是独立维度**：顶部 指派订单 / 竞价订单 / 抢单订单 三个 Tab 是 `intent` 视图；佳禾纯指派 → 只留"指派订单"视角，**但状态链 12 态不变**。

---

## 二、代码事实（逐字，权威记录）

### 2.1 前端节点目录 `NODES`（`厂外普货运输原型.html` 365~369 行）

| # | key | 中文（照代码） | 颜色类 | 指标卡 |
|---|---|---|---|---|
| 1 | split | **待分单** | tag-info | ✅ |
| 2 | load_plan | **待配载** | tag-warn | ✅ |
| 3 | dispatch | **待派车** | tag-primary | ✅ |
| 4 | arrive | **待到车** | tag-primary | ✅ |
| 5 | loading | **待装车** | tag-primary | ✅ |
| 6 | depart | **待发车** | tag-info | ✅ |
| 7 | delivery | **待到货** | tag-info | ✅ |
| 8 | unload | **待卸货** | tag-primary | ✅ |
| 9 | sign | **待签收** | tag-purple | ✅ |
| 10 | receipt_submit | **待回单提交** | tag-warn | ✅ |
| 11 | receipt_confirm | **待回单确认** | tag-warn | ✅ |
| 12 | done | **已完成** | tag-ok | ✅ |

> `const ENABLED = NODES.map(x => x.k)` —— 厂外默认启用全量 12 态，**指标卡随"运输节点配置"动态生成**。佳禾默认全量 12 态。

### 2.2 后端统计卡 SQL（`TmsOrderMapper.xml` `selectOrderStat`）

```sql
count(*) as total,
sum(case when order_status='split'          then 1 else 0 end) as split,
sum(case when order_status='load_plan'      then 1 else 0 end) as loadPlan,
sum(case when order_status='dispatch'       then 1 else 0 end) as dispatch,
sum(case when order_status='arrive'         then 1 else 0 end) as arrive,
sum(case when order_status='loading'        then 1 else 0 end) as loading,
sum(case when order_status='depart'         then 1 else 0 end) as depart,
sum(case when order_status='delivery'       then 1 else 0 end) as delivery,
sum(case when order_status='unload'         then 1 else 0 end) as unload,
sum(case when order_status='sign'           then 1 else 0 end) as sign,
sum(case when order_status='receipt_submit' then 1 else 0 end) as receiptSubmit,
sum(case when order_status='receipt_confirm'then 1 else 0 end) as receiptConfirm,
sum(case when order_status='done'           then 1 else 0 end) as done,
sum(case when intent='assign'  then 1 else 0 end) as assignCount,
sum(case when intent='auction' then 1 else 0 end) as auctionCount,
sum(case when intent='grab'    then 1 else 0 end) as grabCount
```

**12 个状态计数 + total + 3 个成交方式计数**——印证状态与成交方式分离；统计卡按当前 intent（Tab）过滤。

---

## 三、佳禾 12 态完整定义

> 名称、顺序、key 完全照代码 `NODES`。中文状态名才是权威，联调按天枢库核对键名。

| # | 状态 | key | 含义 / 进入条件 | 触发人 |
|---|---|---|---|---|
| 1 | **待分单** | split | 订单已创建、尚未分单/受理；订单起点 | 管理端建单 |
| 2 | **待配载** | load_plan | 运力/车辆待安排；甲方不自行配载，此步由承运商承接 | 管理端/承运商 |
| 3 | **待派车** | dispatch | 已生成派车单、**待指派司机车辆**；运单起点 | 承运商 |
| 4 | **待到车** | arrive | 已派车、司机车辆在途前往装货地 | 司机打卡 |
| 5 | **待装车** | loading | 车已到、等待装货 | 司机打卡 |
| 6 | **待发车** | depart | 装车完成、等待发运 | 司机打卡 |
| 7 | **待到货** | delivery | 已发车、在途前往卸货地 | 司机打卡 |
| 8 | **待卸货** | unload | 已到达、待卸货 | 司机打卡 |
| 9 | **待签收** | sign | 货已卸、等待签收 | 司机/收货方 |
| 10 | **待回单提交** | receipt_submit | 回单待提交 | 承运商/司机 |
| 11 | **待回单确认** | receipt_confirm | 回单待确认 | 管理端 |
| 12 | **已完成** | done | 回单确认完成、闭环 | 系统 |

**口径说明**：

| 项 | 结论 |
|---|---|
| 待到车 / 待装车 | ✅ 代码真实态，位置在待派车之后（派车→到车→装车→发车），物理合理；此前删除是错误解读，恢复 |
| 待竞价 / 待指派 | ❌ 不是状态，是成交方式 Tab（intent=auction/assign）；从状态链彻底移除 |
| 待配载 | ✅ 保留；甲方不自行配载，由承运商承接此步 |
| 待分单 / 待派承运商 / 承运商待接单 | 老爷裁定同一层意思；只保留代码有的「待分单」，不另设 |
| 承运商接单/拒单 | ❌ 不设（甲方指派即下达） |
| 装车动作 vs 待装车态 | 「待装车」是**状态**（车到待装货）；装卸货打卡是驱动它流转的**动作**，二者不是一回事 |
| 部分态 / 已取消 | 代码无，佳禾不设；整车一车一单 |

---

## 四、三端映射

| 状态 | 管理端 | 承运商端 | 司机端 |
|---|---|---|---|
| 待分单 | 订单/运单"待分单"页签 | — | — |
| 待配载 | "待配载"页签（看运力安排进度） | 我的运单"待配载" | — |
| 待派车 | "待派车"页签 | 我的运单"待派车"（待派司机车辆） | — |
| 待到车~待签收 | "执行中"下按态筛选 | 我的运单"执行中" | 任务"执行中"下按节点显示 |
| 待回单提交 | "待回单提交" | 提交回单动作 | 司机传完回单照即到此为止 |
| 待回单确认 | "待回单确认" | "待甲方确认" | — |
| 已完成 | "已完成" | "已完成" | "已完成" |

**四条铁规则**：
1. **状态集合全系统唯一**：三端只映射本字典 12 态，中文一字不改，禁自造词或别名。
2. **状态与成交方式分离**：12 态是执行状态；指派/竞价/抢单是 intent 视图，佳禾只留指派视角。
3. **指派即下达**：甲方指派承运商后单据直接到承运商，承运商端不设"待接单池/接单/拒单"。
4. **司机端止于回单提交**：司机传回单照片即完成本人任务，回单确认在管理端。

---

## 五、与天枢一致性对照

| 项 | 天枢代码 | 佳禾 | 结论 |
|---|---|---|---|
| 状态数量与命名 | 12 态（NODES） | 同名同序全继承 | ✅ 一致 |
| 待到车 / 待装车 | 代码有（派车之后） | 保留 | ✅ 一致 |
| 成交方式 intent | assign/auction/grab 三 Tab | 只留 assign 视角 | ✅ 按纯指派裁剪 |
| 承运商接单 | 无 | 不设（指派即下达） | ✅ 一致 |
| 指标卡生成 | 按 ENABLED 节点动态生成 | 同口径，默认全量 12 态 | ✅ 一致 |
| 部分态 / 已取消 | 无 | 不设 | ✅ 一致 |

---

## 六、状态变更约束（开发按此实现）

1. **改状态必查下游**：费用 / 回单 / 结算 / 报表 / 接口消费哪些状态，变更表逐个登记；回退路径和审批人明确。
2. **状态由业务动作驱动**：12 态推进只能通过指派、排车、司机打卡、回单提交/确认等明确动作，禁止后台直接改状态字段。
3. **异常闭环闸门**：异常未闭环（M6-07）不许锁账、不许进支付。
4. **打卡为准**：司机打卡带时间+定位，偏移 >500m 标异常、时间不可手改（M5-01）。
5. **统计卡按节点配置生成**：与天枢一致，`selectOrderStat` 返回值随 ENABLED 节点动态映射，不写死。
6. **一份数据一个枚举**：新增状态先改字典、升版留痕，禁页面硬编码新词。

---

## 七、历次纠偏留痕（V1~V7 全部作废，历史不回改）

| # | 版本 | 错处 | 纠正 |
|---|---|---|---|
| 1 | V1.0 | 权威源用 PRD；把 load_plan 当"待配载"删掉、中文用 PRD 老文案 | 权威源改运行代码 |
| 2 | V2.0 | 多造 assign_carrier → 14 态 | 待分单＝待派承运商，删 |
| 3 | V2.0 | load_plan 定义写成"待组织货源" | 按代码改正 |
| 4 | V3.0 | 把 load_plan 硬解释成"待配载装车" | 删 load_plan，13→12 |
| 5 | V4.0 | 权威源用 10-10 废弃 SQL 脚本；保留承运商待接单 | 权威源改运行页；删接单 |
| 6 | V5.0 | 把"保持一致"当照搬平台成交方式，抄进"待竞价" | 删待竞价 |
| 7 | V6.0 | 读图把"待配载"读成"待竞价"、脑补"待指派" | 按截图重抄，改回待配载 |
| 8 | V7.0 | 仍只认 10 态，**漏掉代码真实存在的「待到车」「待装车」** | 老爷「去看代码」→按 `NODES` 12 态定稿 |
| 9 | V8.0 | 根因：全程读图/读文档猜状态，未回到代码 `NODES` + `selectOrderStat` | **权威＝代码**；状态与成交方式分离 |

> **终极铁律（七次纠偏换来）**：
> ① 状态权威＝**运行代码**（前端 `NODES` 中文 + 后端统计 SQL `selectOrderStat` + Service 推进逻辑），截图只作旁证、PRD/SQL脚本/需求基线只作背景；
> ② 状态与成交方式是**两个维度**：12 态是执行状态，指派/竞价/抢单是 intent Tab，不得混为一谈；
> ③ 状态顺序看代码数组，不按字面猜物理位置（待装车在待派车之后，不是之前）；
> ④ 甲方是货主，指派即下达，承运商无接单/拒单。

---

## 八、版本与依据

- **V8.0（2026-11-20 七次纠偏定稿，现行，12 态）**：权威源改为运行代码；按 `NODES`/`selectOrderStat` 恢复 12 态（补回待到车、待装车）；明确状态与成交方式（intent）分离；三份基线状态锚点同步。
- V7.0（已作废）：10 态，漏掉待到车/待装车。
- V6.0（已作废）：读错截图，待配载读成待竞价、脑补待指派。
- V5.0（已作废）：11 态，误抄平台态待竞价。
- V4.0（已作废）：12 态但用废弃 SQL 命名、保留承运商待接单。
- V3.0（已作废）：13 态，保留 load_plan 并硬解释。
- V2.0（已作废）：14 态，多造 assign_carrier。
- V1.0（已作废）：照 PRD，删 load_plan 乱加两态。

*本字典是三端开发设计的强制前置；后续任一菜单 PRD 的状态机章节须引用本字典、不得另立。*
