import { additionalClass9MathSolutions } from "./class9-math-solutions";
import { class9OtherSolutions } from "./class9-other-solutions";
import { englishGrammarSolutions } from "./english-grammar-solutions";
import { class9PhysicsSolutions } from "./class9-physics-solutions";
import { class10Solutions } from "./class10-solutions";
import { class10MathSolutions } from "./class10-math-solutions";
import { punjabPracticalSolutions } from "./punjab-practical-solutions";
import { class10ComputerModelPaper } from "./class10-computer-model-paper";
import { class10PhysicsModelPaper } from "./class10-physics-model-paper";
import { class9PhysicsModelPaper } from "./class9-physics-model-paper";

export type BookSolution = {
  number: string;
  page: number;
  title?: string;
  hint: string;
  given?: string;
  find?: string;
  formula?: string;
  working: string;
  answer: string;
  excluded2027?: true;
  exam2027?: { note: string; working: string; answer?: string };
};
export type SolutionSection = { id: string; courseId: string; chapterId: string; chapterNumber?: number; title: string; topic: string; book: string; sourceUrl?: string; kind?: "example" | "activity" | "check" | "practical" | "model"; answerPage?: number; answerEndPage?: number; worksheetNote?: string; concept: string; items: BookSolution[] };

const realNumbers: SolutionSection = {
  id: "math9-exercise-1-1", courseId: "mathematics-9", chapterId: "punjab-1", chapterNumber: 1,
  title: "Exercise 1.1", topic: "Introduction to Real Numbers",
  book: "Mathematics 9, English medium (PCTB)",
  answerPage: 260,
  concept: "Printed pp. 1–10 introduce real numbers and their equality and order properties. Rational numbers have terminating or eventually repeating decimal expansions. In an inequality, multiplying or dividing by a negative reverses its direction. The reciprocal rule in the textbook applies when both numbers have the same nonzero sign.",
  items: [
    {
      number: "1", page: 10, hint: "Check whether each expression simplifies before classifying it.",
      working: [
        "The finite decimal in (i) equals $2353535/1000000$. The repeating decimal in (ii) equals $2/3$. Both are rational.",
        "(iii) is intended as a nonterminating, nonrepeating decimal and is irrational on that reading. A finite prefix with an ellipsis alone cannot prove irrationality. (iv) is the square root of a nonsquare integer. The constants in (v) and (vi) are irrational.",
        "In (vii), subtracting 5 from a hypothetical rational result would make the square root of 11 rational. In (viii), squaring a hypothetical rational result gives " + "$16+2\\sqrt{39}$" + ", which is irrational.",
        "(ix) is a quotient of integers. In (x), multiply the conjugates " + "$(2-\\sqrt 2)(2+\\sqrt 2)=4-2=2$" + ".",
      ].join("\n\n"),
      answer: "(i), (ii), (ix) and (x) are rational. (iii)–(viii) are irrational as intended. The printed key incorrectly classifies (x) as irrational.",
    },
    {
      number: "2", page: 10, hint: "Use a compass for the roots and divide a unit interval for the fractions.",
      working: [
        "- (i) Draw a right triangle with a horizontal leg from 0 to 1 and a perpendicular leg of length 1. Its hypotenuse is " + "$\\sqrt{1^2+1^2}=\\sqrt 2$" + ". Transfer that distance from 0 onto the positive number line with a compass.",
        "- (ii) At the far end of that hypotenuse, construct a perpendicular segment of length 1. The segment from 0 to its new endpoint has length " + "$\\sqrt{(\\sqrt 2)^2+1}=\\sqrt 3$" + ". Transfer this distance onto the line.",
        "- (iii) Divide the interval from 4 to 5 into thirds and mark the first division from 4.",
        "- (iv) Divide the interval from −2 to −3 into sevenths and mark the first division to the left of −2.",
        "- (v) Divide the interval from 0 to 1 into eighths and mark the fifth division from 0.",
        "- (vi) Divide the interval from 2 to 3 into quarters and mark the third division from 2.",
      ].join("\n"),
      answer: "(i) $\\sqrt 2$, (ii) $\\sqrt 3$, (iii) $13/3$, (iv) $-15/7$, (v) $5/8$, (vi) $11/4$, placed as described above. See the printed diagrams on page 260.",
    },
    {
      number: "3", page: 10, hint: "Shift one full repeating block to the left of the decimal point, then subtract.",
      working: [
        "- (i) Let $x=0.444\\ldots$. Then $10x=4.444\\ldots$. Subtract $x$ to obtain $9x=4$.",
        "- (ii) With $x=0.373737\\ldots$, subtract $x$ from $100x=37.373737\\ldots$ to obtain $99x=37$.",
        "- (iii) With $x=0.212121\\ldots$, subtract $x$ from $100x=21.212121\\ldots$ to obtain $99x=21$.",
      ].join("\n"),
      answer: "(i) $4/9$, (ii) $37/99$, (iii) $21/99=7/33$.",
    },
    {
      number: "4", page: 11, hint: "Look for changed grouping, reversed order, or the use of 0 or 1.",
      working: [
        "- (i) The grouping of the sum changes. (ii) The two addends exchange places. (iii) Adding the opposite of $x$ gives 0.",
        "- (iv) Multiply each term of the sum by $a$. (v) Adding 0 leaves 16 unchanged. (vi) Multiplying by 1 leaves 100 unchanged.",
        "- (vii) The grouping of the factors changes. (viii) The factors exchange places.",
      ].join("\n"),
      answer: "(i) Associative property of addition, (ii) commutative property of addition, (iii) additive inverse, (iv) left distributive property of multiplication over addition, (v) additive identity, (vi) multiplicative identity, (vii) associative property of multiplication, (viii) commutative property of multiplication.",
    },
    {
      number: "5", page: 11, hint: "Track which operation is applied to both sides and when the direction changes.",
      working: [
        "- (i) Add 3 to both sides of $-3<-1$.",
        "- (ii) For $a<b$ of the same nonzero sign, $ab>0$ and $1/a-1/b=(b-a)/(ab)>0$. The same-sign condition is stated in the textbook’s property table on pages 8–9.",
        "- (iii) Adding $c$ to both sides preserves their order.",
        "- (iv) Dividing by the positive number $c$ preserves the direction. (v) Dividing by the negative number $c$ reverses it.",
        "- (vi) Exactly one of the three order relations holds for any two real numbers.",
      ].join("\n"),
      answer: "(i) Additive order property, (ii) reciprocal order property with its stated condition, (iii) additive order property, (iv) and (v) multiplicative order property as labelled in the key, using division by $c$, (vi) trichotomy.",
    },
    {
      number: "6", page: 11, hint: "Rewrite the endpoints with a common denominator that leaves room between their numerators.",
      working: [
        "- (i) $1/4=12/48$ and $1/3=16/48$. Numerators 13 and 14 lie strictly between 12 and 16.",
        "- (ii) $3=12/4$ and $4=16/4$. Use numerators 13 and 14.",
        "- (iii) $3/5=12/20$ and $4/5=16/20$. Use numerators 13 and 14.",
      ].join("\n"),
      answer: "One valid pair per part is (i) $13/48,14/48$, (ii) $13/4,14/4$, (iii) $13/20,14/20$. Other pairs work. The printed key omits Question 6.",
    },
  ],
};

const radicals: SolutionSection = {
  ...realNumbers,
  id: "math9-exercise-1-2", title: "Exercise 1.2", topic: "Radical Expressions",
  concept: "Printed pp. 11–13 cover radical notation, indices, surds and rationalizing a denominator. A conjugate changes the sign between the two terms, so the product is the difference of their squares. Check that any denominator is nonzero before cancelling.",
  items: [
    {
      number: "1", page: 13, hint: "Multiply both numerator and denominator by the root or conjugate that removes the radical below the fraction bar.",
      working: [
        "- (i) Multiply by the conjugate $4-\\sqrt3$. The denominator becomes $16-3=13$, which cancels.",
        "- (ii) Multiplying by $\\sqrt3$ gives numerator $\\sqrt6+\\sqrt{15}$ and denominator $3$.",
        "- (iii) Multiplying by $\\sqrt5$ gives numerator $\\sqrt{10}-\\sqrt5$ and denominator $5$.",
        "- (iv) The denominator times its conjugate is $36-32=4$. Expand the squared numerator to get $68-48\\sqrt2$, then divide by 4.",
        "- (v) The denominator times its conjugate is $3-2=1$. The squared numerator expands to $5-2\\sqrt6$.",
        "- (vi) Use the conjugate $\\sqrt7-\\sqrt5$. The new denominator is $7-5=2$.",
      ].join("\n"),
      answer: "(i) $4-\\sqrt3$, (ii) $(\\sqrt6+\\sqrt{15})/3$, (iii) $(\\sqrt{10}-\\sqrt5)/5$, (iv) $17-12\\sqrt2$, (v) $5-2\\sqrt6$, (vi) $2\\sqrt3(\\sqrt7-\\sqrt5)$.",
    },
    {
      number: "2", page: 14, hint: "Write powers using a common base, then apply the product and quotient rules for exponents.",
      working: [
        "- (i) $81/16=(3/2)^4$, so the power is $(3/2)^{-3}$.",
        "- (ii) The three factors become $16/9$, $729/64$ and $16/27$. Their product is $12$.",
        "- (iii) $0.027=(3/10)^3$, so raising it to $-1/3$ gives the reciprocal of $3/10$.",
        "- (iv) Subtract the exponents in the fraction to obtain $x^{14}y^7z^{28}$. A seventh root divides each exponent by 7. The original expression requires $y,z\\ne0$.",
        "- (v) Factor out $5^{2n}$ in both numerator and denominator. The coefficient ratio is $(125-25)/(625-25)=100/600$.",
        "- (vi) Writing every term in base 2 gives numerator $36\\cdot2^{4x}$ and denominator $2^{4x+3}$. Cancel the common power.",
        "- (vii) The powers are $2^{-4}=1/16$ and $3^{-3}=1/27$. Divide by multiplying by 27.",
        "- (viii) Cancelling like bases leaves $3^1\\cdot9^2=243$.",
        "- (ix) After cancelling $5^n$, the ratio is $(125-30)/(9-4)=95/5$.",
      ].join("\n"),
      answer: "(i) $8/27$, (ii) $12$, (iii) $10/3$, (iv) $x^2yz^4$, (v) $1/6$, (vi) $9/2$, (vii) $27/16$, (viii) $243$, (ix) $19$.",
    },
    {
      number: "3", page: 14, hint: "The product of $3+\\sqrt8$ and its conjugate is 1.",
      working: [
        "Thus $1/x=3-\\sqrt8$.",
        "- (i) Adding gives $6$. (ii) Subtracting gives $2\\sqrt8$.",
        "- (iii) Square the sum and subtract $2$ to get $36-2=34$.",
        "- (iv) Multiply the sum in (i) by the difference in (ii) to get $12\\sqrt8$.",
        "- (v) Square the result in (iii), then subtract $2$ to get $34^2-2=1154$.",
        "- (vi) Square the result in (ii) to get $4\\cdot8=32$.",
      ].join("\n"),
      answer: "(i) $6$, (ii) $2\\sqrt8$, (iii) $34$, (iv) $12\\sqrt8$, (v) $1154$, (vi) $32$.",
    },
    {
      number: "4", page: 14, hint: "Use the conjugate of the denominator and collect the rational and irrational terms.",
      working: "Multiply above and below by $4-3\\sqrt2$. The numerator is $(8-3\\sqrt2)(4-3\\sqrt2)=50-36\\sqrt2$. The denominator is $16-18=-2$. Dividing gives $-25+18\\sqrt2$.",
      answer: "$p=-25$ and $q=18$.",
    },
    {
      number: "5", page: 14, hint: "Turn roots into powers and look for a difference or sum of cubes identity.",
      working: [
        "- (i) The numerator is $5^3\\cdot3^3$ and the denominator is $2^5\\cdot2^4$. Evaluate each product.",
        "- (ii) The numerator is $54\\cdot3^{2x}$. The denominator is $(9+216/3)3^{2x}=81\\cdot3^{2x}$. Cancel the common factor.",
        "- (iii) The numerator under the square root is $6^2\\cdot5=180$. Since $0.04=(1/5)^2$, the denominator is $125$. The quotient is $36/25$, with positive square root $6/5$.",
        "- (iv) Set $u=a^{1/3}$ and $v=b^{2/3}$. The product $(u+v)(u^2-uv+v^2)$ expands to $u^3+v^3$.",
      ].join("\n"),
      answer: "(i) $3375/512$, (ii) $2/3$, (iii) $6/5$, (iv) $a+b^2$.",
    },
  ],
};

const applications: SolutionSection = {
  ...realNumbers,
  id: "math9-exercise-1-3", title: "Exercise 1.3", topic: "Applications of Real Numbers in Daily Life",
  answerPage: 261,
  concept: "Printed pp. 14–18 model real-world quantities with equations, temperature conversion and percentage calculations. Profit percentage uses cost price as its base. Distinguish total amount from the profit or markup alone.",
  items: [
    { number: "1", page: 18, hint: "Write the three numbers around the middle one.", working: "Set them to $n-1,n,n+1$. Their sum is $3n=42$, so $n=14$. Check $13+14+15=42$.", answer: "$13,14,15$." },
    { number: "2", page: 18, hint: "At the right angle, use one leg as the base and the other as the height.", working: "The area formula gives $AB=2(1+\\sqrt{15})/(\\sqrt3+\\sqrt5)$. Multiply numerator and denominator by $\\sqrt5-\\sqrt3$. The denominator becomes 2. Expanding the numerator after cancelling 2 gives $\\sqrt5-\\sqrt3+5\\sqrt3-3\\sqrt5$.", answer: "$4\\sqrt3-2\\sqrt5$ cm." },
    { number: "3", page: 18, hint: "Simplify the radicals before multiplying the side lengths.", working: "$\\sqrt{18}=3\\sqrt2$ and $4/\\sqrt2=2\\sqrt2$. Expanding $(2+3\\sqrt2)(5-2\\sqrt2)$ gives $10-4\\sqrt2+15\\sqrt2-12$.", answer: "$(11\\sqrt2-2)\\,\\mathrm{m}^2$." },
    { number: "4", page: 18, hint: "Add the sum and difference equations to eliminate the smaller variable.", working: "With $a+b=68$ and $a-b=22$, adding gives $2a=90$, so $a=45$. Substitute into the sum to obtain $b=23$.", answer: "$45$ and $23$." },
    { number: "5", page: 18, hint: "Multiply the Celsius temperature by $9/5$ before adding 32.", working: "Substitution gives $(9/5)(48)+32=86.4+32=118.4$.", answer: "$118.4^\\circ\\mathrm{F}$." },
    { number: "6", page: 19, hint: "Set up both ages six years ago, then add six years to each to get the present ages.", working: "Let the son's earlier age be $s$. The father's earlier age was $2s$. Today their sum is $(s+6)+(2s+6)=72$. Thus $3s=60$ and $s=20$.", answer: "$20$ years old six years ago." },
    { number: "7", page: 19, hint: "Use the cost price as the denominator.", working: "The profit was $1520-1500=20$ rupees. Dividing by $1500$ and multiplying by $100$ gives $4/3\\%$.", answer: "$1.33\\%$ to two decimal places." },
    { number: "8", page: 19, hint: "Remove the exempt portion before applying the percentage.", working: "The taxable amount is $960000-130000=830000$ rupees. Multiply by $0.75/100=0.0075$.", answer: "Rs. 6,225." },
    { number: "9", page: 19, hint: "Subtract the original principal after applying the annual growth factor.", working: "After one annual compounding period the amount is $375000(1.14)=427500$. Subtract $375000$ to obtain the markup.", answer: "Rs. 52,500." },
  ].map((item) => ({ ...item, excluded2027: true as const })),
};

const realNumbersReview: SolutionSection = {
  ...realNumbers,
  id: "math9-review-1", title: "Review Exercise 1", topic: "Real Numbers", answerPage: 261,
  concept: "Printed pp. 19–20 review the chapter's definitions, real-number properties, radical and exponent rules, and applications.",
  items: [
    {
      number: "1", page: 19, hint: "For each choice, identify the property or simplify the expression first.",
      working: [
        "- (i) $\\sqrt7$ is irrational because 7 is not a perfect square. (ii) $\\pi$ and $e$ are both irrational. (iii) The square root of a nonsquare nonnegative integer is irrational.",
        "- (iv) Squaring $\\sqrt3+\\sqrt5$ gives $8+2\\sqrt{15}$, which is irrational. (v) A number equals itself by reflexivity. (vi) Chaining two comparisons in the same direction uses transitivity.",
        "- (vii) $2^x8^x=2^{4x}=64=2^6$, so $x=6/4=3/2$. (viii) Reversing the sides of equality uses symmetry.",
        "- (ix) Write $\\sqrt{75}=5\\sqrt3$ and $\\sqrt{27}=3\\sqrt3$. The sum is $8\\sqrt3$. (x) Multiplying conjugates gives $9-5=4$, a rational number.",
      ].join("\n"),
      answer: "(i) c, (ii) d, (iii) d, (iv) d, (v) a, (vi) b, (vii) a, (viii) b, (ix) d, (x) d. The printed key reverses the option letters for (vii) and (viii).",
    },
    { number: "2", page: 20, hint: "Evaluate the parenthesized side and the distributed side independently.", working: "For (i), $(3/2)(5/3+7/5)=(3/2)(46/15)=23/5$. The distributed side is $5/2+21/10=23/5$. For (ii), $(3/2+5/3)(7/5)=(19/6)(7/5)=133/30$. The distributed side is $21/10+7/3=133/30$.", answer: "Both sides equal $23/5$ in (i) and $133/30$ in (ii)." },
    { number: "3", page: 20, hint: "Compare both ways to group the same numbers, first using addition and then multiplication.", working: "For addition, $(4/3+5/2)+7/4=23/6+7/4=67/12$. Also $4/3+(5/2+7/4)=4/3+17/4=67/12$. For multiplication, $((4/3)(5/2))(7/4)=(10/3)(7/4)=35/6$ and $(4/3)((5/2)(7/4))=(4/3)(35/8)=35/6$.", answer: "Associativity is verified. Both sums equal $67/12$ and both products equal $35/6$.", excluded2027: true },
    { number: "4", page: 20, hint: "Use the definition of a rational number.", working: "Write $0=0/1$. Both numerator and denominator are integers and the denominator is nonzero.", answer: "Yes, 0 is rational." },
    { number: "5", page: 20, hint: "List the three possible comparisons of two real numbers.", working: "Two real numbers are either equal or one is strictly smaller. A strict comparison excludes equality and the opposite comparison.", answer: "Exactly one of $a<b$, $a=b$ and $a>b$ holds for real numbers $a,b$." },
    { number: "6", page: 20, hint: "Rewrite the endpoints as fractions with denominator four.", working: "$4=16/4$ and $5=20/4$. The numerators 17 and 18 lie strictly between 16 and 20.", answer: "$17/4$ and $18/4$ are one valid pair." },
    { number: "7", page: 20, hint: "Use the index of each root or factor out the lowest shared power.", working: "- (i) The fifth root divides each exponent by 5, with $z\\ne0$.\n- (ii) Rewrite $27$ as $3^3$. The exponent becomes $3\\cdot2x/3=2x$.\n- (iii) Cancel $3^n$ to obtain $6\\cdot3^2/(3-1)=54/2$.", answer: "(i) $x^3y^7/z^4$, (ii) $3^{2x}$, (iii) $27$." },
    { number: "8", page: 20, hint: "Consecutive odd integers are two apart.", working: "Write the numbers as $n-2,n,n+2$. Their sum is $3n=51$ and $n=17$.", answer: "$15,17,19$.", excluded2027: true },
    { number: "9", page: 20, hint: "Represent the larger count in terms of the smaller count.", working: "If the smaller count is $b$, then $b+(b+28)=96$. Thus $2b=68$, so $b=34$ and the larger count is 62.", answer: "$34$ and $62$ balls.", excluded2027: true },
    { number: "10", page: 20, hint: "Calculate simple profit for each period using the original principal.", working: "The first two years yield $350000(0.0725)(2)=50750$ rupees. The next five yield $350000(0.08)(5)=140000$ rupees. Add both profits to the original $350000$.", answer: "Rs. 540,750.", excluded2027: true },
  ],
};

const math: SolutionSection = {
  id: "math9-exercise-2-1", courseId: "mathematics-9", chapterId: "punjab-2", chapterNumber: 2,
  title: "Exercise 2.1", topic: "Scientific Notation",
  book: "Mathematics 9, English medium (PCTB)",
  answerPage: 261,
  concept: String.raw`Printed pp. 21–22 cover scientific and ordinary notation. Scientific notation uses $a\times10^n$ with $1\le |a|<10$ for a nonzero number. In Exercise 2.1 Questions 3, 5 and 6, the printed answer key gives ordinary notation when the questions ask for standard form.`,
  items: [
    {
      number: "1", page: 22, hint: "Set the coefficient between 1 and 10, then compensate with a power of ten.",
      working: String.raw`- (i) Move the point six places left to get $2$.
- (ii) Move the point four places left to get $4.89$.
- (iii) Move the point three places right to get $4.2$, so use exponent $-3$.
- (iv) Move the point seven places right to get $9$, so use exponent $-7$.
- (v) Replace $73$ with $7.3\times10$. Add one to the original exponent $3$.
- (vi) Replace $0.65$ with $6.5\times10^{-1}$. The new exponent is $2-1$.`,
      answer: String.raw`(i) $2\times10^6$, (ii) $4.89\times10^4$, (iii) $4.2\times10^{-3}$, (iv) $9\times10^{-7}$, (v) $7.3\times10^4$, (vi) $6.5\times10^1$.`,
    },
    {
      number: "2", page: 22, hint: "Move the decimal right for a positive exponent and left for a negative exponent.",
      working: "For (i) and (ii), move the decimal two and five places right. For (iii), move it two places left. For (iv), move it seven places right. For (v) and (vi), move it six and five places left, filling empty positions with zeros.",
      answer: "(i) 804, (ii) 300,000, (iii) 0.015, (iv) 17,700,000, (v) 0.0000055, (vi) 0.00004.",
    },
    {
      number: "3", page: 23, hint: "Expand the positive power of ten.",
      working: String.raw`$10^8$ is one hundred million. Multiply it by $3$ and keep the velocity unit. The answer key uses ordinary notation here.`,
      answer: String.raw`$300{,}000{,}000\ \mathrm{m/s}$.`,
    },
    {
      number: "4", page: 23, hint: "Place the decimal point immediately after the first nonzero digit.",
      working: "Moving the point seven places left gives 4.0075. Multiplying by ten to the seventh restores the original magnitude.",
      answer: String.raw`$4.0075\times10^7\ \mathrm{m}$.`,
    },
    {
      number: "5", page: 23, hint: "Expand the coefficient by multiplying by one thousand.",
      working: String.raw`Move the point in $6.779$ three places right and keep kilometres as the unit. The answer key uses ordinary notation here.`,
      answer: String.raw`$6{,}779\ \mathrm{km}$.`,
    },
    {
      number: "6", page: 23, hint: "Expand the coefficient by multiplying by ten thousand.",
      working: String.raw`Move the point in $1.2756$ four places right. The answer key uses ordinary notation here.`,
      answer: String.raw`$12{,}756\ \mathrm{km}$.`,
    },
  ],
};

const logarithms: SolutionSection = {
  ...math,
  "id": "math9-exercise-2-2",
  "title": "Exercise 2.2",
  "topic": "Logarithm",
  "concept": "Printed pp. 23–24 introduce the base, argument and exponent. For $b>0$, $b\\ne1$ and $x>0$, $\\log_b x=y$ means $b^y=x$. Keep the base and argument distinct when converting between forms.",
  "items": [
    {
      "number": "1",
      "page": 24,
      "hint": "The exponent becomes the value of the logarithm. Keep the base and the result in their proper positions.",
      "working": "For each part, read the power as base, exponent, and result. For example, (iii) has base $3$, exponent $-3$, and result $1/27$. In (v) and (viii), keep the negative fractional exponent unchanged. In (vii) the base is $q$ and the result is $p$.",
      "answer": "(i) $\\log_{10}1000=3$, (ii) $\\log_2 256=8$, (iii) $\\log_3(1/27)=-3$, (iv) $\\log_{20}400=2$, (v) $\\log_{16}(1/2)=-1/4$, (vi) $\\log_{11}121=2$, (vii) $\\log_q p=r$, (viii) $\\log_{32}(1/2)=-1/5$."
    },
    {
      "number": "2",
      "page": 24,
      "hint": "Rewrite each logarithm as a power using its base.",
      "working": "Raise the given base to the stated logarithm. A zero exponent gives 1 in (iii), the exponent of 1 gives the base in (iv), and negative exponents give reciprocals in (v) and (viii). In (vi), the exponent of one half means the positive square root.",
      "answer": "(i) $5^3=125$, (ii) $2^4=16$, (iii) $23^0=1$, (iv) $5^1=5$, (v) $2^{-3}=1/8$, (vi) $9^{1/2}=3$, (vii) $10^5=100000$, (viii) $4^{-2}=1/16$."
    },
    {
      "number": "3",
      "page": 25,
      "hint": "Identify what x represents before converting to exponential form.",
      "working": "- (i) $x^3=64$, so the valid logarithm base is $4$.\n- (ii) $5^x=1=5^0$.\n- (iii) $x^1=8$, so the base is $8$.\n- (iv) $x=10^{-3}$, the reciprocal of $1000$.\n- (v) $x=4^{3/2}=(\\sqrt{4})^3=2^3$.\n- (vi) $2^x=1024=2^{10}$.",
      "answer": "(i) $x=4$, (ii) $x=0$, (iii) $x=8$, (iv) $x=1/1000$, (v) $x=8$, (vi) $x=10$."
    }
  ]
};

const commonLogs: SolutionSection = {
  ...math,
  id: "math9-exercise-2-3", title: "Exercise 2.3", topic: "Common Logarithm",
  concept: "Printed pp. 25–30 distinguish the characteristic from the mantissa. Writing $N=a\\times10^k$ with $1\\le a<10$ makes $k$ the characteristic and $\\log_{10}a$ the mantissa. The natural logarithm has base $e$.",
  items: [
    {
      number: "1", page: 30, hint: "Normalize each coefficient so it lies between 1 and 10.",
      working: "(i) $5.287\\times10^3$, (ii) $5.928\\times10^1$, (iii) $5.67\\times10^{-2}$, (iv) $2.347\\times10^2$, (v) $4.9\\times10^{-5}$, (vi) $1.45\\times10^5$. The characteristic is the exponent of 10 in each case.",
      answer: "(i) $3$, (ii) $1$, (iii) $-2$, (iv) $2$, (v) $-5$, (vi) $5$.",
    },
    {
      number: "2", page: 30, hint: "Separate the power of ten from the mantissa when using a log table.",
      working: [
        "- (i) $1+\\log 4.3\\approx1+0.6335$. (ii) $2+\\log 5.79\\approx2+0.7627$. (iii) $0+\\log 1.982\\approx0+0.2971$.",
        "- (iv) $-2+\\log 8.76\\approx-2+0.9425$. (v) $-2+\\log 4.7\\approx-2+0.6721$. (vi) $-4+\\log 3.54\\approx-4+0.5490$.",
      ].join("\n"),
      answer: "(i) $1.6335$, (ii) $2.7627$, (iii) $0.2971$, (iv) $-1.0575$, (v) $-1.3279$, (vi) $-3.4510$.",
    },
    {
      number: "3", page: 30, hint: "Compare each argument with 3.177 multiplied by a power of 10.",
      working: "The factors in (i), (ii) and (iii) are $10^3$, $10^1$ and $10^{-2}$. Add their exponents to the supplied value $0.5019$.",
      answer: "(i) $3.5019$, (ii) $1.5019$, (iii) $-1.4981$.",
    },
    {
      number: "4", page: 30, hint: "Use the base-ten antilogarithm, or compute $x=10^{\\log x}$.",
      working: [
        "- (i) $10^{0.0065}\\approx1.01508$. (ii) $10^1\\cdot10^{0.192}\\approx15.55966$.",
        "- (iii) $10^{-4}\\cdot10^{0.566}\\approx0.000368129$. (iv) $10^{-2}\\cdot10^{0.4274}\\approx0.0267547$.",
        "- (v) $10^4\\cdot10^{0.3561}\\approx22{,}703.8757$. (vi) $10^{-3}\\cdot10^{0.9816}\\approx0.00958517$.",
      ].join("\n"),
      answer: "(i) $1.015$, (ii) $15.56$, (iii) $0.0003681$, (iv) $0.02675$, (v) $22{,}704$ to the nearest integer, (vi) $0.009585$. The printed key's $2270$ in (v) is inconsistent with the characteristic 4.",
    },
  ],
};

const logLaws: SolutionSection = {
  ...math,
  id: "math9-exercise-2-4", title: "Exercise 2.4", topic: "Laws of Logarithms", answerEndPage: 262,
  concept: "Printed pp. 30–34 use the product, quotient and power laws. Add or subtract logarithms only after checking their bases match. Logarithm arguments must be positive, and the base must be positive and different from 1.",
  items: [
    {
      number: "1", page: 34, hint: "Combine each expression into logarithms of exact powers of their bases.",
      working: [
        "- (i) $\\log_2(18/9)=\\log_2 2$. (ii) $\\log_2(64\\cdot2)=\\log_2 128$.",
        "- (iii) $\\log_3\\sqrt[3]{8}-\\log_3 18=\\log_3(2/18)=\\log_3(1/9)$.",
        "- (iv) $\\log(2^2\\cdot25)=\\log 100$. (v) $(1/3)\\cdot3+2\\cdot2=5$. (vi) $\\log_3(12/4)=\\log_3 3$.",
      ].join("\n"),
      answer: "(i) $1$, (ii) $7$, (iii) $-2$, (iv) $2$, (v) $5$, (vi) $1$.",
    },
    {
      number: "2", page: 34, hint: "Move coefficients into powers before combining logarithms.",
      working: [
        "- (i) The new factors are $\\sqrt{25}$ and $3^2$, yielding 45. (ii) Divide 9 by $1/3$ to get 27.",
        "- (iii) $\\log_5 b^2=2\\log_5 b$ and $\\log_a 5^3=3\\log_a 5$ for the positive variables assumed in the key. Change base to get $6\\log_a b=\\log_a(b^6)$. The combined form is also valid for negative $b\\ne0$.",
        "- (iv) Multiply $x^2$ by $y$. (v) Multiply $x^4$ by $z$ and divide by $y$. (vi) Multiply $a^2$ by $b^3$ and divide by $c^4$.",
      ].join("\n"),
      answer: "(i) $\\log 45$, (ii) $\\log 27$, (iii) $\\log_a(b^6)$, (iv) $\\log_3(x^2y)$, (v) $\\log_5(x^4z/y)$, (vi) $\\ln(a^2b^3/c^4)$.",
    },
    {
      number: "3", page: 34, hint: "Expand quotients as differences and rewrite roots as fractional powers.",
      working: "For the textbook's positive-variable forms, expand each product into a sum and each quotient into a difference. (ii) $8a^6=2^3a^6$, then multiply the entire expansion by $1/2$. (iv) Multiply the entire expansion by $1/9$. (v) $16=2^4$, and the cube root multiplies each log term by $1/3$. In (vi), both quotient terms are multiplied by 5.",
      answer: [
        "- (i) $\\log 11-\\log 5$.",
        "- (ii) $(3/2)\\log_5 2+3\\log_5 a$.",
        "- (iii) $2\\ln a+\\ln b-\\ln c$.",
        "- (iv) $(\\log x+\\log y-\\log z)/9$.",
        "- (v) $(4/3)\\ln 2+\\ln x$.",
        "- (vi) $5[\\log_2(1-a)-\\log_2 b]$, with $1-a>0$ and $b>0$ for this form.",
      ].join("\n"),
    },
    {
      number: "4", page: 34, hint: "Combine like-base logarithms, convert to exponential form and check the domain.",
      working: [
        "- (i) $\\log(2x)=1$, so $2x=10$ with $x>0$. (ii) $\\log_2(8x)=5$, so $8x=32$ with $x>0$.",
        "- (iii) Base 3 gives $4x=5(x+2)$. (iv) Base 3 gives $-3(x-6)=3$.",
        "- (v) $5x-10=100$, and $x>2$ holds. (vi) $(x+1)/(x-4)=2^2=4$. Then $x+1=4x-16$ and $3x=17$. The root exceeds 4 as required.",
      ].join("\n"),
      answer: "(i) $5$, (ii) $4$, (iii) $-10$, (iv) $5$, (v) $22$, (vi) $17/3$.",
    },
    {
      number: "5", page: 35, hint: "Compute the common logarithm of each expression first, then find its antilogarithm.",
      working: [
        "- (i) $\\log 3.68+\\log 4.21-\\log 5.234\\approx0.47130$.",
        "- (ii) $\\log 4.67+\\log 2.11+\\log 2.397\\approx1.37327$.",
        "- (iii) $2\\log 20.46+\\log 2.4122-\\log 754.3\\approx0.12668$.",
        "- (iv) $(\\log 9.364)/3+\\log 21.64-\\log 3.21\\approx1.15257$.",
        "Raise 10 to each result. Keep intermediate log digits until the final rounding step.",
      ].join("\n"),
      answer: "(i) $2.960$, (ii) $23.62$, (iii) $1.339$, (iv) $14.21$.",
    },
    { number: "6", page: 35, hint: "Evaluate the ratio of amplitudes before taking its logarithm.", working: "$M=\\log_{10}(10000/10)=\\log_{10}(1000)=\\log_{10}(10^3)$.", answer: "$M=3$." },
    { number: "7", page: 35, hint: "Divide the target amount by the starting amount to isolate the exponential term.", working: "$2=1.05^t$ implies $t=\\log 2/\\log 1.05\\approx14.2067$. The key rounds this to a whole year. If the account credits interest only at the end of each year, it first reaches twice the principal at the end of year 15.", answer: "About $14.21$ years under the given model. The printed key rounds to 14 years." },
    { number: "8", page: 35, hint: "There are five 100-metre increases.", working: "$T=20(0.97)^{500/100}=20(0.97)^5\\approx17.17468$.", answer: "$17.17^\\circ\\mathrm C$." },
  ].map((item) => ({ ...item, excluded2027: true as const })),
};

const logReview: SolutionSection = {
  ...math,
  id: "math9-review-2", title: "Review Exercise 2", topic: "Logarithms", answerPage: 262,
  concept: "Printed pp. 35–36 review scientific notation, logarithmic and exponential forms, and applying the laws of logarithms.",
  items: [
    { number: "1(i)", page: 35, hint: "Expand the power of ten.", working: "$5.2\\times1{,}000{,}000=5{,}200{,}000$.", answer: "c." },
    { number: "1(ii)", page: 35, hint: "Move the decimal point four places right to get the coefficient.", working: "$0.00034=3.4\\times10^{-4}$.", answer: "b." },
    { number: "1(iii)", page: 35, hint: "Recall the meaning of common logarithm.", working: "The common logarithm is $\\log_{10}$.", answer: "b, base 10." },
    { number: "1(iv)", page: 35, hint: "The logarithm asks for the exponent.", working: "$2$ must be raised to $3$ to give $2^3$.", answer: "d, 3.", excluded2027: true },
    { number: "1(v)", page: 35, hint: "Write 100 as a power of 10.", working: "$100=10^2$, so $\\log 100=2$.", answer: "a." },
    { number: "1(vi)", page: 35, hint: "Factor 200 into 2 times a power of ten.", working: "$\\log(2\\cdot10^2)=0.3010+2$.", answer: "c, $2.3010$." },
    { number: "1(vii)", page: 36, hint: "Check the domain of the logarithm.", working: "$10^x>0$ for every real $x$, so there is no real logarithm of zero.", answer: "d, undefined." },
    { number: "1(viii)", page: 36, hint: "Count the zeros after 1.", working: "$10{,}000=10^4$.", answer: "c, 4." },
    { number: "1(ix)", page: 36, hint: "Use the product law.", working: "$\\log 5+\\log 3=\\log(5\\cdot3)$.", answer: "d, $\\log 15$.", excluded2027: true },
    { number: "1(x)", page: 36, hint: "Keep the same base and make the exponent the result.", working: "$3^4=81$ means the exponent required for base 3 to give 81 is 4.", answer: "c, $\\log_3 81=4$.", excluded2027: true },
    { number: "2", page: 36, hint: "Set the coefficient to at least 1 and less than 10.", working: "For (i) move the decimal four places right, giving exponent $-4$. For (ii) move it twice left, giving exponent $2$. For (iii) rewrite $0.33$ as $3.3\\times10^{-1}$, so the exponent is $3-1$.", answer: "(i) $5.67\\times10^{-4}$, (ii) $7.34\\times10^2$, (iii) $3.3\\times10^2$." },
    { number: "3", page: 36, hint: "Shift the decimal right for a positive exponent and left for a negative one.", working: "Move the point three places right in (i), four places left in (ii), and six places left in (iii). Add zeros as needed to maintain place value.", answer: "(i) $2600$, (ii) $0.0008794$, (iii) $0.000006$." },
    { number: "4", page: 36, hint: "The exponent becomes the logarithm's value.", working: "Take logs with the base of each original power. The right-hand side of the original equation becomes the argument.", answer: "(i) $\\log_3 2187=7$, (ii) $\\log_a c=b$, (iii) $\\log_{12}144=2$." },
    { number: "5", page: 36, hint: "The value of the logarithm becomes the exponent.", working: "In each part use the logarithm base as the exponential base and the argument as the result.", answer: "(i) $4^x=8$, (ii) $9^3=729$, (iii) $4^5=1024$." },
    { number: "6(i)", page: 36, hint: "Rewrite 0.5 as one half.", working: "$\\log_9 x=0.5$ gives $x=9^{1/2}=3$.", answer: "$x=3$." },
    { number: "6(ii)", page: 36, hint: "Write both sides using base 3.", working: "$(1/9)^{3x}=3^{-6x}$ and $27=3^3$, so $-6x=3$.", answer: "$x=-1/2$.", excluded2027: true },
    { number: "6(iii)", page: 36, hint: "Write both sides using base 2.", working: "$(1/32)^{2x}=2^{-10x}$ and $64=2^6$, so $-10x=6$.", answer: "$x=-3/5$.", excluded2027: true },
    { number: "7", page: 36, hint: "Use the power law before combining sums and differences.", working: "(i) Divide $x^7$ by $(y^2)^3$. (ii) $4^3/32=2$. (iii) The cube root of $8\\cdot27$ is 6. Divide by 3 to obtain 2.", answer: "(i) $\\log(x^7/y^6)$, (ii) $\\log 2$, (iii) $\\log_5 2$.", excluded2027: true },
    { number: "8", page: 36, hint: "Expand each product and pull down exponents. Treat the variables as positive as in the book's answer forms.", working: "(i) Expand three factors and bring down 6 from $z^6$. (ii) Take $1/6$ times the expansion of $m^5n^3$. (iii) Take half of the expansion of $2^3x^3$.", answer: "(i) $\\log x+\\log y+6\\log z$, (ii) $(5\\log_3 m+3\\log_3 n)/6$, (iii) $(3/2)(\\log 2+\\log x)$.", excluded2027: true },
    { number: "9", page: 36, hint: "Find the logarithm, then take the antilogarithm.", working: "(i) Divide $\\log 68.24$ by 3. (ii) Add $\\log 319.8$ and $\\log 3.543$. (iii) Add $\\log 36.12$ and $\\log 750.9$, then subtract $\\log 113.2$ and $\\log 9.98$. Taking the antilogarithms gives approximately $4.08645$, $1133.0514$ and $24.00783$.", answer: "(i) $4.086$, (ii) $1133$, (iii) $24.01$.", excluded2027: true },
    { number: "10", page: 36, hint: "Divide by the initial population before taking logarithms.", working: "$35/22=(1.025)^t$, so $t=\\log(35/22)/\\log(1.025)\\approx18.8034$. Adding this to 2016 gives approximately $2034.8034$.", answer: "2035 to the nearest year.", excluded2027: true },
  ],
};

const sections = [realNumbers, radicals, applications, realNumbersReview, math, logarithms, commonLogs, logLaws, logReview, ...class9PhysicsSolutions, ...additionalClass9MathSolutions, ...class9OtherSolutions, ...class10Solutions, ...class10MathSolutions, ...englishGrammarSolutions, ...punjabPracticalSolutions, ...class10ComputerModelPaper, ...class10PhysicsModelPaper, ...class9PhysicsModelPaper];

export function chapterSolutions(courseId: string, chapterId: string) {
  return sections.filter((section) => section.courseId === courseId && section.chapterId === chapterId);
}

export function bookSolution(courseId: string, chapterId: string, reference: string) {
  for (const section of chapterSolutions(courseId, chapterId)) {
    if (!reference.startsWith(section.id + ":")) continue;
    const item = findQuestion(section, reference.slice(section.id.length + 1));
    if (item) return { section, item };
  }
}

export function numberedBookSolution(courseId: string, question: string, options: { title?: string; kind?: SolutionSection["kind"]; sectionLetter?: string; sectionKind?: "short" | "long"; numerical?: boolean; multipleChoice?: boolean; chapterId?: string; chapterNumber?: number; page?: number; part?: string }) {
  const matches = sections.flatMap((section) => {
    if (section.courseId !== courseId || section.kind !== options.kind || (options.title && section.title !== options.title) ||
        (options.numerical && !section.title.endsWith(" · Numerical Problems")) ||
        (options.multipleChoice && !section.title.includes("Multiple Choice") && !(section.kind === "model" && section.title.endsWith(" · MCQs"))) ||
        (options.sectionKind === "short" && !/Short (?:Questions|Answers?)|Constructed Response/i.test(section.title)) ||
        (options.sectionKind === "long" && !/Long (?:Questions|Answers?)|Descriptive|Detailed|Comprehensive/i.test(section.title)) ||
        (options.sectionLetter && !section.title.startsWith("Section " + options.sectionLetter + " · ")) ||
        (options.chapterId && section.chapterId !== options.chapterId) ||
        (options.chapterNumber !== undefined && section.chapterNumber !== options.chapterNumber)) return [];
    const item = options.part
      ? section.items.find(({ number }) => number === question + "(" + options.part + ")") ??
        section.items.find(({ number, answer, working }) => number === question &&
          (answer.includes("(" + options.part + ")") || working.includes("**(" + options.part + ")**")))
      : findQuestion(section, question);
    return item && (options.page === undefined || item.page === options.page) ? [{ section, item }] : [];
  });
  return matches.length === 1 ? matches[0] : undefined;
}

function findQuestion(section: SolutionSection, question: string): BookSolution | undefined {
  const exact = section.items.find(({ number }) => number === question);
  if (exact) return exact;
  const parts = section.items.filter(({ number }) => number.startsWith(question + "("));
  const [first] = parts;
  if (!first) return;
  const examParts = parts.filter(({ excluded2027 }) => !excluded2027);
  return {
    number: question, page: first.page, hint: first.hint,
    working: parts.map(({ number, working }) => "**" + number + "** " + working).join("\n\n"),
    answer: parts.map(({ number, answer }) => "**" + number + "** " + answer).join("\n\n"),
    ...(examParts.length === 0 ? { excluded2027: true } : examParts.length !== parts.length ? {
      exam2027: {
        note: "This exercise includes parts that PECTAA excludes from the 2027 exam.",
        working: examParts.map(({ number, working, exam2027 }) => "**" + number + "** " + (exam2027?.working ?? working)).join("\n\n"),
        answer: examParts.map(({ number, answer, exam2027 }) => "**" + number + "** " + (exam2027?.answer ?? answer)).join("\n\n"),
      },
    } : {}),
  };
}

export function bookConcept(courseId: string, chapterId: string, topics?: readonly string[] | string) {
  const selected = typeof topics === "string" ? topics ? [topics] : undefined : topics;
  return chapterSolutions(courseId, chapterId).filter((section) => section.concept && section.kind !== "practical" && section.kind !== "model" && !section.title.startsWith("Review Exercise") && (!selected || selected.includes(section.topic))).map((section) => section.concept).join(" ") || undefined;
}
