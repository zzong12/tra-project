# tra-project 部署指南

## 当前部署方式

项目使用 Next.js `standalone` 输出，容器内直接运行 `node server.js`。  
推荐流程是：

1. 本地执行测试、lint、构建
2. 本地构建 Linux/amd64 镜像并 push 到镜像仓库
3. 将 `docker-compose.yml`、`.env.local` 和本地 `data/app.db` 上传到远端
4. 远端仅执行 `docker pull && docker compose up -d`，若主机只有旧版 `docker-compose`，脚本会自动回退
5. 远端主机用 `cron` 定时触发 `/api/admin/sync`

## 运行前提

- Docker >= 20.10
- Docker Compose v2 优先；如远端只有旧版 `docker-compose`，部署脚本会自动兼容
- Node.js >= 20，仅用于本地构建前校验
- 远端开放 `3002`

## 必需环境变量

`.env.local` 至少需要：

```bash
OPENAI_API_KEY=...
OPENAI_BASE_URL=...
TAVILY_API_KEY=...
SYNC_SECRET=...

DATA_SYNC_SOURCE_POLICY=authoritative-first
DATA_SYNC_SCHEDULE_MODE=interval
DATA_SYNC_INTERVAL_MINUTES=720
DATA_SYNC_TARGET_TEAMS=Argentina,Brazil,France,England,Spain,Germany,Portugal,Japan,USA,Mexico
DATA_SYNC_TARGET_MATCHES=Argentina:Brazil;France:England;Spain:Germany
DATA_SYNC_ENABLE_FIFA_RANKING=true
DATA_SYNC_ENABLE_TAVILY_SUPPLEMENT=true
DATA_SYNC_RANKING_SOURCE=fifa
DATA_SYNC_ELO_SOURCE=world-football-elo
DATA_SYNC_PLAYER_LOOKUP_SOURCE=hybrid
DATA_SYNC_PLAYER_LOOKUP_CACHE_HOURS=12
```

SQLite 默认使用容器内 `/app/data/app.db`，由宿主机 `./data/app.db` 挂载提供。

## 一键部署

仓库内脚本 `scripts/deploy.sh` 会完成：

- 本地 `npm test`
- 本地 `npm run lint`
- 本地 `npx next build --webpack`
- 本地 `docker build --platform linux/amd64`
- 本地 `docker push`
- 上传 `docker-compose.yml`、`.env.local`、`data/app.db`
- 远端 `docker pull && docker compose up -d`，若无 `docker compose` 则回退 `docker-compose up -d`
- 安装远端 `cron`，每小时触发一次 scheduled sync
- 验证远端容器、数据库文件和同步接口

执行：

```bash
chmod +x scripts/deploy.sh
./scripts/deploy.sh
```

## 手工远端检查

```bash
ssh <deploy-user>@<deploy-host>
cd /srv/tra-project

docker compose ps  # 如果远端只有旧版插件，则改用 docker-compose ps
ls -lh data/app.db
docker compose logs --tail=200 tra-project  # 如果远端只有旧版插件，则改用 docker-compose logs --tail=200 tra-project
```

检查同步配置：

```bash
SYNC_SECRET=$(grep '^SYNC_SECRET=' .env.local | cut -d= -f2-)
curl http://127.0.0.1:3002/api/admin/sync \
  -H "Authorization: Bearer $SYNC_SECRET"
```

强制执行一次计划同步：

```bash
curl -X POST http://127.0.0.1:3002/api/admin/sync \
  -H "Authorization: Bearer $SYNC_SECRET" \
  -H "Content-Type: application/json" \
  -d '{"mode":"scheduled","force":true}'
```

## 定时任务

远端使用主机 `cron`，每小时调用一次：

```bash
0 * * * * cd /srv/tra-project && SYNC_SECRET=$(grep '^SYNC_SECRET=' .env.local | cut -d= -f2-) && curl -fsS -X POST http://127.0.0.1:3002/api/admin/sync -H "Authorization: Bearer $SYNC_SECRET" -H "Content-Type: application/json" -d '{"mode":"scheduled"}' >> /srv/tra-project/sync-cron.log 2>&1
```

服务端会根据 `DATA_SYNC_SCHEDULE_MODE` 和 `DATA_SYNC_INTERVAL_MINUTES` 决定是否真正执行，所以 cron 可以比实际同步间隔更频繁。

## 数据与验证建议

- 部署后先确认 `48/48` 球队名单都在远端 DB 中
- 至少抽查一组热门交锋，例如 `Argentina/Brazil`
- 如果只更新镜像不更新数据，旧的 `data/app.db` 会继续被挂载使用
- 如果要强制替换远端数据，以本地 `data/app.db` 为准重新上传
