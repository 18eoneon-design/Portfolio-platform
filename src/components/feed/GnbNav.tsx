'use client'

import { useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { signOut } from '@/actions/auth'

interface GnbNavProps {
  isVc: boolean
}

export function GnbNav({ isVc }: GnbNavProps) {
  const [menuOpen, setMenuOpen] = useState(false)
  const pathname = usePathname()

  const navLinks = [
    { href: '/feed', label: '피드' },
    { href: '/chat', label: '채팅' },
    { href: '/profile', label: '프로필' },
    ...(isVc ? [{ href: '/manage', label: '기업 관리' }] : []),
  ]

  const linkClass = (href: string) =>
    `text-sm font-medium transition-colors ${
      pathname === href || (href !== '/feed' && pathname.startsWith(href))
        ? 'text-blue-600'
        : 'text-gray-600 hover:text-gray-900'
    }`

  return (
    <>
      {/* 데스크탑 네비게이션 */}
      <nav className="hidden md:flex items-center gap-6">
        {navLinks.map((link) => (
          <Link key={link.href} href={link.href} className={linkClass(link.href)}>
            {link.label}
          </Link>
        ))}
      </nav>

      {/* 모바일 햄버거 버튼 */}
      <button
        className="md:hidden p-2 rounded-lg text-gray-600 hover:bg-gray-100"
        onClick={() => setMenuOpen(!menuOpen)}
        aria-label="메뉴 열기"
      >
        <svg width="20" height="20" viewBox="0 0 20 20" fill="currentColor">
          {menuOpen ? (
            <path
              fillRule="evenodd"
              d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z"
              clipRule="evenodd"
            />
          ) : (
            <path
              fillRule="evenodd"
              d="M3 5a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm0 5a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm0 5a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1z"
              clipRule="evenodd"
            />
          )}
        </svg>
      </button>

      {/* 모바일 드롭다운 메뉴 */}
      {menuOpen && (
        <div className="absolute top-full left-0 right-0 bg-white border-b border-gray-200 md:hidden z-50 shadow-sm">
          <nav className="flex flex-col px-4 py-2">
            {navLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="py-3 text-sm font-medium text-gray-700 border-b border-gray-100 last:border-0 hover:text-blue-600 transition-colors"
                onClick={() => setMenuOpen(false)}
              >
                {link.label}
              </Link>
            ))}
            <form action={signOut} className="py-3">
              <button type="submit" className="text-sm font-medium text-gray-500 hover:text-red-500 transition-colors">
                로그아웃
              </button>
            </form>
          </nav>
        </div>
      )}
    </>
  )
}
