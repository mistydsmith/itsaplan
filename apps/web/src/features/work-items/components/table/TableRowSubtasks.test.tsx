// 9985: the table's subtask rows show the short bead number when the subtask
// has one (the same number Kanban and Timeline already show), keep the native
// identifier for subtasks without a bead, and still open the subtask on click.
import assert from 'node:assert/strict';
import { afterEach, beforeEach, it } from 'node:test';
import { act } from 'react';
import type { Root } from 'react-dom/client';
import { NextIntlClientProvider } from 'next-intl';
import { JSDOM } from 'jsdom';
import type { Issue } from '@/lib/api/endpoints/issues';
import type { Column } from '@/lib/api/endpoints/columns';
import { type Maps } from '@/utils/project';
import workItems from '../../../../../messages/en/workItems.json';

const replacedGlobals = [
  'window',
  'document',
  'navigator',
  'Node',
  'Element',
  'HTMLElement',
  'SVGElement',
  'Event',
  'MouseEvent',
  'MutationObserver',
  'getComputedStyle',
  'IS_REACT_ACT_ENVIRONMENT',
] as const;

let dom: JSDOM;
let root: Root;
let originals: Map<string, PropertyDescriptor | undefined>;

// The full Issue shape plus the runtime-only beadId the live payloads carry.
type DisplayIssue = Issue & { beadId?: string | null };

function issue(overrides: Partial<DisplayIssue>): DisplayIssue {
  return {
    id: 1,
    projectId: 1,
    sequenceNumber: 1,
    identifier: 'SENTINEL-1',
    typeId: null,
    initiative: null,
    cycle: null,
    assigneeUserId: null,
    delegateUserId: null,
    columnId: 1,
    parentId: null,
    title: 'Issue',
    description: '',
    priority: null,
    estimatePoints: null,
    estimateMinutes: null,
    loggedMinutes: 0,
    startDate: null,
    dueDate: null,
    position: 0,
    createdAt: '2026-01-01T00:00:00Z',
    updatedAt: '2026-01-01T00:00:00Z',
    archivedAt: null,
    statusSince: '2026-01-01T00:00:00Z',
    shareToken: null,
    shareExtended: false,
    shareExpiresAt: null,
    labelIds: [],
    fieldValues: [],
    ...overrides,
  };
}

const column: Column = {
  id: 1,
  projectId: 1,
  name: 'To do',
  stateType: 'unstarted',
  color: '#2563eb',
  position: 0,
  wipLimit: null,
  wipMode: 'soft',
  autoAssignUserId: null,
};

const maps: Maps = {
  typeById: new Map(),
  labelById: new Map(),
  assigneeById: new Map(),
  columnById: new Map([[1, column]]),
};

beforeEach(async () => {
  originals = new Map(
    replacedGlobals.map((name) => [name, Object.getOwnPropertyDescriptor(globalThis, name)]),
  );
  dom = new JSDOM('<!doctype html><div id="root"></div>', {
    url: 'https://example.test/t/',
    pretendToBeVisual: true,
  });
  for (const name of replacedGlobals) {
    if (name in dom.window) {
      Object.defineProperty(globalThis, name, {
        configurable: true,
        value: dom.window[name as keyof typeof dom.window],
      });
    }
  }
  Object.defineProperties(globalThis, {
    getComputedStyle: { configurable: true, value: dom.window.getComputedStyle.bind(dom.window) },
    IS_REACT_ACT_ENVIRONMENT: { configurable: true, value: true },
  });
  const { createRoot } = await import('react-dom/client');
  root = createRoot(document.querySelector('#root')!);
});

afterEach(async () => {
  await act(async () => root.unmount());
  dom.window.close();
  for (const [name, descriptor] of originals) {
    if (descriptor) Object.defineProperty(globalThis, name, descriptor);
    else Reflect.deleteProperty(globalThis, name);
  }
});

it('shows the short bead number on the subtask row, keeps the native number without a bead, and still opens the subtask', async () => {
  const parent = issue({ id: 1, identifier: 'SENTINEL-1', title: 'Parent' });
  const beaded = issue({
    id: 2,
    sequenceNumber: 2,
    parentId: 1,
    identifier: 'SENTINEL-2',
    title: 'Beaded child',
    beadId: 'sentinel-prod-7729.21',
  });
  const plain = issue({
    id: 3,
    sequenceNumber: 3,
    parentId: 1,
    identifier: 'SENTINEL-3',
    title: 'Plain child',
    beadId: null,
  });

  const opened: number[] = [];
  const { TableRowSubtasks } = await import('./TableRowSubtasks');
  const { SubtasksProvider } = await import('../../context/useSubtasks');

  await act(async () =>
    root.render(
      <NextIntlClientProvider locale="en" messages={{ workItems }} timeZone="UTC">
        <SubtasksProvider issues={[parent, beaded, plain]} enabled>
          <TableRowSubtasks issueId={1} maps={maps} onOpenIssue={(id) => opened.push(id)} />
        </SubtasksProvider>
      </NextIntlClientProvider>,
    ),
  );

  const text = document.querySelector('#root')!.textContent ?? '';
  assert.ok(text.includes('7729.21'), `the beaded child shows its short number; got: ${text}`);
  assert.ok(!text.includes('SENTINEL-2'), 'the beaded child no longer shows the native number');
  assert.ok(text.includes('SENTINEL-3'), 'the child without a bead keeps the native number');

  // Native navigation: clicking the row still opens that subtask.
  const rows = [...document.querySelectorAll<HTMLElement>('#root button')].filter((b) =>
    (b.textContent ?? '').includes('Beaded child'),
  );
  assert.equal(rows.length, 1, 'exactly one subtask row for the beaded child');
  await act(async () => rows[0].click());
  assert.deepEqual(opened, [2], 'clicking the row opens the subtask it shows');
});
