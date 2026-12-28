import { t } from '../../i18n';
import { FileField } from '../FileField';
import { Icon } from '../Icon';
import { importFile } from '../import-route';
import { planner } from '../sessions';
import { useStore } from '../use-store';

const LABEL = 'Import GPX, FIT or TCX';

/** Import, last in the action bar. */
export function ImportFile() {
  const locked = useStore(planner, (view) => view.locked);
  return (
    <label className="file-button import-button">
      <Icon name="upload" />
      <span className="button-label">{t(LABEL)}</span>
      {/* No `accept`: the content says what a file is, and phones that do not
          know .fit or .gpx would not let it be chosen. */}
      <FileField
        id="import"
        aria-label={t(LABEL)}
        title={t(LABEL)}
        disabled={locked}
        read={importFile}
      />
    </label>
  );
}
