import { Link } from 'react-router-dom'

/** @import { ReactNode } from 'react' */

/** @param {{ href?: string, className: string, children: ReactNode, label?: string }} props */
export function Destination({ href, className, children, label }) {
  if (href) {
    return <Link to={href} className={className} aria-label={label}>{children}</Link>
  }

  return <button type="button" className={className} aria-label={label} disabled>{children}</button>
}
