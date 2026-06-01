export const LET_DATE       = new Date('2026-09-20T00:00:00');
export const REVIEW_START   = new Date('2026-05-27T00:00:00');

export const CATEGORIES = ['Math Major', 'ProfEd', 'GenEd', 'Free'];

export const CAT_KEY = {
  'Math Major': 'math',
  'ProfEd':     'profed',
  'GenEd':      'gened',
  'Free':       'free',
};

export const MATH_SUBTOPICS = [
  'Number Theory', 'Algebra', 'Advanced Algebra', 'Linear Algebra',
  'Analytic Geometry', 'Plane & Solid Geometry', 'Trigonometry',
  'Statistics & Probability', 'Calculus (Differential)', 'Calculus (Integral)',
  'Discrete Mathematics', 'Problem Solving Strategies',
];

export const PROFED_SUBTOPICS = [
  'Child & Adolescent Development', 'The Teaching Profession',
  'Curriculum Development', 'Principles of Teaching 1',
  'Principles of Teaching 2', 'Facilitating Learning',
  'Assessment of Learning 1', 'Assessment of Learning 2',
  'Social Dimensions of Education', 'Historical & Legal Foundations',
  'Field Study Concepts', 'Educational Technology',
];

export const GENED_SUBTOPICS = [
  'English (Communication Arts)', 'Filipino', 'Science', 'Social Studies',
  'Mathematics (Basic)', 'MAPEH', 'Values Education / GMRC',
  'Technology & Home Economics',
];

export const SUBTOPICS_BY_CAT = {
  'Math Major': MATH_SUBTOPICS,
  'ProfEd':     PROFED_SUBTOPICS,
  'GenEd':      GENED_SUBTOPICS,
  'Free':       ['Free', 'Light Review / Rest'],
};

export const REVIEWERS_PATH   = '/reviewers/';
export const MANIFEST_URL     = '/reviewers/manifest.json';
export const PASSING_SCORE    = 75;

export const MOCK_CATS = ['Math Major', 'ProfEd', 'GenEd'];
