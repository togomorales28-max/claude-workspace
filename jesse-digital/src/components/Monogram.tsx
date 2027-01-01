import type { SVGProps } from 'react'
import { MONOGRAM_PATH, MONOGRAM_VIEWBOX } from '../lib/monogram'

export function Monogram(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox={MONOGRAM_VIEWBOX} fill="none" aria-hidden="true" {...props}>
      <path d={MONOGRAM_PATH} stroke="currentColor" strokeWidth="19" pathLength={1} />
    </svg>
  )
}
