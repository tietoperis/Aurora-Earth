import { useEffect, useRef, useState } from 'react';
import { EarthScene, isWebGL2Available, type SceneError } from '../scene/EarthScene';

interface Props {
  grid: Uint8Array | null;
  autoRotate: boolean;
  auroraVisible: boolean;
  cloudsVisible: boolean;
  resetToken: number;
}

const ERROR_TEXT: Record<SceneError, string> = {
  'webgl-unavailable': 'This browser or device does not support WebGL 2, which Aurora Earth needs.',
  'textures-failed': 'Earth imagery could not be loaded. Please reload the page.',
  'context-lost': 'The graphics context was lost. Please reload the page.',
};

export function EarthView({ grid, autoRotate, auroraVisible, cloudsVisible, resetToken }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<EarthScene | null>(null);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<SceneError | null>(() => (isWebGL2Available() ? null : 'webgl-unavailable'));

  useEffect(() => {
    const container = containerRef.current;
    if (!container || error === 'webgl-unavailable') return;
    let scene: EarthScene;
    try {
      scene = new EarthScene(container, {
        onReady: () => setReady(true),
        onError: (e) => setError(e),
      });
    } catch {
      setError('webgl-unavailable');
      return;
    }
    sceneRef.current = scene;
    if (import.meta.env.DEV) (window as unknown as { __earth?: EarthScene }).__earth = scene;
    return () => {
      scene.dispose();
      sceneRef.current = null;
    };
    // Scene is created exactly once per mount.
  }, []);

  useEffect(() => {
    if (grid) sceneRef.current?.setAuroraGrid(grid);
  }, [grid]);

  useEffect(() => sceneRef.current?.setAutoRotate(autoRotate), [autoRotate]);
  useEffect(() => sceneRef.current?.setAuroraVisible(auroraVisible), [auroraVisible]);
  useEffect(() => sceneRef.current?.setCloudsVisible(cloudsVisible), [cloudsVisible]);
  useEffect(() => {
    if (resetToken > 0) sceneRef.current?.resetCamera();
  }, [resetToken]);

  return (
    <div className="earth-view" ref={containerRef}>
      {!ready && !error && (
        <div className="earth-loading" role="status">
          <div className="earth-loading__ring" />
          <span>Loading Earth imagery…</span>
        </div>
      )}
      {error && (
        <div className="earth-error" role="alert">
          {ERROR_TEXT[error]}
        </div>
      )}
    </div>
  );
}
