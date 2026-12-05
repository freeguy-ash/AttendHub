const test = require('node:test');
const assert = require('node:assert/strict');

const { toCsv } = require('../utils/csvExport');
const generateCode = require('../utils/generateCode');
const { computeGrades } = require('../utils/grading');
const { timeStatus } = require('../utils/time');

test('toCsv escapes commas, quotes, and neutralizes spreadsheet formula prefixes', () => {
  const rows = [
    { roll: '22CS001', name: '=CMD()', note: 'Hello, "World"' },
    { roll: '22CS002', name: '+SUM(A1)', note: null },
  ];
  const csv = toCsv(rows, [
    { key: 'roll', label: 'Roll No' },
    { key: 'name', label: 'Name' },
    { key: 'note', label: 'Note' },
  ]);
  const lines = csv.split('\n');
  assert.equal(lines[0], 'Roll No,Name,Note');
  assert.equal(lines[1], '22CS001,\'=CMD(),"Hello, ""World"""');
  assert.equal(lines[2], '22CS002,\'+SUM(A1),');
});

test('generateCode returns 6 unambiguous uppercase alphanumeric characters', () => {
  for (let i = 0; i < 50; i++) {
    const code = generateCode(6);
    assert.equal(code.length, 6);
    assert.match(code, /^[A-HJ-NP-Z2-9]{6}$/);
  }
});

test('computeGrades calculates total marks, partial credit, and unanswered questions accurately', () => {
  const questions = [
    { id: 'q1', correct_answer: 'extends', marks: 2 },
    { id: 'q2', correct_answer: 'True', marks: 1 },
    { id: 'q3', correct_answer: 'HashSet', marks: 3 },
  ];
  const answers = [
    { question_id: 'q1', answer: 'extends' },
    { question_id: 'q2', answer: 'False' },
  ];
  const result = computeGrades(questions, answers);
  assert.equal(result.total, 6);
  assert.equal(result.marks, 2);
  assert.equal(result.rows.length, 2);
  assert.deepEqual(result.rows[0], { question_id: 'q1', answer: 'extends', is_correct: true, marks_awarded: 2 });
  assert.deepEqual(result.rows[1], { question_id: 'q2', answer: 'False', is_correct: false, marks_awarded: 0 });
});

test('timeStatus classifies upcoming, active, and expired test windows deterministically', () => {
  const window = {
    start_time: '2026-05-01T10:00:00.000Z',
    expiry_time: '2026-05-01T11:00:00.000Z',
  };
  assert.equal(timeStatus(window, Date.parse('2026-05-01T09:59:59.000Z')), 'upcoming');
  assert.equal(timeStatus(window, Date.parse('2026-05-01T10:30:00.000Z')), 'active');
  assert.equal(timeStatus(window, Date.parse('2026-05-01T11:00:01.000Z')), 'expired');
});
