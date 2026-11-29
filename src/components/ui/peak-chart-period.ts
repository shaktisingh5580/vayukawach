import { useEffect, type KeyboardEvent, type RefObject } from 'react'

function optionsOf(menu: HTMLDivElement | null): HTMLButtonElement[] {
  return Array.from(menu?.querySelectorAll<HTMLButtonElement>('[role="option"]') ?? [])
}

export function handlePeriodKey(event: KeyboardEvent, menu: HTMLDivElement | null) {
  const options = optionsOf(menu)
  if (!options.length) return
  const index = options.findIndex(option => option === document.activeElement)
  let next: number
  switch (event.key) {
    case 'ArrowDown': next = (index + 1) % options.length; break
    case 'ArrowUp': next = (index + options.length - 1) % options.length; break
    case 'Home': next = 0; break
    case 'End': next = options.length - 1; break
    default: return
  }
  event.preventDefault()
  options[next]?.focus()
}

export function usePeriodMenu(
  open: boolean,
  setOpen: (value: boolean) => void,
  menuRef: RefObject<HTMLDivElement | null>,
  pillRef: RefObject<HTMLButtonElement | null>,
  current: string,
) {
  useEffect(() => {
    if (!open) return
    const options = optionsOf(menuRef.current)
    const selected = options.find(option => option.getAttribute('aria-selected') === 'true')
    ;(selected ?? options[0])?.focus()
    const down = (event: PointerEvent) => {
      if (!menuRef.current?.contains(event.target as Node) && !pillRef.current?.contains(event.target as Node)) setOpen(false)
    }
    const onKey = (event: globalThis.KeyboardEvent) => {
      if (event.key === 'Escape') { setOpen(false); pillRef.current?.focus() }
    }
    window.addEventListener('pointerdown', down)
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('pointerdown', down)
      window.removeEventListener('keydown', onKey)
    }
  }, [open, current, setOpen, menuRef, pillRef])
}
