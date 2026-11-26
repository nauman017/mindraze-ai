import { practiceQuestions } from "@/lib/practice-questions";
import type { Grade, Quiz, Subject } from "@/lib/study";

export type Level = "Basic" | "Standard" | "Challenging";
export type CurriculumQuiz = Quiz & { grade: Grade; difficulty: Level };

const original: CurriculumQuiz[] = practiceQuestions.map((item) => ({
  id: String(item.id), title: item.title, subject: item.subject === "English" ? "English" : "Mathematics", grade: "Class 9",
  topic: item.topic === "Algebra" ? "Like terms" : item.topic, difficulty: item.difficulty === "Easy" ? "Basic" : "Standard",
  questions: item.questionsData.map((item, i) => ({
    id: String(i + 1), prompt: item.question, options: item.options, answer: item.options[item.answer], explanation: item.explanation,
  })),
}));

type Item = [prompt: string, answer: string, explanation: string];
type Topic = [subject: Subject, grade: Grade, topic: string, basic: Item[], standard: Item[]];

const topics: Topic[] = [
  ["Physics", "Class 9", "Motion",
    [["A cyclist covers 24 m in 6 s. Give the numerical speed in m/s.", "4", "Divide distance by time: 24 ÷ 6."], ["How many seconds are in 2 minutes?", "120", "Multiply 2 by 60."]],
    [["A runner covers 90 m in 15 s, then stops for 5 s. What is the average speed in m/s over the full 20 s? Enter the number only.", "4.5", "Divide the full distance, 90 m, by the total elapsed time, including the stop."], ["A cart travels 12 m in 3 s and 18 m in 2 s. What is its overall average speed in m/s? Enter the number only.", "6", "Divide total distance (30 m) by total time (5 s)."]]],
  ["Physics", "Class 10", "Electric circuits",
    [["A 12 V source is connected across a 4 Ω resistor. Enter the current in A.", "3", "I = V/R = 12/4."], ["What is the unit of electric resistance?", "ohm", "Resistance is measured in ohms (Ω)."]],
    [["Two 3 Ω resistors are in series across a 12 V source. Enter the current in A.", "2", "Series resistances add to 6 Ω. I = 12/6."], ["A 9 V source produces a current of 0.5 A. Enter the resistance in Ω.", "18", "R = V/I = 9/0.5."]]],
  ["Chemistry", "Class 9", "Atomic structure",
    [["An atom has 8 protons. What is its atomic number?", "8", "The atomic number is the number of protons."], ["Which particle has a negative charge?", "electron", "An electron is negatively charged."]],
    [["An atom has a mass number of 23 and an atomic number of 11. How many neutrons does it have?", "12", "Subtract the 11 protons from the mass number 23."], ["A neutral atom has 12 protons and loses 2 electrons. How many electrons remain?", "10", "The neutral atom starts with 12 electrons. Losing two leaves 10."]]],
  ["Chemistry", "Class 10", "Acids and bases",
    [["Is a solution with pH 3 acidic, neutral, or basic?", "acidic", "A pH below 7 is acidic in the room-temperature examples in this lesson."], ["Enter the pH of a neutral aqueous solution at room temperature.", "7", "A neutral aqueous solution has pH 7 at room temperature."]],
    [["Which is more acidic, solution A at pH 2 or solution B at pH 5? Enter A or B.", "A", "Lower pH indicates greater acidity."], ["How many times greater is the hydrogen ion activity at pH 3 than at pH 5?", "100", "Each one-unit decrease in pH multiplies hydrogen ion activity by 10."]]],
  ["Biology", "Class 9", "Cell structure",
    [["What surrounds the contents of a cell and regulates what enters and leaves?", "cell membrane", "The cell membrane acts as a selectively permeable boundary."], ["Name the structure outside a plant cell membrane that provides support.", "cell wall", "The cell wall is a rigid layer outside the membrane."]],
    [["Which structure is the main site of photosynthesis in a plant cell?", "chloroplast", "Chloroplasts contain pigments that capture light for photosynthesis."], ["Which organelle contains most of a typical animal cell’s DNA?", "nucleus", "Most of the cell's DNA is in the nucleus."]]],
  ["Biology", "Class 10", "Inheritance",
    [["Enter the term for one version of a gene.", "allele", "Different versions of a gene are called alleles."], ["Is an organism with alleles Aa homozygous or heterozygous?", "heterozygous", "It has two different alleles at the same locus."]],
    [["Cross Aa with aa. What percentage of offspring are expected to have genotype aa? Enter the number.", "50", "The Aa parent contributes a in half the cases. The aa parent always contributes a."], ["Cross Aa with Aa. What percentage of offspring are expected to have genotype AA? Enter the number.", "25", "One of the four equally likely allele combinations is AA."]]],
  ["Mathematics", "Class 10", "Equations",
    [["Solve for the smaller root of x² − 5x + 6 = 0.", "2", "Factor the expression as (x − 2)(x − 3)."], ["Solve x² = 49 for the positive root.", "7", "7 × 7 = 49."]],
    [["Find the larger root of x² − x − 12 = 0.", "4", "Factor as (x − 4)(x + 3)."], ["Enter the number of distinct real solutions to x² + 4x + 4 = 0.", "1", "The expression factors as (x + 2)²."]]],
  ["English", "Class 10", "Grammar",
    [["Choose is or are: The list of books ___ long.", "is", "The singular subject is list."], ["Enter the past tense of go.", "went", "Go has the irregular past tense went."]],
    [["Choose is or are: Each of the students ___ ready.", "is", "Each is the singular subject."], ["Choose was or were: Neither of the answers ___ correct.", "was", "Neither takes the singular verb in this sentence."]]],
];

const challenges: Record<string, Item> = {
  Motion: ["One trip covers 120 m at 4 m/s and another 120 m at 6 m/s. Give the overall average speed in m/s.", "4.8", "Total time is 30 s + 20 s. Divide 240 m by 50 s."],
  "Electric circuits": ["A 6 Ω resistor and a 3 Ω resistor are connected in parallel across a 12 V supply. Enter the total current in A.", "6", "The branches draw 2 A and 4 A. Total current is their sum."],
  "Atomic structure": ["An ion containing 18 electrons has charge +2. Its mass number is 40. How many neutrons does it have?", "20", "The ion lost two electrons, so it has 20 protons. Subtract 20 from 40."],
  "Acids and bases": ["A solution's pH rises from 3.5 to 5.5. By what factor does its hydrogen ion activity decrease?", "100", "The two-unit rise corresponds to a decrease by a factor of 10²."],
  "Cell structure": ["The net movement of water through a selectively permeable membrane causes a plant cell to gain water. Name this process.", "osmosis", "Osmosis is the movement of water across a selectively permeable membrane."],
  Inheritance: ["Two Aa parents have offspring. Among offspring with the dominant trait, give the fraction expected to be Aa in the form a/b.", "2/3", "The dominant group includes AA, Aa and Aa. Two of those three genotypes are Aa."],
  Equations: ["A quadratic has roots −3 and 5 and leading coefficient 1. Enter the constant term.", "-15", "The product of the roots is the constant term when the leading coefficient is 1."],
  Grammar: ["Choose has or have: The quality of the answers, including the examples, ___ improved.", "has", "The subject is the singular noun quality."],
  "Like terms": ["Simplify 4x + 3y − 7x − y. Write the x term first with no spaces.", "-3x+2y", "Group terms by their variable and combine the coefficients."],
};

const allTopics: Topic[] = [
  ...topics,
  ["Mathematics", "Class 9", "Like terms",
    [["Simplify 6x − 2x. Use no spaces.", "4x", "Subtract the coefficients of x."], ["Simplify 2y + 5y. Use no spaces.", "7y", "Add the coefficients of y."]],
    [["Simplify 5a − 2b − 8a + 6b. Write the a term first with no spaces.", "-3a+4b", "Combine the a terms and the b terms separately."], ["How many distinct terms remain in 2x + y − x + y after simplification?", "2", "The simplified expression is x + 2y."]]],
  ["English", "Class 9", "Grammar",
    [["Which article belongs in ___ hour, a or an?", "an", "Hour starts with a vowel sound."], ["Give the plural of mouse.", "mice", "Mouse has the irregular plural mice."]],
    [["Choose was or were: The dogs ___ resting.", "were", "The plural subject dogs takes were."], ["Choose goes or go: Every student ___ to class.", "goes", "Every student is singular."]]],
];

export const curriculumQuizzes: CurriculumQuiz[] = [...original, ...allTopics.flatMap(([subject, grade, topic, basic, standard]) =>
  ([["Basic", basic], ["Standard", standard], ["Challenging", [challenges[topic]]]] as const).map(([difficulty, items]) => ({
    id: [grade.slice(6), subject.toLowerCase(), topic.toLowerCase().replaceAll(" ", "-"), difficulty.toLowerCase()].join("-"),
    title: topic + " · " + difficulty, grade, subject, topic, difficulty,
    questions: items.map(([prompt, answer, explanation], i) => ({ id: String(i + 1), prompt, answer, explanation })),
  })),
)];
