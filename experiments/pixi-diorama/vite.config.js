
import {defineConfig,searchForWorkspaceRoot} from 'vite'
import {fileURLToPath} from 'node:url'
const root=fileURLToPath(new URL('../..',import.meta.url))
export default defineConfig({
  base:'./',
  publicDir:fileURLToPath(new URL('./generated',import.meta.url)),
  server:{fs:{allow:[searchForWorkspaceRoot(root),root]}},
  optimizeDeps:{include:['pixi.js'],entries:['index.html','blade-bake.html']},
  build:{target:'es2022',rollupOptions:{input:{
    pixi:fileURLToPath(new URL('./index.html',import.meta.url)),
    compare:fileURLToPath(new URL('./compare.html',import.meta.url)),
  }}},
})
