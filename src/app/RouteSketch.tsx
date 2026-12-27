import { useEffect, useRef, useState } from 'react';
import { SKETCH_SIZE, sketchPath } from '../route-sketch';
import { Icon } from './Icon';
import { library } from './sessions';
import { queueSketch } from './sketch-queue';

/**
 * The line of a saved route, drawn once its row comes into view, from the
 * geometry the list was read with; the icon of a route when it has none. A
 * decoration: the row's name says which route it is.
 */
export function RouteSketch({ id }: { id: string }) {
  const box = useRef<HTMLSpanElement>(null);
  const [path, setPath] = useState<string>();
  useEffect(() => {
    let cancel = () => {};
    const seen = new IntersectionObserver((entries) => {
      // Out of view before its turn: it waits for the next time.
      cancel();
      if (entries.at(-1)!.isIntersecting)
        cancel = queueSketch(
          () => sketchPath(library.saved(id)?.route.segments ?? []),
          (drawn) => {
            seen.disconnect();
            setPath(drawn);
          },
        );
    });
    seen.observe(box.current!);
    return () => {
      seen.disconnect();
      cancel();
    };
  }, [id]);
  return (
    <span ref={box} className="route-sketch" aria-hidden="true">
      {path ? (
        <svg
          viewBox={`0 0 ${SKETCH_SIZE} ${SKETCH_SIZE}`}
          width={SKETCH_SIZE}
          height={SKETCH_SIZE}
          focusable="false"
        >
          <path d={path} />
        </svg>
      ) : null}
      {path === '' ? <Icon name="route" className="library-icon" /> : null}
    </span>
  );
}
