import React, { useEffect, useRef, useState } from 'react'
import Timeline from './components/Timeline.jsx'
export default function App(){
  const videoRef = useRef(null)
  const [file, setFile] = useState(null)
  const [file2, setFile2] = useState(null)
  const [url, setUrl] = useState('')
  const [duration, setDuration] = useState(0)
  const [range, setRange] = useState({ start: 0, end: 0 })
  const [worker, setWorker] = useState(null)
  const [busy, setBusy] = useState(false)
  const [log, setLog] = useState([])
  useEffect(() => {
    const w = new Worker(new URL('./workers/ffmpegWorker.js', import.meta.url), { type:'module' })
    w.onmessage = (e) => {
      const { type, file, message } = e.data
      if (type === 'ready') pushLog('FFmpeg 已就绪')
      if (type === 'error') pushLog('FFmpeg 错误：' + message)
      if (type === 'trim-done' || type === 'concat-done') {
        const blob = new Blob([file], { type: 'video/mp4' })
        const a = document.createElement('a')
        a.href = URL.createObjectURL(blob)
        a.download = (type === 'trim-done' ? 'trim.mp4' : 'concat.mp4')
        a.click()
        setBusy(false)
      }
    }
    setWorker(w)
    return () => w.terminate()
  }, [])
  const pushLog = (m) => setLog(prev => [...prev.slice(-15), `[${new Date().toLocaleTimeString()}] ${m}`])
  const onUpload = (e) => {
    const f = e.target.files?.[0]
    if (!f) return
    setFile(f)
    const u = URL.createObjectURL(f)
    setUrl(u)
    setTimeout(() => {
      const v = videoRef.current
      if (v) {
        v.onloadedmetadata = () => {
          setDuration(v.duration || 0)
          setRange({ start: 0, end: v.duration || 0 })
        }
      }
    }, 0)
  }
  const onUpload2 = (e) => {
    const f = e.target.files?.[0]
    if (!f) return
    setFile2(f)
  }
  const screenshot = () => {
    const v = videoRef.current
    if (!v) return
    const c = document.createElement('canvas')
    c.width = v.videoWidth; c.height = v.videoHeight
    const ctx = c.getContext('2d')
    ctx.drawImage(v, 0, 0, c.width, c.height)
    const a = document.createElement('a')
    a.href = c.toDataURL('image/png')
    a.download = 'frame.png'
    a.click()
  }
  const doTrim = async () => {
    if (!file || !worker) return
    setBusy(true); pushLog('开始裁剪…')
    const buf = await file.arrayBuffer()
    worker.postMessage({ type: 'trim', payload: { file: buf, start: range.start, end: range.end } }, [buf])
  }
  const doConcat = async () => {
    if (!file || !file2 || !worker) return
    setBusy(true); pushLog('开始拼接…（若编码不一致将自动转码）')
    const buf1 = await file.arrayBuffer()
    const buf2 = await file2.arrayBuffer()
    worker.postMessage({ type: 'concat', payload: { files: [buf1, buf2] } }, [buf1, buf2])
  }
  return (
    <div>
      <header>
        <h1>Quark Video Editor <span className="badge">MVP</span></h1>
        <div className="toolbar">
          <input type="file" accept="video/*" onChange={onUpload} />
          <input type="file" accept="video/*" onChange={onUpload2} title="用于拼接的第二段视频（可选）" />
          <button onClick={screenshot} disabled={!url}>截图导出 PNG</button>
          <button onClick={doTrim} disabled={!url || busy}>裁剪并导出 MP4</button>
          <button onClick={doConcat} disabled={!url || !file2 || busy}>拼接两个视频并导出 MP4</button>
        </div>
      </header>
      <div className="container">
        <div className="panel">
          <p className="section-title">范围选择</p>
          <Timeline duration={duration} start={range.start} end={range.end} onChange={({start, end}) => setRange({ start, end })} />
          <div className="row">
            <label>起始(s)</label>
            <input type="number" min="0" step="0.01" value={range.start} onChange={e=>setRange(r=>({...r, start:+e.target.value}))} />
            <label>结束(s)</label>
            <input type="number" min="0" step="0.01" value={range.end} onChange={e=>setRange(r=>({...r, end:+e.target.value}))} />
          </div>
          <div className="row"><span className="kbd">{busy ? '处理中…' : '就绪'}</span></div>
          <p className="section-title">日志</p>
          <div style={{maxHeight:200, overflow:'auto', fontSize:12, background:'#0b1220', border:'1px solid #1b2433', borderRadius:8, padding:8}}>
            {log.map((l,i)=>(<div key={i}>{l}</div>))}
          </div>
        </div>
        <div className="panel player">
          {url ? <video ref={videoRef} src={url} controls style={{width:'100%', height:'100%'}}/> : <div>请先上传视频</div>}
        </div>
        <div className="panel">
          <p className="section-title">说明</p>
          <ul>
            <li>裁剪：优先使用流拷贝（快），失败时回退到 H.264/AAC 转码。</li>
            <li>拼接：若两段编码格式一致将直接拷贝，否则自动转码。</li>
            <li>截图：使用 Canvas 抓取当前帧导出 PNG。</li>
            <li>为避免主线程阻塞，所有转码在 Web Worker 中执行。</li>
          </ul>
          <div className="footer">
            <span>建议使用现代浏览器（Chrome 109+ / Edge 109+）</span>
            <a className="link" href="https://github.com/huanhunmao" target="_blank">GitHub</a>
          </div>
        </div>
      </div>
    </div>
  )
}
