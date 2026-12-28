/**
 * Occasions et catégories de galerie acceptées par l'API
 * (src/common/occasions.ts côté API : garder les deux listes identiques).
 */
export interface OccasionOption {
  value: string;
  label: string;
}

export const OCCASIONS: OccasionOption[] = [
  { value: 'saint-valentin', label: 'Saint-Valentin' },
  { value: 'anniversaire', label: 'Anniversaire' },
  { value: 'mariage', label: 'Mariage' },
  { value: 'naissance', label: 'Naissance' },
  { value: 'fete-des-meres', label: 'Fête des mères' },
  { value: 'fetes', label: "Fêtes de fin d'année" },
];

export const GALLERY_CATEGORIES: OccasionOption[] = [
  ...OCCASIONS,
  { value: 'idees', label: 'Idées & emballages' },
];

export function galleryCategoryLabel(value: string): string {
  return GALLERY_CATEGORIES.find((c) => c.value === value)?.label ?? value;
}
