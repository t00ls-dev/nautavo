import { t } from '../../i18n';
import { planEmpty } from '../../session/planner-session';
import { FileField } from '../FileField';
import { Icon } from '../Icon';
import { importFile } from '../import-route';
import { planner } from '../sessions';
import { useStore } from '../use-store';

/** Import, last in the action bar. */
export function ImportFile() {
  const locked = useStore(planner, (view) => view.locked);
  const empty = useStore(planner, planEmpty);
  const label = t(empty ? 'Import a file' : 'Import GPX, FIT or TCX');
  return (
    <label className="file-button import-button">
      <Icon name="upload" />
      <span className="button-label">{label}</span>
      <Icon name="chevron" className="action-chevron" />
      {/* No `accept`: the content says what a file is, and phones that do not
          know .fit or .gpx would not let it be chosen. */}
      <FileField
        id="import"
        aria-label={label}
        title={label}
        disabled={locked}
        read={importFile}
      />
    </label>
  );
}
