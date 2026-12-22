// The first two vectors contain the training mean and scale. Dense layers
// are output-major with the bias after the weights for each output.
function dense(input, layer, last) {
  const output = [];
  for (let i = 0; i < layer.length; ) {
    let z = 0;
    for (const x of input) z += x * layer[i++];
    z += layer[i++];
    output.push(last ? 1 / (1 + Math.exp(-z)) : Math.tanh(z));
  }
  return output;
}

/** @param {number[]} features @param {number[][][]} weights */
export function scoreAttack(features, weights) {
  const values = features.map(Math.asinh);
  let sum = 0,
    squares = 0;
  for (const [center, scale, first, second, last] of weights) {
    if (values.length !== center.length) throw new Error("Drop feature count changed");
    const x = values.map((v, i) => Math.min(3, Math.max(-3, (v - center[i]) / scale[i])));
    const [p] = dense(dense(dense(x, first, false), second, false), last, true);
    sum += p;
    squares += p * p;
  }
  const mean = sum / weights.length;
  return { mean, deviation: Math.sqrt(Math.max(0, squares / weights.length - mean * mean)) };
}
