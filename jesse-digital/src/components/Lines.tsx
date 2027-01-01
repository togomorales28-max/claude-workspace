import { useRef, type ElementType, type ReactNode } from 'react'
import { gsap, SplitText, useGSAP, MOTION_OK } from '../lib/motion'

interface Props {
  as?: ElementType
  className?: string
  children: ReactNode
  delay?: number
}

/** Revelado tipográfico por líneas al entrar en pantalla. */
export function Lines({ as: Tag = 'p', className, children, delay = 0 }: Props) {
  const ref = useRef<HTMLElement>(null)
  useGSAP(() => {
    gsap.matchMedia().add(MOTION_OK, () => {
      const split = SplitText.create(ref.current!, {
        type: 'lines',
        mask: 'lines',
        linesClass: 'linea',
        autoSplit: true,
        onSplit: (self) => {
          gsap.set(self.masks, { paddingBottom: '0.2em', marginBottom: '-0.2em' })
          return gsap.from(self.lines, {
            yPercent: 125,
            duration: 1.1,
            stagger: 0.08,
            delay,
            ease: 'power4.out',
            scrollTrigger: { trigger: ref.current, start: 'top 86%', once: true },
          })
        },
      })
      return () => split.revert()
    })
  }, { scope: ref })
  return <Tag ref={ref} className={className}>{children}</Tag>
}
