import { UserRole } from "./user-role-constants";
/** Libellés français des rôles (partagés client / serveur). */
export const ROLE_LABELS: Record<UserRole, string> = {
  ADMIN: "Admin",
  MANAGER: "Manager",
  COMMERCIAL: "Commercial",
  CHEFUSINE: "Chef Usine",
  CHEFEQUIPE: "Chef Équipe",
  MAGASINIER: "Magasinier",
  RH: "RH",
  JURIDIQUE: "Juridique",
  CHEFQUALITE: "Chef Qualité",
  EMPLOYEE: "Employé",
  SAV: "SAV",
  LOGISTIQUE: "Logistique",
  FINANCE: "Finance",
  DIRECTEUR_GENERAL: "Directeur Général",
  CLIENTELLE: "Clientèle",
  COMPTABLE: "Comptable",
  CONCESSIONAIRE: "Concessionnaire",
  SUPERVISEUR: "Superviseur",
  COMMUNICATION: "Communication",
  RESPONSABLE_COMMERCIAL: "Responsable Commercial",
  ASSISTANTE: "Assistante",
  INFOGRAPHIE: "Infographie",
  COMMUNITY_MANAGER: "Community Manager",
  MARKETING: "Marketing",
  DEVELOPPEUR: "Développeur",
  DESIGNER: "Designer",
  OPERATIONS_DEVE_COMMERCIAL: "Opérations Dev. Commercial",
};

/** Rôles attribuables par invitation ou à l'inscription : tout sauf ADMIN. */
export const ASSIGNABLE_ROLES: UserRole[] = (Object.values(UserRole) as UserRole[]).filter(
  (role) => role !== UserRole.ADMIN,
);

export function getRoleLabel(role: string | null | undefined): string {
  if (!role) return "—";
  return ROLE_LABELS[role as UserRole] ?? role;
}

export const INVITATION_VALIDITY_DAYS = 7;

/**
 * Rôles qui nécessitent une invitation de l'administrateur.
 * Ces rôles ne peuvent pas être choisis librement à l'inscription self-service.
 * L'utilisateur doit recevoir une invitation avec ce rôle, s'inscrire, puis être validé par l'admin.
 */
export const INVITATION_REQUIRED_ROLES: UserRole[] = [
  UserRole.MANAGER,
  UserRole.DIRECTEUR_GENERAL,
  UserRole.FINANCE,
  UserRole.COMPTABLE,
  UserRole.RH,
  UserRole.JURIDIQUE,
  UserRole.SUPERVISEUR,
  UserRole.RESPONSABLE_COMMERCIAL,
  UserRole.CHEFUSINE,
  UserRole.CHEFEQUIPE,
  UserRole.CHEFQUALITE,
  UserRole.CONCESSIONNAIRE,
];

/**
 * Rôles disponibles en self-service (sans invitation).
 * L'utilisateur peut les choisir directement à l'inscription.
 */
export const SELF_SERVICE_ROLES: UserRole[] = (Object.values(UserRole) as UserRole[]).filter(
  (role) => role !== UserRole.ADMIN && !INVITATION_REQUIRED_ROLES.includes(role),
);

/**
 * Vérifie si un rôle nécessite une invitation de l'administrateur.
 */
export function requiresInvitation(role: UserRole): boolean {
  return INVITATION_REQUIRED_ROLES.includes(role);
}
