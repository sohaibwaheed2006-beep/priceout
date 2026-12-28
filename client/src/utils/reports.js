// What can be wrong with a product (the same ids as server/src/models/Report.js) and how it is written.
export const REPORT_REASONS = [
  { id: 'price', label: 'The price is wrong' },
  { id: 'details', label: 'The name, photo or shop is wrong' },
  { id: 'unavailable', label: 'It is not sold there any more' },
  { id: 'other', label: 'Something else' },
];

export function getReasonLabel(id) {
  return REPORT_REASONS.find((reason) => reason.id === id)?.label || 'Something else';
}
