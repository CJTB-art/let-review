import { autoMathifyNotes } from '../src/lib/mathNotation.js';

const samples = [
  'Find the first derivative of f(x) = frac(sin (x), 1 + cos (x)).',
  'If y = tansup(-1)(ln (x)), find dy/dx at x = frac(1,e).',
  'If y = tansup(-1)(ln (x)), find dy/dx at x = 1/e.',
  'Find dy/dx if y = frac(xsup2 + 1, sqrt(x)).',
  'Find f(x) = frac(sin(x), 1 + cos(x)).',
];

for (const sample of samples) {
  console.log('---');
  console.log(autoMathifyNotes(sample));
}
