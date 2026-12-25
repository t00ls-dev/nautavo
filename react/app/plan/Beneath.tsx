import type { ComponentProps } from 'react';
import { useArea } from '../areas';

/**
 * A part of Plan beneath the area that shows, out of reach meanwhile. An area
 * coming or going draws this element again and nothing that it holds.
 */
export function Beneath({
  as: Part = 'div',
  ...part
}: ComponentProps<'div'> & { as?: 'div' | 'section' }) {
  return <Part {...part} inert={useArea().area !== 'plan'} />;
}
