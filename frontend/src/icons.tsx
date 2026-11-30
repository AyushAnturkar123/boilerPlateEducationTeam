// Small outline icons drawn as inline SVG. They all share one stroke style
// (2px, round caps) so the app looks consistent. aria-hidden hides them from
// screen readers because every icon sits next to text or an aria-label.
import type { ReactNode } from 'react'

function Icon({ children, size = 20 }: { children: ReactNode; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {children}
    </svg>
  )
}

// App mark: a pulse line.
export const IconPulse = ({ size }: { size?: number }) =>
  <Icon size={size}><path d="M3 12h4l2-5 4 10 2-5h6" /></Icon>

export const IconDumbbell = () =>
  <Icon><path d="M6 7v10M18 7v10M3 9v6M21 9v6M6 12h12" /></Icon>

export const IconFlame = () =>
  <Icon><path d="M12 3c1 3 5 5 5 10a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 3 2 3 0-3-1-6 1-9z" /></Icon>

export const IconLayers = () =>
  <Icon><path d="M12 4l8 4-8 4-8-4 8-4z" /><path d="M4 12l8 4 8-4" /><path d="M4 16l8 4 8-4" /></Icon>

export const IconClock = () =>
  <Icon><circle cx="12" cy="12" r="8" /><path d="M12 8v4l3 2" /></Icon>

export const IconCalendar = () =>
  <Icon><rect x="4" y="5" width="16" height="15" rx="2" /><path d="M4 10h16M9 3v4M15 3v4" /></Icon>

export const IconTrophy = () =>
  <Icon><path d="M8 4h8v5a4 4 0 0 1-8 0V4z" /><path d="M8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M8 20h8" /></Icon>

export const IconChevronRight = () =>
  <Icon size={18}><path d="M9 6l6 6-6 6" /></Icon>

export const IconLogout = () =>
  <Icon><path d="M14 4h4a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-4" /><path d="M10 16l-4-4 4-4M6 12h10" /></Icon>

export const IconClose = () =>
  <Icon size={18}><path d="M6 6l12 12M18 6L6 18" /></Icon>
