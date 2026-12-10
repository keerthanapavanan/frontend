import { today } from '../../../utils/format';

export const NEW_REF = 'Assigned on save';

// Unsaved request shown in the form. `id: null` means it has not been created on the server yet.
// Fields the user chooses start empty; only the received date and reference placeholder are filled in.
export const blankItem = () => ({
  id: null, sub: '', dept: '', ref: NEW_REF,
  type: '', rec: today(), pri: '', status: 'Draft',
  file: null, docName: '', html: '', d1: '', d2: '', med: [], to: '',
});
