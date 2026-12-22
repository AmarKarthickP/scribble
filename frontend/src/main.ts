import './index.css'
import 'katex/dist/katex.min.css'

import { createApp } from 'vue'
import { createPinia } from 'pinia'
import {
  Alert,
  Badge,
  Button,
  Dialog,
  ErrorMessage,
  FormControl,
  FrappeUI,
  TextInput,
  frappeRequest,
  setConfig,
} from 'frappe-ui'
import { spritePlugin } from 'frappe-ui/experimental'

import App from './App.vue'
import router from './router'
import { initSocket } from './socket'
import translationPlugin from './translation'
import type { BootContext } from './types'

const globalComponents = {
  Button,
  TextInput,
  FormControl,
  ErrorMessage,
  Dialog,
  Alert,
  Badge,
}

const pinia = createPinia()
const app = createApp(App)

setConfig('resourceFetcher', frappeRequest)
app.use(FrappeUI)
app.use(spritePlugin)
app.use(pinia)
app.use(translationPlugin)

for (const [key, component] of Object.entries(globalComponents)) {
  app.component(key, component)
}

function mountApp() {
  const socket = initSocket()
  app.config.globalProperties.$socket = socket
  app.use(router)
  app.mount('#app')
}

if (import.meta.env.DEV) {
  frappeRequest<BootContext>({
    url: '/api/method/scribble.www.scribble.get_context_for_dev',
  }).then((values) => {
    Object.assign(window, values)
    mountApp()
  })
} else {
  mountApp()
}
