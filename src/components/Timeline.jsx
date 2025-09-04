import React from 'react'
export default function Timeline({ duration=0, start=0, end=0, onChange }){
  const safe = (v) => Math.max(0, Math.min(duration, v))
  const handleStart = (e) => onChange({ start: safe(+e.target.value), end })
  const handleEnd = (e) => onChange({ start, end: safe(+e.target.value) })
  return (
    <div className="timeline">
      <div style={{display:'flex', justifyContent:'space-between'}}>
        <span className="section-title">时间轴</span>
        <span className="kbd">{start.toFixed(2)}s ~ {end.toFixed(2)}s / {duration.toFixed(2)}s</span>
      </div>
      <input type="range" min="0" max={duration} step="0.01" value={start} onChange={handleStart} />
      <input type="range" min="0" max={duration} step="0.01" value={end} onChange={handleEnd} />
    </div>
  )
}
