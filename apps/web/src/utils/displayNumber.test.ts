// 9985: displayNumber shows the short bead number as the card number where the
// issue has one, and keeps the canonical identifier otherwise.
import assert from 'node:assert/strict';
import { it } from 'node:test';
import { displayNumber } from './displayNumber';

it('displayNumber uses the dotted bead number (sentinel-prod-7729.21 -> 7729.21)', () => {
  assert.equal(
    displayNumber({ identifier: 'SENTINEL-1234', beadId: 'sentinel-prod-7729.21' }),
    '7729.21',
  );
});

it('displayNumber uses the plain bead number (sentinel-prod-7729 -> 7729)', () => {
  assert.equal(
    displayNumber({ identifier: 'SENTINEL-1234', beadId: 'sentinel-prod-7729' }),
    '7729',
  );
});

it('displayNumber keeps the identifier for a non-numeric bead (sentinel-prod-fdp)', () => {
  assert.equal(
    displayNumber({ identifier: 'SENTINEL-1234', beadId: 'sentinel-prod-fdp' }),
    'SENTINEL-1234',
  );
});

it('displayNumber keeps the identifier when the issue has no bead', () => {
  assert.equal(displayNumber({ identifier: 'SENTINEL-1234', beadId: null }), 'SENTINEL-1234');
});

it('displayNumber uses a bead number that already has no prefix (9985)', () => {
  assert.equal(displayNumber({ identifier: 'SENTINEL-1234', beadId: '9985' }), '9985');
});

it('displayNumber keeps the identifier for an unprefixed non-numeric bead (dss-7)', () => {
  assert.equal(displayNumber({ identifier: 'SENTINEL-1234', beadId: 'dss-7' }), 'SENTINEL-1234');
});

it('displayNumber keeps the identifier for a light ref that carries no beadId field', () => {
  assert.equal(displayNumber({ identifier: 'SENTINEL-1234' }), 'SENTINEL-1234');
});

it('displayNumber keeps the identifier when the payload carries a non-string beadId', () => {
  assert.equal(
    displayNumber({ identifier: 'SENTINEL-1234', beadId: 12345 } as {
      identifier: string;
      beadId: unknown;
    }),
    'SENTINEL-1234',
  );
});
