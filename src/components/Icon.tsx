/** Authored pictograms on a 24-unit grid, drawn at 20px with a stroke that renders at 2px. */
export type IconName = 'chevron' | 'locate' | 'rotate' | 'aurora' | 'cloud' | 'recentre';

const PATHS: Record<IconName, string[]> = {
  chevron: ['M6 15l6-6 6 6'],
  // Crosshair: "where am I".
  locate: ['M12 3.5v3', 'M12 17.5v3', 'M3.5 12h3', 'M17.5 12h3', 'M12 8a4 4 0 1 0 0 8a4 4 0 1 0 0-8z'],
  // Small globe inside a three-quarter orbit ending in an open arrowhead: the camera circling the Earth.
  rotate: ['M12 9.25a2.75 2.75 0 1 0 0 5.5a2.75 2.75 0 1 0 0-5.5z', 'M12 4a8 8 0 1 1-8 8', 'M1.5 13.5L4 11l2.5 2.5'],
  // Hanging light: four wavy ribbons of unequal length.
  aurora: [
    'M5 4c1.6 2.4-1.2 4.6.4 7.6c1 1.8.2 3.2-.4 4.4',
    'M10 4c1.6 2.6-1.2 5 .4 8.2c1 2-.2 4.4-.4 7.3',
    'M15 4c1.6 2.4-1.2 4.4.4 7.2c.8 1.6 0 2.8-.4 3.8',
    'M19.5 4c1.2 2-1 3.6.2 6',
  ],
  cloud: ['M7.5 18h9a3.5 3.5 0 0 0 .4-7A5 5 0 0 0 7.3 10.2 4 4 0 0 0 7.5 18z'],
  // Recentre: a viewfinder frame around a dot.
  recentre: ['M4 9V5h4', 'M16 5h4v4', 'M20 15v4h-4', 'M8 19H4v-4', 'M12 10.5a1.5 1.5 0 1 0 0 3a1.5 1.5 0 1 0 0-3z'],
};

export function Icon({ name }: { name: IconName }) {
  return (
    <svg className="icon" viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false">
      {PATHS[name].map((d) => (
        <path key={d} d={d} fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
      ))}
    </svg>
  );
}
