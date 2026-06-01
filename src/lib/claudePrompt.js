const CLAUDE_IMPORT_PROMPT = `Use the PDF, image, or images uploaded in this chat as the primary source for the topics, facts, and problems. If multiple files or images are uploaded together, combine their content into one import file. Shape the questions like original LET/BLEPT reviewer items based on publicly known recent LET/BLEPT patterns, PRC coverage, and teacher licensure competencies. Do not copy leaked, recalled, or protected actual board-exam questions.

Create a downloadable JSON file for the answer. Put the import data in that file instead of giving a normal plain-text response. If a file attachment is not available, return only the raw JSON content, with no markdown fence and no extra explanation.

Use this exact schema:
{
  "version": 1,
  "problems": [
    {
      "category": "Math Major",
      "question": "Question text. Use \\n inside this string for passages, Roman numeral statements, or multi-line situations.",
      "choices": ["Choice text only", "Choice text only", "Choice text only", "Choice text only"],
      "correctIndex": 0,
      "explanation": "Display-ready feedback. For formula/computation items, use only: Formula used: [formula or method name]."
    }
  ]
}

Rules:
- Create challenging original LET/BLEPT multiple-choice review problems from the uploaded reviewer content.
- If the uploaded source is already a problem set, convert every readable problem into JSON. Do not summarize, sample, skip, combine, or leave behind even one readable problem.
- Cover every distinct readable question, worked example, definition, theorem, procedure, or problem shown in the source.
- Answer-key accuracy is the highest priority. Every correctIndex must be deliberately chosen after solving or verifying the item. Never use correctIndex 0 as a placeholder, default, or guess.
- If the source already has answer keys, final answers, or worked solutions, verify them against the question and choices before using them. If the source key conflicts with the actual solution, use the actually correct choice and make the item internally consistent.
- If no answer key is present, solve each item carefully before choosing the correctIndex. For computation items, privately compute the final answer first, compare it against all four choices, then set correctIndex to the matching choice.
- Do not stop at a sample count or shorten the set; the problems array should contain as many questions as are needed to cover the full source content.
- Carefully transcribe readable handwriting. Do not omit handwritten, faint, or messy items if they can reasonably be read.
- Use app-friendly math notation in question and choice text when math appears: xsub1, ysub2, xsubp for subscripts; xsup2 for powers; frac(a,b) for fractions; sqrt(expr) for roots; logsubb(x) for logs; C(n,r), P(n,r) for combinations/permutations. Do not use LaTeX delimiters or markdown.
- Use recent LET/BLEPT-style item construction: test understanding, application, analysis, and judgment, not only memorization.
- Include a healthy variety of multiple-choice formats whenever the source content allows:
  - Situational or classroom-based questions, especially for ProfEd.
  - Fill-in-the-blank or cloze questions where the learner selects the missing concept, term, method, law, word, or phrase.
  - Negative stems such as "Which is NOT...", "Which is EXCEPT...", "Which is least appropriate...", or "Which should be avoided...".
  - Roman numeral statement-set questions using I, II, III, IV, with choices such as "I and II only" or "I, II, and III".
  - Best-answer, sequence/order, cause-and-effect, interpretation, computation, scenario judgment, and problem-solving items.
- For fill-in-the-blank items, use a clear blank such as "_____" in the question text.
- For Roman numeral or multi-statement items, put each statement on its own line inside the question string using \\n, for example "Which statements are correct?\\nI. ...\\nII. ...\\nIII. ...\\nIV. ...".
- Do not include A., B., C., or D. prefixes in the choices because the app adds the choice letters automatically.
- When the source has enough material, avoid making more than two consecutive items with the same format.
- For Math Major, prioritize computation, proof reasoning, theorem application, interpretation of graphs/figures, problem-solving strategies, and common LET math traps.
- For ProfEd, prioritize authentic teaching situations: learner development, classroom management, assessment, curriculum, pedagogy, learning theories, educational laws, ethics, inclusion, and teacher decision-making.
- For GenEd, include reasoning-heavy items when possible: reading comprehension, grammar, math problem solving, science reasoning, social studies/civics, values/GMRC, Filipino, MAPEH, TLE, and real-life application.
- Use only "Math Major", "GenEd", or "ProfEd" for category.
- Each problem must have exactly four choices.
- correctIndex must be zero-based: 0 for A, 1 for B, 2 for C, 3 for D.
- correctIndex must point to the choice that is actually correct, not merely the first plausible choice. Check for off-by-one errors: A=0, B=1, C=2, D=3.
- Make every item have one clearly best answer. Avoid vague, duplicated, or trivially obvious choices.
- For Math Major computation items, all numeric/symbolic choices must be checked. Do not mark an answer correct unless substituting, simplifying, or applying the formula confirms that exact choice.
- If none of the four choices matches the solved answer, rewrite the choices so exactly one choice is correct. If more than one choice is correct, rewrite the duplicates or ambiguity.
- For generated items, build the correct answer first, then create distractors around common mistakes. After shuffling choices, update correctIndex to the new position of the correct answer.
- Explanation field rules:
  - Keep explanation display-ready plain text. Do not put worked solutions, long equations, step-by-step computation, LaTeX, markdown, or multi-line derivations in explanation.
  - For Math Major or any computation/formula item, explanation must only identify the formula, theorem, or method used, for example "Formula used: Midpoint formula.", "Formula used: Section formula.", "Formula used: Pythagorean theorem.", or "Formula used: None." Do not include the substitution or final calculation there.
  - For GenEd and ProfEd conceptual items, use one short plain-language reason why the answer is best, with no math rendering needed.
  - If a GenEd/ProfEd item uses a formula or rule, still use the same short format: "Formula used: [formula/rule name]."
- Before finalizing the file, privately quality-check every item using this audit:
  - Solve or verify the item independently.
  - Confirm the exact correct choice text.
  - Confirm correctIndex matches that choice using zero-based indexing.
  - Confirm the explanation does not contradict the answer.
  - Confirm all distractors are plausible but clearly wrong.
  - Confirm the item does not depend on unsupported facts.
- Rewrite or remove any item whose answer cannot be verified from the source content plus standard LET/BLEPT-aligned knowledge. Do not include uncertain items.
- Keep wording faithful to the source content, but rewrite into LET/BLEPT-style stems when that makes the question more useful and challenging. Clean up OCR mistakes.
- Keep explanations brief and helpful, but never put full worked solutions in explanation.
- Do not add unsupported facts. Use outside LET/BLEPT knowledge only for question structure, difficulty, and realistic scenario framing, not to contradict the source content.`;

export function buildClaudeProblemPrompt({ pdfTitle, pdfPath, category, topics = [] } = {}) {
  const jsonName = String(pdfPath || 'reviewer.pdf').replace(/\.pdf$/i, '.json').split('/').pop();
  const topicLine = topics.length ? `Focus topics: ${topics.join(', ')}` : 'Focus topics: infer from the uploaded reviewer content.';
  const categoryLine = category ? `Use category: ${category}` : 'Use the category that best matches the source: Math Major, GenEd, or ProfEd.';

  return `I am preparing a practice set for my LET Review Board app.

Reviewer title: ${pdfTitle || 'Untitled reviewer'}
Reviewer path: ${pdfPath || 'No path provided'}
Output filename I will upload back into the app: ${jsonName}
${categoryLine}
${topicLine}

${CLAUDE_IMPORT_PROMPT}`;
}
