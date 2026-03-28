# tra-project

2026 世界杯趣味预测与对阵分析工具，基于 Next.js App Router、SQLite 和结构化足球数据快照。

## 本地开发

```bash
npm install
npm run dev
```

默认开发端口遵循 Next.js 配置。需要真实功能时，请先复制 `.env.example` 为 `.env.local` 并填入自己的 API 密钥。

## 常用命令

```bash
npm test
npm run lint
npx next build --webpack
```

- `npm test`: 运行 Vitest 单元与接口测试
- `npm run lint`: 运行 ESLint
- `npx next build --webpack`: 生产构建校验

## 目录概览

- `app/`: 页面与 API 路由
- `components/`: 前端组件
- `lib/`: 数据同步、预测、数据库与 agent 逻辑
- `tests/`: 单元测试
- `data/teams-list.ts`: 球队基础名单

## 配置与数据

- 本地数据库默认位于 `data/app.db`
- 运行时配置见 `.env.example`
- 部署说明见 `DEPLOYMENT.md`

提交前请确认未包含 `.env.local`、SQLite 数据库文件或其他本地敏感信息。
