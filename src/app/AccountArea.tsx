import { useCallback, useEffect, useState } from 'react';
import type { AccountPanel } from './account/AccountPanel';
import { useArea } from './areas';
import { Hold } from './Hold';
import { OFFLINE_PART, onDemand } from './on-demand';
import { afterMap } from './startup';

const loadPanel = onDemand(async () => {
  const { AccountPanel } = await import('./account/AccountPanel');
  return AccountPanel;
});

/** My account (src/app/account/), which only a build with accounts loads:
 * once the page is idle, or as the area first shows. */
export function AccountArea() {
  const shown = useArea().area === 'account';
  const [Panel, setPanel] = useState<typeof AccountPanel | null>(null);
  const [failed, setFailed] = useState(false);
  /** The panel has read what this device knows of the account. */
  const [read, setRead] = useState(false);
  const wasRead = useCallback(() => setRead(true), []);
  useEffect(
    () =>
      afterMap(
        () => void loadPanel(true).then((made) => made && setPanel(() => made)),
      ),
    [],
  );
  useEffect(() => {
    if (!shown || Panel) return;
    void loadPanel(true).then((made) => {
      setPanel(() => made);
      setFailed(!made);
    });
    // One that could not load is tried again when next shown.
    return () => setFailed(false);
  }, [shown, Panel]);
  return (
    <>
      <Hold
        area="account"
        loading={!read && !failed}
        failure={failed ? OFFLINE_PART : ''}
      />
      {Panel ? <Panel shown={shown} onRead={wasRead} /> : null}
    </>
  );
}
