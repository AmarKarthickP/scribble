/// <reference types="vite/client" />

import type { Socket } from 'socket.io-client'
import type { BootTimezone } from './types'

declare global {
  interface Window {
    frappe_version?: string
    default_route?: string
    site_name?: string
    socketio_port?: number
    read_only_mode?: boolean
    csrf_token?: string
    setup_complete?: number
    sysdefaults?: Record<string, unknown>
    has_app_permission?: boolean
    translated_doctypes?: Record<string, string>
    translated_messages?: Record<string, string>
    timezone?: BootTimezone
    __?: (
      message: string,
      replace?: Array<string | number>,
      context?: string | null,
    ) => string
  }

  function __(
    message: string,
    replace?: Array<string | number>,
    context?: string | null,
  ): string
}

declare module 'vue' {
  interface ComponentCustomProperties {
    __: (
      message: string,
      replace?: Array<string | number>,
      context?: string | null,
    ) => string
    $socket: Socket
  }
}

declare module '~icons/*' {
  import type { DefineComponent } from 'vue'
  const component: DefineComponent<Record<string, unknown>, Record<string, unknown>, unknown>
  export default component
}

export {}
