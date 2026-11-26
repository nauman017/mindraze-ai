import type { Chapter, Subject } from "./study";

export function localTutor(question: string, subject: Subject, chapter: Chapter | undefined, difficulty: string) {
  const text = question.trim();
  if (subject === "Mathematics") {
    const equation = text.toLowerCase().replace(/^(?:solve|find x in)\s*:?\s*/, "").replace(/[−–]/g, "-").replace(/\s+/g, "").replace(/[?.]$/, "");
    const match = equation.match(/^([+-]?\d{0,7})x([+-]\d{1,7})?=([+-]?\d{1,7})$/);
    if (match) {
      const coefficient = Number(match[1] === "" || match[1] === "+" ? 1 : match[1] === "-" ? -1 : match[1]);
      const constant = Number(match[2] ?? 0);
      const right = Number(match[3]);
      const remaining = right - constant;
      if (!coefficient) return right === constant ? "Both sides are equal for every value of x, so there are infinitely many solutions." : "The x term is zero and the two constants are different. There is no solution.";
      const solution = remaining / coefficient;
      const answer = Number.isInteger(solution) ? String(solution) : remaining + "/" + coefficient + " (about " + solution.toFixed(3) + ")";
      const first = constant ? "1. " + (constant < 0 ? "Add " : "Subtract ") + Math.abs(constant) + " on both sides to isolate the x term. This gives " + coefficient + "x = " + remaining + "." : "1. The x term is already isolated: " + coefficient + "x = " + remaining + ".";
      return first + "\n2. Divide both sides by " + coefficient + " to get x = " + answer + ".\n3. Substitute your value into the original equation to check that the left side equals " + right + ".";
    }
    if (/practice|quiz|exercise/.test(text.toLowerCase())) {
      if (chapter?.topic === "Triangles") return "Practice: Two angles in a triangle are 47° and 68°. Find the third angle and explain which property you used.";
      if (chapter?.topic === "Mean and median") return "Practice: Find the mean and median of 3, 6, 6, 9 and 16. Explain why the results differ.";
      if (chapter?.topic === "Like terms") return "Practice: Simplify 6x + 2y − 3x + 5y. Explain which terms you grouped.";
      if (!chapter || chapter.topic === "Equations") return difficulty === "Challenging" ? "Practice: Solve 7x − 9 = 26. Show the operation used on both sides at each step." : "Practice: Solve 2x + 3 = 13. Start by isolating the x term.";
    }
  } else if (subject === "English") {
    if (/practice|quiz|exercise/.test(text.toLowerCase())) {
      if (chapter?.topic === "Writing") return "Write a short paragraph about a useful school habit. Include a topic sentence, an example, and a final sentence that connects the example to your point.";
      if (chapter?.topic === "Reading") return "Read: “Sara carried an umbrella after seeing dark clouds. By noon, everyone else was looking for cover.” What can you infer about the weather at noon? Cite a clue.";
      if (chapter?.topic === "Vocabulary") return "What does “reluctant” mean in “Mina was reluctant to speak, but she finally raised her hand”? Which words helped you infer the meaning?";
      return "Choose the verb that agrees with the subject: “The box of pencils (is / are) on the desk.” Identify the subject before you answer.";
    }
    if (/\b(article|articles)\b/i.test(text)) return "Use “a” before a consonant sound and “an” before a vowel sound. Sound matters more than spelling: “a university” begins with a /y/ sound, while “an hour” begins with a vowel sound.";
    if (/\b(past tense|simple past)\b/i.test(text)) return "Use the simple past for a completed action in the past. Many verbs add -ed, as in “I walked to school.” Irregular verbs change differently, as in “I went to school.”";
    if (/\b(she go|he go)\b/i.test(text)) return "In the simple present, use “goes” with “she” or “he.” For example, “She goes to school.” With “they,” use “go”: “They go to school.”";
  }

  if (chapter && /explain|example|what is|help me understand/i.test(text) &&
    (/^explain this topic/i.test(text) || text.toLowerCase().includes(chapter.topic.toLowerCase()) || text.toLowerCase().includes(chapter.title.toLowerCase()))) return chapter.lesson;
  if (subject !== "Mathematics" && subject !== "English") return "Select a chapter and ask for a worked example, or use a connected AI tutor for other questions.";
  return subject === "Mathematics"
    ? "I need a complete problem or a more specific topic to help. For a linear equation, try entering the equation by itself, such as 3x + 4 = 19."
    : "I need the sentence, passage, or grammar point you want to review. You can also ask for an exercise using the selected topic.";
}
