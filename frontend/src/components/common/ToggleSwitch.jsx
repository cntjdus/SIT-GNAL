import switchOn from '../../assets/settings/switch-on.svg'
import switchOff from '../../assets/settings/switch-off.svg'

/** @param {{ label: string, checked: boolean, onChange: () => void }} props */
export function ToggleSwitch({ label, checked, onChange }) {
  return (
    <button type="button" role="switch" aria-checked={checked} className="setting-row setting-switch" onClick={onChange}>
      <span className="setting-label">{label}</span>
      <span className="switch-track" aria-hidden="true">
        <img className="switch-off" src={switchOff} alt="" />
        <img className="switch-on" src={switchOn} alt="" />
      </span>
    </button>
  )
}
