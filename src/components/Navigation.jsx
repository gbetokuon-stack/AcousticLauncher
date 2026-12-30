import React, { useState } from 'react'
import { House, Play, Stack, PuzzlePiece, Globe, Images, UserCircle, GearSix, SidebarSimple } from '@phosphor-icons/react'
import { playSound } from '../utils/sound.js'

const pages = [
  ['home', 'Trang chủ', House], ['play', 'Chơi game', Play],
  ['profiles', 'Hồ sơ', Stack], ['mods', 'Mod & Modpack', PuzzlePiece],
  ['servers', 'Máy chủ', Globe], ['screenshots', 'Ảnh chụp', Images],
  ['accounts', 'Tài khoản', UserCircle], ['settings', 'Cài đặt', GearSix],
]

export default function Navigation({ active, go, sound }) {
  const [compact, setCompact] = useState(() => localStorage.getItem('af_compact') === '1')
  return (
    <aside className="rail" data-compact={compact}>
      <button className="rail-toggle" aria-label="Thu gọn thanh bên" aria-pressed={compact}
        title={compact ? 'Mở rộng' : 'Thu gọn'} onClick={() => {
          localStorage.setItem('af_compact', compact ? '0' : '1')
          setCompact(!compact)
        }}>
        <SidebarSimple size={21}/><span>Điều hướng</span>
      </button>
      <nav aria-label="Điều hướng chính">
        <div className="rail-marker" style={{ transform: 'translateY(' + Math.max(0, pages.findIndex(([id]) => id === active)) * 50 + 'px)' }}/>
        {pages.map(([id, label, Icon]) => (
          <button key={id} title={label} aria-label={label} aria-current={active === id ? 'page' : undefined}
            onClick={() => {
              if (id === active) return
              playSound('tab', sound)
              React.startTransition(() => go(id))
            }}>
            <Icon size={21} weight={active === id ? 'fill' : 'regular'}/><span>{label}</span>
          </button>
        ))}
      </nav>
    </aside>
  )
}
