import type { App } from 'vue'

function format(message: string, replace: Array<string | number> = []): string {
  return message.replace(/{(\d+)}/g, (match, number: string) => {
    const idx = Number(number)
    return typeof replace[idx] !== 'undefined' ? String(replace[idx]) : match
  })
}

export function translate(
  message: string,
  replace?: Array<string | number>,
  context: string | null = null,
): string {
  const translatedMessages = window.translated_messages || {}
  let translatedMessage = ''

  if (context) {
    const key = `${message}:${context}`
    if (translatedMessages[key]) {
      translatedMessage = translatedMessages[key]
    }
  }

  if (!translatedMessage) {
    translatedMessage = translatedMessages[message] || message
  }

  if (!/{\d+}/.test(message)) {
    return translatedMessage
  }

  return format(translatedMessage, replace)
}

export default {
  install(app: App) {
    app.config.globalProperties.__ = translate
    window.__ = translate
  },
}
