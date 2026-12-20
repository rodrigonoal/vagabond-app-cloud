import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { existsSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { homedir } from 'node:os'

const cache = process.env.PLAYWRIGHT_BROWSERS_PATH || (process.platform==='win32'
  ? join(process.env.LOCALAPPDATA,'ms-playwright')
  : join(homedir(),process.platform==='darwin'?'Library/Caches/ms-playwright':'.cache/ms-playwright'))
const folder = existsSync(cache) && readdirSync(cache).filter(id=>id.startsWith('ffmpeg-')).sort().at(-1)
const ffmpeg = process.env.FFMPEG || (folder && join(cache,folder,process.platform==='win32'?'ffmpeg-win64.exe':process.platform==='darwin'?'ffmpeg-mac':'ffmpeg-linux')) || 'ffmpeg'

export function encoder(dest,fps) {
  const proc=spawn(ffmpeg,['-hide_banner','-loglevel','error','-y','-f','image2pipe','-c:v','mjpeg','-r',String(fps),
    '-i','pipe:0','-an','-c:v','libvpx-vp9','-pix_fmt','yuv420p','-deadline','realtime','-cpu-used','6','-b:v','1900k',dest],
    {windowsHide:true,stdio:['pipe','ignore','inherit']})
  const done=once(proc,'exit')
  return {
    async frame(bytes){
      if(!proc.stdin.write(Buffer.from(bytes,'base64'))) await once(proc.stdin,'drain')
    },
    async finish(){
      proc.stdin.end()
      const [code]=await done
      if(code)throw Error('Encoder exited '+code)
    }
  }
}
