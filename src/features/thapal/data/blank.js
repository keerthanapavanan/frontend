import { today } from '../../../utils/format';

export const NEW_REF = 'Assigned on save';

// Unsaved request shown in the form. `id: null` means it has not been created on the server yet.
export const blankItem = () => ({
  id: null, sub: '', dept: 0, ref: NEW_REF,
  type: 'Newspaper advertisement', rec: today(), pri: 'Normal', status: 'Draft',
  file: null, docName: '', html: '', d1: today(), d2: today(), med: [], to: '',
});
