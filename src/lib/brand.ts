/**
 * Product identity (from the Hostwell brand board) and the operator details
 * shown in the footer, privacy policy and terms. Change it here and it
 * propagates everywhere.
 */
export const brand = {
  name: "Hostwell",
  /** "Hospitality, made effortless." */
  tagline: "Gjestfrihet, gjort enkelt",
  description:
    "Hostwell samler alt gjestene trenger på ett sted – en vakker digital velkomstguide med svar på spørsmål om stedet ditt, døgnet rundt.",
  contactEmail: "ivan@frameflow.no",
  /**
   * Legal entity operating the service. Fill in once registered — the privacy
   * policy, terms and footer pick it up automatically.
   */
  operator: {
    legalName: null as string | null,
    orgNumber: null as string | null,
    address: null as string | null,
  },
  /** Slug of the public example guide shown on the landing page. */
  demoSlug: "eksempel",
} as const;

/** "Hostwell (Firma AS, org.nr. 123 456 789)" when known, otherwise just the name. */
export function operatorLine(): string {
  const { legalName, orgNumber } = brand.operator;
  if (!legalName) return brand.name;
  return orgNumber ? `${legalName} (org.nr. ${orgNumber})` : legalName;
}
