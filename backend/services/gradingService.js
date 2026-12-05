const supabase = require('../config/supabase');
const { unwrap } = require('../utils/db');
const { computeGrades } = require('../utils/grading');

// Marks are ALWAYS computed here from the correct answers in the database.
// The browser never sends marks, so they cannot be edited.
async function gradeSession(sessionId, testId) {
  const questions = unwrap(await supabase.from('questions').select('id, correct_answer, marks').eq('test_id', testId));
  const answers = unwrap(await supabase.from('answers').select('question_id, answer').eq('test_session_id', sessionId));
  const { marks, total, rows: graded } = computeGrades(questions, answers);
  const rows = graded.map((r) => ({ test_session_id: sessionId, ...r }));
  if (rows.length) unwrap(await supabase.from('answers').upsert(rows, { onConflict: 'test_session_id,question_id' }));
  return { marks, total };
}

module.exports = { computeGrades, gradeSession };
