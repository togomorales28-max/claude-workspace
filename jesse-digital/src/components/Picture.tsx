import type { ImgHTMLAttributes } from 'react'
import { image } from '../lib/images'

interface Props extends ImgHTMLAttributes<HTMLImageElement> {
  name: string
  alt: string
  sizes?: string
  eager?: boolean
}

export function Picture({ name, eager, sizes = '100vw', alt, ...rest }: Props) {
  return <img {...image(name)} sizes={sizes} alt={alt} loading={eager ? 'eager' : 'lazy'} decoding="async" draggable={false} {...rest} />
}
