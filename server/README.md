# Love Heart Danmaku Server

## 启动
- 安装依赖：`npm install`
- 运行服务：`npm run start`
- 默认端口：`3001`

## 环境变量
- `PORT`: 端口，默认 `3001`
- `DANMAKU_TOKEN`: 简单鉴权令牌（可选）。客户端需在请求头 `X-Auth-Token` 或查询参数 `token` 中携带。

## HTTP API
- `GET /health` 健康检查
- `GET /api/users/count` 返回在线人数（需鉴权）
- `POST /api/danmaku` 广播弹幕，JSON `{"text":"..."}`（需鉴权）

## WebSocket
- 地址：`ws://<host>:<port>/`
- 服务器开启 `permessage-deflate` 压缩
- 客户端发送文本或 `{"text":"..."}` 即可广播
- 服务器消息：
  - `{ type: 'hello', payload: { id } }`
  - `{ type: 'user_count', payload: { count } }`
  - `{ type: 'danmaku', payload: { id, text } }`

## 频率限制
- WebSocket：同一连接最短 300ms 间隔；5s 内不超过 20 条
- HTTP：每 15s 最多 30 次请求

## 过滤与安全
- 单条弹幕最长 100 字符
- 基本违禁词过滤
- XSS 防护：服务端转义，客户端使用 `textContent`
