# 木花会客屋 · muhua-meet

木花花的个人网站。用 Vue 3 + GSAP + Lenis 搭出一间安静的、会发光的小屋。前端已含登录注册与会客厅（和木花的 Agent 聊天），后端未启动时会自动回退到本地演示模式。

- 首页：巨型姓名、canvas 星场、跟随鼠标的星轨与光晕
- 关于：滚动逐字显影的自我介绍、三条技术线
- 喜欢：音乐、舞萌、美食、新朋友，以及和喜欢的人一起浪费时间
- 审美：梵高《罗纳河上的星夜》《盛开的杏花》、莫奈《日出·印象》、坦桑石，滚动揭开
- 联系：X、QQ
- 会客：导航第 5 项；未登录先弹登录 / 注册框，登录后进入会客厅，可发起对话、看历史、删除会话

## 本地运行

```bash
npm install
npm run dev        # http://127.0.0.1:5173
```

## 构建与预览

```bash
npm run build      # 输出 dist/
npm run preview    # 本地预览生产构建
```

`dist/` 可直接丢到 Vercel、Netlify、Cloudflare Pages、GitHub Pages 等静态托管。若部署在子路径，需要在 `vite.config.js` 里设置 `base`。

部署到自己的 Linux 云服务器（Nginx / Docker / 宝塔面板）见 [deploy/README.md](deploy/README.md)，配套文件在 `deploy/`：`nginx/muhua-meet.conf`、`publish.ps1`（本地构建 + scp 一键发布）、`Dockerfile`。

## 后端（真实后端是同工作区的 muhua-agent）

前端的登录注册与会客厅已经接到 `../muhua-agent`（Python / Flask / LangChain，默认 127.0.0.1:8787）；`server/index.mjs` 只是早期的留言板骨架，保留作参考。两者都占 8787，生产环境只跑 `muhua-agent`。

前端已经按下面的「后端接口约定」写好：`src/lib/api.js` 统一请求 `/api`，`src/lib/auth.js` 管登录态，`src/lib/ui.js` 管弹窗 / 会客厅与滚动锁；`src/lib/mock.js` 是没有后端时的本地演示实现（localStorage 存账号与会话、假流式回复）。

```bash
# 后端（在 muhua-agent 目录，用装了依赖的 Python 环境）
python app.py              # http://127.0.0.1:8787
# 前端（在 muhua-meet 目录）
npm run dev                # http://127.0.0.1:5173，/api 自动代理到 8787
```

只要后端提供了下面这些接口，前端会自动从演示模式切到真实后端，不需要改前端代码。

### 后端接口约定

所有接口都在 `/api` 下，请求 / 响应均为 JSON；除注册、登录外都需要 `Authorization: Bearer <token>`。出错时返回 `{ "error": "给人看的中文提示" }` 和非 2xx 状态码（401 表示 token 失效，前端会清登录态）。

| 方法 | 路径 | 请求体 | 响应 |
| --- | --- | --- | --- |
| POST | `/api/auth/register` | `{ name, email, password }` | `{ token, user }`，邮箱重复返回 409 |
| POST | `/api/auth/login` | `{ email, password }` | `{ token, user }`，密码不对返回 401 |
| POST | `/api/auth/logout` | — | `{ ok: true }` |
| GET | `/api/auth/me` | — | `{ user }` |
| GET | `/api/chat/conversations` | — | `{ items: [{ id, title, createdAt, updatedAt }] }`，按 `updatedAt` 倒序 |
| POST | `/api/chat/conversations` | — | 会话摘要 `{ id, title, createdAt, updatedAt }` |
| GET | `/api/chat/conversations/:id/messages` | — | `{ items: [{ id, role, content, createdAt }] }` |
| DELETE | `/api/chat/conversations/:id` | — | `{ ok: true }` |
| POST | `/api/chat/conversations/:id/messages` | `{ content }` | 流式或整段回复，见下 |

`user` 为 `{ id, name, email, createdAt }`（不含密码 / 盐）；`role` 为 `user` 或 `assistant`；`title` 由后端在首条消息时生成（前端展示为空时显示「新的对话」）。

发消息的响应按优先级支持三种形态（`src/lib/api.js` 的 `streamMessage`）：

1. **SSE**（推荐，`Content-Type: text/event-stream`），每个事件：
   - `data: {"type":"delta","text":"增量"}`（也接受 `delta` / `text` 字段）
   - `data: {"type":"done","message":{"id":"…","role":"assistant","content":"完整内容","createdAt":"…"}}`
   - `data: {"type":"error","error":"提示"}`（或 `message`）
   - `data: [DONE]` 结束
2. **整段 JSON**：`{ "message": { id, role, content, createdAt } }`（或 `{ reply }` / `{ content }`）
3. **纯文本流**：`text/plain` 的增量内容

后端没启动、代理返回 5xx / 非 JSON 时前端自动切入演示模式，界面上会标出「演示模式」；后端一旦正常响应即用真实数据。

生产环境由 Nginx 把 `/api/` 反代到 `127.0.0.1:8787`，前后端同域，前端只写 `fetch('/api/…')`，不需要 CORS。完整说明（反代片段、systemd 单元、环境变量、数据与安全）见 [deploy/README.md](deploy/README.md) 第 6 节。

## 改内容

| 想改什么 | 去哪里 |
| --- | --- |
| 首页标题、副标题、坐标 | `src/components/HeroSection.vue` |
| 自我介绍、facts、三条线 | `src/components/AboutSection.vue` |
| 喜欢的事与标签 | `src/components/LikesSection.vue` |
| 审美画廊的图与图注 | `src/components/AestheticSection.vue` |
| 联系方式、页脚 | `src/components/ContactSection.vue` |
| 登录 / 注册弹窗 | `src/components/AuthDialog.vue` |
| 会客厅（Agent 聊天） | `src/components/ChatRoom.vue`、`src/components/MessageBody.vue` |
| 登录态 / 弹窗与会客厅状态 | `src/lib/auth.js`、`src/lib/ui.js` |
| 接口地址、演示模式回退 | `src/lib/api.js`、`src/lib/mock.js` |
| 配色、字体、间距令牌 | `src/style.css` 的 `:root` |
| 全局 meta / 分享图 | `index.html`、`public/og.jpg` |

## 资源是怎么来的

- `src/assets/art/`：
  - `star-rhone.jpg`、`almond.jpg`：梵高作品，公有领域；
  - `sunrise.jpg`：莫奈《日出·印象》，公有领域；
  - `gem.jpg`：坦桑石晶体与切面宝石，摄影 © Didier Descouens，CC BY 3.0；
  - `window.jpg`：About 侧栏的装饰画，由 `tools/art.py` 程序化绘制。
  
  这些原作图片均来自 Wikimedia Commons，页面底部有来源与许可说明。
- `public/fonts/noto-serif-sc-*.woff2`：从系统 Noto Serif SC 可变字体里按页面实际用到的字符做子集（约 108KB/字重）。**改了文案后重新跑** `python tools/subset_font.py`，否则新字会回退到系统宋体。
- `public/og.jpg`：`tools/og.py` 生成。

## 自检脚本

先起 dev server，再运行：

```bash
node tools/qa.mjs        # 1440×900 逐段截图 + 几何信息
node tools/offsets.mjs   # 区块中下部的补充截图
node tools/func.mjs      # intro / 导航 / 喜欢列表悬停 / 移动端菜单 / reduced-motion
node tools/final.mjs     # 生产构建自检：meta、字体、页脚回顶、菜单 aria
node tools/verify-chat.mjs  # 登录注册 / 会客厅端到端（桌面 1440 + 移动 390，本机 Edge）
```

截图输出在 `shots/`（已 gitignore）。预览时可用 `?nointro&nolenis` 跳过开场遮罩与平滑滚动，方便截图。

## 隐私

公开版本没有放完整生日、用药等细节；身份只用 MtF 缩写，放在 About 首段，语气是温和而明确的。联系方式目前是 X 与 QQ，都在 `ContactSection.vue` 里；如果以后想加邮箱或收回 QQ，改那个文件即可。
