/** @import { CSSProperties } from 'react' */

/** @param {{ src: string, className?: string }} props */
export function ThemedIcon({ src, className = '' }) {
  /** @type {CSSProperties & { '--icon-image': string }} */
  const style = { '--icon-image': `url("${src}")` }

  return (
    <span className={`themed-icon ${className}`} style={style} aria-hidden="true">
      <img src={src} alt="" />
    </span>
  )
}
