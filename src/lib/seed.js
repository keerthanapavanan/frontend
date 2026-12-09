import { today } from './util';

const ROWS = [
  ['Re-tender: Kovalam bypass resurfacing', 0, 'PWD/TN/214/2026', 'Tender notice', '2026-12-02', 'Urgent'],
  ['Notification on revised OP ticket fees', 1, 'HLT/GO/881/2026', 'Government order (GO)', '2026-12-03', 'Normal'],
  ['Kerala Travel Mart invitation', 2, 'TOU/EV/302/2026', 'Newspaper advertisement', '2026-12-04', 'Normal'],
  ['Scholarship deadline for 2027 diary', 3, 'GED/DR/120/2026', 'Diary entry', '2026-12-05', 'Normal'],
  ['Budget session public notice', 4, 'FIN/PN/075/2026', 'Newspaper advertisement', '2026-12-06', 'Most urgent'],
  ['Ward delimitation objections', 5, 'LSG/NT/442/2026', 'Government order (GO)', '2026-12-07', 'Urgent'],
  ['Kerala Karshaka magazine page', 6, 'AGR/MG/019/2026', 'Magazine insertion', '2026-12-08', 'Normal'],
];

export const seedItems = () =>
  ROWS.map((r, i) => ({
    id: i, sub: r[0], dept: r[1], ref: r[2], type: r[3], rec: r[4], pri: r[5],
    status: i > 4 ? 'Submitted' : 'Draft',
    file: null, html: '', d1: '2026-12-20', d2: '2026-12-22',
    med: ['Malayalam dailies'], to: i > 4 ? 'Print Section' : '',
  }));

export const blankItem = id => ({
  id, sub: '', dept: 0, ref: 'REQ/2026/' + String(101 + id).padStart(4, '0'),
  type: 'Newspaper advertisement', rec: today(), pri: 'Normal', status: 'Draft',
  file: null, html: '', d1: '2026-12-20', d2: '2026-12-20', med: [], to: '',
});
