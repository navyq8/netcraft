'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { analyze, parseWidths, diagram } = require('./shape');

test('whitespace is optional around arrows', () => {
  assert.deepEqual(parseWidths(' 4-> 8 ->6\t-> 2 '), [4, 8, 6, 2]);
});

test('weights, bias terms, MACs and FP32 storage are separate', () => {
  const { layers, parameters, macs, fp32Bytes } = analyze('4 -> 8 -> 6 -> 2');
  assert.deepEqual(layers.map(l => l.parameters), [40, 54, 14]);
  assert.deepEqual([parameters, macs, fp32Bytes], [108, 92, 432]);
});

test('a network with no hidden layers has one affine map', () => {
  assert.deepEqual(analyze('1->1').layers, [
    { from: 1, to: 1, weights: 1, biases: 1, parameters: 2 }
  ]);
});

test('marks the unexpected character or missing width', () => {
  for (const [source, offset] of [['', 0], ['5', 1], ['3 -> ', 5], ['3 x 2', 2],
    ['3 -> -1', 5], ['3 -> 0', 5], ['4 -> 1.5', 6], ['3 -> 65537', 5]]) {
    assert.throws(() => parseWidths(source), e => e instanceof SyntaxError && e.offset === offset);
  }
});

test('bounds the input and the rendering cost', () => {
  assert.throws(() => analyze('1->'.repeat(8) + '2'), /eight widths/);
  assert.throws(() => analyze(' '.repeat(161)), RangeError);
  assert.throws(() => diagram('1 -> 2<script>'), SyntaxError);
  const large = Array(8).fill('65536').join('->');
  assert.equal(analyze(large).parameters, 7 * 65537 * 65536);
  assert.equal(diagram(large).match(/<circle /g).length, 64);
});

test('the README diagram matches the CLI default', () => {
  const expected = fs.readFileSync(path.join(__dirname, 'network.svg'), 'utf8').trim();
  assert.equal(diagram('4 -> 8 -> 6 -> 2'), expected);
});
