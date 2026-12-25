import type { ReactNode } from 'react';
import { t } from '../../src/i18n';
import { useArea, type AppArea } from './areas';
import { Brand } from './Brand';

/** An area over Plan, which stays as it was beneath it: its head and title. */
export function AreaSection({
  area,
  title,
  className = '',
  body,
  children,
}: {
  area: Exclude<AppArea, 'plan'>;
  /** English source text. */
  title: string;
  className?: string;
  /** What else its body is to the page and the stylesheet. */
  body?: React.ComponentProps<'div'>;
  children: ReactNode;
}) {
  const shown = useArea().area === area;
  return (
    <section
      id={`${area}-area`}
      className={`app-area ${className}`}
      aria-labelledby={`${area}-title`}
      hidden={!shown}
    >
      <div className="area-head">{shown ? <Brand link={false} /> : null}</div>
      <div {...body} className={`area-body ${body?.className ?? ''}`}>
        <h1 id={`${area}-title`} className="area-title" tabIndex={-1}>
          {t(title)}
        </h1>
        {children}
      </div>
    </section>
  );
}
