# 部署到 Linux 云服务器

这个站点是**纯静态**的：`npm run build` 产出 `dist/`（HTML + JS + CSS + 图片 + 字体）。
服务器上不需要 Node，不需要进程守护，用 Nginx 直接托管静态文件即可。

下面以 Ubuntu 22.04 / 24.04 + Nginx 为例（CentOS / RHEL 的差异在文末）。

---

## 0. 前置

| 事项 | 说明 |
| --- | --- |
| 云服务器 | 有公网 IP，能 SSH 登录 |
| 安全组 / 防火墙 | 放行 22、80、443。云厂商控制台的**安全组**和系统内防火墙是两道，都要开 |
| 域名（可选） | 加一条 A 记录指向服务器 IP，例如 `muhua.example.com` |
| 本地 Node | **Vite 7 要求 Node `^20.19.0` 或 `>=22.12.0`**，版本低了 build 会直接报错 |

先在服务器上装 Nginx：

```bash
sudo apt update
sudo apt install -y nginx
sudo systemctl enable --now nginx
```

装完访问 `http://服务器IP`，看到 Nginx 欢迎页就说明 80 端口是通的。

---

## 1. 本地构建

```powershell
npm install          # 首次
npm run build        # 产出 dist/
```

构建完可以本地自检一遍：

```powershell
npm run preview      # http://127.0.0.1:4173
```

> 注意：`vite preview` 只是本地预览，**不要**拿它当生产服务（无并发能力、无缓存头、单进程）。

---

## 2. 上传 dist/

### 方式 A：用仓库里的脚本（推荐）

`deploy/publish.ps1` 会依次做：构建 → 打包 → scp 上传 → 远端清空目录解包 → `chmod` / `chown` → `nginx -t` → `systemctl reload nginx`。

```powershell
# 首次：确保能免密登录
ssh-copy-id root@1.2.3.4

.\deploy\publish.ps1 -Server root@1.2.3.4
```

若提示「未对文件进行数字签名」，是 PowerShell 执行策略拦的（脚本以 UTF-8 BOM 保存，Windows PowerShell 5.1 与 pwsh 7 都能正确解析中文）：

```powershell
Set-ExecutionPolicy -Scope CurrentUser RemoteSigned   # 一次性设置
# 或者单次绕过：
powershell -ExecutionPolicy Bypass -File .\deploy\publish.ps1 -Server root@1.2.3.4
```

常用参数：

```powershell
.\deploy\publish.ps1 -Server ubuntu@muhua.example.com -Port 2222
.\deploy\publish.ps1 -Server root@1.2.3.4 -TargetPath /var/www/muhua-meet
.\deploy\publish.ps1 -Server root@1.2.3.4 -WebUser nginx -NginxService nginx   # CentOS 系
.\deploy\publish.ps1 -Server root@1.2.3.4 -SkipBuild                          # 只上传现有 dist/
```

脚本在远端执行的是 `find … -exec rm -rf {} +` 清空目标目录，所以 `-TargetPath` 必须是一个**专用空目录**；脚本开头会校验路径，拒绝 `/`、`..` 和带空格/特殊字符的路径。

### 方式 B：手动 scp

```powershell
tar -czf dist.tar.gz -C dist .
scp dist.tar.gz root@1.2.3.4:/tmp/
```

服务器上：

```bash
sudo mkdir -p /var/www/muhua-meet
sudo rm -rf /var/www/muhua-meet/*
sudo tar -xzf /tmp/dist.tar.gz -C /var/www/muhua-meet
sudo chown -R www-data:www-data /var/www/muhua-meet
sudo find /var/www/muhua-meet -type d -exec chmod 755 {} +
sudo find /var/www/muhua-meet -type f -exec chmod 644 {} +
rm /tmp/dist.tar.gz
```

### 方式 C：直接在服务器上构建

服务器有 Node 的话也可以 `git clone` + `npm ci` + `npm run build`，再让 Nginx 的 `root` 指向 `项目/dist`。
好处是发布链短，坏处是要在服务器上留 `node_modules`（几百 MB），个人小站不划算。

---

## 3. 配置 Nginx

把 `deploy/nginx/muhua-meet.conf` 传上去，改成你的域名和目录：

```bash
sudo cp deploy/nginx/muhua-meet.conf /etc/nginx/sites-available/muhua-meet
sudo ln -sf /etc/nginx/sites-available/muhua-meet /etc/nginx/sites-enabled/muhua-meet
sudo rm -f /etc/nginx/sites-enabled/default      # 避免默认站点抢 80
sudo nginx -t
sudo systemctl reload nginx
```

配置里已经处理好的几件事（纯静态站最容易踩的坑）：

| 项 | 为什么 |
| --- | --- |
| `/assets/` 缓存一年 + `immutable` | 文件名带 content hash，内容变则文件名变，可以永久缓存 |
| `index.html` 不缓存（`expires -1`） | 否则用户手里是旧入口，指向已删除的旧 hash 文件，白屏 |
| `try_files $uri $uri/ /index.html` | 以后加前端路由不会 404 |
| `gzip` | JS 237KB → 约 80KB，国内首屏差别明显 |
| `nosniff` / `Referrer-Policy` | 基础安全头，成本为零 |

**验证**：

```bash
curl -I https://你的域名/                       # 应看到 cache-control: no-cache
curl -I https://你的域名/assets/index-xxxx.js   # 应看到 immutable
curl -sI https://你的域名/fonts/noto-serif-sc-400.woff2 | grep -i content-type
# 必须是 font/woff2；如果变成 octet-stream，说明 nginx 的 mime.types 太旧，补一行：
#   types { font/woff2 woff2; }
```

---

## 4. HTTPS（强烈建议）

```bash
sudo apt install -y certbot python3-certbot-nginx
sudo certbot --nginx -d muhua.example.com -d www.muhua.example.com
```

certbot 会自动改写你的 server 块（加 443、加 HTTP→HTTPS 跳转），并装好续期定时器：

```bash
sudo systemctl list-timers | grep certbot
sudo certbot renew --dry-run
```

没有域名、只有 IP 的话，用 IP 签不了证书；可以先跑 HTTP，或者套一层 Cloudflare（Free 计划就带证书，源站可只开 80 并限制回源 IP）。

---

## 5. 日常更新

改完内容（尤其改了文案 → 记得重跑 `python tools/subset_font.py`，否则新字会回退到系统宋体）：

```powershell
.\deploy\publish.ps1 -Server root@1.2.3.4
```

脚本是「先清空再解包」，所以不会残留上一版的 hash 文件。整个过程有 1～2 秒的空窗，个人站点可以接受；在意的话就把远端命令改成解包到 `muhua-meet.new` 再 `mv` 原子切换。

---

## 6. 以后要加后端

> **注意**：登录注册与会客厅的真实后端已经换成同工作区的 `muhua-agent`（Python / Flask / LangChain），不再是本节的 Node 留言板骨架 `server/index.mjs`。本节保留作「为什么加后端、怎么同域反代」的设计说明；两个项目的实际部署与更新步骤见工作区根目录的 `DEPLOY.md`。生产环境只需跑 `muhua-agent`，它和 Node 骨架都占用 8787，二选一。

### 先判断：真的需要吗

这个站的内容全是散文式静态文案，改一次走 git。加后端不会让文案更好改，只会多一个进程、一份数据、一个备份任务。值得后端化的只有**动态数据**：

| 想做的事 | 需要后端吗 |
| --- | --- |
| 改自我介绍、喜欢的音乐、画廊图注 | 不需要，改 `.vue` 重新构建 |
| 留言板、友链申请 | 需要（存数据 + 防刷） |
| 联系表单直接发到邮箱 | 需要（SMTP 密码不能出现在前端） |
| 访问量、点赞、在看 | 需要（哪怕只存一个计数） |
| 后台上传换封面图 | 需要（对象存储 + 签名 URL） |

如果只是嫌改文案麻烦，正确解法是把内容抽成 `src/content/*.json` 或 Markdown，仍然纯静态，一个后端都不用加。

### 形态：前端照旧静态，API 同域反代

```
浏览器 ──▶ Nginx :443 ──┬─ /            → /var/www/muhua-meet（dist/ 静态文件）
                        └─ /api/        → 127.0.0.1:8787（Node 进程）
```

这样有三个好处：前端代码里永远写 `fetch('/api/messages')`，不含任何域名；同域所以**不需要 CORS、不需要预检**；后端只监听回环地址，公网没有任何直连入口。

### 已经放好的骨架

| 文件 | 内容 |
| --- | --- |
| `server/index.mjs` | 零依赖 Node API：`GET /api/health`、`GET /api/messages`、`POST /api/messages`、`DELETE /api/messages/:id`（需 Bearer token） |
| `deploy/nginx/api-proxy.conf` | `/api/` 反代片段，含真实 IP、超时、body 上限；WebSocket/SSE 的注释也在里面 |
| `deploy/systemd/muhua-meet-api.service` | 进程守护，`ProtectSystem=strict` + 只放开数据目录 |
| `deploy/api.env.example` | 环境变量模板（`TRUST_PROXY=1` 一定要开） |
| `deploy/Dockerfile.api` | 后端镜像（Node 22 alpine，无 npm 依赖） |

本地跑起来：

```powershell
node server/index.mjs          # http://127.0.0.1:8787
npm run dev                    # 前端 5173，/api 由 Vite 代理到 8787（vite.config.js 已配好）
```

已实测的行为（`curl`/PowerShell 都验过）：

| 请求 | 结果 |
| --- | --- |
| `GET /api/health` | `200 {"ok":true,...}` |
| `POST /api/messages`（正常） | `201`，写入 `server/data/messages.json` |
| `POST` 同一 IP 15 秒内第二次 | `429 发得太快了` |
| `POST` 正文 < 2 字 | `400 至少写两个字吧` |
| `POST` 非法 JSON | `400 请求体不是合法 JSON` |
| `POST` 超过 8KB | `413 内容太长了` |
| `DELETE` 无 token / token 错 | `403` |
| `DELETE` 不存在的 id | `404` |
| 其它路径 | `404 接口不存在` |

前端调用就这么写（相对路径，Vue 默认会转义，别用 `v-html`）：

```js
const res = await fetch('/api/messages?limit=30')
const { items } = await res.json()
```

### 上生产要做的四件事

1. **反代**：把 `deploy/nginx/api-proxy.conf` 传到 `/etc/nginx/snippets/muhua-api-proxy.conf`，在站点配置里取消 `include` 那行的注释，`sudo nginx -t && sudo systemctl reload nginx`。
2. **守护进程**：

   ```bash
   sudo apt install -y nodejs          # 或 nvm 装 Node 22，再把 ExecStart 改成真实 node 路径
   sudo mkdir -p /opt/muhua-meet
   # 用 git clone 或 rsync 把项目放到 /opt/muhua-meet（后端只需要 server/ 目录）
   sudo install -m 644 deploy/systemd/muhua-meet-api.service /etc/systemd/system/
   sudo install -m 600 deploy/api.env.example /etc/muhua-meet/api.env   # 改 ADMIN_TOKEN
   # 数据目录必须是服务用户可写，否则第一条留言就 500（EACCES）
   sudo mkdir -p /opt/muhua-meet/server/data
   sudo chown -R www-data:www-data /opt/muhua-meet/server/data
   sudo systemctl daemon-reload && sudo systemctl enable --now muhua-meet-api
   sudo journalctl -u muhua-meet-api -f
   ```

3. **真实 IP**：`TRUST_PROXY=1` 必须开。否则 Nginx 后面所有请求的 `remoteAddress` 都是 `127.0.0.1`，限流会把全世界的访客当成同一个人，第一个访客发完言后面全被 429 挡住。
4. **HTTPS**：token 和留言内容都走明文 HTTP 的话等于裸奔，线上必须走 443。

### 数据放哪儿

- **现在（JSON 文件）**：几千条留言完全够用，写入是「临时文件 + rename」的原子替换，进程崩了不会写出半个 JSON。备份就是定时拷 `server/data/`。
- **要并发/查询/多实例**：换 SQLite（`node:sqlite` 或 `better-sqlite3`），仍是单文件；再往上才考虑 Postgres。
- **图片**：别存服务器磁盘，传对象存储（OSS/COS/S3），API 只发签名 URL。

改了存储层只影响 `server/index.mjs` 里 `load()` / `persist()` 两个函数，路由不用动。

### 安全清单

- `ADMIN_TOKEN` 用 `openssl rand -hex 32` 生成，只放 `api.env`，`chmod 600`，永不进 git。
- 写接口必须有：body 上限（已有 8KB）、每 IP 限流（已有 15 秒）、长度校验（已有）、HTTPS。
- 前端渲染留言用 `{{ }}`，不要 `v-html`；后端已经清掉了控制字符，但 HTML 转义交给 Vue。
- 管理接口再收紧一层：Nginx 里给 `DELETE` 加 IP 白名单，或者给 `/api/admin/` 加 basic auth。
- 定期看日志：`journalctl -u muhua-meet-api --since "1 hour ago" | grep -E " 4[0-9]{2} | 5[0-9]{2} "`。

### 发布流程的变化

- 静态部分不变：`.\deploy\publish.ps1 -Server …` 只碰 `dist/`，不动 `server/`。
- 后端单独发：服务器上 `git pull`（或 rsync `server/`）→ `sudo systemctl restart muhua-meet-api`。改代码必重启，改 `api.env` 也要重启。
- 想更省心就用 Docker：取消 `deploy/docker-compose.yml` 里 `api` 段的注释，`ADMIN_TOKEN=xxx docker compose -f deploy/docker-compose.yml up -d --build`，宿主机 Nginx 照旧反代 `127.0.0.1:8787`（证书仍由宿主机 certbot 管，容器里不跑 certbot）。

### 再往后

- 流量大了：API 拆到独立域名 + 开 CORS，或前面加一层 CDN（静态资源缓存到边缘，`/api/` 回源）。
- 限流从内存 Map 换成 Redis（多实例共享）。
- 想完全不运维：Cloudflare Workers + D1/KV，或者 Vercel/Netlify Functions，前端仍是这套 `dist/`，只是把 `/api/` 换成对应平台的函数路由。

## 7. 用 Docker 部署（可选）

不想在宿主机装 Nginx、或者想一台机器跑多个站点时用。镜像里没有 Node，只把本地 `dist/` 复制进 nginx：

```bash
npm run build
docker compose -f deploy/docker-compose.yml up -d --build
# 访问 http://服务器IP:8080
```

或者不用 compose：

```bash
docker build -f deploy/Dockerfile -t muhua-meet .
docker run -d --name muhua-meet -p 80:80 --restart unless-stopped muhua-meet
```

要 HTTPS 时，让宿主机 Nginx 反代 `127.0.0.1:8080`，证书交给宿主机的 certbot 管，比在容器里跑 certbot 省事。

---

## 8. 常见问题

**打开是 403 / 404**
- 目录权限：`/var/www/muhua-meet` 及其父目录要对 `www-data` 可读（`sudo chmod 755 /var/www`）。
- SELinux（CentOS / RHEL / Alma）：`sudo chcon -R -t httpd_sys_content_t /var/www/muhua-meet`。
- 确认 `root` 指向的是 `dist/` 的内容层，而不是 `dist` 的父目录（`/var/www/muhua-meet/index.html` 必须存在）。

**样式或交互全丢，控制台报 404 `/assets/...`**
- `root` 指错了；或者把站点放在子路径（`/muhua/`）却没设 `base`。子路径部署要在 `vite.config.js` 里加 `base: '/muhua/'` 并重新构建。

**字体看起来不对**
- `public/fonts/*.woff2` 是 Noto Serif SC 的子集，改了文案后没重跑 `tools/subset_font.py`，新字会回退系统宋体。

**分享卡片没图**
- `og:image` 是绝对路径 `/og.jpg`，需要域名根目录能访问到；微信/QQ 抓取不认相对路径。

**改了配置不生效**
- `sudo nginx -t && sudo systemctl reload nginx`；浏览器侧强制刷新或换无痕窗口验证，`index.html` 是 `no-cache` 但其它资源可能是旧的。

**想不开服务器就用静态托管**
- 这个项目本身就是 `dist/` 一放就能跑：Vercel、Netlify、Cloudflare Pages、GitHub Pages、阿里云 OSS / 腾讯云 COS 静态网站都能直接托管，还自带 HTTPS 和 CDN。云服务器更适合以后要加后端、或者要自己控备案/域名的情况。

---

## 附：用宝塔面板（不想敲命令的话）

1. 软件商店装 **Nginx**；
2. 「网站 → 添加站点」，域名填你的域名，PHP 版本选「纯静态」，根目录例如 `/www/wwwroot/muhua-meet`；
3. 进站点根目录，把 `dist/` 里的**内容**（不是 dist 文件夹本身）全部上传上去，确认 `/www/wwwroot/muhua-meet/index.html` 存在；
4. 「站点设置 → 网站目录」确认运行目录是 `/`，「伪静态」留空即可（配置里已经有 `try_files`）；
5. 「SSL → Let's Encrypt」一键申请证书并开启强制 HTTPS；
6. 上传时用面板文件管理器或 SFTP，发布脚本 `publish.ps1` 同样能用（把 `-TargetPath` 指到站点根目录，`-WebUser` 改成 `www`）。

---

## 附：CentOS / RHEL 系差异

```bash
sudo dnf install -y nginx
sudo systemctl enable --now nginx

# 配置放这里，http 块里默认会 include
sudo cp deploy/nginx/muhua-meet.conf /etc/nginx/conf.d/muhua-meet.conf

# 用户是 nginx 不是 www-data
sudo chown -R nginx:nginx /var/www/muhua-meet
sudo restorecon -Rv /var/www/muhua-meet
sudo semanage fcontext -a -t httpd_sys_content_t "/var/www/muhua-meet(/.*)?"

# 防火墙
sudo firewall-cmd --permanent --add-service=http --add-service=https
sudo firewall-cmd --reload

sudo nginx -t && sudo systemctl reload nginx
```
