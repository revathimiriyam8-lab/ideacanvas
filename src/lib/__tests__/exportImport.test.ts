import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { BUILT_IN_TEMPLATES, createBoardFromTemplate } from '../../data/templates';
import { parseImportedBoardJson } from '../exportImport';

describe('ideacanvas JSON import/export', () => {
  it('parses a serialized board JSON back into a Board object', () => {
    const board = createBoardFromTemplate('user-1', BUILT_IN_TEMPLATES[0], {
      title: 'Exported Board',
    });
    const json = JSON.stringify(board);
    const parsed = parseImportedBoardJson(json, 'user-2');
    assert.equal(parsed.userId, 'user-2');
    assert.equal(parsed.nodes.length, board.nodes.length);
    assert.equal(parsed.edges.length, board.edges.length);
  });
});
