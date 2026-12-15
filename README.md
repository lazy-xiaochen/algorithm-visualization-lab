# AlgoLab · 算法可视化微型实验室

个人算法学习与技术实践网站。在这里写学习记录和技术文章，复盘解题过程，整理专题、阶段里程碑与个人项目。课程与实验室继续向所有人开放。前端没有预填站长经历、项目、成绩或统计数据。

[个人技术主站](https://algorithm-visualization-lab.lazy-xiaochen.workers.dev/) 和 [GitHub Pages 课程站](https://lazy-xiaochen.github.io/algorithm-visualization-lab/) 共用[现有 GitHub 仓库](https://github.com/lazy-xiaochen/algorithm-visualization-lab)，分别构建与发布。

- 主站使用 React、TypeScript、Vite、Hono Worker、Cloudflare D1 和 Workers Static Assets。站长登录后可以跨设备管理内容和学习进度。
- 课程站独立提供算法课程、练习、可视化实验及学习数据导出。顶部的「访问个人技术主站」在新标签页打开主站。课程站的学习数据保留在当前浏览器中，点击链接不会上传或合并数据。

## 在本机运行

使用 Node.js 24 LTS 和 npm，最低 Node 22.19。以下命令从项目根目录执行，开发只使用本地 Wrangler 和本地 D1，不要求 Cloudflare 登录。

```sh
npm ci
npm run dev
```

1. 打开 [本地网站](http://127.0.0.1:8787/)。启动命令生成随机本地密钥、构建静态资源、应用本地迁移并启动 Worker。数据库保存在 `.wrangler/state` 中，重启后仍在。请勿把这个目录加入版本控制。
2. 打开 [本地工作台](http://127.0.0.1:8787/#admin)，从本机 `.dev.vars` 复制 `LOCAL_KEY=` 右侧的值登录。该文件已忽略，启动时不会覆盖已有文件。请使用 127.0.0.1，不要混用 localhost。此开发入口仅在 `worker/local.ts` 中注册。生产入口 `worker/index.ts` 无此路由。
3. 先创建「关于我」，填写公开昵称、简介、兴趣或链接，发布后首页自动使用公开内容。然后创建学习记录，试试保存草稿、实时预览和发布。在工作台可修改站点名称、首页说明、置顶与精选、恢复回收站内容或导入旧数据。
4. 开发时保留 Worker 终端，另开终端执行 `npm run dev:ui`，通过 [Vite 热更新地址](http://127.0.0.1:5173/) 开发界面。关闭热更新后重新构建才能从 8787 看到更新。开发密钥只允许在自己的回环环境使用，勿公开代理或开启隧道。

| 命令 | 用途 |
| --- | --- |
| `npm run db:local` | 幂等应用本地迁移 |
| `npm run dev:worker` | 使用已有 dist 和本地 D1 启动 Wrangler |
| `npm run typecheck` | 对前端、共享模型、Worker 与 TypeScript 测试做严格检查 |
| `npm test` | 运行 Vitest（原有课程、算法、回放、数据校验和合并） |
| `npm run build` | 生成新版前端到 dist |
| `npm run build:pages` | 生成子路径兼容的独立课程站到 dist-pages |
| `npm run test:integration` | 先生成两份构建，再用随机端口和隔离的本地 D1 测 HTTP 接口、重启、迁移和浏览器 |
| `npm run test:integration -- --api-only` | 同上，跳过浏览器 |
| `npm run check:worker` | 构建前端后，用生产模板执行 Wrangler dry-run，不发布 |
| `npm run preview` | 只预览前端静态资源，全栈验收用 8787 |

浏览器测试在 Windows 上优先使用本机 Chrome 的全新临时上下文。没有 Chrome 时可提前运行 `npx playwright install chromium`。也可通过 `BROWSER_CHANNEL` 指定本机浏览器通道。测试配置、临时密钥、测试库和截图均留在忽略的 `.wrangler/test-*`，不访问开发库或生产库。

## 页面与数据

| 地址片段 | 内容 |
| --- | --- |
| `#home`、`#about` | 个人首页与站长公开资料 |
| `#notes`、`#articles`、`#read/<uuid>` | 记录与博客，按正文、标题、年份、标签和分类检索。支持目录、阅读模式、上下篇和分享 |
| `#work`、`#series` | 刷题与算法实践、长期专题。正文可写思路和代码，可选复杂度、结果、改进、课程和外部链接 |
| `#timeline`、`#projects` | 按自定义日期排列的成长历程，含封面、技术栈、开发状态、仓库与在线体验的项目展示 |
| `#learn`、`#courses`、`#lab`、`#compare`、`#practice`、`#me` | 原 8 个主题、29 节双语课程、网格与示例演示、对比、练习和学习中心 |
| `#admin` | 单站长登录、内容编辑、站点配置、学习数据迁移、备份与恢复 |

Markdown 支持 GFM 表格、引用、链接、带语言标记的代码围栏、`$...$` 行内公式和独占行的 `$$` 公式。图片用已公开的 HTTPS 地址。专题通过编辑页的关联列表组织记录，关联双向展示。归档是公开内容上的状态标记，隐藏内容请用「撤下」。删除移至回收站，恢复会同时恢复原有发布状态。

访客的课程进度仍保存在原浏览器。登录后读取 D1，自动提交笔记、偏好、错题、收藏、完成情况和实验。学习变更防抖约 850 毫秒，内容草稿约 1.8 秒。发布是显式操作。只有收到服务端确认才显示成功。网络中断后保留编辑区、支持重试，关闭标签页前先确认同步状态。旧设备与数据库冲突时可导出副本或另存草稿，再加载最新数据。

## 代码入口

- `src/App.tsx`、`src/api.ts`、`src/learning.ts` 管理哈希路由、身份、同源请求与站长和访客的数据边界。
- `src/site/` 包含个人首页、列表、文章、编辑、管理、迁移和响应式样式。`src/components`、`src/core`、`src/algorithms.ts`、`src/code.ts` 继续承载教学功能。
- `shared/model.ts` 使用 Zod 定义前后端契约，`shared/merge.ts` 计算导入差异。`worker/index.ts` 负责 HTTP 与权限，`worker/auth.ts` 负责身份，`worker/db.ts` 和 `worker/study.ts` 负责查询与事务。
- `migrations/` 存放 D1 迁移，`wrangler.jsonc` 仅供本地开发，`wrangler.example.jsonc` 是生产配置模板。`public/_headers` 与 Vite 生成的 Service Worker 管理静态安全响应头和离线资源。

## 部署与维护

向 `main` 推送会触发 GitHub Actions 检查并发布 `dist-pages/` 到 `gh-pages`。Cloudflare 主站使用独立的 Wrangler 发布流程。提交代码不会更新线上 D1 数据，也不能替代站长工作台中的「下载完整备份」。

仓库仅提供本地配置和生产模板。请将 `.dev.vars`、`wrangler.production.json`、`.wrangler/`、个人导出文件和数据库备份保存在版本控制之外。GitHub OAuth 的 Client Secret 仅通过 Worker Secret 配置。

[免费部署、OAuth、备份和迁移操作手册](docs/OPERATIONS.md) 给出配置顺序、密钥管理、故障处理及双站发布步骤。云端采用 [Workers Free](https://developers.cloudflare.com/workers/platform/pricing/)、[Static Assets](https://developers.cloudflare.com/workers/static-assets/billing-and-limitations/)、[D1 免费额度](https://developers.cloudflare.com/d1/platform/pricing/) 和 [workers.dev](https://developers.cloudflare.com/workers/configuration/routing/workers-dev/)。无需购买域名、使用 PAT 或让个人电脑长期运行。

[数据结构、API 与验收清单](docs/VERIFICATION.md) 区分已做的本地测试和需要站长完成的云端验证。[课程基线与维护说明](docs/COURSES.md) 保留了原实验、快捷键、计时口径与教学内容深化流程。
