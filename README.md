# Quark Video Editor Demo (MVP)
一个基于 **ffmpeg.wasm** 的纯前端视频编辑 Demo，包含：上传、时间段裁剪、帧截图导出、双视频拼接与 MP4 导出，并通过 **Web Worker** 避免主线程阻塞。

## ✨ 功能
- 上传视频（支持第二段用于拼接）
- 时间范围裁剪（start/end）→ 导出 MP4
- 视频截图（Canvas currentFrame → 导出 PNG）
- 拼接两个视频（编码一致时无损拼接，编码不一致自动转码）

## 🧱 技术栈
- React 18 + Vite
- ffmpeg.wasm（@ffmpeg/ffmpeg）
- Web Worker（在 `src/workers/ffmpegWorker.js`）
- 简易时间轴组件 `components/Timeline.jsx`

## 🛠️ 本地开发
```bash
pnpm i   # 或 npm i / yarn
pnpm dev
```

## 📦 构建
```bash
pnpm build
pnpm preview
```

## ⚙️ 兼容性 & 说明
- 初次运行需加载 wasm 核心（~几 MB），请确保网络可访问 CDN（或自行托管 core 文件）。
- 裁剪优先使用 `-c copy`（快速），不支持时回退到 `libx264 + aac` 转码（较慢）。
- 拼接采用 concat demuxer：先尝试 `-c copy`，失败再转码。
- 若需内网部署，可手动托管 core：参考 @ffmpeg/ffmpeg 文档，设置 `createFFmpeg({ corePath: '/ffmpeg/ffmpeg-core.js' })`，并把对应 `.wasm/.worker.js` 放在 `public/ffmpeg/`。

## 🧪 可扩展
- WebCodecs 加速解码与逐帧处理（浏览器支持时）
- 关键帧对齐截取、封装格式选择（mp4/webm）
- 轨道时间线、波形/字幕轨、滤镜/水印等

## 📄 许可
MIT
