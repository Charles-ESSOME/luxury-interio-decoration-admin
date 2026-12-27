/** Reflet des permissions de l'API (`src/common/permissions.ts`), qui reste seule à décider. */
export type Permission =
  | 'dashboard.view'
  | 'catalog.manage'
  | 'orders.manage'
  | 'bookings.manage'
  | 'content.manage'
  | 'coupons.manage'
  | 'referrals.manage'
  | 'users.view'
  | 'users.manage'
  | 'team.manage';

export type UserRole = 'client' | 'admin' | 'manager' | 'sales' | 'editor';

export interface RoleInfo {
  value: UserRole;
  label: string;
  description: string;
  badge: string;
}

export const ROLES: RoleInfo[] = [
  { value: 'client', label: 'Client', description: 'Achète sur le site, sans accès à l\'administration.', badge: 'bg-slate-100 text-slate-600' },
  { value: 'editor', label: 'Éditeur', description: 'Produits, catégories, blog, galerie et avis.', badge: 'bg-blue-100 text-blue-700' },
  { value: 'sales', label: 'Commercial', description: 'Commandes, réservations et consultation des clients.', badge: 'bg-green-100 text-green-700' },
  { value: 'manager', label: 'Gérant', description: 'Tout, sauf la gestion de l\'équipe.', badge: 'bg-amber-100 text-amber-700' },
  { value: 'admin', label: 'Administrateur', description: 'Accès complet, y compris l\'équipe et le journal.', badge: 'bg-purple-100 text-purple-700' },
];

export function roleInfo(role?: string): RoleInfo {
  return ROLES.find((r) => r.value === role) ?? { value: 'client', label: role ?? 'Inconnu', description: '', badge: 'bg-slate-100 text-slate-600' };
}

export interface AdminSection {
  path: string;
  label: string;
  icon: string;
  permission: Permission;
}

/** Menu de l'admin, dans l'ordre d'affichage. La première section autorisée sert de page d'accueil. */
export const SECTIONS: AdminSection[] = [
  { path: '/dashboard', label: 'Dashboard', icon: 'dashboard', permission: 'dashboard.view' },
  { path: '/products', label: 'Produits', icon: 'inventory_2', permission: 'catalog.manage' },
  { path: '/categories', label: 'Catégories', icon: 'category', permission: 'catalog.manage' },
  { path: '/orders', label: 'Commandes', icon: 'shopping_cart', permission: 'orders.manage' },
  { path: '/bookings', label: 'Réservations', icon: 'event', permission: 'bookings.manage' },
  { path: '/users', label: 'Utilisateurs', icon: 'people', permission: 'users.view' },
  { path: '/blog', label: 'Gérer le Blog', icon: 'article', permission: 'content.manage' },
  { path: '/gallery', label: 'Gérer la Galerie', icon: 'collections', permission: 'content.manage' },
  { path: '/coupons', label: 'Promotions', icon: 'local_offer', permission: 'coupons.manage' },
  { path: '/referrals', label: 'Parrainages', icon: 'group_add', permission: 'referrals.manage' },
  { path: '/audit', label: 'Journal d\'activité', icon: 'history', permission: 'team.manage' },
];
