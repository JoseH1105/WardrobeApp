import type { ReactNode } from 'react'
import { NavLink, useNavigate } from 'react-router-dom'

const P = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.5, strokeLinecap: 'round', strokeLinejoin: 'round' } as const

export const Icon = {
  hanger: (s = 22) => (
    <svg width={s} height={s} viewBox="0 0 24 24" {...P}>
      <path d="M12 7.5a2 2 0 1 1 2-2" />
      <path d="M12 7.5v1.2L3.2 15a1.2 1.2 0 0 0 .7 2.2h16.2a1.2 1.2 0 0 0 .7-2.2L12 8.7" />
    </svg>
  ),
  sparkle: (s = 22) => (
    <svg width={s} height={s} viewBox="0 0 24 24" {...P}>
      <path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z" />
      <path d="M19 16l.7 1.8 1.8.7-1.8.7L19 21l-.7-1.8-1.8-.7 1.8-.7z" />
    </svg>
  ),
  heart: (s = 22, filled = false) => (
    <svg width={s} height={s} viewBox="0 0 24 24" {...P} fill={filled ? 'currentColor' : 'none'}>
      <path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z" />
    </svg>
  ),
  user: (s = 22) => (
    <svg width={s} height={s} viewBox="0 0 24 24" {...P}>
      <circle cx="12" cy="8" r="3.6" />
      <path d="M4.5 20a7.5 7.5 0 0 1 15 0" />
    </svg>
  ),
  plus: (s = 24) => (
    <svg width={s} height={s} viewBox="0 0 24 24" {...P}>
      <path d="M12 5v14M5 12h14" />
    </svg>
  ),
  back: (s = 24) => (
    <svg width={s} height={s} viewBox="0 0 24 24" {...P}>
      <path d="M15 5l-7 7 7 7" />
    </svg>
  ),
  refresh: (s = 20) => (
    <svg width={s} height={s} viewBox="0 0 24 24" {...P}>
      <path d="M20 11a8 8 0 1 0-2.3 5.7M20 5v6h-6" />
    </svg>
  ),
  check: (s = 20) => (
    <svg width={s} height={s} viewBox="0 0 24 24" {...P}>
      <path d="M5 12.5l4.5 4.5L19 7.5" />
    </svg>
  ),
  camera: (s = 22) => (
    <svg width={s} height={s} viewBox="0 0 24 24" {...P}>
      <path d="M4 8h3l1.6-2.4h6.8L17 8h3v11H4z" />
      <circle cx="12" cy="13" r="3.6" />
    </svg>
  ),
}

export function TabBar() {
  const tabs = [
    { to: '/', label: 'Armario', icon: Icon.hanger() },
    { to: '/outfits', label: 'Outfits', icon: Icon.sparkle() },
    { to: '/guardados', label: 'Guardados', icon: Icon.heart() },
    { to: '/perfil', label: 'Perfil', icon: Icon.user() },
  ]
  return (
    <div className="tabbar">
      <nav>
        {tabs.map((t) => (
          <NavLink key={t.to} to={t.to} end className={({ isActive }) => (isActive ? 'active' : '')}>
            {t.icon}
            {t.label}
          </NavLink>
        ))}
      </nav>
    </div>
  )
}

export function Header({ title, sub, back, right }: { title: string; sub?: string; back?: boolean; right?: ReactNode }) {
  const nav = useNavigate()
  return (
    <div className="header">
      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
        {back && (
          <button className="back" onClick={() => nav(-1)} aria-label="Volver">
            {Icon.back()}
          </button>
        )}
        <div>
          <h1>{title}</h1>
          {sub && <div className="sub muted small">{sub}</div>}
        </div>
      </div>
      {right}
    </div>
  )
}

export function Chip({ on, onClick, children, sage }: { on?: boolean; onClick?: () => void; children: ReactNode; sage?: boolean }) {
  return (
    <button type="button" className={`chip ${on ? 'on' : ''} ${sage ? 'sage' : ''}`} onClick={onClick}>
      {children}
    </button>
  )
}

export function Dot({ hex }: { hex: string }) {
  return <span className="dot" style={{ background: hex }} />
}
