# 世界杯嘴替 · AI预言家 - 部署指南

## 📋 部署前准备

### 环境要求

| 项目 | 要求 |
|------|------|
| Node.js | >= 18.17.0 |
| Docker | >= 20.10 |
| Docker Compose | >= 2.0 |

### 必需 API Key

| 密钥 | 用途 | 获取地址 |
|------|------|----------|
| `OPENAI_API_KEY` | 智谱 BigModel GLM-4-Flash | [open.bigmodel.cn](https://open.bigmodel.cn) |
| `TAVILY_API_KEY` | 实时搜索球队数据 | [tavily.com](https://tavily.com) |

### 端口说明

| 端口 | 用途 |
|------|------|
| 3002 | 本项目（tra-project） |
| 3000 | 已被占用（hr-assistant） |
| 3001 | 已被占用（开发服务器） |

---

## 🚀 部署方式

### 方式1: Docker Compose 部署（推荐）

#### 1. 配置环境变量

```bash
# 在项目根目录创建 .env 文件（docker-compose 自动读取）
cat > .env << 'EOF'
OPENAI_API_KEY=your_zhipu_api_key_here
OPENAI_BASE_URL=https://open.bigmodel.cn/api/coding/paas/v4
TAVILY_API_KEY=your_tavily_api_key_here
EOF
```

或者直接从 `.env.local` 提取：
```bash
grep -E "^(OPENAI_|TAVILY_)" .env.local > .env
```

#### 2. 构建并启动

```bash
docker-compose up -d --build
```

#### 3. 验证服务

```bash
# 查看容器状态
docker-compose ps

# 查看日志
docker-compose logs -f tra-project

# 健康检查
curl http://localhost:3002
```

#### 4. 停止服务

```bash
docker-compose down
```

---

### 方式2: VPS 部署（使用 PM2）

#### 1. 安装 Node.js 和 PM2

```bash
# Ubuntu/Debian
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt-get install -y nodejs
sudo npm install -g pm2
```

#### 2. 克隆并配置

```bash
git clone <your-repo-url>
cd tra-project
npm install
```

#### 3. 配置环境变量

```bash
cat > .env.local << 'EOF'
OPENAI_API_KEY=your_zhipu_api_key_here
OPENAI_BASE_URL=https://open.bigmodel.cn/api/coding/paas/v4
TAVILY_API_KEY=your_tavily_api_key_here
EOF
```

#### 4. 构建并启动

```bash
npm run build
PORT=3002 pm2 start npm --name "tra-project" -- start
pm2 save
pm2 startup
```

#### 5. 配置 Nginx 反向代理

```nginx
server {
    listen 80;
    server_name your-domain.com;

    location / {
        proxy_pass http://localhost:3002;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
        proxy_read_timeout 120s;
        proxy_buffering off;
    }
}
```

```bash
sudo ln -s /etc/nginx/sites-available/tra-project /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl reload nginx
```

> **注意**: `proxy_read_timeout` 设置为 120s，因为 AI 预测 pipeline 需要 60-90 秒完成。  
> `proxy_buffering off` 确保 SSE 流式传输正常工作。

#### 6. 配置 SSL

```bash
sudo apt install certbot python3-certbot-nginx
sudo certbot --nginx -d your-domain.com
```

---

## 🔧 环境变量说明

| 变量名 | 必需 | 说明 |
|--------|------|------|
| `OPENAI_API_KEY` | ✅ | 智谱 BigModel API 密钥 |
| `OPENAI_BASE_URL` | ✅ | 智谱 OpenAI 兼容端点 |
| `TAVILY_API_KEY` | ✅ | Tavily 搜索 API 密钥 |

---

## 📊 运维

### 日志查看

```bash
# Docker
docker-compose logs -f tra-project

# PM2
pm2 logs tra-project
```

### 数据备份

SQLite 数据库存储在 `data/app.db`：
```bash
tar -czf backup-$(date +%Y%m%d).tar.gz data/
```

### 更新部署

**Docker:**
```bash
git pull
docker-compose down
docker-compose up -d --build
```

**PM2:**
```bash
git pull
npm install
npm run build
pm2 restart tra-project
```

---

## 🐛 常见问题

### 端口冲突
```bash
# 查看端口占用
lsof -i :3002
# 杀死进程
kill -9 <PID>
```

### AI 预测超时
- 确保 `proxy_read_timeout` >= 120s（Nginx）
- 确保 `proxy_buffering off`（SSE 需要）
- 智谱 API 响应通常需要 5-15s/agent，全程约 60-90s

### Docker 构建失败（better-sqlite3）
`better-sqlite3` 需要本地编译，Dockerfile 已包含 `python3 make g++`。  
如仍失败，确保 Docker 有足够内存（建议 >= 2GB）。

### 容器无法启动
```bash
docker logs tra-project
docker-compose down
docker-compose up -d --build
```

---

**端口: 3002 | 技术栈: Next.js + 智谱 GLM-4-Flash + Tavily + SQLite**
