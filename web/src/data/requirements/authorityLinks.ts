/**
 * Which extracted requirement sets belong to which authority's regions on the map.
 *
 * One table, read by the map (candidate requirements for a parcel) and by the
 * «البنود المستخرجة» reference pages, so the records themselves live in one
 * place only: the generated catalog (`catalog.json`).
 *
 * The link is exclusive and by id: a set whose `issuer` is the one named here
 * is a candidate only inside a region of this `authorityId`. `regionIds` are
 * the regions drawn for that authority on 30 Nov 2026 (approximate, hand-drawn).
 * A region of the same authority drawn later is linked through `authorityId`.
 *
 * This is a team decision for the demo (30 Nov 2026), not a finding that these
 * documents legally govern everything inside the drawn boundaries.
 */
export type AuthorityRequirementLink = {
  authorityId: string;
  regionIds: readonly string[];
  /** Exactly the `issuer` of the catalog's requirement sets. */
  issuer: string;
};

export const AUTHORITY_REQUIREMENT_LINKS: readonly AuthorityRequirementLink[] = [
  {
    authorityId: "321cb4f0-78a9-43fc-ae29-1a26a42d792c",
    regionIds: ["03e6ad7b-2c2a-4da2-92f3-706eda30c4c1"],
    issuer: "مؤسسة المسار الرياضي",
  },
  {
    authorityId: "8c96e889-0275-483b-a3bc-53723ae29296",
    regionIds: ["9ffb14f2-0976-460b-bf14-06474ad98627"],
    issuer: "الهيئة الملكية لمدينة الرياض",
  },
];

export const linkForAuthority = (authorityId: string) =>
  AUTHORITY_REQUIREMENT_LINKS.find((link) => link.authorityId === authorityId) ?? null;

export const linkForIssuer = (issuer: string) => AUTHORITY_REQUIREMENT_LINKS.find((link) => link.issuer === issuer) ?? null;
