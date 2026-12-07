import chevron from '../../assets/home/chevron.svg'
import { ThemedIcon } from '../common/ThemedIcon.jsx'
import { Destination } from '../layout/Destination.jsx'

/** @import { ReactNode } from 'react' */

/** @param {{ label: string, description?: string, href?: string, trailing?: ReactNode }} props */
export function SettingsItem({ label, description, href, trailing }) {
  if (trailing) {
    return <div className="setting-row"><span className="setting-label">{label}</span>{trailing}</div>
  }

  return (
    <Destination className={description ? 'setting-row setting-row--description' : 'setting-row'} href={href}>
      <span className="setting-copy">
        <span className="setting-label">{label}</span>
        {description && <span className="setting-description">{description}</span>}
      </span>
      <span className="menu-chevron"><ThemedIcon src={chevron} /></span>
    </Destination>
  )
}
