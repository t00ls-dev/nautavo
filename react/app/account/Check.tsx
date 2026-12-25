import { useEffect, useRef } from 'react';
import { followCheck } from '../../../src/turnstile';

/** Where Cloudflare's check draws itself (src/turnstile.ts), and React
 * nothing. */
export function Check({ id }: { id: string }) {
  const place = useRef<HTMLDivElement>(null);
  useEffect(() => followCheck(place.current!), []);
  return <div ref={place} id={id} className="account-check" />;
}
