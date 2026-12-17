import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { BUILT_IN_TEMPLATES, createBoardFromTemplate } from '../../data/templates';
import { buildVectorSvgFromBoard } from '../exportImport';

describe('ideacanvas SVG export', () => {
  it('builds valid SVG markup from a board', () => {
    const board = createBoardFromTemplate('user-1', BUILT_IN_TEMPLATES[0]);
    const svg = buildVectorSvgFromBoard(board);
    assert.ok(svg.includes('<svg'));
    assert.ok(svg.includes('</svg>'));
  });
});
