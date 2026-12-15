import { io, type Socket } from 'socket.io-client'
import { getCachedListResource, getCachedResource } from 'frappe-ui'

interface RefetchResourcePayload {
  cache_key?: string
}

export function initSocket(): Socket {
  const socketioPort = window.socketio_port || 9000
  const host = window.location.hostname
  const siteName = window.site_name || ''
  const port = window.location.port ? `:${socketioPort}` : ''
  const protocol = port ? 'http' : 'https'
  const url = `${protocol}://${host}${port}/${siteName}`

  const socket = io(url, {
    withCredentials: true,
    reconnectionDelay: 2000,
    reconnectionDelayMax: 30000,
    randomizationFactor: 0.5,
  })

  socket.on('refetch_resource', (data: RefetchResourcePayload) => {
    if (data?.cache_key) {
      const resource =
        getCachedResource(data.cache_key) ||
        getCachedListResource(data.cache_key)
      if (resource) {
        resource.reload()
      }
    }
  })

  return socket
}
