import { useEffect, useRef } from 'react'
import { EmergencyPoultryIncident } from './index'

/** Optional bonus: the Emergency Poultry Incident, in a dismissible dialog. Never on the core path. */
export default function PoultryModal({ onClose }: { onClose: () => void }) {
  const box = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null
    box.current?.focus()
    const key = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', key)
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', key)
      document.body.style.overflow = ''
      prev?.focus?.()
    }
  }, [onClose])
  return (
    <div className="pm-back" role="dialog" aria-modal="true" aria-label="Emergency Poultry Incident (optional bonus)">
      <div className="pm-box" ref={box} tabIndex={-1}>
        <button className="btn ghost pm-close" onClick={onClose}>
          Close ✕
        </button>
        <EmergencyPoultryIncident onComplete={onClose} />
      </div>
    </div>
  )
}
