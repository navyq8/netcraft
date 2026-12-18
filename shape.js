'use strict';

// Independent teaching notation. A width is the number of units in one layer.
function parseWidths(source) {
  if (typeof source !== 'string') throw new TypeError('Expected a string');
  if (source.length > 160) throw new RangeError('Use at most 160 characters');
  const widths = [];
  let offset = 0;
  function fail(message) {
    const error = new SyntaxError('Column ' + (offset + 1) + ' — ' + message);
    error.offset = offset;
    throw error;
  }
  function skipSpaces() {
    while (offset < source.length && /\s/.test(source[offset])) offset++;
  }

  for (;;) {
    skipSpaces();
    const match = /^[0-9]+/.exec(source.slice(offset));
    if (!match) fail('Expected a positive integer width');
    const width = Number(match[0]);
    if (width < 1 || width > 65536) fail('Width must be between 1 and 65,536');
    if (widths.length === 8) fail('This inspector supports up to eight widths');
    widths.push(width);
    offset += match[0].length;
    skipSpaces();
    if (offset === source.length) break;
    if (!source.startsWith('->', offset)) fail('Separate widths with ->');
    offset += 2;
  }
  if (widths.length < 2) fail('Include an output width, for example -> 2');
  return widths;
}

function analyze(source) {
  const widths = parseWidths(source);
  const layers = widths.slice(1).map((to, i) => {
    const from = widths[i];
    const weights = from * to;
    return { from, to, weights, biases: to, parameters: weights + to };
  });
  const parameters = layers.reduce((sum, layer) => sum + layer.parameters, 0);
  const macs = layers.reduce((sum, layer) => sum + layer.weights, 0);
  return { widths, layers, parameters, macs, fp32Bytes: parameters * 4 };
}

// Render only validated numeric widths, with a fixed ceiling on graph complexity.
function diagram(source) {
  const { widths, parameters } = analyze(source);
  const last = widths.length - 1;
  const x = i => 72 + i * 756 / last;
  const y = (j, n) => 149 + (j - (n - 1) / 2) * 24;
  const points = widths.map((w, i) => {
    const n = Math.min(w, 8);
    return Array.from({ length: n }, (_, j) => [x(i), y(j, n)]);
  });
  const edges = [];
  const nodes = [];
  const labels = [];
  for (let i = 0; i <= last; i++) {
    const color = i === last ? '#ffc177' : i === 0 ? '#92bfff' : '#71e5cf';
    for (const [a, b] of points[i]) {
      for (const [c, d] of points[i + 1] || []) edges.push('M' + a + ',' + b + 'L' + c + ',' + d);
      nodes.push('<circle cx="' + a + '" cy="' + b + '" r="6.5" fill="' + color + '"/>');
    }
    const label = i === 0 ? 'INPUT' : i === last ? 'OUTPUT' : 'HIDDEN ' + i;
    labels.push('<text x="' + x(i) + '" y="32" fill="' + color + '">' + label + '</text>');
    labels.push('<text x="' + x(i) + '" y="284" font-size="19" fill="#f3f6fd">' +
      widths[i].toLocaleString('en-US') + '</text>');
  }
  const note = widths.some(w => w > 8) ? ' · Up to 8 dots per layer' : '';
  return [
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 344" role="img">',
    '<title>Dense network with layer widths ' + widths.join(', ') + ' and ' + parameters + ' parameters</title>',
    '<rect width="900" height="344" rx="15" fill="#0c192d"/>',
    '<path d="' + edges.join(' ') + '" fill="none" stroke="#7fcde5" stroke-opacity=".31" stroke-width="1.4"/>',
    ...nodes,
    '<g font-family="ui-monospace, monospace" text-anchor="middle" font-size="13">',
    ...labels,
    '<text x="450" y="322" font-size="15" fill="#b3c2d5">' + parameters.toLocaleString('en-US') +
      ' parameters' + note + '</text>',
    '</g></svg>'
  ].join('\n');
}

if (typeof module !== 'undefined') {
  module.exports = { parseWidths, analyze, diagram };
  if (require.main === module) {
    const args = process.argv.slice(2);
    const svg = args[0] === '--svg';
    if (svg) args.shift();
    const spec = args.length ? args.join(' ') : '4 -> 8 -> 6 -> 2';
    try {
      console.log(svg ? diagram(spec) : JSON.stringify(analyze(spec), null, 2));
    } catch (error) {
      console.error(error.message);
      process.exitCode = 1;
    }
  }
}
