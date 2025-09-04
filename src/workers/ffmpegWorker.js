import { createFFmpeg, fetchFile } from '@ffmpeg/ffmpeg'
let ffmpeg = null
let ready = false

const init = async () => {
  if (ready) return
  ffmpeg = createFFmpeg({ log: true })
  await ffmpeg.load()
  ready = true
  postMessage({ type: 'ready' })
}
const uint8 = (buf) => (buf instanceof Uint8Array ? buf : new Uint8Array(buf))
const runTrim = async ({ file, start, end }) => {
  if (!ready) await init()
  const data = uint8(file)
  const inName = 'input.mp4'
  const outName = 'out.mp4'
  const duration = Math.max(0, end - start)
  ffmpeg.FS('writeFile', inName, data)
  try {
    await ffmpeg.run('-ss', String(start), '-i', inName, '-t', String(duration), '-c', 'copy', outName)
  } catch (e) {
    await ffmpeg.run('-ss', String(start), '-i', inName, '-t', String(duration),
      '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '23',
      '-c:a', 'aac', '-b:a', '128k', '-movflags', 'faststart', outName)
  }
  const out = ffmpeg.FS('readFile', outName)
  ffmpeg.FS('unlink', inName); ffmpeg.FS('unlink', outName)
  postMessage({ type:'trim-done', file: out.buffer }, [out.buffer])
}
const runConcat = async ({ files }) => {
  if (!ready) await init()
  const names = []
  for (let i=0;i<files.length;i++){
    const nm = `in${i}.mp4`
    ffmpeg.FS('writeFile', nm, uint8(files[i]))
    names.push(nm)
  }
  const list = names.map(n => `file '${n}'`).join('\n')
  ffmpeg.FS('writeFile', 'list.txt', new TextEncoder().encode(list))
  const outName = 'concat.mp4'
  try {
    await ffmpeg.run('-f','concat','-safe','0','-i','list.txt','-c','copy', outName)
  } catch (e) {
    await ffmpeg.run('-f','concat','-safe','0','-i','list.txt',
      '-c:v','libx264','-preset','veryfast','-crf','23','-c:a','aac','-b:a','128k','-movflags','faststart', outName)
  }
  const out = ffmpeg.FS('readFile', outName)
  for (const n of names) ffmpeg.FS('unlink', n)
  ffmpeg.FS('unlink','list.txt'); ffmpeg.FS('unlink', outName)
  postMessage({ type:'concat-done', file: out.buffer }, [out.buffer])
}
onmessage = async (e) => {
  const { type, payload } = e.data
  try{
    if (type === 'init') await init()
    else if (type === 'trim') await runTrim(payload)
    else if (type === 'concat') await runConcat(payload)
  }catch(err){
    postMessage({ type:'error', message: String(err) })
  }
}
