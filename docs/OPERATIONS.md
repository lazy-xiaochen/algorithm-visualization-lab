# 站长操作手册

## 先确认免费计划

下文云端操作留给站长授权后执行。本地验收不需要登录 Cloudflare 或 GitHub。配置中没有自动订购、自动升级、远程数据迁移或 GitHub 仓库写入逻辑。请确认账号处于 Workers Free。已有付费计划的计费方式可能不同。遇到要求开通付费服务的提示时停止该步骤。

| 项目 | 免费计划关键范围与实现选择 |
| --- | --- |
| [Workers 价格](https://developers.cloudflare.com/workers/platform/pricing/) 和 [限制](https://developers.cloudflare.com/workers/platform/limits/) | 每天 100,000 次动态请求，每次 CPU 10 ms。页面不轮询，学习同步和内容保存采用防抖。 |
| [静态资源](https://developers.cloudflare.com/workers/static-assets/billing-and-limitations/) | 直接匹配的资源请求免费。仅 `/api/*` 配置 [run_worker_first](https://developers.cloudflare.com/workers/static-assets/binding/)，课程站资源无需执行 Worker。免费额度耗尽可能返回 429。 |
| [D1 价格](https://developers.cloudflare.com/d1/platform/pricing/) 与 [容量](https://developers.cloudflare.com/d1/platform/limits/) | 每天读 500 万行、写 10 万行。每账户合计 5 GB、最多 10 个库，单库 500 MB。索引维护也会计入。每次 Worker 调用上限 50 次查询，单行或字符串最多 2 MB。 |
| [workers.dev](https://developers.cloudflare.com/workers/configuration/routing/workers-dev/) | 适用于个人项目的 HTTPS 子域，实际地址以控制台和发布输出为准。 |

以上为 2026-12-15 查阅官方文档时的口径。上线前请再次核对。达到免费限额时 API 可能失败，请保留未提交副本，查看 Workers 和 D1 的使用情况。按日限额在 UTC 00:00 重置。容量不足时先导出数据，再评估归档或减少存储。归档标记本身不会清理数据库。

## 从本地到 Cloudflare

### 1. 本地准备

使用项目自带 Wrangler 4。保持 `wrangler.jsonc` 只用于回环开发。远程操作始终显式指定 `--config wrangler.production.json`。没有任何步骤需要 GitHub PAT。不要把密钥写在命令行参数、截图或日志里。

```powershell
npm ci
npm run typecheck
npm test
npm run test:integration
npm run check:worker
if (-not (Test-Path -LiteralPath wrangler.production.json)) {
  Copy-Item -LiteralPath wrangler.example.jsonc -Destination wrangler.production.json
}
```

上面的复制仅在首次配置且目标文件不存在时执行。生产模板指定 `worker/index.ts`、`dist`、`workers_dev: true`、关闭预览地址和可观测性日志。`wrangler.production.json` 已忽略，不要提交。`.dev.vars` 只包含本地随机开发密钥，生产无需它。任何私密参数都不使用 VITE_ 前缀。

### 2. 站长授权 Cloudflare 并建立数据库

在自己的免费账号中确认可以使用 workers.dev。授权 Wrangler 后核对当前账户。下列命令涉及远程账号和资源，仅在决定上线后手动执行。

```powershell
npx wrangler login
npx wrangler whoami
npx wrangler d1 create algolab --update-config=false --config wrangler.production.json
```

如果已创建，请直接使用现有目标库。将控制台返回的实际 database_id 写入生产配置中的 `d1_databases[0].database_id`，核对 `database_name` 和绑定 `DB`。不要使用本地示例 UUID，也不要将远程数据库绑定到本地测试。首次部署时先让三个生产 vars 保持空字符串，登录接口会关闭。

```powershell
npx wrangler d1 migrations list DB --remote --config wrangler.production.json
npx wrangler d1 migrations apply DB --remote --config wrangler.production.json
npm run build
npx wrangler deploy --dry-run --config wrangler.production.json
npx wrangler deploy --config wrangler.production.json
```

记录实际返回的 HTTPS 根地址。若 workers.dev 尚未启用，按控制台提示为当前账号设置免费的子域。若 Worker 名称已有其他用途，先换成自己确认的新名称。首次空配置上线只开放公开内容与课程。后续迁移前先做 SQL 备份，核对待执行文件，再执行 apply。[D1 命令与参数](https://developers.cloudflare.com/workers/wrangler/commands/d1/) 和 [迁移管理](https://developers.cloudflare.com/d1/reference/migrations/) 说明了本地与远程的区别。

### 3. GitHub 单站长 OAuth

1. 登录自己的 GitHub。进入 Settings → Developer settings → OAuth Apps → New OAuth App。按 [GitHub 建立 OAuth App 的官方说明](https://docs.github.com/en/apps/oauth-apps/building-oauth-apps/creating-an-oauth-app) 填写名称。Homepage URL 使用上一步的实际根地址。在 Redirect URIs 的 Redirect URI（部分界面显示 Authorization callback URL）填写该地址后拼接 `/api/auth/callback` 的完整地址，不要包含哈希或重复斜线，保持通配匹配关闭。
2. 通过 [GitHub 用户 API](https://docs.github.com/en/rest/users/users#get-a-user) 查询自己的公开账户，例如用浏览器访问 `https://api.github.com/users/你的用户名`。核对账号后只复制数字 `id`。不要将用户名或 node_id 填入 OWNER_ID。服务端还会在 OAuth 回调中从 GitHub 获取实际用户 ID。
3. 在生产配置 `vars` 中填写 `OWNER_ID`（数字组成的字符串）、`GITHUB_CLIENT_ID` 和 `SITE_ORIGIN`（实际 HTTPS 源，含协议，不带结尾斜线、子路径或哈希）。使用专用 OAuth App，[不请求额外 scope](https://docs.github.com/en/apps/oauth-apps/building-oauth-apps/scopes-for-oauth-apps)，不授权仓库读写。若曾为此应用授权其他 scope，先在 GitHub 撤销旧授权。
4. GitHub 生成 Client Secret 后，直接通过下方第一个命令的交互提示输入。它仅作为 [Worker Secret](https://developers.cloudflare.com/workers/configuration/secrets/) 保存。第二个命令将更新的非敏感 vars 随代码发布。

```powershell
npx wrangler secret put GITHUB_CLIENT_SECRET --config wrangler.production.json
npx wrangler deploy --config wrangler.production.json
```

5. 在实际根地址后加 `/#admin` 登录。在无痕窗口确认未发布内容不可见。完成另一账号拒绝、退出、重新登录和真机检查。GitHub 的 [授权流程](https://docs.github.com/en/apps/oauth-apps/building-oauth-apps/authorizing-oauth-apps) 支持 state、PKCE S256 和服务端换取令牌。本项目只在回调请求内使用令牌，不持久化到 D1。
6. 第一次成功登录时绑定 `owner` 单例，之后配置和数据库中的数字 ID 必须一致。更换站长应先备份，人工确认身份并计划专门的迁移与会话吊销。普通改名无需操作。若 Secret 可能泄漏，及时在 GitHub 撤销、重建并更新 Worker Secret，同时撤销现有站点会话。

### 4. 后续发布

只在站长授权时发布。日常发布先做本地测试、生产构建及 dry-run。检查迁移，按需备份并应用。最后明确指定生产配置执行部署。前后端由同一个 Worker 版本交付。当前仓库没有自动发布到 Cloudflare 的流程。默认配置和本地测试入口禁止当作生产配置使用。

## 旧站学习数据迁移

两个站点浏览器来源不同，无法跨来源读取存储。登录后不会自动合并本机访客进度。

1. 使用原来学习时的同一个浏览器配置和设备打开 [旧站](https://lazy-xiaochen.github.io/algorithm-visualization-lab/)，确认学习中心能看到原数据。不要清理站点数据。
2. 若以后经批准发布了新版 Pages 课程包，直接在学习中心点击「导出学习数据」。若线上仍是没有该按钮的旧版，可先审阅仓库的 [只读导出脚本](../scripts/export-legacy.js)，在自己确认的原站页面开发者工具 Console 中执行其内容。脚本检查来源，仅读取两个 v1 键，生成本地文件，不发送网络请求，不清除数据。浏览器不允许脚本操作时，保留原浏览器环境，等批准发布带按钮的 Pages 包后再导出。
3. 保存并妥善保管 learning-*.json。完整文件含笔记和实验。单独导出的一张地图及对比报告不能当作学习文件。
4. 在新版登录，进入「站长工作台 → 迁移与备份」。先下载完整备份，再选择学习文件。无效格式、课程 ID、地图、重复字段或不符合限制的数据会被拒绝。
5. 预览显示新增、重复、冲突和替换数。收藏、完成、最近、错题和已解保留原顺序并合并。笔记按课程 ID，命名实验按保存时间匹配。相同项跳过，冲突默认保留数据库。勾选后才以文件覆盖冲突项。工作地图另行选择，界面偏好沿用数据库。无变化时确认按钮禁用。
6. 核对预览后确认。页面会先请求下载当前备份，再以加载时的学习版本提交一批事务。请允许浏览器下载并检查文件。成功提示显示处理结果，刷新后检查学习中心。若失败，重新连接并载入最新数据，再用原文件预览。多台旧设备可逐个导出并重复操作。

## 备份与恢复

- 单条删除先进入回收站。在后台筛选「回收站」，确认恢复后，原来的公开版本会再次公开。编辑已发布文章时，保存草稿不会改动线上正文。更新公开版本前可先下载备份，站点没有无限修订历史。
- 工作台的「下载完整备份」生成 `algolab-backup-v1` 文件。包括站点设置、所有类型的内容、未公开草稿、回收站、关联、学习记录和地图。不含登录密钥、会话、OAuth 状态和站长 ID。文件为明文，建议离线加密存放。
- 恢复时优先在本地空白开发库演练。选择完整备份文件，核对站点名称、记录、草稿及实验数。确认会全量替换业务数据，无法仅恢复某一篇。页面先发起当前备份下载，确认下载成功并留好独立副本。版本变更会阻止操作，事务失败整批回滚，成功后会刷新所有版本号，其他设备应重新加载。
- 网页恢复限制为压缩空白后约 1.7 MB，请求上限为 1,800,000 字节。大备份或 CPU 超限时使用 D1 SQL 导出。网页 JSON 与 SQL 文件是两种独立格式，不能混用。不要等网页备份超限后才保留第一份 SQL 快照。
- [D1 SQL 导入和导出](https://developers.cloudflare.com/d1/best-practices/import-export-data/) 可覆盖完整表和结构。SQL 文件包含身份与会话摘要等私有信息。以下为手动远程导出的示例，请使用不重复的文件名。

```powershell
npx wrangler d1 export DB --remote --config wrangler.production.json --output=backup-YYYYMMDD.sql
```

用以下命令向一个**此前未使用过的本地恢复目录**做演练。导入整库 SQL 前不需要先建表。检查恢复的内容数量、迁移记录和外键。不要向已有业务库直接重复导入。

```powershell
npx wrangler d1 execute DB --local --persist-to .wrangler/restore-YYYYMMDD --file=backup-YYYYMMDD.sql
npx wrangler d1 execute DB --local --persist-to .wrangler/restore-YYYYMMDD --command="PRAGMA foreign_key_check"
npx wrangler d1 execute DB --local --persist-to .wrangler/restore-YYYYMMDD --command="SELECT kind,count(*) FROM entries GROUP BY kind"
```

生产整库恢复应由站长在确认额度和目标后，将 SQL 导入独立空库，检查数据、清理旧会话与 OAuth 临时表、核对站长绑定和迁移记录，再切换 Worker 的数据库 ID。保留原库用于回退。若当前库短期内发生误操作，可评估免费计划的 [D1 Time Travel](https://developers.cloudflare.com/d1/reference/time-travel/) 7 天窗口，先做当前快照并核对还原时间。整库恢复后应撤销旧会话，避免恢复此前已注销的令牌。

## 双站发布与验收

[GitHub Pages 课程站](https://lazy-xiaochen.github.io/algorithm-visualization-lab/) 继续使用原地址，首页展示学习路线。顶部「访问个人技术主站」在新标签页打开 [Cloudflare 主站](https://algorithm-visualization-lab.lazy-xiaochen.workers.dev/)，原页面保留当前实验。窄屏显示「主站」。课程站不自动跳转，不调用主站 API，访客数据只保存在当前浏览器。没有旧数据可以直接跳过迁移。

1. 执行 `npm run build:pages` 生成 `dist-pages/`。执行 `npm run test:integration` 可在本地子路径检查入口、课程和导出流程。
2. 核对待提交文件，排除生产配置、凭据和备份。经站长授权后再推送到 `main`。仓库的 `.github/workflows/deploy.yml` 在推送到 `main` 或在该分支手动运行时，将课程站构建产物发布到 `gh-pages`。拉取请求仅做构建检查。
3. 发布后打开原地址，在桌面和手机上检查学习路线、课程、实验及学习中心的「导出学习数据」。点击顶部入口，核对主站地址和原标签页的实验状态。如仍显示旧版，等待离线缓存更新后重新加载，避免清除原站数据。

仅更新课程站入口无需重新部署 Worker 或迁移 D1。若主站地址更换，同步更新 `src/App.tsx` 的 Pages 链接、`scripts/browser.mjs` 的目标地址及文档。
