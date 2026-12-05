interface ToggleProps {
  label: string;
  pressed: boolean;
  onChange: (value: boolean) => void;
}

function Toggle({ label, pressed, onChange }: ToggleProps) {
  return (
    <button type="button" className="control" aria-pressed={pressed} onClick={() => onChange(!pressed)}>
      <span className="control__switch" aria-hidden="true">
        <span className="control__knob" />
      </span>
      {label}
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
    <nav className="panel control-bar" aria-label="View controls">
      <Toggle label="Auto-rotate" pressed={props.autoRotate} onChange={props.onAutoRotate} />
      <Toggle label="Aurora" pressed={props.auroraVisible} onChange={props.onAurora} />
      <Toggle label="Clouds" pressed={props.cloudsVisible} onChange={props.onClouds} />
      <button type="button" className="control control--action" onClick={props.onReset}>
        <svg viewBox="0 0 20 20" width="14" height="14" aria-hidden="true">
          <path d="M4 10a6 6 0 1 0 2-4.47" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
          <path d="M3.5 2.5v4h4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        Reset view
      </button>
    </nav>
  );
}
