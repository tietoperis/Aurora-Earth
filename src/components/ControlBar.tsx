import { Icon, type IconName } from './Icon';

interface ToggleProps {
  label: string;
  icon: IconName;
  pressed: boolean;
  onChange: (value: boolean) => void;
}

function Toggle({ label, icon, pressed, onChange }: ToggleProps) {
  return (
    <button type="button" className="key" aria-pressed={pressed} onClick={() => onChange(!pressed)}>
      <Icon name={icon} />
      <span className="key__label">{label}</span>
    </button>
  );
}

interface Props {
  autoRotate: boolean;
  auroraVisible: boolean;
  cloudsVisible: boolean;
  onAutoRotate: (v: boolean) => void;
  onAurora: (v: boolean) => void;
  onClouds: (v: boolean) => void;
  onReset: () => void;
}

export function ControlBar(props: Props) {
  return (
    <nav className="keys" aria-label="View controls">
      <Toggle label="Rotate" icon="rotate" pressed={props.autoRotate} onChange={props.onAutoRotate} />
      <Toggle label="Aurora" icon="aurora" pressed={props.auroraVisible} onChange={props.onAurora} />
      <Toggle label="Clouds" icon="cloud" pressed={props.cloudsVisible} onChange={props.onClouds} />
      <button type="button" className="key key--action" onClick={props.onReset} aria-label="Reset view">
        <Icon name="recentre" />
        <span className="key__label">Reset</span>
      </button>
    </nav>
  );
}
