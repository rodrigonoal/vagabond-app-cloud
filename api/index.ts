import { handleRequest } from '../packages/server/runtime.mjs'

export default {
  fetch(request: Request) {
    return handleRequest(request)
  },
}
