# 实时弹幕系统部署指南

## 概述
该系统在原有 `love_heart.html` 的基础上集成了实时弹幕功能，后端使用 Node.js + Express + ws，实现弹幕接收与广播、在线人数统计、消息过滤与频率限制、压缩传输。

## 前置条件
- 安装 Node.js 16+
- 能够在终端运行 `npm`

## 启动后端
- 打开目录：`love_heart-main/server`
- 安装依赖：`npm install`
- 启动服务：`npm run start`
- 默认监听：`http://localhost:3001`，WebSocket：`ws://localhost:3001/`
- 可选鉴权：在 `.env` 设置 `DANMAKU_TOKEN=<your_token>`，客户端需在请求头 `X-Auth-Token` 或查询参数 `token` 携带

## 前端集成
- 直接打开 `love_heart-main/love_heart.html`
- 页面底部加载 `danmaku-lib.js` 与 `danmaku.js`
- 弹幕输入框位于页面底部居中，支持 Enter 与“发送”按钮
- 在线人数在输入框旁显示

## 生产部署建议
- 使用 `pm2` 或系统服务管理 Node 进程
- 在反向代理（如 Nginx）上开启 WebSocket 转发与 gzip
- 设置 `DANMAKU_TOKEN` 以启用基本鉴权
- 配置 HTTPS，浏览器将使用 `wss://` 连接

## 云平台部署（稳定方案）
### Render（推荐）
1. 推送仓库到 GitHub
2. 在 Render 新建 Web Service，选择该仓库
3. Render 会读取 `render.yaml`：
   - `buildCommand: cd server && npm ci`
   - `startCommand: node server.js`
   - 自动设置 `PORT` 与随机 `DANMAKU_TOKEN`
4. 部署完成后得到固定 `https` 域名，如 `https://love-heart.onrender.com`
5. 访问 `https://love-heart.onrender.com/love_heart.html`

### Railway
1. 新建项目并连接你的仓库
2. Railway 读取 `Procfile`：`web: node server/server.js`
3. 设置变量 `PORT` 与可选 `DANMAKU_TOKEN`
4. 部署完成后获得固定 `https` 域名

### Docker
- 参考 `Dockerfile`，本地构建：`docker build -t love-heart .`
- 运行：`docker run -p 3000:3000 love-heart`
- 通过反向代理为容器提供外网访问与 HTTPS

## 固定域名二维码生成
- 确认你的固定域名，例如 `https://love-heart.onrender.com/love_heart.html`
- 生成二维码（纠错H，PNG≥400）：
  - 访问：`/api/qr?url=https%3A%2F%2Flove-heart.onrender.com%2Flove_heart.html&size=400`
  - 或使用脚本 `generate-qr.js` 修改目标URL后生成本地PNG

## 有效期与稳定性
- 云平台固定域名在服务运行与账户有效期间长期可用，不像临时隧道会话易失效
- Render/Railway 提供基础高可用，适合分发与长期使用

## 接口说明
- HTTP：`GET /health`、`GET /api/users/count`、`POST /api/danmaku`
- WebSocket：接收 `{ text }`；广播消息类型 `hello`、`user_count`、`danmaku`

## 使用说明
- 输入不超过 100 字符，自动过滤危险内容与违禁词
- 发送频率受到限制，避免刷屏
- 弹幕采用多通道排布，避免重叠

## 测试
- 后端单元测试：`npm test`
- 验证用例覆盖内容过滤、长度限制、通道分配与频率限制

## 故障排查
- 无法连接：确认后端端口与防火墙，浏览器控制台报错信息
- 连接反复断开：检查代理是否正确转发 WebSocket，确认 `wss://` 是否启用
- 无法发送：查看输入内容是否被过滤、频率限制是否触发
