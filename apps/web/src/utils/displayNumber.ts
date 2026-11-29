// The number a card surface shows for an issue: the short bead number when the
// issue has a bead id whose remainder after the sentinel-prod- prefix is numeric
// with optional dotted parts ("sentinel-prod-7729.21" -> "7729.21", "sentinel-prod-7729"
// -> "7729"), otherwise the issue's canonical identifier. Display only: URLs,
// routes, copy-link text and backend keys keep the canonical identifier.
//
// WHY no type change: lib/api/endpoints/issues.ts is at its grandfathered line
// cap, so the Issue type is left byte-identical. The live API payloads already
// carry beadId, so this takes the existing identifier shape and narrows the
// runtime value: a light ref or an older payload without the field (undefined),
// a null, or a non-numeric bead (such as sentinel-prod-fdp) all fall back to
// the canonical identifier.

export function displayNumber(issue: { identifier: string; beadId?: unknown }): string {
  const bead = 'beadId' in issue ? issue.beadId : undefined;
  if (typeof bead !== 'string') return issue.identifier;
  const short = bead.startsWith('sentinel-prod-') ? bead.slice('sentinel-prod-'.length) : bead;
  if (/^\d+(\.\d+)*$/.test(short)) return short;
  return issue.identifier;
}
