import dialogs from 'virtual:dialogs/areas';
import { AccountArea } from '../AccountArea';
import { putDialogs } from '../dialogs';
import { PageArea } from '../PageArea';
import { SavedArea } from '../SavedArea';
import { SettingsArea } from '../SettingsArea';

putDialogs(dialogs);

// What react/app/rest.ts loads, one file.

export const CONTENTS = {
  saved: SavedArea,
  settings: SettingsArea,
  account: AccountArea,
  help: PageArea,
  changelog: PageArea,
  privacy: PageArea,
  terms: PageArea,
};
