import React, { useState } from 'react'
import { ArrowRight, CaretLeft, FolderOpen, GameController, Plus, SlidersHorizontal, Play, UserPlus, Stack } from '@phosphor-icons/react'
import { useAccounts } from '../hooks/useAccounts.jsx'
import { getVersionImage } from './versionGroups.js'
import { formatRelative } from '../utils/format.js'
import { playSound } from '../utils/sound.js'
import HomeTools from './HomeTools.jsx'

export default function HomePage(props) {
  const { profiles = [], selectedProfileId, onNavigate, onPlay, soundEnabled } = props
  const { selectedAccount } = useAccounts()
  const [tools, showTools] = useState(false)
  const current = profiles.find(p => p.id === selectedProfileId) || profiles[0]
  const others = profiles.filter(p => p !== current)
    .sort((a,b) => (Date.parse(b.lastPlayed) || 0) - (Date.parse(a.lastPlayed) || 0)).slice(0,3)
  const go = id => React.startTransition(() => onNavigate(id))
  function start(profile) {
    playSound('click', soundEnabled)
    if (!profile) return React.startTransition(() => onNavigate('profiles', { createProfile: true }))
    if (!selectedAccount) return go('accounts')
    onPlay(profile.id)
  }
  if (tools) return <>
    <button className="back-home" onClick={() => showTools(false)}><CaretLeft/> Trang chủ</button>
    <HomeTools {...props}/>
  </>
  const Action = !current ? Plus : !selectedAccount ? UserPlus : Play
  return <div className="lobby overflow-y-auto flex-1">
    <div className="studio">
      <div className="lobby-row">
        <h1>{selectedAccount ? "Xin chào, " + selectedAccount.username : "AcousticForge"}</h1>
        <button onClick={() => showTools(true)}><SlidersHorizontal size={18}/> Công cụ</button>
      </div>
      <section className="world">
        <div className="horizon" aria-hidden="true" />
        <div className="world-copy">
          <div className="world-kicker"><GameController weight="fill" size={20}/> Minecraft Java Edition</div>
          <h2 title={current?.name}>{current?.name || 'Thế giới đầu tiên'}</h2>
          {current ? <div className="world-meta">
            <span>{current.loader || 'Vanilla'} {current.gameVersion}</span>
            {current.ramGb && <span>{current.ramGb} GB RAM</span>}
            {current.lastPlayed && <span>Đã chơi {formatRelative(current.lastPlayed)}</span>}
          </div> : <p>Tạo hồ sơ để chọn phiên bản Minecraft và cài mod.</p>}
          <div className="world-actions">
            <button className="launch" onClick={() => start(current)}><Action weight={current ? "fill" : "bold"} size={20}/>
              {!current ? 'Tạo hồ sơ' : !selectedAccount ? 'Thêm tài khoản' : 'Chơi ngay'}
            </button>
            {current && <button title="Mở thư mục game" aria-label="Mở thư mục game" onClick={() => window.electronAPI.openProfileFolder(current.id)}><FolderOpen size={21}/></button>}
          </div>
        </div>
      </section><div className="shelf">
      <div className="lobby-row">
        <h2>{others.length ? 'Hồ sơ khác' : 'Truy cập nhanh'}</h2>
        <button onClick={() => go('profiles')}>Quản lý hồ sơ <ArrowRight/></button>
      </div>
      <div className="library">
        {others.map(p => <button key={p.id} onClick={() => start(p)} title={p.name}>
          <img alt="" src={p.importIconUrl || getVersionImage(p.gameVersion)}/>
          <div><strong>{p.name}</strong><small>{p.loader} · {p.gameVersion}</small></div>
          <Play weight="fill" size={17}/>
        </button>)}
        {!others.length && [['profiles', 'Hồ sơ game', Stack], ['mods', 'Khám phá mod', Plus], ['servers', 'Chơi cùng bạn bè', GameController]].map(([id,label,Icon]) =>
          <button key={id} onClick={() => go(id)}><Icon size={26} weight="duotone"/><strong>{label}</strong><ArrowRight/></button>)}
      </div>
    </div>
    </div>
  </div>
}
