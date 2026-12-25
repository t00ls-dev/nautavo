import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { focusQuietly } from '../../../src/focus-ring';
import { t } from '../../../src/i18n';
import type { IconName } from '../../../src/icons';
import { exportOverPage, type ExportFormat } from '../../../src/panel';
import {
  PREFERENCE,
  readPreference,
  writePreference,
} from '../../../src/preferences';
import { canShareFiles, sharesFirst } from '../../../src/share-file';
import { useArea } from '../areas';
import { copyLink } from '../copy-link';
import { Icon, IconButton } from '../Icon';
import { exportRoute } from '../export-route';
import { printRoute, shareImage } from '../on-demand';
import { analyses, planner } from '../sessions';
import { useStore, useTaken } from '../use-store';

const FORMATS = [
  { format: 'gpx', id: 'download', file: 'GPX', note: 'For any app or device' },
  {
    format: 'tcx',
    id: 'download-tcx',
    file: 'TCX with turns',
    note: 'Announces the turns on GPS devices',
  },
  {
    format: 'fit',
    id: 'download-fit',
    file: 'FIT with turns',
    note: 'For Garmin, Wahoo and similar devices',
  },
] as const;

/** The format chosen last on this device. */
const keptFormat = (): ExportFormat =>
  FORMATS.find((f) => f.format === readPreference(PREFERENCE.exportFormat))
    ?.format ?? 'gpx';

/** A row of the menu: what it sends, and what for. */
function Row({
  id,
  icon,
  label,
  note,
  ...button
}: {
  id: string;
  icon: IconName;
  label: string;
  note: string;
} & React.ComponentProps<'button'>) {
  return (
    <button
      id={id}
      type="button"
      aria-label={t(label)}
      title={t(label)}
      {...button}
      className="export-row icon-control"
    >
      <Icon name={icon} />
      <span className="button-label">
        <span>{t(label)}</span>
        <span className="export-note">{t(note)}</span>
      </span>
    </button>
  );
}

/** Export: its button and, open or not, its menu, a sheet on phones. */
export function ExportMenu() {
  const ready = useStore(planner, (view) => view.route !== null);
  const { area } = useArea();
  const [open, setOpen] = useState(false);
  const [picked, setFormat] = useState<ExportFormat>();
  const button = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLDivElement>(null);
  const taken = useTaken();
  const shares = taken && sharesFirst();
  // Beside the download, where files can be shared too.
  const both = taken && !shares && canShareFiles();
  const hasElevation = useStore(analyses, (view) => view.hasElevation);
  const format = picked ?? (taken ? keptFormat() : 'gpx');
  // Leaving Plan closes its menus.
  const shown = open && area === 'plan';
  useEffect(() => {
    if (!shown) return;
    const chosen = menu.current!.querySelector<HTMLElement>('input:checked');
    if (chosen) focusQuietly(chosen);
    const press = ({ target, clientX, clientY }: MouseEvent) => {
      const inside = [button.current, menu.current].some((part) =>
        part?.contains(target as Node),
      );
      // On a phone the dimmed page around the sheet is the menu's own.
      const box = menu.current!.getBoundingClientRect();
      const around =
        target === menu.current &&
        (clientY < box.top ||
          clientY > box.bottom ||
          clientX < box.left ||
          clientX > box.right);
      if (!inside || around) setOpen(false);
    };
    const key = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      setOpen(false);
      if (button.current) focusQuietly(button.current);
    };
    document.addEventListener('click', press);
    document.addEventListener('keydown', key);
    return () => {
      document.removeEventListener('click', press);
      document.removeEventListener('keydown', key);
    };
  }, [shown]);
  /** Closes the menu, and then does what was chosen in it. */
  const choose = (action: (from: HTMLElement) => void) => {
    setOpen(false);
    action(button.current!);
  };

  const sheet = (
    <div
      ref={menu}
      id="export-menu"
      className="export-menu"
      role="group"
      aria-labelledby="export-title"
      hidden={!shown}
    >
      <h2 id="export-title" className="export-title">
        {t('Export')}
      </h2>
      <fieldset className="export-file">
        <legend className="export-label">{t('Route file')}</legend>
        <div
          className="segmented"
          role="radiogroup"
          aria-label={t('File format')}
        >
          {FORMATS.map(({ format: value }) => (
            <label key={value}>
              <input
                type="radio"
                name="export-format"
                value={value}
                checked={value === format}
                onChange={() => {
                  setFormat(value);
                  writePreference(PREFERENCE.exportFormat, value);
                }}
              />
              <span>{value.toUpperCase()}</span>
            </label>
          ))}
        </div>
        {FORMATS.map(({ format: value, note }) => (
          <p
            key={value}
            className="export-note"
            data-format={value}
            hidden={value !== format}
          >
            {t(note)}
          </p>
        ))}
        <p
          id="export-no-elevation"
          className="export-note"
          hidden={hasElevation}
        >
          {t('Without elevation: open Elevation to include it.')}
        </p>
        <div className="export-file-actions">
          {FORMATS.map(({ format: value, id, file }) => (
            <IconButton
              key={value}
              id={id}
              data-format={value}
              icon={shares ? 'share' : 'download'}
              label={`${shares ? 'Share' : 'Download'} ${file}`}
              hidden={value !== format}
              disabled={!ready}
              onClick={() =>
                choose((from) => void exportRoute(value, shares, from))
              }
            />
          ))}
          <IconButton
            id="share-file"
            icon="share"
            label="Share"
            only
            hidden={!both}
            disabled={!ready}
            onClick={() =>
              choose((from) => void exportRoute(format, true, from))
            }
          />
        </div>
      </fieldset>
      <p className="export-label">{t('Send')}</p>
      <Row
        id="share"
        icon="link"
        label="Copy link"
        note="Recalculated when opened"
        title={t('Copy route link')}
        onClick={({ currentTarget }) => {
          // Nothing copied: the menu stays on the files there are to share.
          if (copyLink(currentTarget, button.current!)) setOpen(false);
        }}
      />
      <Row
        id="share-image"
        icon="image"
        label="Route image"
        note="For messages and social media"
        disabled={!ready}
        onClick={() => choose(() => shareImage('route'))}
      />
      <hr />
      <Row
        id="print-route"
        icon="printer"
        label="Print route"
        note="A booklet or pocket book, as a PDF"
        disabled={!ready}
        onClick={() => choose(printRoute)}
      />
      <IconButton
        id="close-export"
        icon="close"
        label="Close"
        only
        onClick={() => choose(() => undefined)}
      />
    </div>
  );
  return (
    <>
      {taken && exportOverPage() ? createPortal(sheet, document.body) : sheet}
      <IconButton
        ref={button}
        id="export"
        icon={shares ? 'share' : 'download'}
        label="Export"
        aria-expanded={shown}
        aria-controls="export-menu"
        onClick={() => setOpen(!open)}
      />
    </>
  );
}
