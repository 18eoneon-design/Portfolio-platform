'use client'

import { useRef, useState } from 'react'
import { createClient } from '@/lib/supabase/client'

interface MessageInputProps {
  channelId: string
  userId: string
  disabled?: boolean
  placeholder?: string
}

export function MessageInput({ channelId, userId, disabled, placeholder }: MessageInputProps) {
  const supabase = createClient()
  const [content, setContent] = useState('')
  const [sending, setSending] = useState(false)
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  async function send() {
    const text = content.trim()
    if (!text || sending || disabled) return

    setSending(true)
    setContent('')

    await supabase.from('messages').insert({
      channel_id: channelId,
      user_id: userId,
      content: text,
    })

    setSending(false)
    textareaRef.current?.focus()
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      send()
    }
  }

  return (
    <div className="shrink-0 px-4 py-3 border-t border-gray-200 bg-white">
      <div className="flex gap-2 items-end">
        <textarea
          ref={textareaRef}
          value={content}
          onChange={(e) => setContent(e.target.value)}
          onKeyDown={handleKeyDown}
          disabled={disabled || sending}
          placeholder={placeholder ?? '메시지 입력... (Enter: 전송, Shift+Enter: 줄바꿈)'}
          rows={1}
          className="flex-1 resize-none px-3 py-2 border border-gray-300 rounded-xl text-sm outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent disabled:bg-gray-50 disabled:text-gray-400 disabled:cursor-not-allowed"
          style={{ maxHeight: '120px', overflowY: 'auto' }}
        />
        {!disabled && (
          <button
            onClick={send}
            disabled={!content.trim() || sending}
            className="shrink-0 px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded-xl hover:bg-blue-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
          >
            전송
          </button>
        )}
      </div>
    </div>
  )
}
