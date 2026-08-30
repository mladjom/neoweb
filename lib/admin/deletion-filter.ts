export type DeletionFilter = 'active' | 'all' | 'trash';

export function getDeletionFilter(value: string | undefined): DeletionFilter {
  if (value === 'all' || value === 'trash') {
    return value;
  }
  return 'active';
}
