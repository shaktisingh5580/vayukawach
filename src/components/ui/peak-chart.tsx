"use client"

/**
 * Interactive Canvas 2D PeakChart card for 24-hour AQI and PM2.5 forecast trends.
 * Replaces heavy charting dependencies with a custom, responsive spatial visualization.
 */
import * as React from "react"
import { usePeakAnimation } from "./peak-chart-animation"
import { PeakPeriodSelector } from "./PeakPeriodSelector"
import { grainTile } from "./peak-chart-layers"
import {
  BASE_ACCENT, CR, CW, HN, hslOf,
} from "./peak-chart-math"

const DEFAULT_PERIODS: readonly string[] = ["Next 12h", "Next 24h"]

export interface PeakChartProps {
  data: number[]; labels?: string[]; value: number; valueSuffix?: string; decimals?: number
  title?: string; caption?: string; updatedText?: string; trend?: "up" | "down" | "none"
  periods?: readonly string[]; period?: string; defaultPeriod?: string; onPeriodChange?: (period: string) => void
  accent?: string; width?: number; loop?: number; backdrop?: boolean
  formatValue?: (value: number) => string; font?: string; className?: string; style?: React.CSSProperties
}

export function PeakChart({
  data, labels, value, valueSuffix = "", decimals = 0,
  title = "Forecast trend", caption = "", updatedText = "",
  trend = "none", periods = DEFAULT_PERIODS, period, defaultPeriod = "Next 24h",
  onPeriodChange, accent = BASE_ACCENT, width = 420, loop = 0, backdrop = false, formatValue,
  font = 'Manrope, Inter, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
  className, style,
}: PeakChartProps) {
  const grain = React.useMemo(() => backdrop ? grainTile() : null, [backdrop])
  const u = width / CW
  const { cardRef, canvasRef, digitsRef, numRef, arrowRef, readRef, readValRef, readLabRef, onMove, clearHover } =
    usePeakAnimation({ width, u, data, labels, value, formatValue, valueSuffix, decimals, loop })

  const tint = (() => {
    const a = hslOf(accent), b = hslOf(BASE_ACCENT)
    if (!a || !b) return undefined
    let d = a[0] - b[0]; if (d > 180) d -= 360; if (d < -180) d += 360
    const k = b[1] > 0 ? a[1] / b[1] : 1
    return Math.abs(d) < 0.5 && Math.abs(k - 1) < 0.02 ? undefined : `hue-rotate(${d.toFixed(1)}deg) saturate(${k.toFixed(3)})`
  })()
  const px = (n: number) => `${(n * u).toFixed(3)}px`
  const textBase: React.CSSProperties = { position: "absolute", whiteSpace: "nowrap", fontFamily: font, fontStretch: "110%", fontWeight: 300, margin: 0, lineHeight: 1 }
  const finalDigits = value.toLocaleString("en-US", { minimumFractionDigits: decimals, maximumFractionDigits: decimals })

  const cardEl = (
    <div ref={cardRef} data-peak-chart="" style={{ position: "relative", width, height: width * HN, borderRadius: px(CR), flex: "none", fontFamily: font, color: "#fff", userSelect: "none", WebkitUserSelect: "none" }}>
      <canvas ref={canvasRef} aria-hidden style={{ position: "absolute", left: 0, top: 0, pointerEvents: "none", filter: tint }} />
      <div onPointerMove={onMove} onPointerDown={onMove} onPointerLeave={clearHover} onPointerCancel={clearHover} style={{ position: "absolute", left: 0, top: px(96), width: "100%", height: px(330), touchAction: "pan-y", cursor: "crosshair" }} />
      <p data-part="updated" style={{ ...textBase, left: px(45.6), top: px(43.6), fontSize: px(18.6), fontStretch: "107.7%", fontWeight: 200, color: "#99a3b6" }}>{updatedText}</p>
      <PeakPeriodSelector periods={periods} period={period} defaultPeriod={defaultPeriod} onPeriodChange={onPeriodChange} px={px} font={font} textBase={textBase} />
      <div ref={readRef} aria-hidden style={{ position: "absolute", left: 0, top: 0, opacity: 0, pointerEvents: "none", zIndex: 2, display: "flex", alignItems: "baseline", gap: px(7), padding: `${px(7)} ${px(11)}`, borderRadius: px(11), background: "rgba(18,36,72,0.55)", border: "1px solid rgba(160,195,255,0.18)", backdropFilter: "blur(10px)", WebkitBackdropFilter: "blur(10px)", whiteSpace: "nowrap", fontFamily: font, fontStretch: "116%" }}>
        <span ref={readValRef} style={{ fontSize: px(16), fontWeight: 600, color: "#fff" }} />
        <span ref={readLabRef} style={{ fontSize: px(12.5), color: "#9fb0cc" }} />
      </div>
      <p data-part="title" style={{ ...textBase, left: 0, right: 0, textAlign: "center", top: px(441.4), fontSize: px(20.2), fontStretch: "115%", fontWeight: 200, color: "#9298a5" }}>{title}</p>
      <div ref={numRef} style={{ position: "absolute", left: 0, right: 0, top: px(469), display: "flex", justifyContent: "center", opacity: 0 }}>
        <div data-part="value" style={{ position: "relative", fontFamily: font, fontWeight: 500, fontSize: px(89.2), lineHeight: 1, letterSpacing: px(-0.5), whiteSpace: "nowrap", marginLeft: px(-8.5) }}>
          <span style={{ position: "relative", display: "inline-block", fontVariantNumeric: "tabular-nums", fontStretch: "106%" }}><span style={{ visibility: "hidden" }}>{finalDigits}</span><span ref={digitsRef} style={{ position: "absolute", right: 0, top: 0 }}>{finalDigits}</span></span>
          <span data-part="suffix" style={{ display: "inline-block", fontStretch: "76%", marginLeft: px(1.5), marginRight: px(-4), transform: "scaleX(0.93)", transformOrigin: "0 50%" }}>{valueSuffix}</span>
          {trend !== "none" && <svg ref={arrowRef} viewBox="0 0 8 8" aria-hidden style={{ position: "absolute", left: "100%", marginLeft: px(5.5), top: px(16.4), width: px(7), height: px(7), overflow: "visible", transformOrigin: "0% 100%", opacity: 0, rotate: trend === "down" ? "90deg" : undefined }}><path d="M0.6 7.4 L7.2 0.8 M2 0.6 L7.4 0.6 L7.4 6" fill="none" stroke={trend === "down" ? "#f08a8a" : "#93cfa2"} strokeWidth={1.1} strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" /></svg>}
        </div>
      </div>
      <p data-part="caption" style={{ ...textBase, left: 0, right: 0, textAlign: "center", top: px(560.9), fontSize: px(11.6), fontStretch: "108%", fontWeight: 250, color: "#9299a8" }}>{caption}</p>
    </div>
  )
  return backdrop ? <div className={className} style={{ position: "relative", width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", overflow: "hidden", backgroundColor: "#08101a", backgroundImage: grain ? `url(${grain})` : undefined, backgroundSize: "160px 160px", ...style }}>{cardEl}</div> : <div className={className} style={{ display: "inline-block", ...style }}>{cardEl}</div>
}

export default PeakChart
