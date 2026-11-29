import { test } from 'node:test';
import assert from 'node:assert/strict';
import { applyHistory } from './history.js';

test('tracks renames, removals and reappearance', () => {
    let s = applyHistory(null, [{ id: '1', name: 'A' }, { id: '2', name: 'B' }], 't0');
    assert.deepEqual(s.banks[0], { id: '1', name: 'A', previousNames: [] });

    s = applyHistory(s, [{ id: '1', name: 'A2' }, { id: '2', name: 'B' }], 't1');
    assert.deepEqual(s.banks[0].previousNames, ['A']);

    s = applyHistory(s, [{ id: '2', name: 'B' }], 't2');
    assert.deepEqual(s.removedBanks, [{ id: '1', name: 'A2', previousNames: ['A'], removedAt: 't2' }]);

    s = applyHistory(s, [{ id: '2', name: 'B' }], 't3');
    assert.equal(s.removedBanks[0].removedAt, 't2', 'removedAt is not bumped on later runs');

    s = applyHistory(s, [{ id: '1', name: 'A3' }, { id: '2', name: 'B' }], 't4');
    assert.deepEqual(s.removedBanks, []);
    assert.deepEqual(s.banks[0], { id: '1', name: 'A3', previousNames: ['A', 'A2'] });

    s = applyHistory(s, [{ id: '1', name: 'A' }, { id: '2', name: 'B' }], 't5');
    assert.deepEqual(s.banks[0].previousNames, ['A2', 'A3'], 'current name is never listed');
});
