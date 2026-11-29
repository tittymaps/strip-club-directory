'use client'
import { useEffect, useState } from 'react'

export default function ScrollToTop() {
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    function onScroll() {
      setVisible(window.scrollY > 600)
    }
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  return (
    <button
      onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
      aria-label="Back to top"
      style={{
        position: 'fixed',
        right: 16,
        bottom: 'calc(104px + env(safe-area-inset-bottom))',
        width: 48,
        height: 48,
        borderRadius: '50%',
        background: '#FF2D78',
        border: '2px solid rgba(255,255,255,0.15)',
        color: 'white',
        fontSize: 22,
        fontWeight: 700,
        cursor: 'pointer',
        zIndex: 900,
        boxShadow: '0 4px 14px rgba(255,45,120,0.45)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        opacity: visible ? 1 : 0,
        transform: visible ? 'translateY(0)' : 'translateY(12px)',
        pointerEvents: visible ? 'auto' : 'none',
        transition: 'opacity 0.25s, transform 0.25s',
      }}
    >
      ↑
    </button>
  )
}
