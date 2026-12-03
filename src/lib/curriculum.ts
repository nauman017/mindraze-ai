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
    [["A runner covers 90 m in 15 s, then stops for 5 s. What is the average speed in m/s over the full 20 s? Enter the number only.", "4.5", "Divide the full distance, 90 m, by the total elapsed time, including the stop."], ["A cart travels 12 m in 3 s and 18 m in 2 s. What is its overall average speed in m/s² Enter the number only.", "6", "Divide total distance (30 m) by total time (5 s)."]]],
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
  Algorithms: ["How many times does a loop run if it visits each value in the list [2, 4, 6, 8] exactly once?", "4", "The list has four values."],
  "Programming fundamentals": ["In Python, what does 2 + 3 * 4 evaluate to?", "14", "Multiplication is evaluated before addition."],
};

const allTopics: Topic[] = [
  ...topics,
  ["Computer Science", "Class 9", "Algorithms",
    [["How many steps are in this sequence: read a number, double it, print the result?", "3", "The sequence has three instructions."], ["Which comes first when finding the larger of two values: compare or print?", "compare", "Compare the values before reporting the larger one."]],
    [["What value is printed by: set x to 3, add 2 to x, print x?", "5", "The value changes from 3 to 5."], ["How many comparisons are needed to find the larger of two distinct numbers?", "1", "One comparison determines which number is larger."]]],
  ["Computer Science", "Class 10", "Programming fundamentals",
    [["What does the Python expression 3 + 4 evaluate to?", "7", "Adding three and four gives seven."], ["In Python, what value does 10 // 3 produce?", "3", "Integer division returns the whole-number quotient."]],
    [["What does Python print for print(2 ** 3)?", "8", "Two raised to the third power is eight."], ["In Python, what value does 7 % 3 produce?", "1", "The remainder after dividing seven by three is one."]]],
  ["Mathematics", "Class 9", "Like terms",
    [["Simplify 6x − 2x. Use no spaces.", "4x", "Subtract the coefficients of x."], ["Simplify 2y + 5y. Use no spaces.", "7y", "Add the coefficients of y."]],
    [["Simplify 5a − 2b − 8a + 6b. Write the a term first with no spaces.", "-3a+4b", "Combine the a terms and the b terms separately."], ["How many distinct terms remain in 2x + y − x + y after simplification?", "2", "The simplified expression is x + 2y."]]],
  ["English", "Class 9", "Grammar",
    [["Which article belongs in ___ hour, a or an?", "an", "Hour starts with a vowel sound."], ["Give the plural of mouse.", "mice", "Mouse has the irregular plural mice."]],
    [["Choose was or were: The dogs ___ resting.", "were", "The plural subject dogs takes were."], ["Choose goes or go: Every student ___ to class.", "goes", "Every student is singular."]]],
];

// Original questions keyed to topics shown on the Punjab course pages.
const punjabPractice: { grade: Grade; subject: Subject; topic: string; levels: [Item[], Item[], Item[]] }[] = [
  { grade: "Class 9", subject: "Physics", topic: "Acceleration", levels: [
    [["A cart speeds up from 2 m/s to 8 m/s in 3 s. Give its acceleration in m/s².", "2", "Divide the velocity change of 6 m/s by 3 s."], ["A car maintains a constant velocity for 5 seconds. Give its acceleration in m/s².", "0", "Velocity does not change."]],
    [["Velocity falls from 20 m/s to 8 m/s in 4 s. Give acceleration in m/s², including the sign.", "-3", "The change is −12 m/s, over 4 s."], ["Starting at 5 m/s, an object accelerates at 2 m/s² for 4 s. Give its final velocity in m/s.", "13", "Add 2 × 4 to the initial velocity."]],
    [["Object A changes velocity from 0 to 12 m/s in 3 s. Object B changes from 4 to 20 m/s in 8 s. Give the difference between their accelerations in m/s².", "2", "A accelerates at 4 m/s² and B at 2 m/s²."], ["A cyclist changes velocity from 2 to 8 m/s in 2 s, then from 8 to 4 m/s in 3 s. Give average acceleration over all 5 s in m/s².", "0.4", "Use the overall change, 4 − 2, divided by 5."]],
  ]},
  { grade: "Class 9", subject: "Mathematics", topic: "Laws of logarithms", levels: [
    [["Find log₁₀(100).", "2", "10² equals 100."], ["Find log₂(8).", "3", "2³ equals 8."]],
    [["Evaluate log₂(8) + log₂(4).", "5", "The product rule gives log₂(32), which is 5."], ["Evaluate log₃(81) − log₃(9).", "2", "The quotient rule gives log₃(9)."]],
    [["Find x if log₂(x) + log₂(x − 2) = 3.", "4", "The logarithm arguments must both be positive, so x > 2. The product rule gives x(x − 2) = 2³ = 8. Factoring gives (x − 4)(x + 2) = 0, so x = 4 is the only valid root."], ["Evaluate log₅(25³).", "6", "Apply the power rule to get 3 × log₅(25)."]],
  ]},
  { grade: "Class 10", subject: "Mathematics", topic: "Determinants", levels: [
    [["Find the determinant of the 2 × 2 matrix with rows (2, 0) and (0, 3).", "6", "The product along the main diagonal is 6 and the other product is 0."], ["Find the determinant of a 2 × 2 identity matrix.", "1", "The main diagonal has two ones."]],
    [["Find the determinant of the matrix with rows (4, 1) and (2, 3).", "10", "Apply ad − bc = 12 − 2."], ["Find the determinant of the matrix with rows (2, 4) and (1, 2).", "0", "The rows are proportional."]],
    [["Find x if the matrix with rows (x, 2) and (3, 4) has determinant 14.", "5", "Solve 4x − 6 = 14."], ["A matrix has determinant −7. Give the new determinant after swapping its two rows.", "7", "One row swap reverses the determinant's sign."]],
  ]},
  { grade: "Class 9", subject: "Computer Science", topic: "Binary System", levels: [
    [["Convert binary 101 to decimal.", "5", "Use 4 + 0 + 1."], ["Convert decimal 6 to binary.", "110", "6 is 4 + 2."]],
    [["Convert binary 10110 to decimal.", "22", "Add the place values 16, 4 and 2."], ["Convert decimal 19 to binary.", "10011", "19 is 16 + 2 + 1."]],
    [["What is the largest unsigned decimal value represented by five binary digits?", "31", "All five bits are 1, so add 16 + 8 + 4 + 2 + 1."], ["How many different values can an unsigned six-bit pattern represent?", "64", "Each of the six positions has two choices."]],
  ]},
  { grade: "Class 10", subject: "Computer Science", topic: "Loops", levels: [
    [["How many values does range(4) produce in Python?", "4", "It produces 0, 1, 2 and 3."], ["What is the first value of Python's range(2, 5)?", "2", "The start is included."]],
    [["Give the sum of the values produced by range(2, 6).", "14", "The stop value is excluded, so add 2 + 3 + 4 + 5."], ["How many times does a Python loop over range(1, 8, 2) run?", "4", "The values are 1, 3, 5 and 7."]],
    [["An outer loop runs three times. Its inner loop runs four times per outer iteration. How many times does the inner body execute?", "12", "Multiply the number of outer and inner iterations."], ["Starting with n = 1, a while n < 9 loop doubles n each time. Give n when the loop finishes.", "16", "The values after doubling are 2, 4, 8, and 16."]],
  ]},
  { grade: "Class 9", subject: "Chemistry", topic: "Isotopes", levels: [
    [["Carbon-12 and carbon-13 each have six protons. How many neutrons does carbon-13 have?", "7", "Subtract the proton count from the mass number."], ["How many protons does carbon-12 have if carbon's atomic number is 6?", "6", "Atomic number counts protons."]],
    [["Two isotopes have mass numbers 35 and 37 and the same number of protons. By how many neutrons do they differ?", "2", "The proton count cancels, so subtract the mass numbers."], ["An isotope has mass number 24 and 12 neutrons. What is its atomic number?", "12", "Subtract the neutrons to find the number of protons."]],
    [["In a sample, half the atoms have mass number 10 and half have mass number 11. Using mass numbers, what is the weighted mean?", "10.5", "Both groups have equal weight, so average 10 and 11."], ["Three quarters of a sample has mass number 35 and one quarter has 37. Using mass numbers, give the weighted mean.", "35.5", "Calculate 0.75 × 35 + 0.25 × 37."]],
  ]},
];

const punjabQuizzes: CurriculumQuiz[] = punjabPractice.flatMap(({ grade, subject, topic, levels }) =>
  (["Basic", "Standard", "Challenging"] as const).map((difficulty, index) => ({
    id: ["punjab", grade.slice(6), subject, topic, difficulty].join("-").toLowerCase().replaceAll(" ", "-"),
    title: topic + " · " + difficulty, grade, subject, topic, difficulty,
    questions: levels[index].map(([prompt, answer, explanation], question) => ({ id: String(question + 1), prompt, answer, explanation })),
  })),
);

export const curriculumQuizzes: CurriculumQuiz[] = [...original, ...punjabQuizzes, ...allTopics.flatMap(([subject, grade, topic, basic, standard]) =>
  ([["Basic", basic], ["Standard", standard], ["Challenging", [challenges[topic]]]] as const).map(([difficulty, items]) => ({
    id: [grade.slice(6), subject.toLowerCase(), topic.toLowerCase().replaceAll(" ", "-"), difficulty.toLowerCase()].join("-"),
    title: topic + " · " + difficulty, grade, subject, topic, difficulty,
    questions: items.map(([prompt, answer, explanation], i) => ({ id: String(i + 1), prompt, answer, explanation })),
  })),
)];
