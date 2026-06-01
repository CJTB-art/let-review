import assert from 'node:assert/strict';
import { autoMathifyNotes, texifyMathExpression } from '../src/lib/mathNotation.js';

function expectIncludes(name, actual, expectedParts) {
  for (const expected of expectedParts) {
    assert.ok(
      actual.includes(expected),
      `${name} expected to include ${JSON.stringify(expected)}.\nActual: ${actual}`,
    );
  }
}

function expectExcludes(name, actual, unexpectedParts) {
  for (const unexpected of unexpectedParts) {
    assert.equal(
      actual.includes(unexpected),
      false,
      `${name} expected not to include ${JSON.stringify(unexpected)}.\nActual: ${actual}`,
    );
  }
}

const expressionCases = [
  {
    name: 'subscripts',
    input: 'xsubp + ysub12',
    expected: ['x_{p}', 'y_{12}'],
  },
  {
    name: 'unicode subscripts',
    input: 'x₁ + y₂',
    expected: ['x_{1}', 'y_{2}'],
  },
  {
    name: 'superscripts',
    input: 'xsup2 + ysupn',
    expected: ['x^{2}', 'y^{n}'],
  },
  {
    name: 'frac function',
    input: 'frac(a,b)',
    expected: ['\\frac{a}{b}'],
  },
  {
    name: 'parenthesized slash fraction',
    input: 'xsubp = (p\\cdot xsub2 + q\\cdot xsub1) / (p+q)',
    expected: ['x_{p}', '\\frac{p\\cdot x_{2} + q\\cdot x_{1}}{p+q}'],
  },
  {
    name: 'square root',
    input: 'sqrt(a+b)',
    expected: ['\\sqrt{a+b}'],
  },
  {
    name: 'grouped powers',
    input: '(x-h)sup2 + (y-(-5))sup2 = 4sup2',
    expected: ['(x-h)^{2}', '(y-(-5))^{2}', '4^{2}'],
    unexpected: ['sup2'],
  },
  {
    name: 'greek letters',
    input: 'mu sigma theta pi alpha beta delta lambda phi omega',
    expected: ['\\mu ', '\\sigma ', '\\theta ', '\\pi ', '\\alpha ', '\\beta ', '\\delta ', '\\lambda ', '\\phi ', '\\omega '],
  },
  {
    name: 'operators',
    input: 'a\\cdot b ÷ c ≠ d ≈ e ≤ f ≥ g ± h → i ∞',
    expected: ['\\cdot ', '\\div ', '\\ne ', '\\approx ', '\\le ', '\\ge ', '\\pm ', '\\to ', '\\infty '],
  },
  {
    name: 'limit',
    input: 'lim(x→a)',
    expected: ['\\lim_{x\\to a}'],
  },
  {
    name: 'log base',
    input: 'logsubb(x)',
    expected: ['\\log_{b}\\left(x\\right)'],
  },
  {
    name: 'summation',
    input: 'sigma(i=1,n)',
    expected: ['\\sum_{i=1}^{n}'],
  },
  {
    name: 'integral',
    input: 'int(a,b)',
    expected: ['\\int_{a}^{b}'],
  },
  {
    name: 'absolute value',
    input: 'abs(x)',
    expected: ['\\left|x\\right|'],
  },
  {
    name: 'combinations',
    input: 'C(n,r) + P(n,r)',
    expected: ['{}_{n}C_{r}', '{}_{n}P_{r}'],
  },
  {
    name: 'numeric permutation expression',
    input: 'P(5,2)',
    expected: ['{}_{5}P_{2}'],
  },
  {
    name: 'point coordinates',
    input: 'P(4.8, 7.6)',
    expected: ['P(4.8, 7.6)'],
    unexpected: ['{}_{4.8}P_{7.6}'],
  },
  {
    name: 'vector',
    input: 'vec(a)',
    expected: ['\\vec{a}'],
  },
  {
    name: 'matrix',
    input: 'mat([a,b],[c,d])',
    expected: ['\\begin{bmatrix} a & b \\\\ c & d \\end{bmatrix}'],
  },
];

for (const testCase of expressionCases) {
  expectIncludes(testCase.name, texifyMathExpression(testCase.input), testCase.expected);
  if (testCase.unexpected) {
    expectExcludes(testCase.name, texifyMathExpression(testCase.input), testCase.unexpected);
  }
}

const notes = autoMathifyNotes(`Formula: xsubp = (p\\cdot xsub2 + q\\cdot xsub1) / (p+q)
         ysubp = (p\\cdot ysub2 + q\\cdot ysub1) / (p+q)

Given:
A(xsub1, ysub1) = (-1, 2), B(xsub2, ysub2) = (7, 14), p:q = 1:3

Solving for xsubp:
xsubp = (1\\cdot 7 + 3\\cdot (-1)) / (1+3) = (7-3)/4 = 4/4 = 1

Solving for ysubp:
ysubp = (1\\cdot 14 + 3\\cdot 2) / (1+3) = (14+6)/4 = 20/4 = 5`);

expectIncludes('notes conversion', notes, [
  'Formula:',
  'x_{p} &=',
  '\\frac{p\\cdot x_{2} + q\\cdot x_{1}}{p+q}',
  '\\frac{p\\cdot y_{2} + q\\cdot y_{1}}{p+q}',
  'Given:',
  'Solving for \\(\\displaystyle x_{p}\\):',
  'Solving for \\(\\displaystyle y_{p}\\):',
  '\\begin{aligned}',
  'x_{p} &=',
  'y_{p} &=',
  '\\frac{1\\cdot 7 + 3\\cdot (-1)}{1+3}',
  '\\frac{7-3}{4}',
  '\\frac{4}{4}',
  '\\frac{20}{4}',
]);

assert.equal(autoMathifyNotes('Solving for xsubp:'), 'Solving for \\(\\displaystyle x_{p}\\):');
assert.equal(autoMathifyNotes('Given:'), 'Given:');
expectIncludes(
  'inline question formula',
  autoMathifyNotes('The formula ((x₁+x₂)/2, (y₁+y₂)/2) is called the _____.'),
  ['The formula \\(\\displaystyle', 'x_{1}+x_{2}', 'y_{1}+y_{2}', '\\) is called the _____.'],
);
expectExcludes(
  'inline question formula',
  autoMathifyNotes('The formula ((x₁+x₂)/2, (y₁+y₂)/2) is called the _____.'),
  ['\\(\\displaystyle The formula'],
);
expectIncludes(
  'inline app frac formula',
  autoMathifyNotes('The formula frac(xsub1 + xsub2, 2), frac(ysub1 + ysub2, 2) is called _____.'),
  [
    'The formula \\(\\displaystyle \\frac{x_{1} + x_{2}}{2}\\), \\(\\displaystyle \\frac{y_{1} + y_{2}}{2}\\) is called _____.',
  ],
);
expectExcludes(
  'inline app frac formula',
  autoMathifyNotes('The formula frac(xsub1 + xsub2, 2), frac(ysub1 + ysub2, 2) is called _____.'),
  ['frac(', '\\(\\displaystyle The formula'],
);
expectIncludes(
  'inline prose equation and fraction',
  autoMathifyNotes('Use the slope-intercept equation of a line y = mx + b with slope of 2/3 and y-intercept -1.'),
  [
    'Use the slope-intercept equation of a line \\(\\displaystyle y = mx + b\\) with slope of \\(\\displaystyle \\frac{2}{3}\\) and y-intercept -1.',
  ],
);
expectExcludes(
  'inline prose equation and fraction',
  autoMathifyNotes('Use the slope-intercept equation of a line y = mx + b with slope of 2/3 and y-intercept -1.'),
  ['\\(\\displaystyle Use the slope-intercept'],
);
expectIncludes(
  'inline prose full equation',
  autoMathifyNotes('The equation Axsup2 + Aysup2 + Dx + Ey + F = 0 is a:'),
  [
    'The equation \\(\\displaystyle Ax^{2} + Ay^{2} + Dx + Ey + F = 0\\) is a:',
  ],
);
expectExcludes(
  'inline prose full equation',
  autoMathifyNotes('The equation Axsup2 + Aysup2 + Dx + Ey + F = 0 is a:'),
  ['Axsup2', 'Aysup2', '\\(\\displaystyle The equation'],
);
expectIncludes(
  'inline prose numeric coefficient equation',
  autoMathifyNotes('What conic section is represented by 4xsup2 - ysup2 + 8x + 4y = 15?'),
  ['represented by \\(\\displaystyle 4x^{2} - y^{2} + 8x + 4y = 15\\)?'],
);
expectExcludes(
  'inline prose numeric coefficient equation',
  autoMathifyNotes('What conic section is represented by 4xsup2 - ysup2 + 8x + 4y = 15?'),
  ['4xsup2', 'ysup2', '\\(\\displaystyle What conic'],
);
expectIncludes(
  'inline prose hyperbola equation',
  autoMathifyNotes('Find the standard equation of the hyperbola 25xsup2 - 9ysup2 - 225 = 0.'),
  ['hyperbola \\(\\displaystyle 25x^{2} - 9y^{2} - 225 = 0\\).'],
);
expectIncludes(
  'inline prose compact velocity function',
  autoMathifyNotes('The distance a body travels is defined by x(t) = 18t + 9tsup2. What is its velocity at t = 3?'),
  ['defined by \\(\\displaystyle x(t) = 18t + 9t^{2}\\).', 'velocity at \\(\\displaystyle t = 3\\)?'],
);
expectExcludes(
  'inline prose compact velocity function',
  autoMathifyNotes('The distance a body travels is defined by x(t) = 18t + 9tsup2. What is its velocity at t = 3?'),
  ['9tsup2', '\\(\\displaystyle The distance'],
);
expectIncludes(
  'inverse trig notation',
  autoMathifyNotes('If y = tansup(-1)(ln(x)), find dy/dx at x = 1/e.'),
  ['\\tan^{-1}', '\\ln', '\\frac{dy}{dx}', '\\frac{1}{e}'],
);
expectExcludes(
  'inverse trig notation',
  autoMathifyNotes('If y = tansup(-1)(ln(x)), find dy/dx at x = 1/e.'),
  ['tansup', '\\(\\displaystyle If y'],
);
expectIncludes(
  'integral compact bounds',
  autoMathifyNotes('Evaluate: ∫ from0to1of frac(3x, e^x) dx.'),
  ['Evaluate:', '\\int_{0}^{1}', '\\frac{3x}{e^{x}}'],
);
expectExcludes(
  'integral compact bounds',
  autoMathifyNotes('Evaluate: ∫ from0to1of frac(3x, e^x) dx.'),
  ['from0to1of'],
);
expectIncludes(
  'integral pi bound compact of',
  autoMathifyNotes('Evaluate: ∫ from0to pi/4 ofx cos(4x) dx.'),
  ['Evaluate:', '\\int_{0}^{\\frac{\\pi}{4}}', 'x \\cos\\left(4x\\right) dx'],
);
expectExcludes(
  'integral pi bound compact of',
  autoMathifyNotes('Evaluate: ∫ from0to pi/4 ofx cos(4x) dx.'),
  ['from0to', 'ofx'],
);
expectIncludes(
  'choice grouped power formula',
  autoMathifyNotes('(x-h)sup2 + (y-k)sup2 = rsup2'),
  ['\\begin{aligned}(x-h)^{2} + (y-k)^{2} &= r^{2}\\end{aligned}'],
);
expectExcludes(
  'choice grouped power formula',
  autoMathifyNotes('(x-h)sup2 + (y-k)sup2 = rsup2'),
  ['sup2', 'rsup2'],
);
expectIncludes(
  'inline prose grouped power formula',
  autoMathifyNotes('The standard form is (x-h)sup2 + (y-k)sup2 = rsup2.'),
  ['The standard form is \\(\\displaystyle (x-h)^{2} + (y-k)^{2} = r^{2}\\).'],
);
expectExcludes(
  'inline prose grouped power formula',
  autoMathifyNotes('The standard form is (x-h)sup2 + (y-k)sup2 = rsup2.'),
  ['sup2', 'rsup2', '\\(\\displaystyle The standard form'],
);
const groupedPowerNotes = autoMathifyNotes(`Solving:
(x - 3)sup2 + (y - (-5))sup2 = 4sup2

expand (x - 3)sup2:
xsup2 - 6x + 9
expand (y + 5)sup2:
ysup2 + 10y + 25
combine:
xsup2 + ysup2 - 6x + 10y + 18 = 0

Answer: xsup2 + ysup2 - 6x + 10y + 18 = 0`);

expectIncludes('grouped power notes', groupedPowerNotes, [
  'Solving:',
  '(x - 3)^{2} + (y - (-5))^{2} &= 4^{2}',
  'expand \\(\\displaystyle (x - 3)^{2}\\):',
  'expand \\(\\displaystyle (y + 5)^{2}\\):',
  'x^{2} - 6x + 9',
  'y^{2} + 10y + 25',
  'x^{2} + y^{2} - 6x + 10y + 18 &= 0',
  'Answer: \\(\\displaystyle x^{2} + y^{2} - 6x + 10y + 18 = 0\\)',
]);
expectExcludes('grouped power notes', groupedPowerNotes, ['sup2', 'xsup2', 'ysup2', '4sup2']);
const circleExplanation = autoMathifyNotes(`The general form of a circle is:
Axsup2 + Aysup2 + Dx + Ey + F = 0
which simplifies to:
xsup2 + ysup2 + Dx + Ey + F = 0
when A = 1.`);

expectIncludes('circle explanation formulas', circleExplanation, [
  'The general form of a circle is:',
  '\\begin{aligned}Ax^{2} + Ay^{2} + Dx + Ey + F &= 0\\end{aligned}',
  '\\begin{aligned}x^{2} + y^{2} + Dx + Ey + F &= 0\\end{aligned}',
  'when \\(\\displaystyle A = 1\\).',
]);
expectExcludes('circle explanation formulas', circleExplanation, [
  'Axsup2',
  'Aysup2',
  'xsup2',
  'ysup2',
  '\\(\\displaystyle The general form',
  '\\(\\displaystyle which simplifies',
]);
expectIncludes(
  'geometry point label',
  autoMathifyNotes('Find the equation of a line parallel to y = -1/4x - 1 and passing through P(8, 3).'),
  ['passing through \\(\\displaystyle P(8, 3)\\)'],
);
expectExcludes(
  'geometry point label',
  autoMathifyNotes('Find the equation of a line parallel to y = -1/4x - 1 and passing through P(8, 3).'),
  ['{}_{8}P_{3}'],
);
expectIncludes(
  'standalone permutation stays permutation',
  autoMathifyNotes('Evaluate P(8, 3).'),
  ['{}_{8}P_{3}'],
);
assert.equal(
  autoMathifyNotes('Find the equation of the line with x-intercept 2 and y-intercept -1.'),
  'Find the equation of the line with x-intercept 2 and y-intercept -1.',
);
assert.equal(
  autoMathifyNotes('Find the equation of a line where x-intercept is 2 and y-intercept is 2.'),
  'Find the equation of a line where x-intercept is 2 and y-intercept is 2.',
);
expectIncludes(
  'feedback formula',
  autoMathifyNotes('Using the section formula: P = ((-1+1*(7+1)/4+(-1)), ...) → P = (-1+1/4*(8), 2+1/4*(12)) = (-1+2, 2+3) = (1,5).'),
  ['Using the section formula:', '\\begin{aligned}', 'P &=', '\\frac{1}{4}', '\\to'],
);
expectExcludes('point answer', autoMathifyNotes('Answer: P(4.8, 7.6)'), ['{}_{4.8}P_{7.6}']);
expectIncludes('integer point answer', autoMathifyNotes('Answer: A - P(1, 5)'), ['P(1, 5)']);
expectExcludes('integer point answer', autoMathifyNotes('Answer: A - P(1, 5)'), ['{}_{1}P_{5}']);

const distanceNotes = autoMathifyNotes(`Formula used:
d = frac(abs(Axsub0 + Bysub0 + C), sqrt(Asup2 + Bsup2))
Given:
line: 4x - 3y + 5 = 0
point (xsub0, ysub0) = (2, 1)
Solving for d:
d = frac(abs(4*2 + (-3)*1 + 5), sqrt(4sup2 + (-3)sup2))`);

expectIncludes('distance formula notes', distanceNotes, [
  'Formula used:',
  'd &=',
  '\\frac{\\left|Ax_{0} + By_{0} + C\\right|}{\\sqrt{A^{2} + B^{2}}}',
  'line:',
  '4x - 3y + 5 &= 0',
  'point \\(\\displaystyle (x_{0}, y_{0}) = (2, 1)\\)',
  '\\frac{\\left|4\\cdot 2 + (-3)\\cdot 1 + 5\\right|}{\\sqrt{4^{2} + (-3)^{2}}}',
]);

assert.equal(/frac\(|sqrt\(|Axsub0|Bysub0|Asup2|Bsup2/.test(distanceNotes), false, distanceNotes);
assert.equal(/frac\(|sqrt\(|logsub|mat\(|xsub[0-9]|ysub[0-9]|xsubp|ysubp/.test(notes), false, notes);

console.log('Math notation renderer tests passed.');
