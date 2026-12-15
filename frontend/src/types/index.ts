export interface BootTimezone {
  system: string
  user: string
}

export interface BootContext {
  frappe_version: string
  default_route: string
  site_name: string
  socketio_port?: number
  read_only_mode?: boolean
  csrf_token: string
  setup_complete: number
  sysdefaults: Record<string, unknown>
  has_app_permission: boolean
  translated_doctypes: Record<string, string>
  translated_messages: Record<string, string>
  timezone: BootTimezone
}

export interface ScribbleUser {
  name: string
  email: string
  enabled: number
  user_image: string | null
  first_name: string | null
  last_name: string | null
  full_name: string
  user_type: string
  language: string | null
  session_user?: boolean
  roles: string[]
  role: string
}
