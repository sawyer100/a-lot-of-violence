export interface ChatMessage {
  isBot: boolean
  text: string
}

const LABEL = /^\s*(me|you|user|\{\{user\}\}|bot|char|ai|\{\{char\}\})\s*:\s*/i
const BOT = /^(bot|char|ai|\{\{char\}\})$/i

/**
 * Reads a pasted chat. Lines starting with "me:" or "bot:" open a new message.
 * With no labels at all, blank lines split messages and the bot goes first.
 */
export function parseChat(input: string): ChatMessage[] {
  const lines = input.replace(/\r\n?/g, '\n').split('\n')

  if (!lines.some((line) => LABEL.test(line))) {
    return input
      .replace(/\r\n?/g, '\n')
      .split(/\n\s*\n/)
      .map((text) => text.trim())
      .filter(Boolean)
      .map((text, index) => ({ isBot: index % 2 === 0, text }))
  }

  const messages: ChatMessage[] = []
  for (const line of lines) {
    const label = LABEL.exec(line)
    if (label) messages.push({ isBot: BOT.test(label[1]), text: line.slice(label[0].length) })
    else if (messages.length) messages[messages.length - 1].text += '\n' + line
    else if (line.trim()) messages.push({ isBot: true, text: line })
  }
  return messages.map((message) => ({ ...message, text: message.text.trim() })).filter((message) => message.text)
}
