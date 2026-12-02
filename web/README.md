# SK5 智能网关管理平台（前端重构版）

基于 **Vue 3 + TypeScript + Vite + Element Plus + Pinia + ECharts** 的全新前端项目。
**业务逻辑与原 `src/` 完全一致**（接口地址、认证流程、参数校验、交互行为均未改动），
仅重构页面结构与视觉表现，并做模块化拆分。

## 快速开始

```bash
cd web
npm install
npm run dev        # 开发模式，默认 http://localhost:5173
npm run build      # 生产构建，输出到 web/dist
npm run type-check # TypeScript 类型检查
```

开发服务器已配置代理，`/api`、`/auth`、`/socket.io` 会转发到 `http://0.0.0.0:8080`（后端服务）。

## 目录结构

```
web/
├── index.html
├── vite.config.ts
├── public/                     # 静态资源（AP 图标、网口图标）
├── preview/                    # 各页面效果截图
└── src/
    ├── main.ts                 # 应用入口
    ├── App.vue                 # 应用外壳（侧边栏 + 顶栏 + 内容区）
    ├── styles/
    │   └── theme.css           # 深色主题设计令牌 + Element Plus 深色适配
    ├── router/
    │   └── index.ts            # 路由表（懒加载）+ 认证守卫
    ├── types/
    │   ├── index.ts            # 全部数据模型类型
    │   └── shims.d.ts          # 第三方模块类型补充
    ├── store/                  # Pinia 仓库（按业务域拆分）
    │   ├── authStore.ts        # 认证
    │   ├── messageaxios.ts     # axios 实例 + 拦截器
    │   ├── dataStore.ts        # SK5 线路数据
    │   ├── wifiStore.ts        # AP / WiFi / 射频数据
    │   ├── balanceStore.ts     # 负载均衡数据
    │   ├── scriptStore.ts      # 系统脚本数据
    │   ├── l2tpStore.ts        # L2TP 数据
    │   └── socketioStore.ts    # Socket.IO 连接
    ├── composables/
    │   ├── useChart.ts         # ECharts 封装（自动响应式重绘）
    │   └── useTrafficSocket.ts # 流量 WebSocket 封装
    ├── utils/
    │   ├── format.ts           # 格式化工具（字节、速率、ID 解析）
    │   ├── storage.ts          # localStorage 读写封装
    │   └── encrypt.ts          # 认证载荷加密
    ├── components/
    │   ├── layout/             # AppSidebar / AppHeader
    │   └── dashboard/          # StatCard / PanelCard / ChartBox / MiniBar
    └── views/
        ├── sk5/                # SK5 线路（仪表盘 + 表格 + 业务逻辑 composable）
        ├── l2tp/               # L2TP 线路
        ├── ap/                 # AP 管理 / SSID 配置 / 射频配置
        ├── balance/            # 负载均衡
        ├── scripts/            # 系统脚本
        └── api/                # API 代理订阅
```

## 与原项目的对应关系

| 原项目 | 新项目 |
| --- | --- |
| `src/pages/DataTable.vue` | `src/views/sk5/DataTableView.vue` + `components/Sk5Table.vue` + `composables/useSk5Data.ts` |
| `src/pages/L2tpTag.vue` | `src/views/l2tp/L2tpView.vue` |
| `src/pages/ApTag.vue` | `src/views/ap/ApView.vue` |
| `src/pages/WifiTag.vue` | `src/views/ap/WifiView.vue` |
| `src/pages/ApManage.vue` | `src/views/ap/ApManageView.vue` |
| `src/pages/BalanceTag.vue` | `src/views/balance/BalanceView.vue` |
| `src/pages/ScriptsTag.vue` | `src/views/scripts/ScriptsView.vue` |
| `src/pages/ApiTag.vue` | `src/views/api/ApiView.vue` |
| `src/store/dataStore.ts` | 拆分为 `dataStore` / `wifiStore` / `balanceStore` / `scriptStore` / `l2tpStore` |
| `src/style.css` | `src/styles/theme.css`（设计令牌化） |

## 视觉改动要点

- **明亮柔和主题**：浅灰蓝底色（`#eef2f9`）+ 白色半透明卡片，主色为天蓝 `#0ea5e9`；柔和低饱和阴影，无纯黑背景。
- **布局**：左侧分组导航（代理 / 无线 / 网络 / 系统）+ 顶部状态栏 + 面包屑。
- **可视化**：每页新增指标卡（StatCard）与 ECharts 图表（实时流量曲线、代理类型饼图、延迟分布柱状图、地区 TOP6 排行、L2TP 流量对比）。
- **表格**：代理类型彩色徽章、延迟等级色点、地区标记、状态标签化。
- **响应式**：卡片与图表使用 `auto-fit` 栅格，小屏自动换行。

### 主题配色表

| 令牌 | 值 | 用途 |
| --- | --- | --- |
| `--sk-bg-root` | `#eef2f9` | 页面底色 |
| `--sk-bg-base` | `#f5f7fc` | 内容区底色 |
| `--sk-bg-panel` | `rgba(255,255,255,0.92)` | 卡片背景 |
| `--sk-bg-subtle` | `#f1f5fb` | 表头 / 次级区块 |
| `--sk-text` | `#1f2d3d` | 主文本 |
| `--sk-text-secondary` | `#64748b` | 次级文本 |
| `--sk-text-muted` | `#94a3b8` | 弱化文本 |
| `--sk-primary` | `#0ea5e9` | 主色 |
| `--sk-success` | `#10b981` | 成功 |
| `--sk-warning` | `#f59e0b` | 警告 |
| `--sk-danger` | `#ef4444` | 危险 |

> 如需换回深色模式：给 `<html>` 加回 `class="dark"`，并在 `main.ts` 中引入
> `element-plus/theme-chalk/dark/css-vars.css`（注意其 `html.dark` 选择器特异性高于 `:root`）。
