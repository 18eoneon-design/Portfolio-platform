import React from 'react'

function stripOuterParens(s: string): string {
  let out = '', i = 0
  while (i < s.length) {
    if (s[i] === '(' && s[i + 1] === '[') {
      const bOpen = i + 1
      const bClose = s.indexOf(']', bOpen + 1)
      if (bClose !== -1 && s[bClose + 1] === '(') {
        let depth = 1, j = bClose + 2
        while (j < s.length && depth > 0) {
          if (s[j] === '(') depth++
          else if (s[j] === ')') depth--
          if (depth > 0) j++
        }
        if (depth === 0 && s[j + 1] === ')') {
          out += s.slice(bOpen, j + 1)
          i = j + 2
          continue
        }
      }
    }
    out += s[i++]
  }
  return out
}

function parseInline(text: string): React.ReactNode[] {
  const nodes: React.ReactNode[] = []
  let remaining = text
  let key = 0
  const LINK_MARKER = '[링크]('

  while (remaining.length > 0) {
    // [링크](url) 패턴 직접 탐색 — [기업명] 등 다른 [ 에 의한 오인식 방지
    const markerIdx = remaining.indexOf(LINK_MARKER)
    if (markerIdx !== -1) {
      let depth = 1
      let i = markerIdx + LINK_MARKER.length
      while (i < remaining.length && depth > 0) {
        if (remaining[i] === '(') depth++
        else if (remaining[i] === ')') depth--
        if (depth > 0) i++
      }
      const urlEnd = depth === 0 ? i : remaining.length
      const url = remaining.slice(markerIdx + LINK_MARKER.length, urlEnd)

      // prefix 끝의 ( 제거 — ([링크](url)) 형식에서 바깥 ( 가 텍스트로 남지 않게
      let prefix = remaining.slice(0, markerIdx)
      if (prefix.endsWith('(')) prefix = prefix.slice(0, -1)
      if (prefix) nodes.push(prefix)

      nodes.push(
        <a key={key++} href={url} target="_blank" rel="noopener noreferrer"
          className="text-blue-600 hover:underline shrink-0">
          <strong>링크</strong>
        </a>
      )

      // URL 닫는 ) 이후로 이동, ([링크](url)) 형식의 바깥 ) 도 건너뜀
      remaining = depth === 0 ? remaining.slice(i + 1) : ''
      if (remaining.startsWith(')')) remaining = remaining.slice(1)
      continue
    }

    // **굵게** → 볼드 제거, 평문 출력
    const boldMatch = remaining.match(/^(.*?)\*\*([^*]+)\*\*/)
    if (boldMatch) {
      if (boldMatch[1]) nodes.push(boldMatch[1])
      nodes.push(boldMatch[2])
      remaining = remaining.slice(boldMatch[0].length)
      continue
    }

    // fallback: 1글자씩 출력 (전체 평문 덤프 방지)
    nodes.push(remaining[0])
    remaining = remaining.slice(1)
  }

  return nodes
}

export function renderMarkdown(content: string): React.ReactNode {
  const processed = stripOuterParens(content)
  const lines = processed.split('\n')
  const elements: React.ReactNode[] = []
  let listItems: React.ReactNode[] = []
  let key = 0

  function flushList() {
    if (listItems.length > 0) {
      elements.push(
        <ul key={key++} className="my-2 space-y-1 pl-4">
          {listItems}
        </ul>
      )
      listItems = []
    }
  }

  for (const line of lines) {
    if (line.startsWith('# ') || line.trim() === '---' || line.trim() === '***') {
      flushList()
      continue
    }
    if (line.startsWith('## ')) {
      flushList()
      elements.push(
        <h2 key={key++} className="text-xl font-bold text-gray-900 mt-8 mb-3 pb-2 border-b border-gray-200 first:mt-0">
          {line.slice(3)}
        </h2>
      )
    } else if (line.startsWith('### ')) {
      flushList()
      elements.push(
        <h3 key={key++} className="text-base font-semibold text-gray-700 mt-5 mb-2">
          {line.slice(4)}
        </h3>
      )
    } else if (line.startsWith('- ') || line.startsWith('* ')) {
      const text = line.slice(2)
      listItems.push(
        <li key={key++} className="text-sm text-gray-700 leading-relaxed list-disc ml-2">
          {parseInline(text)}
        </li>
      )
    } else if (line.trim() === '') {
      flushList()
      elements.push(<div key={key++} className="h-3" />)
    } else {
      flushList()
      elements.push(
        <p key={key++} className="text-sm text-gray-700 leading-relaxed my-1">
          {parseInline(line)}
        </p>
      )
    }
  }

  flushList()
  return <>{elements}</>
}
