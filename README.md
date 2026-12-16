# Algorithm Visualization Lab · AlgoLab Studio

**AlgoLab Studio** 是一套完全运行在浏览器中的中英双语**算法动画与课件创作导出工具**，同时内置 **TypeScript / JS · Python 3 · C (C99) 三语言代码可视化调试器**、**29 节深度精讲算法课程**与 **116 道分级实战题库**。无需后端、账号、数据库或 API Key，支持 GitHub Pages 静态部署。

项目面向技术博主、讲师、学生与算法初学者：
- 创作端：把写博客、做答辩 PPT、录教程视频、记 Notion/Obsidian 笔记时最耗时的“手画红黑树旋转、Dijkstra 松弛、DP 填表”变成**一键生成 + 所见即所得微调 + 多格式无损导出**；
- 学习端：用生动比喻 + 逐行手推 + 4 语言（Python / C / C++ / JavaScript）完整注释代码 + 三语言单步调试器，让初学者真正看懂、会写、能调试。

项目使用 React 19、TypeScript、Vite、SVG、Canvas、CodeMirror 6、Acorn、Sucrase、Pyodide（按需懒加载）、自研离线 C99 解释器、gifenc 与 fflate 构建。

## 快速开始

需要 Node.js 20.19 以上的 20.x 版本或 Node.js 22.12 及以上版本，以及 npm。

```sh
npm install
npm run dev
```

| 命令 | 用途 |
| --- | --- |
| `npm test` | 运行全部 Vitest 单元测试（170+ 用例） |
| `npm run test:watch` | 监听修改并重新测试 |
| `npm run typecheck` | 执行 TypeScript 严格类型检查 |
| `npm run build` | 在 `dist/` 生成静态应用与离线缓存脚本 `sw.js` |
| `npm run preview` | 在本机预览最近一次生产构建 |

---

## 核心模块

### 1. 算法动画工作室（`#studio`，默认首页）

以**纯 SVG 单一渲染源**驱动，确保画布预览与导出产物 100% 视觉一致：

- **11 套高频痛点招牌模板**（均支持 `Python` / `C` / `TypeScript` 同步代码面板切换）：
  - 图与最短路径：Dijkstra 最短路松弛、A* 加权地形寻路
  - 树与高级结构：红黑树变色与左旋、并查集路径压缩、BST 中序遍历、Floyd 链表判环
  - 排序与字符串：快速排序 Lomuto 分区、KMP Next 前缀数组、滑动窗口最长无重复子串
  - 动态规划与回溯：0/1 背包 DP 填表（带子问题转移箭头）、N 皇后回溯与剪枝
- **三大内容来源**：招牌模板一键生成、从**三语言代码调试器**将真实代码运行轨迹一键送入工作室、从 **29 节课程/实验室**一键导入，或从**空白画布**自由创作。
- **所见即所得画布编辑**：
  - 拖拽节点/标注自动对齐吸附（带参考虚线），双击任意节点、边权、数组元素、DP 单元格或标注框就地改值；
  - 支持加节点（`N`）、两点击连边（`E`，双向边自动弯曲防重叠）、添加文字标注（`T`）、删除元素（`Delete`）、树/圆/网格一键自动排版、有向/无向切换；
  - **布局同步后续帧**开关 + `Ctrl+Z` / `Ctrl+Shift+Z` 50 步撤销重做。
- **4 套视觉主题与 4 种画幅**：
  - 主题：**Studio Mist（默认主打·年轻化清透现代风）**、Midnight Neon（极客暗夜风）、Paper Academic（学术清爽白）、Sketch Warm（温暖笔记风）；
  - 画幅：`16:9`（PPT/视频）、`4:3`（课件讲义）、`1:1`（社交图文）、`9:16`（竖屏短视频）。
- **帧间平滑补间与全格式纯前端导出**：
  - **GIF 动图**（`gifenc`，可选分辨率、循环与平滑补间，带进度条与即时预览）；
  - **WebM 高清视频**（720p / 1080p，30 / 60fps，适合 B 站/YouTube/PPT 嵌入）；
  - **高清 SVG 帧序列（`.zip`）**（`fflate` 打包全部无损矢量帧 + `deck.json`，可直接拖入 PPT / Figma）；
  - **单帧静图（SVG / PNG）**与 **`.algodeck.json` 工程文件**导入导出；
  - **轻量 `#embed/` iframe 嵌入卡片**：基于 `fflate` deflate 压缩的零后端静态 URL，纯净无导航栏播放器，支持直接嵌入 Notion / Hexo / VitePress / 个人博客交互回放。

### 2. 三语言代码可视化调试器（`#debugger`）

支持 **TypeScript / JS**、**Python 3**、**C (C99)** 三种真实代码逐行执行与可视化追踪，内置 CodeMirror 6 语法高亮编辑器（行号断点、执行行/报错行高亮）与 **12 套 × 3 语言**经典算法模板：

- **TypeScript / JS（离线 Web Worker）**：Sucrase + Acorn AST 插桩执行，零配置自动识别数组指针、二维 DP 矩阵、带环链表、二叉树、邻接表图、Map/Set，并提供显式 `viz.*` API。
- **C / C99（100% 离线 Web Worker）**：内置轻量 C99 词法/语法/单步 AST 解释器，支持 `int/long/char/double/bool`、1D/2D 数组与越界检查、指针（`&` / `*` / `->`）、`typedef struct`（含 `ListNode` 判环与 `TreeNode` 递归）、`malloc/calloc/free`、`printf` 与 `viz_note()`。
- **Python 3（Pyodide Web Worker）**：首次切换时按需懒加载浏览器 CPython (Pyodide WASM)，通过 `sys.settrace` 真实逐行追踪，支持完整 Python 语法、`print` 捕获、对象引用判环与 Python 版 `viz.*` SDK。
- 支持调用栈切帧、变量变化 Diff、Console 日志点击跳转步骤、带语言标识的代码分享链接（`#share-code/`）及一键**「生成动图」**送入 Studio。

### 3. 29 节深度精讲算法课程、实验室与 116 题实战题库

| 主题 | 涵盖算法 |
| --- | --- |
| 图搜索 | BFS、DFS、双向 BFS |
| 最短路径 | Dijkstra、A*、Bellman–Ford、Floyd–Warshall |
| 排序算法 | 冒泡、选择、插入、归并、快速、堆排序 |
| 查找算法 | 线性查找、二分查找 |
| 数据结构 | 栈、队列、链表、二叉搜索树、二叉堆、并查集 |
| 最小生成树 | Prim、Kruskal |
| 动态规划 | 斐波那契数列、0/1 背包、最长公共子序列 |
| 回溯算法 | N 皇后、4×4 数独、迷宫回溯 |

- **29 节深度精讲课程（`#courses`）**：每节配备生活化类比直觉、核心循环不变量卡片、逐步手推演示、3 条真实易错避坑点、大白话复杂度推导，以及 **Python / C (C99) / C++ / JavaScript** 四语言完整带注释参考代码（支持一键复制）。
- **网格实验室（`#lab`）与算法对比（`#compare`）**：BFS / DFS / Dijkstra / A* 共享可编辑加权地形地图与连通迷宫、同图同步回放与中位数计时报告。
- **练习中心（`#practice`）**：29 节 × 4 题共 **116 道四选一高质量题库**（覆盖场景选型、手推跟踪、Python/C 找 Bug、复杂度与边界陷阱），按难度与题型筛选、确定性选项洗牌、错题本精准回跳单题、下一步访问预测题与 3 项地图构造挑战。
- **学习与作品中心（`#me`）**：本地管理动画作品（`#me/decks`）、多语言代码片段（`#me/snippets`）、实验记录、学习笔记、错题与进度。

---

## 快捷键速查

| 场景 | 快捷键 | 效果 |
| --- | --- | --- |
| Studio 画布 | `V` / `N` / `E` / `T` | 切换 拖拽 / 加节点 / 连边 / 文字标注 工具 |
| Studio 画布 | `Space` / `←` / `→` | 预览播放、上一帧、下一帧 |
| Studio 画布 | `Ctrl+Z` / `Ctrl+Shift+Z` | 撤销 / 重做 |
| Studio 画布 | `Delete` / `Esc` | 删除选中元素 / 退出当前工具 |
| 代码调试器 | `Ctrl+Enter` / `F10` | 运行追踪 / Step Over |
| 网格实验室 | `Space` / `←` / `→` / `Esc` | 播放暂停 / 单步回退前进 / 退出全屏 |

---

## 代码结构

| 路径 | 职责 |
| --- | --- |
| `src/studio/` | Studio 统一数据模型、4 套主题、纯 SVG 渲染器、自动排版、平滑补间、11 套招牌模板（含 Python/C/TS 同步代码）、三大导入器、GIF/WebM/SVG ZIP 导出、`#embed/` 编解码与 Undo/Redo 历史栈 |
| `src/components/studio/` | Studio 工作台（`StudioPage.tsx`）与纯净 iframe 独立播放器（`EmbedPlayer.tsx`） |
| `src/sandbox/` | TS/JS 插桩沙盒、`c/` 离线 C99 词法/语法/单步解释器与 Worker、`python/` Pyodide `sys.settrace` 追踪器与 Worker、12 套三语言模板、循环引用序列化与结构推断 |
| `src/components/debugger/` | CodeMirror 6 多语言编辑器、可视化画布、调用栈/变量检查器与调试器工作台 |
| `src/content/lessons/` | 29 节深度精讲双语课程内容与四语言（Python / C / C++ / JS）完整参考代码 |
| `src/content/questions/` | 116 道分级四选一实战题库（每课 4 题：场景/追踪/排错/复杂度） |
| `src/core/` | 网格地形与迷宫、四种网格搜索与回放、其余 25 个交互演示、实验序列化与挑战判定 |
| `tests/` | 网格、搜索、平台、内容与题库、JS/TS 沙盒、C99 解释器、Python 追踪器与 Studio 全套单元测试 |

## GitHub Pages 部署

使用相对资源路径（`base: './'`）和 Hash 路由，可直接从仓库子目录部署。`.github/workflows/deploy.yml` 会在 PR 和推送 `main` 时依次执行 `npm ci`、`npm run typecheck`、`npm test`、`npm run build`，并在 `main` 分支自动发布 `dist/` 到 `gh-pages`。
