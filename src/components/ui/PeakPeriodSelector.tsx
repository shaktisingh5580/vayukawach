import * as React from "react"
import { usePeriodMenu, handlePeriodKey } from "./peak-chart-period"

interface Props {
  periods: readonly string[]
  period?: string
  defaultPeriod: string
  onPeriodChange?: (period: string) => void
  px: (n: number) => string
  font: string
  textBase: React.CSSProperties
}

export function PeakPeriodSelector({ periods, period, defaultPeriod, onPeriodChange, px, font, textBase }: Props) {
  const [innerPeriod, setInnerPeriod] = React.useState(defaultPeriod)
  const current = period ?? innerPeriod
  const [open, setOpen] = React.useState(false)
  const pillRef = React.useRef<HTMLButtonElement>(null)
  const menuRef = React.useRef<HTMLDivElement>(null)
  const choose = (p: string) => {
    setOpen(false)
    pillRef.current?.focus()
    if (p === current) return
    if (period === undefined) setInnerPeriod(p)
    onPeriodChange?.(p)
  }
  usePeriodMenu(open, setOpen, menuRef, pillRef, current)
  return (
    <>
      <button ref={pillRef} type="button" aria-haspopup="listbox" aria-expanded={open} onClick={() => setOpen(o => !o)} style={{ position: "absolute", right: px(46), top: px(35), height: px(37), borderRadius: px(18.5), border: 0, padding: `0 ${px(19.8)} 0 ${px(19.4)}`, display: "flex", alignItems: "flex-start", gap: px(6.72), background: "rgba(255,255,255,0.13)", cursor: "pointer", color: "#b9cdf2", fontFamily: font, outlineOffset: 2 }}>
        <span data-part="period" style={{ ...textBase, position: "relative", display: "block", marginTop: px(10.6), fontSize: px(17.2), fontStretch: "115%", fontWeight: 200, color: "#acc1e7" }}>{current}</span>
        <svg viewBox="0 0 12 7" aria-hidden style={{ flex: "none", marginTop: px(15.9), width: px(12), height: px(7), overflow: "visible", transition: "transform .2s ease", transform: open ? "rotate(180deg)" : "none" }}><path d="M0.8 0.8 L6 6 L11.2 0.8" fill="none" stroke="#9fb7e0" strokeWidth={1.25} strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" /></svg>
      </button>
      <div ref={menuRef} role="listbox" tabIndex={-1} aria-label="Period" onKeyDown={e => handlePeriodKey(e, menuRef.current)} style={{ position: "absolute", right: px(46), top: px(80), minWidth: px(150), padding: px(6), borderRadius: px(16), zIndex: 3, background: "rgba(20,34,64,0.55)", border: "1px solid rgba(255,255,255,0.12)", boxShadow: "0 18px 40px -12px rgba(0,0,0,0.6), inset 0 1px 0 rgba(255,255,255,0.08)", backdropFilter: "blur(18px) saturate(150%)", WebkitBackdropFilter: "blur(18px) saturate(150%)", transformOrigin: "top right", transition: "opacity .18s ease, transform .22s cubic-bezier(.2,.9,.3,1.2)", opacity: open ? 1 : 0, transform: open ? "none" : `translateY(${px(-6)}) scale(0.96)`, visibility: open ? "visible" : "hidden" }}>
        {periods.map(p => (
          <button key={p} type="button" role="option" tabIndex={-1} aria-selected={p === current} onClick={() => choose(p)} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", width: "100%", height: px(36), padding: `0 ${px(12)}`, border: 0, borderRadius: px(10), background: p === current ? "rgba(255,255,255,0.09)" : "transparent", cursor: "pointer", color: p === current ? "#e6eeff" : "#aebcd6", fontFamily: font, fontStretch: "116%", fontSize: px(15.5), textAlign: "left" }}>
            {p}
            {p === current && <svg viewBox="0 0 12 9" aria-hidden style={{ width: px(12), height: px(9) }}><path d="M1 4.6 L4.4 8 L11 1" fill="none" stroke="#9fc0ff" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" /></svg>}
          </button>
        ))}
      </div>
    </>
  )
}
