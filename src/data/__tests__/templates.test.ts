import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  BUILT_IN_TEMPLATES,
  cloneNodes,
  cloneEdges,
  createBoardFromTemplate,
} from '../templates';

describe('ideacanvas templates', () => {
  it('provides built-in diagram templates', () => {
    assert.ok(BUILT_IN_TEMPLATES.length > 0);
  });

  it('clones nodes and edges without mutating originals', () => {
    const template = BUILT_IN_TEMPLATES[0];
    const clonedNodes = cloneNodes(template.nodes);
    const clonedEdges = cloneEdges(template.edges);
    assert.equal(clonedNodes.length, template.nodes.length);
    assert.equal(clonedEdges.length, template.edges.length);
    assert.notEqual(clonedNodes, template.nodes);
  });

  it('creates a board from a template with custom overrides', () => {
    const template = BUILT_IN_TEMPLATES[0];
    const board = createBoardFromTemplate('user-1', template, {
      title: 'Custom Test Board',
    });
    assert.equal(board.userId, 'user-1');
    assert.equal(board.title, 'Custom Test Board');
    assert.equal(board.nodes.length, template.nodes.length);
  });
});
