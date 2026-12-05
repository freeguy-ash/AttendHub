// Pure grading calculation so unit tests can verify scoring without DB access
function computeGrades(questions, answers) {
  const given = new Map(answers.map((a) => [a.question_id, a.answer]));
  let total = 0;
  let marks = 0;
  const rows = [];
  for (const q of questions) {
    total += q.marks;
    if (!given.has(q.id)) continue;
    const answer = given.get(q.id);
    const correct = answer === q.correct_answer;
    if (correct) marks += q.marks;
    rows.push({ question_id: q.id, answer, is_correct: correct, marks_awarded: correct ? q.marks : 0 });
  }
  return { marks, total, rows };
}

module.exports = { computeGrades };
