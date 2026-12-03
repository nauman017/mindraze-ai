import type { BookSolution, SolutionSection } from "./book-solutions";

const math = String.raw;
const sectionNames = {
  A: "Multiple Choice Questions",
  B: "Short Answer Questions",
  C: "Constructed Response Questions",
  D: "Comprehensive Questions",
  E: "Numerical Problems",
} as const;

// PECTAA notification 1238, Annex A, PDF pages 2–3. The letters follow the book’s exercise sections.
const excludedQuestions: Record<number, Partial<Record<keyof typeof sectionNames, number[]>>> = {
  1: { A: [3, 6, 8, 11], B: [5, 8, 9, 10, 11], C: [1, 2, 4, 8, 10], D: [3, 4, 5], E: [2, 5, 7, 9] },
  2: { A: [5, 6, 8, 9, 10], B: [6, 7, 8], C: [1, 3, 4, 5], D: [3, 5, 7], E: [5, 8, 10] },
  3: { A: [4, 7, 8], B: [7, 8, 10], C: [3], D: [6], E: [5, 6, 8, 9] },
  4: { A: [4, 5, 6, 8], B: [5, 6, 8, 9, 10], C: [3, 5], D: [2, 4], E: [2, 5, 6, 9, 10] },
  5: { A: [2, 4, 7], B: [3, 6, 10], C: [2, 5, 8, 9], D: [3, 5], E: [2, 5, 7, 8, 9, 12, 13] },
  6: { A: [2, 4, 5], B: [2, 6, 9], C: [1, 3, 4, 6, 7, 8, 9, 10], D: [2, 5], E: [3, 8, 10, 11, 12] },
  7: { A: [1, 2, 7, 10, 11], B: [1, 2, 3, 6, 9, 10, 11, 14, 15], C: [1, 4, 5, 7, 8, 10, 11, 12], D: [1, 4, 5], E: [5, 6] },
  8: { A: [3, 4, 6, 7, 8], B: [5, 6, 7], C: [3, 5], D: [5, 6] },
  9: { A: [4, 5, 7, 11], B: [3, 7, 8], C: [5, 6, 8, 9, 10], D: [2, 4] },
};

function section(chapter: number, letter: keyof typeof sectionNames, topic: string, items: BookSolution[], concept = ""): SolutionSection {
  return {
    id: `physics9-chapter-${chapter}-${letter === "E" ? "numericals" : letter.toLowerCase()}`,
    courseId: "physics-9",
    chapterId: "punjab-" + chapter,
    chapterNumber: chapter,
    title: "Section " + letter + " · " + sectionNames[letter],
    topic,
    book: "Physics 9, English medium (PCTB)",
    ...(letter === "E" && { answerPage: items[0].page }),
    concept,
    items: items.map((item) => excludedQuestions[chapter]?.[letter]?.includes(Number(item.number.split(".")[1]))
      ? { ...item, excluded2027: true }
      : item),
  };
}

function numerical(number: string, page: number, title: string, given: string, find: string, formula: string, steps: string[], answer: string): BookSolution {
  return { number, page, title, given, find, formula, hint: "", working: steps.map((step, i) => (i + 1) + ". " + step).join("\n"), answer };
}

function plot(xLabel: string, yLabel: string, points: [number, number][]) {
  return "\n\n```plot\n" + JSON.stringify({ xLabel, yLabel, points }) + "\n```";
}

function written(chapter: number, start: number, questions: [number, string, string, string, BookSolution["exam2027"]?][]): BookSolution[] {
  return questions.map(([page, title, answer, working, exam2027], index) => ({ number: chapter + "." + (start + index), page, title, hint: "", answer, working, exam2027 }));
}

const measuring = section(1, "E", "Scientific Notation", [
  numerical("1.1", 27, "Seconds in a day, week and month", "1 day = 24 h. Use 7 days for a week and 30 days for the textbook’s month.", "Express each duration in seconds with a suitable SI prefix.",
    math`$1\ \mathrm{h}=3600\ \mathrm{s}$, $1\ \mathrm{ks}=10^3\ \mathrm{s}$ and $1\ \mathrm{Ms}=10^6\ \mathrm{s}$ (SI prefixes, pp. 9–10).`, [
      math`**(a)** One day is $24\times60\times60=86{,}400\ \mathrm{s}$. Divide by $1000$ to express it in ks.`,
      math`**(b)** One week is $7\times86{,}400=604{,}800\ \mathrm{s}$. Divide by $1000$ for ks.`,
      math`**(c)** A 30-day month is $30\times86{,}400=2{,}592{,}000\ \mathrm{s}$. Divide by $10^6$ for Ms.`,
    ], "(a) 86.4 ks, (b) 604.8 ks, (c) 2.592 Ms."),
  numerical("1.2", 27, "Write the time intervals in scientific notation", "From 1.1: 86,400 s, 604,800 s and 2,592,000 s.", "Write the three values in scientific notation.",
    math`Scientific notation is $a\times10^n$ with $1\le |a|<10$ (p. 10).`, [
      math`**(a)** Move the decimal four places left: $86{,}400=8.64\times10^4$.`,
      math`**(b)** Move it five places left: $604{,}800=6.048\times10^5$.`,
      math`**(c)** Move it six places left: $2{,}592{,}000=2.592\times10^6$. The unit stays seconds.`,
    ], math`(a) $8.64\times10^4\ \mathrm{s}$, (b) $6.048\times10^5\ \mathrm{s}$, (c) $2.592\times10^6\ \mathrm{s}$.`),
  numerical("1.3", 27, "Add and subtract in scientific notation", math`(a) $4\times10^{-4}+3\times10^{-5}$ kg. (b) $5.4\times10^{-6}-3.2\times10^{-5}$ m.`, "Express both results in scientific notation.",
    math`Use $a10^n\pm b10^n=(a\pm b)10^n$ after converting both terms to the same power (scientific notation, p. 10).`, [
      math`**(a)** $3\times10^{-5}=0.3\times10^{-4}$, so add $4+0.3=4.3$ and keep $10^{-4}$.`,
      math`**(b)** $5.4\times10^{-6}=0.54\times10^{-5}$. Subtract $0.54-3.2=-2.66$ and keep $10^{-5}$.`,
    ], math`(a) $4.3\times10^{-4}\ \mathrm{kg}$, (b) $-2.66\times10^{-5}\ \mathrm{m}$.`),
  numerical("1.4", 27, "Multiply and divide quantities with powers of ten", math`(a) $(5\times10^4\ \mathrm m)(3\times10^{-2}\ \mathrm m)$. (b) $(6\times10^8\ \mathrm{kg})/(3\times10^4\ \mathrm{m^3})$.`, "Find the product and quotient, including their units.",
    math`$10^m10^n=10^{m+n}$ and $10^m/10^n=10^{m-n}$. Normalize the result using scientific notation (p. 10).`, [
      math`**(a)** Multiply coefficients and add exponents: $5(3)\times10^{4-2}=15\times10^2$. Thus $15\times10^2=1.5\times10^3$, with $\mathrm m\cdot\mathrm m=\mathrm{m^2}$.`,
      math`**(b)** Divide coefficients and subtract exponents: $(6/3)\times10^{8-4}=2\times10^4$. The unit is $\mathrm{kg/m^3}$.`,
    ], math`(a) $1.5\times10^3\ \mathrm{m^2}$, (b) $2.0\times10^4\ \mathrm{kg\,m^{-3}}$ as printed.`),
  numerical("1.5", 27, "Convert kilometres inside a compound calculation", math`$\frac{(3\times10^2\ \mathrm{kg})(4.0\ \mathrm{km})}{5\times10^2\ \mathrm{s^2}}$.`, "Evaluate in SI units and scientific notation.",
    math`$1\ \mathrm{km}=10^3\ \mathrm m$ and $10^m/10^n=10^{m-n}$ (pp. 9–10).`, [
      math`Convert the length: $4.0\ \mathrm{km}=4.0\times10^3\ \mathrm m$.`,
      math`Substitute: $\frac{3(4.0)}{5}\times10^{2+3-2}\ \mathrm{kg\,m\,s^{-2}}$. The coefficient is $12/5=2.4$.`,
    ], math`$2.4\times10^3\ \mathrm{kg\,m\,s^{-2}}$.`),
  numerical("1.6", 27, "Count significant figures", "0.0045 m, 2.047 m, 3.40 m and 3.420 × 10⁴ m.", "Count the significant digits in each measurement.",
    "Leading zeros are placeholders. Zeros between significant digits and trailing zeros after a decimal point are significant (pp. 20–21).", [
      "**(a)** Ignore the leading zeros; count 4 and 5.",
      "**(b)** The 0 between 2 and 4 counts. **(c)** The final 0 after the decimal also counts.",
      "**(d)** Count 3, 4, 2 and 0 in the coefficient. The power of ten only changes the scale.",
    ], "(a) 2, (b) 4, (c) 3, (d) 4."),
  numerical("1.7", 27, "Normalize the two measurements", math`(a) $0.0035\ \mathrm m$. (b) $206.4\times10^2\ \mathrm m$.`, "Rewrite both quantities in scientific notation.",
    math`Write the coefficient between 1 and 10 and combine powers with $10^m10^n=10^{m+n}$ (p. 10).`, [
      math`**(a)** Moving the decimal three places right means $0.0035=3.5\times10^{-3}$.`,
      math`**(b)** $206.4=2.064\times10^2$. Multiply by the original $10^2$ to obtain the new exponent $4$.`,
    ], math`(a) $3.5\times10^{-3}\ \mathrm m$, (b) $2.064\times10^4\ \mathrm m$.`),
  numerical("1.8", 27, "Use suitable SI prefixes", math`(a) $5.0\times10^4$ cm. (b) $580\times10^2$ g. (c) $45\times10^{-4}$ s.`, "Write each value with a prefix suitable for its size.",
    math`Use $1\ \mathrm{km}=10^5\ \mathrm{cm}$, $1\ \mathrm{kg}=10^3\ \mathrm g$ and $1\ \mathrm{s}=10^3\ \mathrm{ms}$ (pp. 9–10).`, [
      math`**(a)** $(5.0\times10^4)/10^5=0.5$ km.`,
      math`**(b)** $(580\times10^2)/10^3=58$ kg.`,
      math`**(c)** $(45\times10^{-4})10^3=4.5$ ms.`,
    ], "(a) 0.5 km, (b) 58 kg, (c) 4.5 ms."),
  numerical("1.9", 27, "Calculate the distance in one light-year", math`Light speed $v=3.0\times10^8\ \mathrm{m\,s^{-1}}$. Use 365 days for one year.`, "Find the distance light travels in one year.",
    math`$d=vt$, using the textbook’s speed relation $v=d/t$ (Chapter 2, p. 35).`, [
      math`Convert the year to seconds: $t=365\times24\times60\times60=31{,}536{,}000\ \mathrm s$.`,
      math`Substitute: $d=(3.0\times10^8)(3.1536\times10^7)=9.4608\times10^{15}\ \mathrm m$. The seconds cancel.`,
      "Round to the textbook’s displayed value.",
    ], math`$9.46\times10^{15}\ \mathrm m$.`),
  numerical("1.10", 27, "Convert mercury’s density to SI units", math`$\rho=13.6\ \mathrm{g\,cm^{-3}}$.`, "Express the density in kilograms per cubic metre.",
    math`$\rho=m/V$ (Chapter 6, p. 130). Use $1\ \mathrm g=10^{-3}\ \mathrm{kg}$ and $1\ \mathrm{cm}=10^{-2}\ \mathrm m$.`, [
      math`Convert the numerator: $13.6\ \mathrm g=13.6\times10^{-3}\ \mathrm{kg}$.`,
      math`Cube the length conversion: $1\ \mathrm{cm^3}=(10^{-2}\ \mathrm m)^3=10^{-6}\ \mathrm{m^3}$.`,
      math`Divide: $\frac{13.6\times10^{-3}}{10^{-6}}=13.6\times10^3=1.36\times10^4$.`,
    ], math`$1.36\times10^4\ \mathrm{kg\,m^{-3}}$.`),
], "Physical measurements use a number and a unit. Convert to compatible units first, then apply the rule and carry units through every line.");

const units = "Length: metre (m). Mass: kilogram (kg). Time: second (s). Electric current: ampere (A). Temperature: kelvin (K). Amount of substance: mole (mol). Luminous intensity: candela (cd).";
const measurementQuestions = [
  section(1, "A", "Physical and Non-Physical Quantities", written(1, 1, [
    [24, "Measure a few sheets of cardboard", "(d) Micrometer screw gauge.", "A micrometer measures small thicknesses more finely than the other listed instruments. Take gentle readings without compressing the cardboard."],
    [24, "Value of one femtometre", math`(b) $10^{-15}\ \mathrm m$.`, math`The SI prefix femto, symbol f, multiplies the unit by $10^{-15}$.`],
    [24, "What a light-year measures", "(c) Distance.", "A light-year is the distance that light travels in one year. A year specifies the time used to calculate that distance."],
    [24, "Identify the non-physical quantity", "(c) Colour, as listed in the question.", "Distance, density and temperature have defined numerical units. A colour name describes appearance. Light associated with a colour can still be measured by wavelength or frequency."],
    [24, "Read the meniscus correctly", "(d) Eye level with the bottom of the meniscus.", "For water, the surface curves down at the centre. Keep the cylinder upright on a flat surface and read the bottom at eye level to avoid parallax."],
    [24, "Unit for daily water intake", "(b) Litre.", "A person typically drinks an amount on the scale of litres. Kilograms measure mass. Cubic metres are unnecessarily large and millilitres would express the same amount with a large number."],
    [24, "Use of a displacement can", "(d) Volume of a solid.", "Fully submerge a solid of suitable size and collect the displaced water. Its volume equals the volume of the submerged solid."],
    [24, "Subtract two measured lengths", "(b) 2.0 cm.", math`The raw difference is $12.321-10.3=2.021$ cm. The least precise input is written to one decimal place, so report the result to one decimal place.`],
    [24, "Read a Vernier caliper to its precision", "(c) 3.47 cm.", "The book’s usual Vernier least count is 0.01 cm. Report two decimal places, matching that precision."],
    [24, "Estimate a page thickness", math`(b) $1\times10^{-4}\ \mathrm m$.`, "That equals 0.1 mm, the right order of magnitude for paper. The options on atomic scales or several centimetres are unsuitable."],
    [24, "Calculate the Vernier constant", "(c) 0.05 mm.", math`One Vernier division is $(9/10)(0.5)=0.45$ mm. The Vernier constant is the difference between one main-scale division and one Vernier division, $0.50-0.45=0.05$ mm.`],
  ])),
  section(1, "B", "Physical and Non-Physical Quantities", written(1, 1, [
    [25, "Measurement of a non-physical quantity", "It has no direct physical measurement with a standard physical unit.", "For example, a judgement such as beauty can be scored according to agreed criteria, but the score is a rating rather than a physical reading."],
    [25, "Two parts of a measurement", "A numerical value and a unit.", "Measurement compares an unknown quantity to a standard amount of the same kind. In 2 m, the number is 2 and the metre is the unit."],
    [25, "Purpose of standard units", "They make measurements reproducible and comparable.", "If two students use different hand spans to measure one desk, their counts can disagree. A shared metre scale lets them compare readings directly."],
    [25, "Give examples of base and derived quantities", "Base: length, mass, time. Derived: area, speed, density.", math`Area is length times length, speed is distance per time, and density is mass per volume. Each combines quantities that use base units.`],
    [25, "SI unit for desk height", "Metre (m).", "Height is a length. A desk of height 75 cm is 0.75 m, where metre is the SI base unit of length."],
    [25, "Name the seven SI base units", units, "These units are the SI starting points for the main measurement quantities. Units such as newton or joule are derived from them."],
    [25, "Why SI prefixes help", "Examples of smaller units: milli (m), micro (µ), nano (n). Larger units: kilo (k), mega (M), giga (G).", math`Prefixes represent powers of ten. For example, $0.001$ m is 1 mm, which is easier to read and write. Prefix symbols are case-sensitive.`],
    [25, "Expand four prefixed measurements", math`(a) $5\times10^{-12}\ \mathrm m$, (b) $15\times10^{-9}\ \mathrm s$, (c) $6\times10^{-6}\ \mathrm m$, (d) $5\times10^{-15}\ \mathrm s$.`, "Apply the prefix factor to the numerical value and leave the base unit in place. Pico, nano, micro and femto mean powers −12, −9, −6 and −15, respectively."],
    [25, "Parts and readings of Vernier calipers", "Use them for outside or inside dimensions and depths. The two scales are the main and Vernier scales.", "For the least count subtract one Vernier division from one main-scale division. With the jaws closed, a reading other than zero is the zero error. Subtract this signed error from a measured reading."],
    [25, "Use the Vernier diagram", "Least count 0.01 cm, Vernier contribution 0.05 cm, length 2.65 cm.", math`The Vernier zero has passed 2.6 cm. The fifth Vernier mark lines up with a main-scale mark. Take $2.6+5(0.01)=2.65$ cm, assuming no zero error.`],
    [25, "Choose the correct ruler sight line", "B, 6.0 cm.", "At B the line of sight is directly above the end mark. Viewing from either side makes the reading appear shifted by parallax."],
  ])),
  section(1, "C", "Length Measuring Instruments", written(1, 1, [
    [25, "Choose a practical unit for each measurement", "(a) mm, (b) cm, (c) m, (d) km, (e) g, (f) kg, (g) min, (h) L, (i) min.", "Use small length units for the coin and book, metres for a field and kilometres between cities. Use grams for a coin, kilograms for a bag, minutes for the two durations and litres for petrol volume."],
    [26, "How standard units help a tailor", "The tailor can reproduce the same garment dimensions and communicate them clearly.", "Centimetres give the cutter and tailor one shared scale. A customer’s waist measurement can be recorded and transferred to a pattern without depending on who measured it."],
    [26, "Read the micrometer scale", "Least count 0.01 mm, rod thickness 9.70 mm.", math`The pitch is $1$ mm per turn and the scale has 100 divisions, so $\mathrm{LC}=1/100=0.01$ mm. Count nine 1 mm divisions after zero before the thimble edge. The datum meets the circular scale at 70, making its contribution $70(0.01)=0.70$ mm. Assuming zero error is absent, the thickness is $9+0.70=9.70$ mm.`],
    [26, "Measure a pencil with a metre rule", "Divide the measured total width of ten touching pencils by ten.", math`Arrange ten similar pencils side by side, without gaps, with their axes parallel. Measure their total width $W$ perpendicular to the axes. The average diameter is $W/10$. A 1 mm scale interval on $W$ becomes 0.1 mm per pencil, though gaps and unequal diameters still affect accuracy.`],
    [26, "Use a damaged ruler", "Start at a clear graduation and subtract that start reading.", "Place one end at a clear mark such as 1.0 cm. Read the far end at eye level and subtract 1.0 cm instead of treating the worn end as zero."],
    [26, "Keep the object close to the scale", "It reduces parallax error.", "A gap lets the object’s end appear to line up with different graduations as your eye moves. Place it against the scale and view perpendicularly."],
    [26, "Choose a shared unit", "A standard unit keeps the size of the comparison fixed.", "Given the same quantity and the same reliable standard, measurements can be repeated and compared. An arbitrary unit may change between observers."],
    [26, "Natural phenomena for time standards", "Examples include regular atomic transitions, Earth’s rotation, and its orbit.", "Count recurring events. A day and a year are useful clocks on large scales, while atomic transitions make a much more reproducible standard for seconds."],
    [26, "Read the meniscus in a wide vessel", "The middle is broad and nearly level, so its lowest level is harder to locate precisely.", "Surface effects bend water most noticeably near the walls. In a wider vessel the central area is much flatter, and a small change in water volume also gives a smaller change in height."],
    [26, "Measure inside diameter and depth", "(i) Internal jaws of Vernier calipers. (ii) Depth rod of Vernier calipers.", "For an inside diameter, open the internal jaws until they gently touch opposite walls. For depth, rest the caliper on the rim and extend the rod to the bottom."],
  ])),
  section(1, "D", "Base and Derived Physical Quantities", written(1, 1, [
    [26, "Base and derived quantities with SI units", units, "A base quantity is chosen as an independent reference in SI, such as length. A derived quantity is defined by a relation between quantities. For example, area is derived from length × length with unit m²."],
    [26, "Derive three SI units", math`Speed: $\mathrm{m\,s^{-1}}$. Density: $\mathrm{kg\,m^{-3}}$. Force: $\mathrm{kg\,m\,s^{-2}}=\mathrm N$.`, math`Divide distance by time for speed. Divide mass by volume in $\mathrm{m^3}$ for density. From $F=ma$, multiply kilograms by $\mathrm{m\,s^{-2}}$ for force.`],
    [26, "Compare Vernier calipers and a micrometer", "Both measure length and need a zero-error check. The micrometer is typically finer.", "Vernier calipers combine a sliding Vernier scale with the main scale. Their jaws and depth rod handle external measurements, internal diameters and depths. A micrometer combines a screw-driven thimble with a sleeve scale and is usually used for thickness or small external diameters."],
    [26, "Distinguish three sources of experimental error", "Human errors are observer mistakes, random errors scatter readings, and systematic errors bias them.", "For a human error, reread the procedure and check viewing position and data entry. To lessen random variation, repeat measurements and average. To remove systematic bias, calibrate the instrument or apply its measured zero correction."],
    [26, "Compare precision and accuracy", "Precision concerns agreement within a set of readings. Accuracy concerns closeness to a reference value.", "For a 10.00 cm reference, 9.49, 9.50 and 9.50 cm are tightly grouped but biased low. Readings near 10.00 cm can be more accurate even if they have a larger spread."],
  ])),
];

const kinematics = section(2, "E", "Acceleration", [
  numerical("2.1", 51, "Draw two vectors to scale", math`(a) $400\ \mathrm{m\,s^{-1}}$ at $60^\circ$. (b) $50\ \mathrm N$ at $120^\circ$.`, "Draw a directed line for each vector.",
    "A vector arrow’s length represents its magnitude at the chosen scale. Its angle is measured anticlockwise from the positive x-axis (vector representation, pp. 30–31).", [
      "Draw horizontal and vertical axes, with a common origin.",
      "**(a)** Use 1 cm for 100 m/s. From the origin, mark 60° above +x and draw a 4 cm arrow along that direction.",
      "**(b)** Use 1 cm for 10 N. From the origin, mark 120° from +x and draw a 5 cm arrow up and left. Label each scale separately.",
    ], "A 4 cm velocity arrow in quadrant I and a 5 cm force arrow in quadrant II."),
  numerical("2.2", 51, "Travel time at an average speed", math`$d=360\ \mathrm{km}$ and $v_{\mathrm{avg}}=72\ \mathrm{km\,h^{-1}}$.`, "Time t.",
    math`$v_{\mathrm{avg}}=d/t$ (average speed, p. 35), so $t=d/v_{\mathrm{avg}}$.`, [
      "Keep distance in kilometres to match the speed’s unit.",
      math`Substitute $t=\frac{360\ \mathrm{km}}{72\ \mathrm{km\,h^{-1}}}=5\ \mathrm h$.`,
    ], "5 h."),
  numerical("2.3", 51, "Truck accelerating from rest", math`$v_i=0$, $v_f=90\ \mathrm{km\,h^{-1}}$, $t=50\ \mathrm s$.`, "Average acceleration a.",
    math`$a=(v_f-v_i)/t$ (acceleration, p. 36).`, [
      math`Convert $90\ \mathrm{km\,h^{-1}}$ to $90(1000/3600)=25\ \mathrm{m\,s^{-1}}$.`,
      math`Substitute $a=(25-0)/50=0.5\ \mathrm{m\,s^{-2}}$.`,
    ], math`$0.5\ \mathrm{m\,s^{-2}}$ in the direction of motion.`),
  numerical("2.4", 51, "Car’s velocity after accelerating", math`$v_i=5\ \mathrm{m\,s^{-1}}$, $a=1.5\ \mathrm{m\,s^{-2}}$, $t=5\ \mathrm s$.`, "Final velocity.",
    math`$v_f=v_i+at$ (first equation of motion, p. 48).`, [
      math`The velocity increase is $at=1.5(5)=7.5\ \mathrm{m\,s^{-1}}$.`,
      math`Add the increase to the initial velocity: $v_f=5+7.5=12.5\ \mathrm{m\,s^{-1}}$.`,
    ], math`$12.5\ \mathrm{m\,s^{-1}}$ forward.`),
  numerical("2.5", 51, "Distance covered by an accelerating motorcycle", math`$v_i=18\ \mathrm{km\,h^{-1}}$, $a=2\ \mathrm{m\,s^{-2}}$, $t=10\ \mathrm s$.`, "Distance in 10 s.",
    math`$S=v_it+\tfrac12at^2$ (second equation of motion, p. 48).`, [
      math`Convert $18\ \mathrm{km\,h^{-1}}$ to $18/3.6=5\ \mathrm{m\,s^{-1}}$.`,
      math`The initial velocity contributes $5(10)=50$ m. The acceleration term contributes $\tfrac12(2)(10^2)=100$ m.`,
      math`Add the contributions: $S=50+100=150$ m.`,
    ], "150 m."),
  numerical("2.6", 51, "Acceleration while braking", math`$v_i=54\ \mathrm{km\,h^{-1}}$, $v_f=0$, $S=25\ \mathrm m$.`, "Acceleration, taking forward as positive.",
    math`$2aS=v_f^2-v_i^2$ (third equation of motion, p. 48). This uses distance without needing time.`, [
      math`Convert $v_i$ to $54/3.6=15\ \mathrm{m\,s^{-1}}$.`,
      math`Isolate $a$: $a=(0^2-15^2)/(2\times25)=-225/50=-4.5\ \mathrm{m\,s^{-2}}$.`,
      "The negative sign means the acceleration points against the motion.",
    ], math`$-4.5\ \mathrm{m\,s^{-2}}$.`),
  numerical("2.7", 51, "Free fall from 45 m", math`$v_i=0$, $S=45\ \mathrm m$ downward, and $g=10\ \mathrm{m\,s^{-2}}$.`, "Time of fall and impact velocity.",
    math`$S=v_it+\tfrac12at^2$ and $v_f=v_i+at$ (p. 48). Choose downward as positive so $a=g$.`, [
      math`Use $45=\tfrac12(10)t^2$. Then $t^2=9\ \mathrm{s^2}$, so take the positive root $t=3$ s.`,
      math`Use $v_f=0+10(3)=30\ \mathrm{m\,s^{-1}}$.`,
    ], math`$3\ \mathrm s$ and $30\ \mathrm{m\,s^{-1}}$ downward.`),
  numerical("2.8", 51, "Average velocity over two sections", math`$S_1=10{,}000$ m at $20$ m/s. $S_2=800$ m at $4$ m/s in the same direction.`, "Average velocity for the entire journey.",
    math`$v_{\mathrm{avg}}=\frac{\text{total displacement}}{\text{total time}}$ (velocity, pp. 35–36).`, [
      math`$t_1=10{,}000/20=500$ s and $t_2=800/4=200$ s.`,
      math`Add the displacements because both are in the same direction: $S=10{,}800$ m. Add the times: $t=700$ s.`,
      math`Divide totals: $v_{\mathrm{avg}}=10{,}800/700\approx15.43\ \mathrm{m\,s^{-1}}$.`,
    ], math`$15.4\ \mathrm{m\,s^{-1}}$ in the direction of travel.`),
  numerical("2.9", 51, "Height of a tower from the fall time", math`$v_i=0$, $t=5\ \mathrm s$, and $g=10\ \mathrm{m\,s^{-2}}$.`, "Height of the tower and impact velocity.",
    math`$S=v_it+\tfrac12at^2$ and $v_f=v_i+at$ (p. 48). Take downward as positive.`, [
      math`$S=0+\tfrac12(10)(5^2)=125\ \mathrm m$.`,
      math`$v_f=0+10(5)=50\ \mathrm{m\,s^{-1}}$.`,
    ], math`$125\ \mathrm m$ and $50\ \mathrm{m\,s^{-1}}$ downward.`),
  numerical("2.10", 51, "Launch speed and maximum height", math`$t=3$ s to the highest point, where $v_f=0$. Launch height is 1 m and $g=10\ \mathrm{m\,s^{-2}}$.`, "Initial velocity and maximum height above the ground.",
    math`$v_f=v_i+at$ and $S=v_it+\tfrac12at^2$ (p. 48). Take upward as positive, so $a=-g$.`, [
      math`$0=v_i-10(3)$, so $v_i=30\ \mathrm{m\,s^{-1}}$ upward.`,
      math`The rise from the launch point is $S=30(3)+\tfrac12(-10)(3^2)=90-45=45$ m.`,
      math`Add the original height: $45+1=46$ m above the ground.`,
    ], math`$30\ \mathrm{m\,s^{-1}}$ upward and $46\ \mathrm m$.`),
], "Use a consistent positive direction. Choose the equation of motion that connects the known quantities to the unknown under constant acceleration.");

const motionQuestions = [
  section(2, "A", "Distance and Displacement", written(2, 1, [
    [48, "Displacement-to-distance ratio", "(d) Equal to or less than one.", "The straight separation cannot exceed the length of the actual path. Equality holds for motion straight in one direction."],
    [48, "Unchanged position relative to a point", "(a) Rest.", "The body remains in the same position in the specified frame of reference."],
    [48, "Distance fallen in the first second", "(a) 5 m.", math`With zero initial velocity and $g=10\ \mathrm{m\,s^{-2}}$, the fall distance is $\tfrac12gt^2=\tfrac12(10)(1)^2=5$ m.`],
    [48, "Distance while accelerating from rest", "(b) 400 m.", math`Convert $144/3.6=40$ m/s. For constant acceleration the average speed is $(0+40)/2=20$ m/s, so the distance is $20(20)=400$ m.`],
    [48, "Time for a quarter of the distance", "(b) 2 s.", math`From rest at constant acceleration, $S=\tfrac12at^2$. One quarter of the distance requires half the time, $4/2=2$ s.`],
    [48, "Compare slopes on the displacement graph", "(a) A’s velocity is greater.", "A’s line slopes upwards while B’s line is horizontal. The gradient gives velocity, so A has positive velocity and B has zero velocity."],
    [48, "Area below the speed-time graph", "(d) Distance covered.", "For constant speed, graph area is speed × time. For changing speed, the individual pieces of area add to the distance travelled."],
    [49, "Slope of speed against time", "(c) Acceleration, for the straight-line case in the chapter.", "The gradient is the change in speed divided by the time. A speed graph alone gives no information about a change of direction."],
    [49, "Slope of distance against time", "(a) Speed.", math`The slope is $\Delta d/\Delta t$, with units of distance per time.`],
    [49, "Velocity graph for uniform acceleration", "(c) Straight rising line with a positive intercept.", "The car starts with positive velocity. Its constant positive acceleration gives a straight line that rises from the initial value."],
  ])),
  section(2, "B", "Scalars and Vectors", written(2, 1, [
    [49, "Define scalar and vector quantities", "A scalar has magnitude only. A vector has magnitude and direction.", "For example, 5 m is a distance, whereas 5 m east is a displacement."],
    [49, "Examples of scalars and vectors", "Scalars: mass, time, distance, speed, temperature. Vectors: displacement, velocity, acceleration, force, momentum.", "A full description of each vector requires its direction as well as its magnitude."],
    [49, "Add vectors with the head-to-tail rule", "The resultant runs from the first tail to the final head.", "Draw the first vector to scale. Translate the next arrow so its tail meets the first head without rotating it or changing its length. Continue with each arrow."],
    [49, "Define the two motion graphs", "Distance–time plots distance against time. Speed–time plots speed against time.", "Place time on the horizontal axis for both. Use distance or speed on the vertical axis. Their slopes describe different quantities."],
    [49, "Do heavier bodies freely fall faster?", "No, when air resistance is negligible and they have the same starting conditions.", "Both accelerate downward at g. Drag can change a real fall in air, where an open sheet of paper and a crumpled one behave differently."],
    [49, "Indicate direction without bold vectors", "Use a sign for one-dimensional motion or state a direction explicitly.", "Choose a positive direction such as east. A negative value then means west. In two dimensions, use components or specify an angle."],
    [49, "Uniform speed versus uniform velocity", "Velocity is uniform only if direction also stays fixed.", "A cyclist going round a circular track at steady speed changes direction at every point."],
    [49, "Acceleration at constant speed or velocity", "(i) No. (ii) Yes, if direction changes.", "Constant velocity keeps both magnitude and direction fixed. Uniform circular motion has constant speed and centripetal acceleration."],
  ])),
  section(2, "C", "Graphical Analysis of Motion", written(2, 1, [
    [49, "When distance equals displacement magnitude", "Equality holds for straight travel without reversing direction.", "Walking 5 m east gives 5 m of both. Walking 5 m east and 2 m west covers 7 m but gives a displacement of 3 m east."],
    [49, "Compare acceleration over two travel lengths", "Under the textbook’s constant-acceleration assumption, the shorter distance with the larger final speed corresponds to the greater acceleration.", math`For objects starting from rest, $2aS=v_f^2$. Therefore $a=v_f^2/(2S)$. A larger numerator and smaller denominator give a larger value. If acceleration varies, these values alone do not identify instantaneous acceleration.`],
    [49, "Can velocity briefly oppose the trip’s average?", "Yes.", "For example, walk 10 m east and 2 m west, taking east as positive. Overall displacement is positive, but velocity during the westward segment is negative."],
    [50, "Velocity-time graph for a ball thrown up", "(c) Straight line descending through zero at T/2.", math`Take upward as positive. Gravity gives $v_f=v_i-gt$. The velocity starts positive, is zero at the top, and becomes negative on the way down.`],
    [50, "Velocities on the cyclist’s three segments", math`(a) $+20$ km/h, (b) $0$ km/h, (c) $-12$ km/h, taking away from the start as positive.` + plot("Time (min)", "Position from start (km)", [[0, 0], [6, 2], [10, 2], [20, 0]]), math`The vertical coordinate is effectively position from the start because it falls on the return leg. Read $(0,0),(6,2),(10,2),(20,0)$ in minutes and km. Slopes are $2/6$, $0/4$ and $-2/10$ km/min. Multiply each by 60 to get km/h.`],
    [50, "Zero velocity with nonzero acceleration", "Yes. A ball at the top of a vertical throw is one example.", "Its velocity is zero for that instant. Gravity still produces downward acceleration, and the ball then starts falling."],
  ])),
  section(2, "D", "Acceleration", written(2, 1, [
    [50, "Graphical representation of a vector", "Draw a scaled arrow with the stated orientation.", "Choose a convenient scale, such as 1 cm for 5 N. A 15 N vector east is an arrow 3 cm long pointing east. Label both the arrow and scale."],
    [50, "Compare rest and motion, speed and velocity", "Rest and motion depend on the reference point. Speed is scalar and velocity is vector.", "A passenger is at rest relative to the bus but moving relative to the road. Average speed divides distance by time; average velocity divides directed displacement by time."],
    [50, "Types of motion with examples", "Motion can be translatory, rotatory, or vibratory.", "In translation, the object changes position as a whole. Examples include a car on a straight road, a stone moving in a circle, and randomly moving gas particles. A fan rotates about an axis. A pendulum oscillates about its equilibrium position."],
    [50, "Distance versus displacement", "Distance is total path length. Displacement is final position minus initial position.", "Distance is scalar and never decreases during the trip. Displacement gives a direction and can be zero after a complete lap even though distance is nonzero."],
    [50, "What the two gradients mean", "Distance–time gradient gives speed. Speed–time gradient gives the rate of change of speed.", math`Draw time horizontally. For a straight distance line from $(0,0)$ to $(2,6)$, the gradient is $6/2=3$ m/s. For a straight speed line from $(0,2)$ to $(2,6)$, the gradient is $(6-2)/2=2\ \mathrm{m\,s^{-2}}$.`],
    [50, "Why speed-time area gives distance", math`For uniform acceleration, area $=\tfrac12(v_i+v_f)t=$ distance travelled while motion keeps its direction.`, math`For constant speed, a rectangle of height $v$ and width $t$ has area $vt$. For a straight line between speeds $v_i$ and $v_f$, add the rectangle $v_it$ and triangle $\tfrac12(v_f-v_i)t$. This equals average speed times time.`],
    [50, "Apply motion equations under gravity", math`Use $v_f=v_i+at$, $S=v_it+\tfrac12at^2$ and $2aS=v_f^2-v_i^2$.`, "Neglect air resistance and use a constant g near the surface. If upward is positive, set a = −g. If downward is positive, use a = +g. Give displacement and velocities signs consistent with the same axis."],
  ])),
];

const dynamics = section(3, "E", "Newton's Laws of Motion", [
  numerical("3.1", 78, "Acceleration and velocity of a block", math`$m=10$ kg, $F=5$ N, $v_i=0$ and $t=5$ s. The surface is smooth.`, "Acceleration and velocity after 5 s.", math`$F=ma$ (Newton’s second law, pp. 58–60) and $v_f=v_i+at$ (p. 48).`, [
    math`The horizontal force is the net force, so $a=F/m=5/10=0.5\ \mathrm{m\,s^{-2}}$.`,
    math`$v_f=0+0.5(5)=2.5\ \mathrm{m\,s^{-1}}$.`,
  ], math`$0.5\ \mathrm{m\,s^{-2}}$ and $2.5\ \mathrm{m\,s^{-1}}$, both in the force direction.`),
  numerical("3.2", 78, "Weight on Earth and the Moon", math`Mass $m=80\ \mathrm{kg}$, Earth’s $g=10$ and Moon’s $g=1.6\ \mathrm{m\,s^{-2}}$.`, "Weight on each world.", math`$W=mg$ (mass and weight, pp. 62–63).`, [
    math`Earth: $W=80(10)=800\ \mathrm N$.`,
    math`Moon: $W=80(1.6)=128\ \mathrm N$. Only g changes; the mass remains the same.`,
  ], "800 N on Earth and 128 N on the Moon."),
  numerical("3.3", 78, "Force needed to speed up a car", math`$m=800$ kg, $v_i=10$ m/s, $v_f=30$ m/s, and $t=10$ s.`, "Net force.", math`$a=(v_f-v_i)/t$, then $F=ma$ (pp. 36, 58–60).`, [
    math`$a=(30-10)/10=2\ \mathrm{m\,s^{-2}}$.`,
    math`$F=800(2)=1600\ \mathrm N$ forward.`,
  ], "1,600 N forward."),
  numerical("3.4", 78, "Recoil from conservation of momentum", math`Two initially stationary objects separate. Their masses are $0.005$ kg and $10$ kg. The lighter object’s final velocity is $+300$ m/s.`, "Velocity of the heavier object and its speed.", math`$p=mv$ and $p_\mathrm{before}=p_\mathrm{after}$ for an isolated system (pp. 69, 72).`, [
    math`Initial momentum is zero. After separation, $0=(0.005)(300)+10v$.`,
    math`$v=-1.5/10=-0.15\ \mathrm{m\,s^{-1}}$. The sign means it moves opposite to the lighter object.`,
  ], math`Recoil velocity $-0.15\ \mathrm{m\,s^{-1}}$. Recoil speed $0.15\ \mathrm{m\,s^{-1}}$.`),
  numerical("3.5", 78, "Astronaut’s recoil and travel distance", math`Astronaut mass $70$ kg, wrench mass $0.300$ kg and wrench velocity $+3.5$ m/s. Both start at rest; time is 30 min.`, "Astronaut velocity and distance travelled.", math`$\sum p_\mathrm{before}=\sum p_\mathrm{after}$ (p. 72), and $d=|v|t$ at constant speed.`, [
    math`$0=70v+0.300(3.5)$, hence $v=-1.05/70=-0.015\ \mathrm{m\,s^{-1}}$.`,
    math`Convert $30$ min to $1800$ s. Since distance is positive, use $d=0.015(1800)=27$ m.`,
  ], math`Velocity $-0.015\ \mathrm{m\,s^{-1}}$ (opposite the wrench), distance $27$ m.`),
  numerical("3.6", 78, "Two rail wagons couple together", math`$m_1=6500$ kg at $0.8$ m/s. $m_2=9200$ kg at $1.2$ m/s in the same direction.`, "Common final velocity.", math`$m_1v_1+m_2v_2=(m_1+m_2)v_f$ (conservation of momentum, p. 72).`, [
    math`Initial momentum is $6500(0.8)+9200(1.2)=5200+11040=16240\ \mathrm{kg\,m\,s^{-1}}$.`,
    math`The total mass is $15700$ kg. Divide: $v_f=16240/15700\approx1.0344\ \mathrm{m\,s^{-1}}$.`,
  ], math`$1.03\ \mathrm{m\,s^{-1}}$ in their original direction.`),
  numerical("3.7", 78, "Distance in two phases of a bicycle ride", math`Combined mass $55+5=60$ kg, $F=90$ N, and $v_i=0$. Accelerate for 8 s, then continue for 8 s at constant speed.`, "Total distance.", math`$F=ma$, $v_f=v_i+at$, $S=v_it+\tfrac12at^2$, and $d=vt$ at steady speed (pp. 48, 58–60).`, [
    math`First phase: $a=90/60=1.5\ \mathrm{m\,s^{-2}}$, $S_1=\tfrac12(1.5)(8^2)=48$ m.`,
    math`The speed at the end of that phase is $v_f=1.5(8)=12$ m/s.`,
    math`Second phase: $S_2=12(8)=96$ m. Sum $48+96=144$ m.`,
  ], "144 m."),
  numerical("3.8", 79, "Impulse on a bouncing ball", "The 0.4 kg ball falls from 1.8 m and rebounds to 0.8 m. Use g = 10 m/s².", "Magnitude and direction of the floor’s impulse during the brief impact.", math`$v^2=2gh$ for the speed at the lower end of a vertical fall or rise starting or ending at rest (p. 48). Impulse $J=\Delta p=m(v_f-v_i)$ (p. 69).`, [
    math`Before impact the speed is $\sqrt{2(10)(1.8)}=6$ m/s. Choose upward as positive, so $v_i=-6$ m/s.`,
    math`After impact the speed at the floor is $\sqrt{2(10)(0.8)}=4$ m/s, so $v_f=+4$ m/s.`,
    math`Neglecting gravity’s impulse during the short contact, $J=0.4[4-(-6)]=4\ \mathrm{N\,s}$.`,
  ], math`$4\ \mathrm{N\,s}$ upward.`),
  numerical("3.9", 79, "Velocity after a head-on collision", math`$m_1=0.2$ kg, $m_2=0.4$ kg. Take the first ball’s initial direction as positive: $v_{1i}=+20$ m/s and $v_{2i}=-5$ m/s. The key treats the stated $6$ m/s as $v_{1f}=+6$ m/s.`, "Final velocity of the 0.4 kg ball.", math`$\sum p_\mathrm{before}=\sum p_\mathrm{after}$ (conservation of momentum, p. 72).`, [
    math`Initial total momentum is $0.2(20)+0.4(-5)=4-2=2\ \mathrm{kg\,m\,s^{-1}}$.`,
    math`After the collision, $2=0.2(6)+0.4v_{2f}$. Thus $v_{2f}=(2-1.2)/0.4=+2$ m/s.`,
    math`If 6 m/s were given only as a speed and the first ball reversed, substituting $-6$ instead would give $+8$ m/s. The printed answer confirms the first interpretation.`,
  ], "2 m/s in the lighter ball’s original direction."),
], "Start with the net force or total momentum. Choose one positive direction and keep velocity, momentum and force signs consistent.");
dynamics.answerEndPage = 79;

const moments = section(4, "E", "Principle of Moments", [
  numerical("4.1", 103, "Resolve a 200 N force into components", math`$F=200$ N at $30^\circ$ above horizontal.`, "Horizontal and vertical force components.",
    math`$F_x=F\cos\theta$ and $F_y=F\sin\theta$ (components of a vector, pp. 85–86).`, [
      math`The horizontal side is adjacent to the angle: $F_x=200\cos30^\circ=200(\sqrt3/2)\approx173.2$ N.`,
      math`The vertical side is opposite the angle: $F_y=200\sin30^\circ=200(0.5)=100$ N.`,
    ], "173.2 N horizontally and 100 N upwards."),
  numerical("4.2", 103, "Torque opening a door", math`$F=300$ N perpendicular to the door and $d=1.2$ m from the hinge.`, "Torque magnitude and sign.",
    math`$\tau=Fd_\perp$ (moment of a force, pp. 82–83). Take anticlockwise as positive.`, [
      math`The force is perpendicular, so the full arm contributes. Multiply $300(1.2)=360\ \mathrm{N\,m}$.`,
      "The force opens the door anticlockwise for the viewing direction in the textbook figure.",
    ], math`$+360\ \mathrm{N\,m}$.`),
  numerical("4.3", 103, "Balance a metre rule", "The left weight is 0.40 m from the pivot. A 4 N weight hangs 0.30 m to the right.", "Unknown left weight.",
    math`For a balanced rule, $\sum\tau_\mathrm{clockwise}=\sum\tau_\mathrm{anticlockwise}$ (p. 87).`, [
      math`The ruler’s own weight acts through the pivot, giving zero moment. The right-hand moment is $4(0.30)=1.2\ \mathrm{N\,m}$.`,
      math`Balance with $w(0.40)=1.2$. Thus $w=1.2/0.40=3$ N.`,
    ], "3 N."),
  numerical("4.4", 104, "Compare moments on a see-saw", math`Child A has mass $30$ kg at 2 m. Child B has mass $40$ kg at 1.5 m, on the opposite side. Use $g=10\ \mathrm{m\,s^{-2}}$.`, "Moments and whether the see-saw balances.",
    math`Weight $W=mg$; moment $\tau=Wd_\perp$. At equilibrium, net moment is zero (pp. 82–83, 87).`, [
      math`Child A: $W_A=30(10)=300$ N and $\tau_A=300(2)=600\ \mathrm{N\,m}$.`,
      math`Child B: $W_B=40(10)=400$ N and $\tau_B=400(1.5)=600\ \mathrm{N\,m}$ in the other sense.`,
      "The two moments cancel. The printed parenthesis says 60 N, which is neither the correct magnitude with g included nor the unit of a moment.",
    ], math`$600\ \mathrm{N\,m}$ on each side, in opposite senses. The see-saw balances.`),
  numerical("4.5", 104, "Find the load on a crowbar", "Apply 250 N at an arm of 0.30 m. The load arm is 0.05 m. The bar’s own weight is negligible.", "The load supported by the short arm.",
    math`$F_\mathrm{input}d_\mathrm{input}=W d_\mathrm{load}$ (principle of moments, p. 87).`, [
      math`Input moment $=250(0.30)=75\ \mathrm{N\,m}$.`,
      math`Set $W(0.05)=75$, so $W=75/0.05=1500$ N.`,
    ], "1,500 N."),
  numerical("4.6", 104, "Force needed at the end of a spanner", math`Arm $d=0.30$ m and required torque $\tau=150\ \mathrm{N\,m}$. The applied force is at right angles.`, "Applied force.",
    math`$\tau=Fd_\perp$ (moment of a force, pp. 82–83).`, [
      math`Solve $F=\tau/d_\perp=150/0.30=500$ N.`,
    ], "500 N."),
  numerical("4.7", 104, "Horizontal pull and tension", math`Ball weight $5$ N. Its string is at $60^\circ$ above the horizontal toward the left, and force $F$ pulls right.`, "Horizontal force F and string tension T.",
    math`At equilibrium, $\sum F_x=\sum F_y=0$ (pp. 90–92). The tension components have magnitudes $T\cos60^\circ$ and $T\sin60^\circ$.`, [
      math`Vertically, $T\sin60^\circ=5$, so $T=5/(\sqrt3/2)\approx5.77$ N.`,
      math`Horizontally, $F=T\cos60^\circ\approx5.77(0.5)=2.89$ N.`,
    ], "Horizontal pull 2.9 N, tension 5.8 N."),
  numerical("4.8", 104, "Tensions supporting a signboard", "The 200 N weight acts midway between two vertical wires, 2 m from each wire.", "Tension in each wire.",
    math`$\sum F_y=0$ and $\sum\tau=0$ for equilibrium (pp. 90–92).`, [
      math`About the board’s centre, $2T_1=2T_2$, so $T_1=T_2$.`,
      math`Upward tension balances weight: $T_1+T_2=200$ N. Divide by two.`,
    ], "100 N in each wire."),
  numerical("4.9", 104, "Choose a seat position to balance", "A 30 kg girl sits 1.6 m from the pivot. Another girl has mass 40 kg.", "Distance from the pivot on the opposite side.",
    math`$m_1gd_1=m_2gd_2$ (principle of moments, p. 87).`, [
      math`Cancel the common g and solve $40d_2=30(1.6)$.`,
      math`$d_2=48/40=1.2$ m.`,
    ], "1.2 m on the opposite side."),
  numerical("4.10", 104, "Tensions at a three-string junction", math`A block weighs 150 N. The sloped string meets the horizontal at $60^\circ$.`, "Tensions in the horizontal, sloped and vertical strings.",
    math`$\sum F_x=\sum F_y=0$ at the junction (pp. 90–92).`, [
      "The hanging string must exert 150 N upward on the block, so it pulls downward at the junction with 150 N.",
      math`Balance upward force: $T_\mathrm{slope}\sin60^\circ=150$, giving $T_\mathrm{slope}=173.2$ N.`,
      math`Balance horizontally: $T_\mathrm{h}=T_\mathrm{slope}\cos60^\circ=86.6$ N.`,
    ], "Horizontal 86.6 N, sloped 173.2 N, vertical 150 N."),
], "Take moments about a pivot that eliminates unknown forces passing through it. At equilibrium, both the resultant force and the resultant torque are zero.");
moments.answerEndPage = 104;

const workRule = math`$W=Fd\cos\theta$ (work, pp. 107–108). Only the component parallel to the displacement contributes.`;
const energyRule = math`$E_k=\tfrac12mv^2$ and $\Delta E_p=mg\Delta h$ (pp. 109–112).`;
const powerRule = math`$P=W/t=E/t$ (power, pp. 119–120).`;
const energy = section(5, "E", "Work", [
  numerical("5.1", 125, "Work done pulling a box at an angle", math`$F=20$ N, $d=3$ m, $\theta=60^\circ$.`, "Work by the applied force.", workRule, [
    math`Parallel force $=20\cos60^\circ=10$ N.`,
    math`Multiply by distance: $W=10(3)=30$ J.`,
  ], "30 J."),
  numerical("5.2", 125, "Find the angle from the work done", math`$F=8$ N, $d=5$ m, $W=20$ J.`, "Angle between the force and the displacement.", workRule, [
    math`Rearrange $\cos\theta=W/(Fd)=20/(8\cdot5)=0.5$.`,
    math`In degree mode, $\theta=\cos^{-1}(0.5)=60^\circ$.`,
  ], "60°."),
  numerical("5.3", 125, "Power to lift water", math`$m=100$ kg, $h=80$ m and $t=25$ s. Take $g=10\ \mathrm{m\,s^{-2}}$.`, "Average useful power.", energyRule + " " + powerRule, [
    math`Useful work against gravity $=mgh=100(10)(80)=80{,}000$ J.`,
    math`Divide by time: $P=80{,}000/25=3200$ W.`,
  ], "3,200 W."),
  numerical("5.4", 125, "Kinetic energy after a constant force", math`$m=20$ kg, $F=40$ N, $v_i=0$, $t=5$ s.`, "Final kinetic energy.", math`$F=ma$; $v_f=v_i+at$; $E_k=\tfrac12mv_f^2$ (pp. 48, 58–60, 109–110).`, [
    math`$a=40/20=2\ \mathrm{m\,s^{-2}}$. Then $v_f=2(5)=10\ \mathrm{m\,s^{-1}}$.`,
    math`$E_k=\tfrac12(20)(10^2)=1000$ J.`,
  ], "1,000 J."),
  numerical("5.5", 125, "Gravitational potential energy of a ball", math`$m=160$ g, rise $20$ m and $g=10\ \mathrm{m\,s^{-2}}$.`, "Potential energy gained.", energyRule, [
    "Convert 160 g to 0.160 kg.",
    math`$\Delta E_p=0.160(10)(20)=32$ J.`,
  ], "32 J."),
  numerical("5.6", 125, "Maximum rise from the launch speed", math`$v_i=35\ \mathrm{m\,s^{-1}}$, $m=0.14$ kg and $g=10\ \mathrm{m\,s^{-2}}$. Speed at the top is zero.`, "Maximum height above the launch point.", energyRule + " In the absence of air resistance, the kinetic energy lost equals the gravitational energy gained.", [
    math`Set $\tfrac12m(35)^2=mgh$. The mass cancels.`,
    math`$h=35^2/(2\cdot10)=61.25$ m.`,
  ], "61.25 m above the launch point."),
  numerical("5.7", 126, "Find the fastest point of a swing", "Highest point 2.0 m, lowest point 1.2 m. Assume release from rest and negligible losses.", "Maximum speed and where it occurs.", energyRule, [
    math`The largest fall in height is $2.0-1.2=0.8$ m. This gives the largest gain of kinetic energy.`,
    math`$mg(0.8)=\tfrac12mv^2$ gives $v=\sqrt{2(10)(0.8)}=4$ m/s.`,
  ], "4 m/s at the lowest point, along the direction of swing."),
  numerical("5.8", 126, "Work done pushing a lawn mower", math`$F=50$ N at $45^\circ$ to the horizontal, $d=20$ m horizontally.`, "Work by the applied force.", workRule, [
    math`Horizontal force component $=50\cos45^\circ=50/\sqrt2$ N.`,
    math`$W=(50/\sqrt2)(20)\approx707.1$ J.`,
  ], "About 707 J."),
  numerical("5.9", 126, "Compare work on a ramp and a vertical lift", math`$m=5$ kg, ramp length $10$ m and angle $30^\circ$, with no friction. Use $g=10\ \mathrm{m\,s^{-2}}$.`, "Work to move the box to the top by each route.", workRule + " " + energyRule, [
    math`Height $h=10\sin30^\circ=5$ m. Along the ramp at steady speed, the needed force is $mg\sin30^\circ=25$ N, giving $25(10)=250$ J.`,
    math`In a vertical lift at steady speed, the force is $mg=50$ N and the distance is 5 m. The work is $50(5)=250$ J.`,
  ], "(i) 250 J along the ramp. (ii) 250 J vertically."),
  numerical("5.10", 126, "Efficiency of a ramp", "A 10 kg box rises 5 m. Push 80 N along a 15 m ramp.", "Percentage efficiency.", math`$\text{efficiency}=100\times E_\mathrm{useful}/E_\mathrm{input}$ (p. 121).`, [
    math`Input work $=80(15)=1200$ J.`,
    math`Useful increase $=mgh=10(10)(5)=500$ J.`,
    math`$100(500/1200)\approx41.7\%$.`,
  ], "41.7%."),
  numerical("5.11", 126, "Power while pushing a box", "The push is 600 N along 5 m of travel over 15 s.", "Average power.", workRule + " " + powerRule, [
    math`$W=600(5)=3000$ J.`,
    math`$P=3000/15=200$ W.`,
  ], "200 W."),
  numerical("5.12", 126, "Power produced climbing stairs", "A 40 kg student climbs through 10 m of vertical height in 8 s. Use g = 10 m/s².", "Average useful power.", energyRule + " " + powerRule, [
    math`Work against gravity is $40(10)(10)=4000$ J.`,
    math`$P=4000/8=500$ W.`,
  ], "500 W."),
  numerical("5.13", 126, "Find work from two constant-force intervals", math`Force $F$ acts over $L$. Force $2F$ then acts over a further $2L$.`, "Sketch the force–displacement graph and find total work.", math`Work is the area under the force–displacement graph for force parallel to the displacement, using $W=Fd$ over each constant segment (pp. 107–108).`, [
    math`Draw a horizontal segment of height $F$ from $x=0$ to $x=L$, and a second segment of height $2F$ from $x=L$ to $x=3L$.`,
    math`Add rectangular areas: $FL+(2F)(2L)=5FL$.`,
  ], math`$5FL$, in joules when F is in newtons and L in metres.` + plot("Displacement (in units of L)", "Force (in units of F)", [[0, 1], [1, 1], [1, 2], [3, 2]])),
], "Draw the displacement direction first. For energy transfers, identify which part of the input becomes useful output and substitute SI values before rounding.");
energy.answerEndPage = 126;

const pressureRule = math`$P=F/A$ (pressure, p. 132). Pascal’s law gives the same transmitted pressure in the enclosed liquid (p. 139).`;
const densityRule = math`$\rho=m/V$ (density, p. 130).`;
const matter = section(6, "E", "Pressure", [
  numerical("6.1", 146, "Spring constant and unknown load", "40 N stretches a spring by 20 mm. A second load stretches it by 16 mm.", "Spring constant and the second load’s weight.", math`$F=kx$ within the proportional limit (Hooke’s law, p. 128).`, [
    math`Convert $20$ mm to $0.020$ m. Then $k=40/0.020=2000\ \mathrm{N\,m^{-1}}$.`,
    math`Convert 16 mm to 0.016 m and multiply: $F=2000(0.016)=32$ N.`,
  ], math`$2\ \mathrm{kN\,m^{-1}}$ and $32\ \mathrm N$.`),
  numerical("6.2", 146, "Milk density in SI units", "Milk mass is 4.5 kg and its volume is 5 L.", "Density.", densityRule, [
    math`$5$ L $=5\times10^{-3}\ \mathrm{m^3}$.`,
    math`$\rho=4.5/(5\times10^{-3})=900\ \mathrm{kg\,m^{-3}}$.`,
  ], math`$0.9\times10^3\ \mathrm{kg\,m^{-3}}$.`),
  numerical("6.3", 146, "Density from water displacement", "Mass 60 g. Water level readings are 40 and 44 cm³.", "Solid density.", densityRule + " A submerged solid displaces its own volume.", [
    math`$V=44-40=4\ \mathrm{cm^3}=4\times10^{-6}\ \mathrm{m^3}$.`,
    math`$m=0.060$ kg. Divide: $\rho=0.060/(4\times10^{-6})=15{,}000\ \mathrm{kg\,m^{-3}}$.`,
  ], math`$1.5\times10^4\ \mathrm{kg\,m^{-3}}$.`),
  numerical("6.4", 146, "Calculate mass from density and volume", math`$\rho=8\times10^3\ \mathrm{kg\,m^{-3}}$ and $V=60\ \mathrm{cm^3}$.`, "Mass of the block.", densityRule, [
    math`$V=60\times10^{-6}\ \mathrm{m^3}$.`,
    math`$m=\rho V=(8\times10^3)(60\times10^{-6})=0.48$ kg.`,
  ], "0.48 kg."),
  numerical("6.5", 146, "Maximum and minimum pressure of a brick", "Dimensions 5 × 10 × 20 cm. Mass 5 kg. Use g = 10 m/s².", "Pressure on the smallest and largest faces.", math`$P=F/A$, with $F=mg$ (p. 132).`, [
    math`Weight $=50$ N. The smallest face is $50\ \mathrm{cm^2}=0.005\ \mathrm{m^2}$. The largest is $200\ \mathrm{cm^2}=0.020\ \mathrm{m^2}$.`,
    math`$P_\mathrm{max}=50/0.005=10{,}000$ Pa. $P_\mathrm{min}=50/0.020=2500$ Pa.`,
  ], math`Maximum $1.0\times10^4$ Pa, minimum $2.5\times10^3$ Pa.`),
  numerical("6.6", 146, "Height of a water barometer", math`$\rho_\mathrm{Hg}=13{,}600$, $\rho_\mathrm{water}=1000\ \mathrm{kg\,m^{-3}}$. The sea-level mercury column is 0.760 m.`, "Water column height at the same pressure.", math`$P=\rho gh$ (liquid pressure and barometer, pp. 133, 137).`, [
    math`Equal pressures give $\rho_\mathrm{Hg}gh_\mathrm{Hg}=\rho_\mathrm{water}gh_\mathrm{water}$. Cancel g.`,
    math`$h_\mathrm{water}=13{,}600(0.760)/1000=10.336$ m.`,
  ], "About 10.3 m."),
  numerical("6.7", 146, "Pressure and force in hydraulic brakes", "Input 500 N on 5 cm². Output piston area 20 cm².", "Oil pressure and output force.", pressureRule, [
    math`$5\ \mathrm{cm^2}=5\times10^{-4}\ \mathrm{m^2}$. Divide $500/(5\times10^{-4})=1.0\times10^6$ Pa.`,
    math`$20\ \mathrm{cm^2}=2\times10^{-3}\ \mathrm{m^2}$. Multiply $F_\mathrm{out}=(1.0\times10^6)(2\times10^{-3})=2000$ N.`,
  ], math`$1.0\times10^6$ Pa and $2000$ N.`),
  numerical("6.8", 146, "Water pressure on a diver", math`$h=10$ m, $\rho=1030\ \mathrm{kg\,m^{-3}}$ and $g=10\ \mathrm{m\,s^{-2}}$.`, "Pressure contributed by the seawater.", math`$P=\rho gh$ (liquid pressure, p. 133).`, [
    math`Substitute $P=1030(10)(10)=103{,}000$ Pa.`,
    "This is the pressure due to the water alone. An absolute pressure would also include the pressure at the surface.",
  ], math`$1.03\times10^5$ Pa gauge pressure.`),
  numerical("6.9", 146, "Force needed to lift a car in a press", "Input area 10 cm², output area 100 cm², and supported load 4,000 N.", "Input force.", pressureRule, [
    math`Equate $F_1/A_1=F_2/A_2$; the cm² units cancel in the ratio.`,
    math`$F_1=4000(10/100)=400$ N.`,
  ], "400 N."),
  numerical("6.10", 147, "Read an altitude–pressure graph", "Altitude (m): 150, 500, 800, 1,140, 1,300, 1,500. Pressure (kPa): 99.5, 95.7, 92.4, 88.9, 87.2, 85.3.", "Estimate sea-level pressure and altitude at 90 kPa.", "Plot altitude horizontally and pressure vertically. Estimate between nearby points using the slope of the line through them.", [
    math`Extend the first segment back to zero: $99.5+(150/350)(99.5-95.7)\approx101.1$ kPa.`,
    math`90 kPa lies between 92.4 at 800 m and 88.9 at 1,140 m. The fraction of that interval is $(92.4-90)/(92.4-88.9)=2.4/3.5$.`,
    math`$h\approx800+(2.4/3.5)(340)=1033$ m. The printed 1.02 km is a graphical estimate.`,
  ], math`(a) About $1.01\times10^5$ Pa. (b) About $1.03$ km using straight-line interpolation.` + plot("Altitude (m)", "Pressure (kPa)", [[0, 101.1], [150, 99.5], [500, 95.7], [800, 92.4], [1140, 88.9], [1300, 87.2], [1500, 85.3]])),
  numerical("6.11", 147, "Extra load supported by a hydraulic platform", math`Pressure rises by $10\ \mathrm{N\,cm^{-2}}$. Platform area $50\ \mathrm{cm^2}$.`, "Increase in supported load.", pressureRule, [
    math`Use matching area units and multiply: $\Delta F=\Delta P\,A=(10\ \mathrm{N\,cm^{-2}})(50\ \mathrm{cm^2})$.`,
  ], "500 N."),
  numerical("6.12", 147, "Calculate hydraulic brake pressure and output force", "Force 500 N. Input piston 5 cm². Output piston 20 cm².", "Oil pressure and brake-piston force.", pressureRule, [
    math`$P=500/(5\times10^{-4})=1.0\times10^6$ Pa.`,
    math`$F_2=P A_2=(1.0\times10^6)(20\times10^{-4})=2000$ N.`,
  ], math`$1.0\times10^6$ Pa and $2000$ N.`),
], "Area and volume conversions use squared and cubed conversion factors. Use the transmitted pressure, then multiply by the output area for force.");
matter.answerEndPage = 147;

const scaleRule = math`$C=\tfrac59(F-32)$, $F=32+\tfrac95C$ and $K=C+273$ using the book’s rounded offset (temperature scales, pp. 152–153).`;
const temperature = section(7, "E", "Thermometers", [
  numerical("7.1", 160, "Convert body temperature", "Fahrenheit reading 98.6°F.", "Celsius and kelvin values.", scaleRule, [
    math`$C=(98.6-32)(5/9)=66.6(5/9)=37^\circ$C.`,
    math`$K=37+273=310$ K.`,
  ], "37°C and 310 K."),
  numerical("7.2", 160, "Find where both scales read the same", "The two numerical readings must match.", "Common temperature in Celsius and Fahrenheit.", scaleRule, [
    math`Let both readings be $x$. Then $x=32+9x/5$.`,
    math`$5x=160+9x$, so $-4x=160$ and $x=-40$.`,
  ], "−40°C = −40°F."),
  numerical("7.3", 160, "Convert 5°F", "Fahrenheit reading 5°F.", "Temperature in Celsius and kelvin.", scaleRule, [
    math`$C=(5-32)(5/9)=-15^\circ$C.`,
    math`$K=-15+273=258$ K.`,
  ], "−15°C and 258 K."),
  numerical("7.4", 160, "Convert 25°C", "Celsius reading 25°C.", "Temperature in Fahrenheit and kelvin.", scaleRule, [
    math`$F=32+(9/5)(25)=32+45=77^\circ$F.`,
    math`$K=25+273=298$ K.`,
  ], "77°F and 298 K."),
  numerical("7.5", 160, "Calibrate an unmarked Celsius thermometer", "Fixed points are 192 mm apart. The liquid is 67.2 mm above the ice point.", "Celsius temperature.", math`$C=100\,[(L-L_0)/(L_{100}-L_0)]$ for a linear thermometer (fixed points and calibration, pp. 152–153).`, [
    math`The mercury has travelled $67.2/192=0.35$ of the ice-to-steam scale.`,
    math`The scale covers 100 degrees, so $C=100(0.35)=35^\circ$C.`,
  ], "35°C."),
  numerical("7.6", 160, "Calibrate an unmarked Fahrenheit thermometer", "Fixed points are 20 cm apart. The liquid is 4.5 cm above the lower mark.", "Fahrenheit temperature.", math`$F=32+(212-32)\times\text{fraction of the fixed-point interval}$ (pp. 152–153).`, [
    math`The fraction is $4.5/20=0.225$. The Fahrenheit interval is $212-32=180$ degrees.`,
    math`Rise above the ice point is $180(0.225)=40.5$. Add the ice point $32$ to get $72.5^\circ$F.`,
  ], "72.5°F."),
], "On a temperature scale, distinguish the reading from a temperature change. An offset such as 32 is needed for a reading, but cancels when comparing changes.");

const dynamicsQuestions = [
  section(3, "A", "Newton's Laws of Motion", written(3, 1, [
    [76, "Reaction force on a foot", "(d) Reaction.", "When the foot pushes the stone, the stone pushes back on the foot with an equal and opposite force."],
    [76, "When constant acceleration changes", "Both (a) and (c) change acceleration in this setup.", math`For fixed mass, $\vec a=\vec F_\mathrm{net}/m$. Starting from a fixed nonzero net force, any change in its magnitude or direction changes acceleration. The options do not give one unambiguous choice.`],
    [76, "Identify the non-contact force", "(c) Electrostatic force.", "Two charges can exert force across a gap. Friction, air resistance and tension involve contact."],
    [76, "Momentum after a bounce with the same speed", math`(b) $p^\prime=-p$.`, "The mass and speed stay the same. The direction reverses, so the momentum changes sign."],
    [76, "Equal masses colliding", "(c) Zero, if the collision is elastic and head-on.", "Equal masses exchange velocities in an elastic one-dimensional collision. Without the elasticity and direction assumptions, the first particle’s speed is not fixed by momentum conservation alone."],
    [76, "Law underlying momentum conservation", "(c) Newton’s third law.", "The forces between the two bodies are equal and opposite, so in an isolated system their momentum changes cancel."],
    [76, "Calculate force when velocity reverses", "(c) −12 N.", math`Take the original direction as positive. The final velocity is $-2$ m/s, so $a=(-2-10)/5=-2.4\ \mathrm{m\,s^{-2}}$. Multiply by 5 kg.`],
    [76, "Short-duration force and impulse", "(c) Product of force and time.", math`Use the measurable momentum change: $J=\Delta p=F_\mathrm{avg}\Delta t$. This can be found even when force and duration are individually hard to measure.`],
    [76, "Why a lubricant reduces friction", "(c) It prevents direct contact between the surfaces.", "A layer of lubricant separates much of the two surfaces, reducing direct rubbing between their irregularities."],
  ])),
  section(3, "B", "Newton's Laws of Motion", written(3, 1, [
    [77, "Changes in motion caused by force", "A resultant force can start or stop motion, speed up or slow down an object, or change its direction.", "The change is determined by the direction of the net force relative to the object’s current motion."],
    [77, "Examples of contact forces", "Friction, normal reaction, tension, air resistance, and an applied push.", "Each force acts through surfaces, a rope or another material in contact."],
    [77, "Constant velocity in free space", "It remains constant for as long as the net external force stays zero.", "This is Newton’s first law. Free space alone does not rule out a force such as gravity, so check the resultant force."],
    [77, "Define impulse", math`$J=F_\mathrm{avg}\Delta t=\Delta p$; unit N·s.`, "A larger force or a longer time changes the momentum more. Impulse points in the direction of the momentum change."],
    [77, "Testing Newton’s first law on Earth", "Friction and air drag make a perfectly isolated experiment difficult, but the law can be tested closely.", "A glider on a low-friction track nearly maintains its velocity. A stationary object can also have zero resultant when weight and the supporting force balance."],
    [77, "Why a seat pushes you as a car starts", "Your body initially tends to stay at rest. The seat pushes you forward.", "You feel pressed against the seat while the car moves forward underneath you. The actual contact force from the seat accelerates you in the car’s direction."],
    [77, "Why the second law uses net force", math`$\sum\vec F=m\vec a$.`, "Several forces can act on one object in different directions. Their vector sum is what sets the acceleration."],
    [77, "Compare sliding and rolling friction experimentally", "Pull the same load with a spring balance on a surface, first by sliding, then on rollers.", "Compare readings at steady speed. The balance reads the opposing friction force. The rolling setup generally needs the smaller pull."],
    [77, "Terminal velocity", "The constant falling velocity reached when the downward weight is balanced by upward forces such as drag and buoyancy.", "When net force becomes zero, the falling object stops accelerating while continuing to fall."],
    [77, "Recoil direction in space", "Direct the escaping material away from the spacecraft.", "The astronaut experiences an opposite reaction and moves toward the spacecraft, by conservation of momentum."],
  ])),
  section(3, "C", "Principle of Conservation of Momentum", written(3, 1, [
    [77, "Two skaters push off", "The 80 kg skater moves at 3 m/s opposite the 60 kg skater.", math`Choose the lighter skater’s direction as positive. His momentum is $60(4)=240\ \mathrm{kg\,m\,s^{-1}}$. The other has momentum $-240$, so $v=-240/80=-3$ m/s. Equal opposite forces act for the same duration, giving opposite impulses.`],
    [77, "Why an airbag reduces impact force", "The airbag helps extend the stopping time and spreads the contact force over a larger area.", math`For a given momentum change, $F_\mathrm{avg}=\Delta p/\Delta t$. Extending the stop lowers the average force. Seatbelts and airbags work together to restrain and cushion the passenger.`],
    [77, "Why the horse can accelerate its cart", "The action and reaction forces act on different objects.", "The horse’s pull on the cart can exceed resistance to that cart. For the horse and cart treated together, the road’s forward friction on the horse is an external force that can accelerate the system."],
    [77, "Move the hands back when catching a ball", "A longer stopping time reduces the average force on the hands.", math`The momentum change from the incoming ball to rest is fixed. In $F_\mathrm{avg}=\Delta p/\Delta t$, increasing $\Delta t$ reduces the force magnitude.`],
    [77, "Jumping from a small boat", "The boat recoils away from the bank as the person pushes off.", "The feet exert a backward force on the boat and the boat pushes the person forward. Some of the relative motion goes into moving the boat, so the person may fall short of the bank."],
    [77, "Everyday effects of losing friction", "Walking, gripping objects, writing, and braking a vehicle would become difficult or impossible.", "Friction supplies traction for footwear and tyres, lets a hand hold things, and enables brakes to oppose motion."],
  ])),
  section(3, "D", "Newton's Laws of Motion", written(3, 1, [
    [78, "Force and its effects", "Force is an interaction that can change motion or shape. Its SI unit is the newton.", "A push can accelerate a cart, a pull can stretch a spring, and a magnet can change the motion of an iron object across a gap. A force has a magnitude and direction."],
    [78, "Newton’s three laws of motion", math`First: inertia. Second: $\vec F_\mathrm{net}=m\vec a$ for constant mass. Third: equal and opposite forces on different bodies.`, "A body keeps a constant velocity unless a resultant force acts. A given net force produces more acceleration for a smaller mass. In an interaction each body experiences the opposite force to the one it exerts on the other."],
    [78, "Momentum and Newton’s second law", math`$\vec p=m\vec v$ and $\vec F_\mathrm{net}=\Delta\vec p/\Delta t$ for the average over the interval.`, math`At constant mass, $\Delta\vec p=m(\vec v_f-\vec v_i)$. Dividing by time gives $m\vec a$. The direction of the resultant force is that of the momentum change.`],
    [78, "Conservation of momentum", math`If the net external impulse is zero, $\sum\vec p_\mathrm{before}=\sum\vec p_\mathrm{after}$.`, "During a collision, two bodies exert equal and opposite forces for the same time. Their momentum changes cancel when added, although each body’s momentum can change."],
    [78, "Static and kinetic friction for a block", "Static friction adjusts up to its limiting value. Kinetic friction opposes sliding once the block moves.", "With a small horizontal pull the block stays at rest because static friction balances it. Beyond the limiting pull the block moves. Its acceleration then depends on the applied force minus the sliding friction."],
    [78, "Friction, tyres and braking", "Road friction provides grip for acceleration, turning, and braking.", "Tread helps maintain contact on wet roads by moving water out of the contact patch. Braking applies a torque against wheel rotation. The road then exerts a force opposing the vehicle’s forward motion. A locked tyre may slide, reducing steering control."],
  ])),
];

const laterMultipleChoice = [
  section(4, "A", "Principle of Moments", written(4, 1, [
    [101, "Possible resultant of 4 N and 3 N", "(b) Between 1 N and 7 N, including the endpoints.", "Opposite directions give 1 N and the same direction gives 7 N. Intermediate angles produce intermediate magnitudes."],
    [101, "Vertical component of a force", math`(b) $F\sin60^\circ$.`, "The angle is measured from the x-axis, so the y-component is the opposite side of the component triangle."],
    [101, "Another name for moment of force", "(d) Torque.", "Torque describes a force’s tendency to turn a body about an axis. The moment arm is the perpendicular distance used to calculate it."],
    [101, "Conditions for complete equilibrium", math`(a) $\sum\vec F=0$ and $\sum\tau=0$.`, "The first condition prevents translational acceleration, and the second prevents angular acceleration."],
    [101, "Balance with unequal arms", "(a) The customer loses.", "The shorter arm carries the calibration weights. The longer arm needs less weight to produce an equal moment."],
    [101, "Balance on a tightrope", "(c) Principle of moments.", "The walker adjusts the position of the pole and body to keep the turning tendencies around the support balanced."],
    [101, "Centre of gravity in stable equilibrium", "(b) At its lowest position locally.", "A small displacement raises the centre of gravity so gravity tends to return the body toward its original position."],
    [101, "Location of the centre of mass", "(d) It may be within, outside or on the surface.", "A solid sphere has its centre inside it, while a thin ring has its centre in the empty space within the ring."],
    [102, "Cylinder on its circular base", "(a) Stable equilibrium.", "A small tilt about its lower edge raises the centre of gravity, producing a restoring moment."],
    [102, "Centripetal force equation", math`(c) $F_c=mv^2/r$.`, math`The acceleration toward the centre is $v^2/r$. Multiply by mass with Newton’s second law.`],
  ])),
  section(5, "A", "Work", written(5, 1, [
    [123, "Angle for maximum positive work", "(a) 0°.", math`For fixed $F$ and $d$, $W=Fd\cos\theta$ is greatest when $\cos\theta=1$.`],
    [123, "Joule in SI base units", math`(d) $\mathrm{kg\,m^2\,s^{-2}}$.`, math`$1\ \mathrm J=1\ \mathrm{N\,m}$. Substitute $\mathrm N=\mathrm{kg\,m\,s^{-2}}$.`],
    [123, "SI unit of power", "(c) Watt.", "Power is energy transferred per second, so 1 W = 1 J/s."],
    [123, "Water raised by a 2 kW pump", "(d) 2,400 L.", math`$E=Pt=2000(60)=120{,}000$ J. With $g=10$ and $h=5$, $m=E/(gh)=2400$ kg. Water is approximately 1 kg per litre.`],
    [123, "Kinetic energy from mass and speed", "(a) 2,250 J.", math`$E_k=\tfrac12mv^2=\tfrac12(0.05)(300^2)=2250$ J.`],
    [123, "Kinetic energy when speed doubles", "(d) Four times as much.", math`For a fixed mass, kinetic energy scales as $v^2$. Replacing $v$ by $2v$ multiplies $v^2$ by 4.`],
    [123, "Energy due to position", "(b) Potential energy.", "For example, raising a mass increases its gravitational potential energy relative to a chosen reference height."],
    [123, "Kinetic energy when momentum doubles", "(b) Four times as much, for the same mass.", math`$E_k=p^2/(2m)$, so doubling $p$ multiplies the energy by four.`],
    [123, "Nonrenewable energy source", "(b) Fossil fuels.", "Fossil fuels form on geological timescales and are consumed much faster than they are replenished."],
  ])),
  section(6, "A", "Pressure", written(6, 1, [
    [143, "Wire extension when diameter halves", "(d) Four times the original extension.", math`In the elastic range, $\Delta L=FL/(YA)$ for the same wire material, load and length. With $A=\pi d^2/4$, halving $d$ quarters $A$.`],
    [143, "Which wire stretches most?", "(d) The 4 m wire with diameter 0.5 mm.", math`Under the same load and for the same material, extension scales with $L/d^2$. These ratios are $1$, $0.5$, $1/3$ and $16$ for the four options in matching units.`],
    [143, "Pressure ratio at the same liquid depth", "(a) 1:1.", math`$P=\rho gh$ depends on depth, density and gravity. Plate area changes force for a given pressure.`],
    [143, "What controls pressure in a liquid?", "(d) All of the above.", math`Liquid gauge pressure is $P=\rho gh$, so each of the three quantities is a factor.`],
    [143, "Pressure applied to a confined fluid", "(d) Transmitted unchanged to the fluid and container walls.", "Pascal’s law applies to an increase in pressure imposed on the enclosed fluid."],
    [143, "Principle behind a hydraulic press", "(b) Pascal’s law.", "The transmitted pressure on a larger output piston produces a greater force."],
    [143, "Energy in a compressed spring", "(b) Potential energy.", "Deformation stores elastic potential energy that can be released when the spring returns toward its original length."],
    [143, "Atmospheric force on a rectangular face", "(a) 20 kN.", math`$A=0.50(0.40)=0.20\ \mathrm{m^2}$. Then $F=PA=100{,}000(0.20)=20{,}000$ N.`],
  ])),
  section(7, "A", "Thermometers", written(7, 1, [
    [157, "Motion of particles in a solid", "(b) They vibrate about their mean positions.", "In the textbook’s particle model, strong interactions keep particles near fixed positions while thermal energy causes vibration."],
    [157, "Motion of molecules in a gas", "(b) Random motion.", "Particles travel in many directions and repeatedly change velocity when they collide."],
    [158, "Meaning of temperature", "(c) Degree of hotness or coldness.", "Temperature distinguishes the thermal states of two bodies and indicates the direction of heat transfer when they come into contact."],
    [158, "Meaning of heat", "(d) Energy in transit.", "Heat is energy transferred because of a temperature difference."],
    [158, "Melting point of ice in kelvin", "(d) +273 K.", "At standard atmospheric pressure the melting point is about 0°C. Add the book’s rounded kelvin offset of 273."],
    [158, "Matching Celsius and Fahrenheit readings", "(a) −40.", math`Set $x=32+9x/5$. Rearranging yields $x=-40$.`],
    [158, "Suitable expansion of thermometric liquid", "(c) Expands linearly.", "A liquid that expands by roughly equal amounts for equal temperature rises supports an evenly spaced scale."],
    [158, "Disadvantage of alcohol in a thermometer", "(c) It wets the glass tube.", "Adhesion can leave a film on the tube and make the moving level less sharp to read."],
    [158, "Why water is unsuitable in a thermometer", "(c) Non-linear expansion.", "Water’s volume does not change uniformly with temperature and behaves anomalously near 4°C."],
    [158, "Why use a narrow capillary?", "(c) Larger visible rise for the same temperature increase.", "The same extra liquid volume fills a greater length when the cross-sectional area is smaller."],
    [158, "Thermometer for rapid changes", "(a) Thermocouple.", "A small thermocouple junction has little thermal mass, so it responds quickly to temperature changes."],
  ])),
  section(8, "A", "Magnetic Materials", written(8, 1, [
    [178, "Identify the weakly magnetic metal", "(c) Aluminium is the expected choice.", "Iron, nickel and cobalt are ferromagnetic. Aluminium is weakly paramagnetic, so it does not show the strong attraction meant by the textbook question."],
    [178, "Direction of exterior magnetic field lines", "(d) They enter the south pole.", "Outside a bar magnet, lines emerge from the north pole and return to the south pole. They form closed loops through the magnet."],
    [178, "Material unsuitable for a permanent magnet", "(a) Soft iron.", "Soft iron magnetises readily and loses most of its magnetisation when the field is removed."],
    [178, "Device using a permanent magnet", "(b) Loudspeaker.", "A permanent magnet provides the background field in which the current-carrying voice coil moves."],
    [178, "Common magnetising method", "(a) Stroking.", "Repeated strokes with a magnet in the prescribed direction align domains in a steel bar."],
    [178, "Directions of the four compass arrows", "(c) Left at both ends, right above and below.", "The field emerges to the left of N and points left into S on the right. Outside the magnet above or below its middle, the field runs from the left pole toward the right pole."],
    [179, "Poles from double-touch stroking", "(a) A is north and B is south.", "The south stroking pole moves from the centre toward A, leaving the outer end north. The north stroking pole moves toward B, leaving it south."],
    [179, "Shielding against an external magnetic field", "(d) Soft iron.", "High magnetic permeability gives magnetic field lines an easier path through the shield, reducing the field in the enclosed space."],
  ])),
  section(9, "A", "Scientific Method", written(9, 1, [
    [191, "Classify Physics", "(c) Physical science.", "It studies matter, energy and interactions in the physical world."],
    [191, "Science underlying many technologies", "(d) Physics.", "Mechanics, electricity and other physical principles explain how many engineered systems work."],
    [192, "Principle behind a conventional automobile engine", "(d) Thermodynamics.", "A heat engine converts part of the energy released by fuel into mechanical work. Electromagnetism is important for electric vehicles and vehicle electronics."],
    [192, "Technology of a smartphone application", "(b) Information technology.", "Software handles and displays information to the user."],
    [192, "Refrigeration and air conditioning", "(d) Thermodynamics.", "Both systems use energy to move heat from a cooler region to a warmer one."],
    [192, "Textbook term for a well-supported regularity", "(d) Law is the expected option.", "A scientific law describes a repeatedly observed pattern within its tested conditions. Scientific conclusions remain open to revision as evidence changes."],
    [192, "Predicting a test grade", "(c) Prediction.", "The statement anticipates an outcome based on the condition that the student does not study."],
    [192, "Ways to investigate a question", "(d) All of these.", "Observation, experiments and research can all contribute evidence."],
    [192, "What is a hypothesis?", "(c) A possible answer to a question.", "A scientific hypothesis is testable. It proposes a possible explanation or answer before the tests are completed."],
    [192, "Graphing organised data", "(d) Analysing data.", "A graph makes relationships and trends in measured values easier to identify."],
    [192, "Classify a statement about a door’s colour", "(a) Observation.", "The colour is directly observed rather than proposed as an explanation or prediction."],
  ])),
];

const turningAndEnergyQuestions = [
  section(4, "B", "Turning Effect of a Force", written(4, 1, [
    [102, "Like and unlike parallel forces", "Like forces point in the same direction. Unlike forces point in opposite directions.", "Their lines of action are parallel in both cases. Two downward weights are like forces; parallel upward and downward forces are unlike."],
    [102, "Rectangular components of a vector", math`$F_x=F\cos\theta$ and $F_y=F\sin\theta$ when $\theta$ is measured from the positive x-axis.`, "Replace a vector by two perpendicular arrows whose vector sum gives the original arrow. Use the quadrant or the signs of sine and cosine to specify their directions."],
    [102, "Line of action of a force", "The straight line through the application point in the direction of the force.", "For a moment calculation, draw the shortest perpendicular from the pivot to this line. That distance is the moment arm."],
    [102, "Derive the formula for torque", math`$\tau=Fd_\perp=rF\sin\theta$.`, math`The moment is the turning effect of a force. In the triangle formed by the pivot and the line of action, the perpendicular arm is $d_\perp=r\sin\theta$. Multiplying by $F$ gives the result.`],
    [102, "Zero resultant force but nonzero torque", math`A couple has $\sum F=0$ and moment of magnitude $Fd$.`, math`Draw a horizontal bar with an upward arrow at its right end and an equal downward arrow at its left end. The vertical forces cancel. Both turn the bar anticlockwise. If the arrows are separated by $d$, their moments about the midpoint add to $F(d/2)+F(d/2)=Fd$.`],
    [102, "Three equilibrium states in the figure", "(a) Stable. (b) Unstable. (c) Neutral.", "Tilting the cone on its base raises its centre of gravity. Moving the ball slightly from the top of the dome lowers its centre of gravity. Rolling the cylinder on its side leaves its centre at the same height."],
    [102, "A moving body in equilibrium", "A car moving straight at constant speed.", "Its driving force balances resistive forces and its vertical forces balance. With no net force or net turning effect, its motion stays steady."],
    [102, "Centre of mass and centre of gravity", "Centre of mass represents the distribution of mass. Centre of gravity is where total weight effectively acts.", "In an approximately uniform gravitational field the two positions coincide. For a symmetrical body made of uniform material, they are usually at the geometric centre."],
    [102, "Stability in balancing toys and racing cars", "Keep the centre of gravity low and make the base of support wide.", "Low ballast helps a balancing toy restore its position. A racing car uses a low body and a wide wheel track, so it can tilt farther before the line of its weight crosses the support edge."],
    [102, "Why centripetal force is perpendicular to velocity", "Velocity is tangent to the circle. Centripetal force points along the radius toward the centre.", "A tangent is perpendicular to the radius at the point where they meet. The inward force changes the direction of velocity without changing speed in uniform circular motion."],
  ])),
  section(4, "C", "Improvement of Stability", written(4, 1, [
    [102, "Force needed on two curves", "The smaller radius requires the larger centripetal force.", math`For fixed mass and speed, $F_c=mv^2/r$. Halving $r$ doubles the required force.`],
    [102, "Why shaking a branch dislodges a mango", "The fruit’s inertia resists the sudden change of motion, loading its stem.", "When the branch moves abruptly, the fruit initially tends to keep its state of motion. The force needed to pull it along can break a weak stem, after which gravity pulls it downward."],
    [102, "Centre of gravity and toppling", "An object topples once the vertical line through its centre of gravity moves outside its base.", "A lightly tilted low, wide box produces a restoring moment about its edge. The same tilt brings the line of weight closer to the edge of a tall, narrow box. Widening the feet or putting heavy material lower improves the margin."],
    [103, "Why an accelerating body is out of equilibrium", math`An accelerating body has $\sum F=ma\ne0$ or, for angular acceleration, a nonzero net torque.`, "Translational equilibrium requires no resultant force. Rotational equilibrium requires no resultant torque. Steady motion can meet both requirements."],
    [103, "Which box tumbles during sudden braking?", "The taller box is more likely to topple if the bases and other conditions are comparable.", "The floor slows the base while the upper part tends to keep moving. The taller box typically has a higher centre of gravity, so its weight’s line moves beyond the front support edge after a smaller tilt."],
  ])),
  section(4, "D", "Conditions of Equilibrium", written(4, 1, [
    [103, "Principle of moments with a see-saw example", "For rotational equilibrium, total clockwise moment equals total anticlockwise moment about the same pivot.", math`A 30 N load at 2 m gives $60\ \mathrm{N\,m}$. A 40 N load on the other side at 1.5 m gives the same magnitude in the opposite sense. The pivot’s upward force also balances the weights for complete equilibrium.`],
    [103, "Find the centre of gravity of a lamina", "It is the intersection of two vertical lines drawn from separate suspension points.", "Punch two small holes near different edges. Suspend the lamina freely from the first hole with a plumb line hanging from the same point. Mark that vertical line on the lamina. Repeat from the second hole. Gravity places the centre of gravity directly below the active suspension point each time."],
    [103, "Two conditions of equilibrium", math`$\sum\vec F=0$ and $\sum\tau=0$.`, "Balanced forces prevent linear acceleration of the centre of mass. Balanced moments about a common reference point prevent rotational acceleration. A couple illustrates why force balance alone is insufficient."],
    [103, "Improve stability with practical examples", "Widen the base and lower the centre of gravity.", "A tripod’s spread legs widen the support area. Heavy items on the bottom shelf lower a cabinet’s centre of gravity. Both changes allow a larger tilt before the weight’s line passes outside the base."],
  ])),
  section(5, "B", "Work", written(5, 1, [
    [124, "Work on an object that stays at rest", "Zero mechanical work on the object.", math`$W=Fd\cos\theta$. The object has zero displacement, even if a force acts or your muscles use energy.`],
    [124, "Compare kinetic energies of a car and motorcycle", "The slower car can have more kinetic energy if its larger mass outweighs the difference in speed squared.", math`Compare $m_\mathrm{car}v_\mathrm{car}^2$ and $m_\mathrm{bike}v_\mathrm{bike}^2$. Both expressions are multiplied by the same factor of one half.`],
    [124, "Compare two powers", "The second force delivers more average power.", math`$P_1=5/10=0.5$ W and $P_2=3/5=0.6$ W. The second delivers less total work but does it faster.`],
    [124, "Potential-energy gain at twice the speed", "4,500 J again.", math`Gravitational energy gain is $mgh$. The person and change in vertical height are the same, even if the climb takes less time.`],
    [124, "Define work and its unit", math`$W=Fd\cos\theta$ for a constant force. The unit is joule (J).`, "One joule is the work of a 1 N force acting through 1 m of displacement in the force’s direction."],
    [124, "Energy gained by raising a mass", math`$\Delta E_p=mgh$.`, "Raise the object slowly against its weight mg through a vertical height h. The work against gravity increases gravitational potential energy relative to the starting height."],
    [124, "Derive the kinetic-energy formula", math`$E_k=\tfrac12mv^2$.`, math`Accelerate mass $m$ from rest to $v$ in time $t$. A velocity–time triangle gives $d=vt/2$. The force is $F=ma=mv/t$. Its work $Fd=(mv/t)(vt/2)=mv^2/2$ equals the kinetic energy gained.`],
    [124, "Efficiency and its limit", math`$\eta=100(E_\mathrm{useful}/E_\mathrm{in})\%$.`, "Real machines transfer some input energy in unwanted forms such as heating and sound. An ideal lossless model can reach 100%, but actual systems have losses."],
    [124, "Power and the watt", math`$P=W/t$, or energy transferred per unit time.`, "One watt is one joule per second."],
    [124, "Renewable versus nonrenewable sources", "Renewable: sunlight, wind and flowing water. Nonrenewable: coal, natural gas and petroleum.", "Renewable sources are replenished on human timescales. Nonrenewable reserves form or are replenished much more slowly than people use them."],
  ])),
  section(5, "C", "Conservation of Energy", written(5, 1, [
    [124, "Can kinetic energy be negative?", "No in classical mechanics.", math`In $E_k=\tfrac12mv^2$, mass is positive and square of speed is nonnegative. Kinetic energy is zero at rest.`],
    [124, "Compare mass m at speed v with twice the mass at half speed", "The first object has twice the kinetic energy of the second.", math`First: $\tfrac12mv^2$. Second: $\tfrac12(2m)(v/2)^2=mv^2/4$.`],
    [124, "Kinetic energy of a car around a curve", "Its kinetic energy is constant if its speed and mass stay fixed.", "Turning changes the velocity direction, while its magnitude stays constant. Kinetic energy depends on the magnitude squared."],
    [124, "Interpret one joule of potential energy", "The value is meaningful relative to a stated reference level or configuration.", math`For example, if gravity gives weight $1$ N and the object is 1 m above the chosen zero level, its gravitational energy is $1(1)=1$ J relative to that level.`],
    [124, "Why a moving tyre might burst", "Excess heat and pressure, or a weakened tyre, can contribute.", "Flexing and friction can warm a tyre. The warmer gas generally exerts greater pressure, and the rubber and sidewall are under stress. Damage or underinflation can make failure more likely."],
    [124, "Energy when a ball breaks a window", "The ball transfers kinetic energy into breaking and moving the glass, sound, and heating.", "The moving ball does work on the pane. Pieces may move away carrying kinetic energy, and the ball may keep some of its energy if it continues moving."],
    [124, "Rowing without moving relative to shore", "Yes, the rower does work on the moving water.", "Although the boat’s shore-frame displacement is zero, the oars move and exert forces on water. Energy goes into that motion and turbulence."],
    [124, "Energy of a cyclist crossing two hills", "Potential energy changes to kinetic energy on the descent and back to potential energy on the climb.", "Sketch two hills with a valley in between. Mark high gravitational energy and low speed at the starting crest, highest speed near the valley, and increasing gravitational energy on the second slope. Friction and air resistance dissipate some energy, so the rider cannot coast to a higher point than the original crest."],
    [125, "Is wood renewable?", "It can be renewable if trees regrow at a rate that replaces what is harvested.", "Combustion releases stored chemical energy. Whether a wood supply is renewable in practice depends on how it is grown and harvested."],
  ])),
  section(5, "D", "Energy", written(5, 1, [
    [125, "Kinetic energy and how to determine it", math`Energy of motion: $E_k=\tfrac12mv^2$ in joules.`, math`Measure mass in kg and speed in m/s. The formula follows by considering the work needed to accelerate the body from rest. The area below a linear velocity–time graph is $vt/2$, and multiplying by constant force $mv/t$ gives $\tfrac12mv^2$.`],
    [125, "Conservation of energy for a falling body", math`Ignoring drag, $E_p+E_k$ is constant and $mgh=\tfrac12mv^2$ at the ground when released from rest.`, "Initially energy is gravitational because the body is elevated. As height decreases and speed increases, gravitational energy becomes kinetic. In air, some mechanical energy is transferred to the surroundings, while total energy is still conserved."],
    [125, "Renewable and nonrenewable energy examples", "Renewable: solar, wind, and hydroelectric. Nonrenewable: coal, petroleum, and natural gas.", "Renewable sources continue to be replenished on useful timescales. Fossil fuels are stored resources that take much longer to replace."],
    [125, "Calculate efficiency and explain its limit", math`$\eta=(E_\mathrm{out,useful}/E_\mathrm{in})\times100\%$.`, "For 80 J of useful energy from 100 J input, efficiency is 80%. Real losses include heating, sound and deformation. Conservation of energy prevents the useful output from exceeding the input."],
    [125, "Hydroelectric and fossil-fuel generation", "Both use a turbine to turn a generator, with different ways of driving the turbine.", "Hydroelectric: reservoir → falling or flowing water → turbine → generator → electricity.\n\nFossil fuel: fuel + oxygen → boiler releases heat → steam → turbine → generator → electricity. Some input energy transfers to the surroundings."],
  ])),
];

const matterAndHeatQuestions = [
  section(6, "B", "Pressure", written(6, 1, [
    [144, "Why elephants have broad feet", "A larger contact area lowers the pressure on the ground.", math`For the same weight, $P=F/A$ falls as $A$ grows. The foot therefore sinks less into soft ground.`],
    [144, "Small hoof contact area in a running animal", "A small hoof area gives greater contact pressure for the same load.", "On suitable ground, a hoof can press into the surface and help obtain grip. Running speed also depends on leg anatomy, muscle power and ground conditions."],
    [144, "Why pebbles hurt bare feet", "Their small contact patches create high local pressure.", "The foot’s load is concentrated where the pebbles touch. Spreading the same load over a flatter area reduces pressure."],
    [144, "Pascal’s law and an application", "A pressure change applied to a confined fluid is transmitted undiminished throughout the fluid.", "In hydraulic brakes, the pedal creates pressure in brake fluid. That pressure acts on pistons which press the brake pads."],
    [144, "Elasticity of a solid", "Ability to regain its original size and shape when the deforming force is removed.", "A spring returns to its original length after a small stretch within its elastic range."],
    [144, "Hooke’s law and the elastic limit", math`$F=kx$ up to the limit of proportionality. Beyond the elastic limit the object does not fully return to its original shape.`, "The proportional and elastic limits describe different things. The first marks the end of linear behaviour. The second marks the onset of permanent deformation."],
    [144, "Force versus pressure", math`Force is a push or pull in newtons. Pressure is normal force per unit area, $P=F_\perp/A$, in pascals.`, "The same force over two different areas produces two different pressures."],
    [144, "Pressure versus depth", math`The gauge pressure due to a static liquid is $P=\rho gh$.`, "For fixed liquid density and gravity, double the depth and the pressure added by the liquid doubles."],
    [144, "Principle of a mercury barometer", math`Atmospheric pressure supports a mercury column of height $h$. With a near vacuum above it, $P_\mathrm{atm}=\rho_\mathrm{Hg}gh$.`, "The height read is the vertical difference between the mercury level in the tube and in the reservoir."],
    [144, "Principle of hydraulic brakes", "Pascal’s law.", "A force on the master piston pressurises the brake fluid. The pressure change is transmitted to the brake pistons."],
  ])),
  section(6, "C", "Hooke's Law", written(6, 1, [
    [144, "Compare identical springs in series and parallel", math`Series: extension $2x$, effective constant $k/2$. Parallel: extension $x/2$, effective constant $2k$.`, math`In series each spring carries all of $L$ and extends by $x$, so the extensions add. In the symmetrical parallel arrangement each spring carries $L/2$ and extends by $x/2$. Divide the full load by the total extension to get the effective constant.`],
    [145, "Why springs are made from spring steel", "Spring steel can undergo repeated deformation and return to its original shape over a useful range.", "A suitable steel has a high elastic limit and good fatigue performance. Softer iron is more likely to take a permanent set for a comparable spring duty."],
    [145, "Compare elasticity of the listed materials", "(a) Iron. (b) Water.", "Compare resistance to deformation: iron has a larger Young’s modulus than rubber, while water has a larger bulk modulus than air. Rubber can stretch more without being stiffer."],
    [145, "Equal depths in a pool and a lake", "Equal liquid pressure at the same depth if the water densities and gravity are the same.", math`$P=\rho gh$ contains the depth, not the total size of the pool or lake. The absolute pressure also includes pressure at each surface.`],
    [145, "Increase pressure in one part of a confined liquid", "The pressure increase reaches every part undiminished.", "When a hydraulic jack’s small piston creates an additional pressure, that same increase acts at the larger piston and can support a greater load."],
    [145, "Air trapped above the mercury in a barometer", "The mercury column would be lower than it would be under a vacuum.", math`With trapped air pressure $P_\mathrm{top}$, balance gives $\rho gh=P_\mathrm{atm}-P_\mathrm{top}$. The added pressure from above reduces the needed column height.`],
    [145, "How a giraffe maintains blood supply when raising its head", "Its circulation maintains high arterial pressure and regulates changes as the height of the head varies.", "Raising the head increases the vertical separation from the heart, and blood pressure falls by a hydrostatic amount with height. High pumping pressure and specialised cardiovascular regulation help maintain flow to the brain."],
    [145, "What a leak does to a barometer", "Air enters the top, so the reading drops and no longer measures atmospheric pressure correctly.", "If the top pressure eventually equals atmospheric pressure, there is no pressure difference to hold the column above the reservoir."],
    [145, "Is density a property of the material?", "Yes for a uniform material at a specified temperature and pressure.", math`Twice the amount of the same material has twice the mass and volume, so $\rho=m/V$ does not change. A hollow object can have a different average density when its empty volume is included.`],
    [145, "Estimate the weight of a large structure", math`Find the volume and density of each material, calculate $m_i=\rho_iV_i$, and add the weights $m_i g$.`, "This estimates self-weight. For a complete design, engineers consider additional loads such as occupants, moving loads and environmental forces."],
  ])),
  section(6, "D", "Pressure in Liquids", written(6, 1, [
    [145, "Hooke’s law and three applications", math`Within the proportional range, extension is proportional to applied force, $F=kx$.`, "A spring balance measures force from extension. A galvanometer uses a spring to restore its pointer. A mechanical watch uses a balance spring to control oscillation.", {
      note: "The 2027 notice excludes the applications part of this question. Hooke’s law remains in scope.",
      working: "At small loads, doubling the force doubles the extension. The ratio of force to extension is the spring constant.",
    }],
    [145, "Barometer and manometer", "A barometer measures atmospheric pressure. A manometer measures pressure difference.", math`In a barometer the atmosphere supports mercury below a near vacuum, giving $P_\mathrm{atm}=\rho gh$. In a U-tube manometer, connect one arm to the source and compare levels with the reference arm. Their difference represents $|\Delta P|=\rho gh$. The higher pressure acts on the side with the lower liquid level.`],
    [145, "Describe Pascal’s law with applications", math`Added pressure in a confined fluid is transmitted unchanged, so $F_1/A_1=F_2/A_2$ in an ideal hydraulic device.`, "A hydraulic lift uses a large piston to apply a larger force. A hydraulic brake passes a pedal-induced pressure increase to the wheel cylinders. The larger lifting force goes with a shorter travel distance."],
    [145, "Derive pressure below a liquid surface", math`$P=\rho gh$. It depends on density, depth and gravitational acceleration.`, math`Imagine a vertical column of cross-section $A$ and height $h$. Its mass is $\rho Ah$, so the weight is $\rho Ahg$. Divide by $A$ to find the pressure contribution from the liquid.`],
    [145, "Evidence and uses of atmospheric pressure", "Air exerts pressure in all directions. Examples include a drinking straw, a suction cup, and a mercury barometer.", "When pressure inside a straw is reduced, the greater pressure on the liquid surface pushes the drink up. Atmospheric pressure holds a suction cup against a surface when the pressure underneath is lower. A barometer balances the atmosphere against a column’s weight."],
  ])),
  section(7, "B", "Temperature and Heat", written(7, 1, [
    [159, "Why solids retain shape and volume", "Particles remain close together around fixed positions.", "Strong interactions restrict the particles to vibrating about those positions, so they do not flow past one another like liquid particles."],
    [159, "Why gases have no fixed shape or volume", "Gas particles are far apart and move freely in random directions.", "They spread out until they fill the available container, and the relatively large spaces between them allow compression."],
    [159, "Compare particle spacing", "Particles are close in solids, still close but less regularly arranged in liquids, and far apart in gases.", "In a solid particles vibrate around positions. In a liquid near neighbours change as particles move past each other. In a gas the spacing is much larger on average."],
    [159, "What happens when a liquid warms", "On average its particles move faster, and most liquids expand over ordinary temperature ranges.", "Added thermal energy increases internal energy. Faster particles also escape a free surface more readily, increasing evaporation under otherwise similar conditions."],
    [159, "Temperature of a body", "A measure of hotness or coldness.", "In the particle model it is related to the average kinetic energy of random particle motion, rather than to the total number of particles."],
    [159, "Heat as energy in transit", "Heat is energy transferred because two systems differ in temperature.", "For example, a hot mug transfers energy to a colder hand. The mug’s stored microscopic energy is described as internal energy."],
    [159, "Thermometric properties", "A property that varies reproducibly with temperature and can be used to indicate it.", "Examples include liquid volume, metal-wire resistance, gas pressure at fixed volume, and thermocouple voltage."],
    [159, "Name the main temperature scales", "Celsius (°C), Fahrenheit (°F), and kelvin (K).", "Celsius and kelvin have the same size interval. Kelvin uses absolute zero as the zero point."],
    [159, "Sensitivity of a thermometer", "How much the indication changes per degree of temperature change.", "A liquid column that rises 5 mm for a 1°C increase is more sensitive than one rising 2 mm for the same increase."],
    [159, "Linearity of a thermometer", "Equal temperature changes cause equal changes in the indication.", "For a linear liquid-in-glass thermometer, the scale marks are evenly spaced."],
    [159, "Accurate thermometer readings", "Use a calibrated thermometer, let it reach thermal equilibrium, and read the scale correctly.", "Known fixed points establish the scale. A uniform bore and suitable liquid support linearity, and an eye-level reading reduces parallax."],
    [159, "Direction of heat flow", "From higher temperature to lower temperature when heat flows spontaneously.", "The direction is determined by the difference in temperature, regardless of which body contains more total internal energy."],
    [159, "Heat versus internal energy", "Heat is energy crossing a boundary because of a temperature difference. Internal energy is microscopic energy stored in the system.", "Internal energy includes particle kinetic and interaction energies. Heat transfer can change it."],
    [159, "Why a cold surface feels cold", "Energy transfers from the warmer hand to the colder surface.", "The skin cools as it loses energy. Its sensation depends partly on how quickly the surface conducts that energy away."],
    [159, "Using your own hand to judge a fever", "Touching your forehead alone cannot give a reliable temperature measurement.", "Skin temperature and heat transfer depend on your hand and surroundings too. A thermometer provides a calibrated reading."],
  ])),
  section(7, "C", "Kinetic Molecular Theory of Matter", written(7, 1, [
    [159, "Particle model in a plasma", "Yes, with charged particles and their interactions included.", "Plasma contains moving ions and electrons whose random motion carries kinetic energy. Unlike an ideal neutral gas, it can respond strongly to electromagnetic fields."],
    [159, "Why mercury was commonly used instead of alcohol", "It is visible, generally does not wet glass, and expands fairly uniformly over a useful range.", "Mercury also conducts heat better. Alcohol is preferable for very low temperatures because it stays liquid below mercury’s freezing point. Mercury is toxic."],
    [159, "Why water is unsuitable and convert 373 K", "Water expands unevenly. Using the textbook’s rounded values, 373 K is 100°C or 212°F.", "Recognise 373 K as the approximate steam point at standard atmospheric pressure. The same fixed point is marked 100 on Celsius and 212 on Fahrenheit."],
    [159, "Increase a liquid thermometer’s sensitivity", "Use a larger bulb and a narrower capillary.", "A larger volume expands more for a given temperature rise. A narrower capillary turns the extra volume into a larger visible change in length."],
    [159, "Temperature rise of two litres of water", "About 1°C if the same amount of energy enters the water.", math`For water, $Q=mc\Delta T$. The same stove and time are taken to give the same $Q$. Doubling the mass halves the rise from 2°C to 1°C.`],
    [159, "Why ordinary kelvin temperatures are nonnegative", "The zero point is absolute zero, the lower limit of thermodynamic temperature for ordinary matter.", "Heating from absolute zero increases thermal motion. Celsius instead places zero near water’s freezing point, which is why Celsius readings may be negative."],
    [159, "Does a thermometer measure its own temperature?", "Yes. Once it reaches thermal equilibrium it indicates the object’s temperature too.", "The reading depends on a property of the thermometer, such as the volume of its liquid. Wait until the reading settles so the thermometer and object are at the same temperature."],
    [160, "Compare metal, wood and air by touch", "Objects that have been equilibrated with the same air may all be at the same temperature.", "Metal usually feels colder because it conducts energy away from the hand faster than wood, cotton or plastic. Touch alone does not rank their actual temperatures."],
    [160, "Compare changes of 1°C and 1°F", "An increase of 1°C is larger.", math`The same ice-to-steam interval is 100 Celsius degrees or 180 Fahrenheit degrees, so $1^\circ$C of change equals $1.8^\circ$F of change.`],
    [160, "Why gas molecules have different speeds", "Collisions exchange kinetic energy, creating a range of speeds.", "Temperature reflects an average. Even at one steady temperature, different particles have more or less kinetic energy at any moment."],
    [160, "Does a vacuum have a material temperature?", "An ideal empty vacuum has no particles whose thermal motion can define a material temperature.", "Radiation passing through it can still be characterised by a temperature in some cases. A thermometer placed there can also have its own temperature."],
    [160, "Explain a hot body’s internal energy", "A hot body contains internal energy and can transfer some of it as heat.", "Heat refers to energy in transfer because of a temperature difference. It is not the name for the energy stored in the hot material."],
    [160, "Is the Sun made of matter?", "Yes. Most of the Sun’s matter is plasma.", "The Sun has mass and consists mainly of hydrogen and helium. Much of its material is ionised, forming a mixture of nuclei and free electrons."],
  ])),
  section(7, "D", "Thermometers", written(7, 1, [
    [160, "Compare solids, liquids and gases using particles", "Solids have fixed shape and volume, liquids have fixed volume but flow, and gases fill the available volume.", "Solid particles vibrate at nearly fixed positions. Liquid particles stay close but exchange neighbours. Gas particles are far apart, move rapidly in random directions and collide with each other and the container."],
    [160, "Temperature and a mercury-in-glass thermometer", "Temperature compares thermal states. A thermometer converts a calibrated physical property into a reading.", "A sealed glass bulb feeds mercury into a narrow bore. As the bulb warms, the mercury expands and rises. The scale is calibrated against known temperatures. Read it after thermal equilibrium."],
    [160, "Compare Celsius, Fahrenheit and kelvin", "| Scale | Ice point | Steam point |\n| --- | --- | --- |\n| Celsius | 0°C | 100°C |\n| Fahrenheit | 32°F | 212°F |\n| Kelvin (rounded) | 273 K | 373 K |", "The table uses standard atmospheric pressure. There are 100 divisions for Celsius or kelvin and 180 for Fahrenheit between those fixed points. Kelvin’s zero represents absolute zero."],
    [160, "Sensitivity, range and linearity", "Sensitivity is change of indication per degree. Range is the interval it measures. Linearity means a constant sensitivity across that interval.", "A narrow bore makes the column rise farther per degree. A freezer and a furnace need different ranges. Even spacing between marks indicates a linear response."],
    [160, "Design choices for liquid-in-glass thermometers", "Use a narrow uniform bore for sensitivity and linearity. Select a suitable liquid and stem length for the required range.", "A large bulb or high-expansion liquid improves sensitivity. A longer stem or wider bore gives room for a larger temperature range, although a wider bore reduces sensitivity. A uniform capillary and a nearly linear liquid expansion help produce evenly spaced marks."],
  ])),
];

const magnetismAndScienceQuestions = [
  section(8, "B", "Magnetic Fields", written(8, 1, [
    [179, "Temporary versus permanent magnets", "A temporary magnet loses most of its magnetisation quickly. A permanent magnet retains it after the magnetising field is removed.", "Soft iron is useful in a switchable electromagnet. Hard steel and suitable alloys can retain aligned domains and serve as permanent magnets."],
    [179, "Magnetic field of a magnet", "The region where a magnet exerts a magnetic force.", "At a point in the field, its direction is the direction a compass’s north-seeking end would point."],
    [179, "Magnetic lines of force", "Imaginary lines representing magnetic field direction and relative strength.", "The tangent to a line gives the local direction. Closer spacing represents a stronger field. The lines form continuous loops."],
    [179, "Uses of permanent magnets and electromagnets", "Permanent magnets: compasses and loudspeakers. Electromagnets: magnetic cranes, relays, and electric bells.", "Use permanent magnets where a steady field is needed. An electromagnet is useful when its field needs to be switched or adjusted."],
    [179, "Magnetic domains", "Regions in a ferromagnet in which many microscopic magnetic moments align in the same direction.", "Different domains in an unmagnetised piece can point in different directions and mostly cancel. A strong external field can grow and align domains."],
    [179, "Field of a long current-carrying coil", "Almost uniform inside near its middle. Outside it resembles the field of a bar magnet.", "Inside an ideal long solenoid, field lines are nearly parallel and equally spaced. The right-hand grip rule gives the orientation."],
    [179, "Paramagnetic versus diamagnetic materials", "Paramagnets are weakly attracted to stronger fields. Diamagnets are weakly repelled.", "A paramagnet develops a small magnetisation along the applied field. A diamagnet develops a small induced magnetisation opposing it."],
  ])),
  section(8, "C", "Electromagnets", written(8, 1, [
    [179, "Identify the poles and keepers in the storage box", "Left bar N at top and S at bottom. Right bar S at top and N at bottom. P and Q are soft-iron keepers.", "The book’s red ends mark north. The opposite poles face across each end, and the keepers provide a path of low magnetic reluctance to help preserve magnetisation."],
    [179, "Make the steel bar’s A end north", "Conventional current must circulate anticlockwise viewed from A and clockwise viewed from B.", "Sketch a low-voltage DC source, a switch, and the coil in series, with the bar along the coil axis. Curl the right-hand fingers in the coil current’s direction. Choose the connection so the thumb points out of A, the north end."],
    [179, "Poles of two bars around a north–south compass", "Like poles face each other. Both N–N and S–S orientations can fit the reading.", "At the midpoint between equal like poles the horizontal fields from the bars oppose and cancel. Sketch their field lines bending away from the gap for facing north poles, or entering the south poles from outside the gap. The compass can then align with Earth’s field. The given reading alone cannot distinguish the two possibilities."],
    [180, "Can a magnetic field produce a current?", "A changing magnetic flux can induce a current in a closed circuit.", "For example, move a bar magnet toward a closed coil attached to a meter. As the flux changes, the meter deflects. Holding the magnet still removes the change, and moving it away reverses the deflection."],
    [180, "Set four solenoids so the field points toward the one switched off", "Make all four centre-facing ends north poles. Viewed from the centre, each coil’s conventional current goes anticlockwise.", "Draw four equal field arrows pointing from their respective coils toward O. Opposite arrows cancel when all are on. Switching off one removes its inward arrow, leaving the opposite coil’s arrow pointing through O toward the switched-off coil."],
  ])),
  section(8, "D", "Domain Theory of Magnetism", written(8, 1, [
    [180, "Tell a permanent magnet from an unmagnetised magnetic object", "Repulsion with a known pole identifies magnetisation.", "Test each end of the object with the same known north pole. An unmagnetised iron bar can attract either way by induction. If one end repels the reference and the other attracts it, the tested object is a magnet."],
    [180, "Field strength and spacing of field lines", "Closer lines indicate a stronger field. Spaced lines indicate a weaker field.", "Sketch a single bar with many nearby lines leaving N and returning to S, tightly bunched near the poles. For opposite poles facing, draw closely spaced lines crossing the gap from N to S. For like poles facing, curve the lines out of the gap without crossing."],
    [180, "How an electromagnetic circuit breaker works", "It opens a circuit automatically when current exceeds its permitted value.", "Block diagram: current through series coil → magnetic pull on armature → latch released → contacts open. A large current strengthens the coil field enough to move the armature. With the contacts open, current stops."],
    [180, "Why an unmagnetised iron object is attracted", "A magnet induces a nearer opposite pole in the iron, producing net attraction.", "Domains reorient in the applied field. The nearer induced pole experiences stronger attraction than the farther pole’s repulsion. The iron need not have been a permanent magnet before it was brought near."],
    [180, "Compare magnetic material classes", "Ferromagnetic: strong alignment. Paramagnetic: weak alignment with the field. Diamagnetic: weak magnetisation opposing it.", "Iron’s ferromagnetic domains can grow and remain aligned. Aluminium’s microscopic moments partially align under a field but normally lose that alignment when it is removed. A diamagnet such as bismuth responds in the opposite direction while the field is present."],
    [180, "Why ferromagnets can make magnets", "Many microscopic moments align together in domains, producing strong magnetisation.", "Some alloys retain substantial alignment after the magnetising field is removed, making them suitable for permanent magnets. Other ferromagnets such as soft iron lose alignment readily and suit temporary magnets."],
  ])),
  section(9, "B", "Scientific Method", written(9, 1, [
    [193, "Science and its two main groups", "Science builds evidence-based knowledge of natural phenomena. The chapter groups natural science into biological and physical sciences.", "Biological sciences study living systems. Physical sciences include fields such as physics, chemistry and geology."],
    [193, "Scope and branches of physics", "Physics studies matter, energy, space, time, and their interactions.", "Examples of branches include mechanics, thermodynamics, optics, acoustics and electromagnetism."],
    [193, "Interdisciplinary fields", "Fields that combine ideas or methods from multiple disciplines.", "Biophysics applies physical methods to living systems. Geophysics studies Earth with physics. Astrophysics uses physics to explain stars, planets and galaxies."],
    [193, "Main steps of a scientific investigation", "Observe and pose a question, propose a testable hypothesis, derive a prediction, collect evidence, analyse and revise.", "Repeat or replicate tests and share the method and results. Broad, repeated evidence can support theories or laws, which serve different roles."],
    [193, "Hypothesis with an example", "A hypothesis is a proposed, testable explanation or answer.", "For example, warmer water makes a fixed mass of sugar dissolve faster. Predict a shorter dissolution time and test by varying temperature while keeping water volume and stirring fixed."],
    [193, "Distinguish a physical law and a theory", "A law describes a regular relationship. A theory explains why observations or relationships occur.", "The gas laws describe how pressure, temperature and volume are related under stated conditions. The kinetic model explains the relationships in terms of particles."],
    [193, "Basis of laser technology", "Stimulated emission of radiation.", "An incident photon can cause an excited atom to emit a matching photon. Repeated stimulation in an optical cavity amplifies the light and can produce a narrow, coherent beam."],
    [193, "Falsifiability", "A scientific claim is falsifiable if a possible observation could show it wrong.", "A prediction that a released ball always rises near Earth is falsifiable by observing it fall. The ability to fail a test allows evidence to discriminate between explanations."],
  ])),
  section(9, "C", "Scientific Method", written(9, 1, [
    [193, "Is a scientific theory an ultimate truth?", "It is a well-supported explanation that stays open to revision.", "Scientists use a theory while it explains the available evidence and makes successful predictions. Reliable contradictory evidence may reveal limits or require a better explanation."],
    [193, "Can scientific laws change?", "The law’s formulation or known domain can change as measurements improve.", "For example, Newton’s laws remain excellent approximations at everyday speeds. Relativistic descriptions apply in conditions where those approximations fail."],
    [193, "Three jobs that use scientific knowledge", "Examples: electrical engineer, medical imaging technician, and meteorologist.", "An engineer analyses circuits. An imaging technician uses equipment based on physical interactions. A meteorologist interprets atmospheric measurements and models."],
    [193, "When to modify or reject a theory", "When reliable repeatable evidence contradicts predictions within the stated domain.", "Check the instruments, analysis and assumptions first. If the discrepancy persists, narrow the theory’s domain or replace it with an explanation that also accounts for previously successful cases."],
    [193, "Why a theory must be capable of failing a test", "A claim that fits every possible outcome gives no testable prediction.", "A scientific theory should indicate which observations would count against it. Successful tests support it, but a genuine contrary result can limit or challenge it."],
    [193, "Reaction to ideas challenging established views", "New ideas are scrutinised and often meet initial scepticism.", "Evidence, repeatability and predictive success matter more than whether a claim is popular. A result that survives independent checks can change the established view."],
    [193, "Does an untestable hypothesis have to be false?", "No. Its truth cannot be decided by the scientific tests currently specified.", "An unsupported claim differs from a disproved one. A clearer prediction or a future measurement may make the idea testable."],
    [193, "What a small amount of evidence can prove", "One reliable counterexample can refute an ‘always’ claim. A few successes cannot establish it universally.", "Seeing a single black swan refutes ‘all swans are white’. Seeing several white swans supports the claim for those observations only."],
    [193, "Experiments and hypotheses", "An experiment tests predictions that follow from a hypothesis.", "Control other variables and measure the predicted outcome. Compare the results with the prediction. Good agreement supports the hypothesis; reproducible disagreement calls for revision."],
    [193, "Why complex problems need collaboration", "Different disciplines contribute evidence and methods that one field alone cannot supply.", "For example, work on water quality may require chemistry to identify contaminants, biology to study ecological impacts, and engineering to design treatment. The teams share observations to test an integrated explanation."],
  ])),
  section(9, "D", "Branches of Physics", written(9, 1, [
    [193, "Main branches of physics", "The chapter lists mechanics, heat and thermodynamics, acoustics, optics, electromagnetism, quantum mechanics, relativistic mechanics, nuclear physics, particle physics, and astronomy.", "Mechanics covers motion and forces; thermodynamics covers heat and energy; acoustics studies sound; optics studies light; electromagnetism connects electric and magnetic phenomena. Quantum mechanics describes behaviour at microscopic scales. Relativity relates space, time and gravity. Nuclear physics studies nuclei, particle physics studies fundamental constituents, and astronomy studies celestial objects."],
    [193, "Interdisciplinary physics with three examples", "Biophysics, geophysics, and astrophysics.", "Biophysics applies mechanics and other physics to living things. Geophysics uses observations such as seismic waves to study Earth. Astrophysics applies optics, gravity and thermodynamics to celestial bodies."],
    [193, "Scientific method with a worked example", "Propose and test a prediction, then draw a conclusion within the tested conditions.", "Observe that swings with different lengths seem to have different periods. Hypothesise that longer pendulums take longer. Vary length only, keep the release angle small and fixed, and time several swings for each length. Average repeats, compare the results with the prediction and report uncertainty."],
    [193, "Science, technology and engineering", "Science explains phenomena. Technology uses knowledge in tools and processes. Engineering designs and tests solutions that meet practical requirements.", "Studying heat conduction is science. Insulating materials are technology. Designing an efficient refrigerator using these materials and testing its performance is engineering."],
    [193, "Everyday scope of physics", "Physics explains motion, heat, light, sound, electricity and other processes in everyday devices.", "Braking uses friction and force, a refrigerator transfers thermal energy, eyeglasses refract light, speakers create sound through vibrations, and circuits deliver power to appliances."],
  ])),
];

function inChapter(chapter: number, kind: "examples" | "activities" | "checks", topic: string, items: BookSolution[], firstPage?: number): SolutionSection {
  const titles = { examples: "Worked Textbook Examples", activities: "Textbook Activities", checks: "In-Chapter Checks" };
  const kinds = { examples: "example", activities: "activity", checks: "check" } as const;
  return {
    ...section(chapter, "A", topic, []),
    id: "physics9-chapter-" + chapter + "-" + kind + (firstPage ? "-" + firstPage : ""),
    title: titles[kind] + (firstPage ? " · p. " + firstPage : ""),
    kind: kinds[kind],
    items,
  };
}

function check(number: string, page: number, title: string, answer: string, working: string): BookSolution {
  return { number, page, title, answer, working, hint: "" };
}

const inChapterPractice = [
  inChapter(1, "examples", "Scientific Notation", [
    numerical("1.1", 11, "Add and subtract in scientific notation", math`(a) $5.123\times10^4\ \mathrm{m}+3.28\times10^5\ \mathrm{m}$. (b) $2.57\times10^{-2}\ \mathrm{mm}-3.43\times10^{-3}\ \mathrm{mm}$.`,
      "Evaluate both expressions and express the second result in metres.",
      math`Match powers before adding or subtracting coefficients. Use $1\ \mathrm{mm}=10^{-3}\ \mathrm{m}$ (pp. 10–11).`, [
        math`**(a)** Rewrite $3.28\times10^5$ as $32.8\times10^4$. Add to get $(5.123+32.8)\times10^4=37.923\times10^4\ \mathrm{m}$.`,
        math`Move the point left once and raise the exponent by one: $37.923\times10^4=3.7923\times10^5$.`,
        math`**(b)** Rewrite $3.43\times10^{-3}$ as $0.343\times10^{-2}$. Subtract to get $(2.57-0.343)\times10^{-2}=2.227\times10^{-2}\ \mathrm{mm}$.`,
        math`Convert millimetres to metres by multiplying by $10^{-3}$, so the exponent becomes $-2-3=-5$.`,
      ], math`(a) $3.7923\times10^5\ \mathrm{m}$. (b) $2.227\times10^{-5}\ \mathrm{m}$. These are the values shown in the example before any separate rounding rule for measured quantities.`),
    numerical("1.2", 11, "Multiply and divide in scientific notation",
      math`(a) $(4\times10^3\ \mathrm{kg})(6\times10^6\ \mathrm{m})$. (b) $(6\times10^6\ \mathrm{m^3})/(2\times10^{-2}\ \mathrm{m^2})$.`,
      "Evaluate both expressions with their units.",
      math`When multiplying, add exponents. When dividing, subtract the denominator’s exponent (p. 11).`, [
        math`**(a)** Multiply $4$ and $6$ and add $3+6=9$. The result is $24\times10^9\ \mathrm{kg\,m}$, which is $2.4\times10^{10}\ \mathrm{kg\,m}$.`,
        math`**(b)** Divide $6$ by $2$ and compute $6-(-2)=8$. Divide the units as $\mathrm{m^3}/\mathrm{m^2}=\mathrm{m}$.`,
      ], math`(a) $2.4\times10^{10}\ \mathrm{kg\,m}$. (b) $3\times10^8\ \mathrm{m}$.`),
  ]),
  inChapter(1, "checks", "Measurement and Units", [
    check("Quick Quiz p. 6", 6, "Do non-physical quantities have physical dimensions?", "They have no physical dimensions.", "A physical dimension describes a quantity in terms of base dimensions such as length or time. A survey score for an opinion uses an agreed scale and has no physical dimension."),
    check("Quick Quiz p. 7", 7, "Complete Table 1.1", "| Feature | Physical quantity | Non-physical quantity |\n| --- | --- | --- |\n| Measurement | Yes | No direct physical measurement |\n| Instrument | Suitable instrument, such as a metre rule or stopwatch | No physical instrument for the quality itself |\n| Numerical value and unit | A number with an appropriate unit for the examples | No physical measurement unit |\n| Examples | Length and time | Love and beauty |", "A ruler compares length with a standard length. A score assigned to beauty describes a judgement using a chosen scale."),
    check("Quick Quiz p. 9", 9, "Express the units of charge and pressure", math`(a) $1\ \mathrm{C}=1\ \mathrm{A\,s}$. (b) $1\ \mathrm{Pa}=1\ \mathrm{N/m^2}=1\ \mathrm{kg\,m^{-1}\,s^{-2}}$.`, math`From $Q=It$, multiply current in amperes by time in seconds. From $P=F/A$, divide force in newtons by area in square metres, then substitute $1\ \mathrm{N}=1\ \mathrm{kg\,m\,s^{-2}}$.`),
    check("Quick Quiz p. 10", 10, "Convert 100 metres to millimetres", "(c) 100,000 mm.", math`There are $1000\ \mathrm{mm}$ in each metre. Multiply $100\times1000$.`),
    check("Quick Quiz p. 11", 11, "Express five quantities in scientific notation", math`(a) $5.34\times10^{-3}$ m. (b) $2.57432\times10^3$ kg. (c) $4.5\times10^{-1}$ m. (d) $4\times10^{-3}$ kg. (e) $1.86\times10^5$ s.`, "Shift the decimal so that exactly one nonzero digit precedes it. Count the moves: three right, three left, one right, three right, five left. A right shift gives a negative exponent and a left shift gives a positive exponent."),
    check("Quick Quiz p. 19", 19, "Classify four measurement errors", "| Example | Classification |\n| --- | --- |\n| Eye level shifts when reading a meniscus | Personal or human |\n| An air current makes a balance fluctuate | Random |\n| A balance has a consistent calibration error | Systematic |\n| Liquid evaporates during the measurement | A loss that biases volume or mass low if it recurs |", "An observer’s varying eye position introduces reading error. Air currents can shift readings either way. Calibration error can bias many readings in the same direction. Evaporation reduces the amount present, with possible random variation if the amount lost differs between trials."),
    check("Quick Quiz p. 21 · Time", 21, "Give natural processes that repeat regularly", "Earth’s daily rotation, the phases of the Moon and Earth’s yearly orbit can provide approximate time references.", "Each gives repeatedly recognisable events. For a precise interval use a standard clock, since natural cycles can vary or need correction."),
    check("Quick Quiz p. 21 · Figures", 21, "Count significant figures in four measurements", "Each measurement has three significant figures.", math`In $1.25\times10^2$ count the three digits of $1.25$. In $12.5$ count $1,2,5$. In $0.125$ and $0.000125$ the zeros before $1$ only locate the decimal point.`),
  ]),
  inChapter(1, "activities", "Measuring Instruments", [
    check("1.1", 7, "Compare measurements made with hand spans", "The students may get different counts because their hand spans are different. Use a metre rule or tape and report a reading in metres or centimetres.", "When each hand span is a different length, the same board takes a different number of spans. A shared unit makes results comparable."),
    check("1.2", 14, "Measure a coin by stacking and with callipers", math`If ten identical coins stack to $18\ \mathrm{mm}$, one coin averages $18/10=1.8\ \mathrm{mm}$. The group’s own result depends on its readings.`, "Measure the stack height and divide by ten. For a direct comparison, close the Vernier callipers to find their zero error, measure one coin, and subtract the signed zero error. Stack measurements reduce the effect of one ruler division on the average. Compare the two readings within their resolution."),
    check("1.3", 16, "Estimate the thickness of one sheet", math`If 100 sheets measure $9.40\ \mathrm{mm}$ after zero correction, the average thickness is $9.40/100=0.0940\ \mathrm{mm}$ per sheet.`, "Keep the covers outside the measurement. Check the micrometer’s zero, measure the stack without over-tightening and divide the corrected thickness by 100. The example values illustrate the method."),
    check("1.4", 16, "Make paper scales with two least counts", "Divide each centimetre into five equal spaces for a 0.2 cm scale. Divide each centimetre into two equal spaces for a 0.5 cm scale.", "Start at zero and make equal gaps. Label the whole centimetres. The least count is the difference between neighbouring marks, so count spaces between marks."),
    check("1.5", 17, "Calibrate a model sandclock", "There is no single printed duration. Use a stopwatch to measure how long the sand takes to empty, then repeat the measurement and use the average.", "Use the teacher’s assembled model upright and mark the sand level at equal elapsed times on a paper scale. Calibrate against actual timings because the container’s changing width can make equal times correspond to different changes in height."),
  ]),
  inChapter(2, "examples", "Kinematics", [
    numerical("2.1", 30, "Draw a velocity vector east of north", "Speed 300 m/s. Direction 60° east of north.", "Draw the velocity at the book’s scale.",
      "A vector’s length represents magnitude and its arrow points in the given direction. Use 1 cm for 100 m/s (Fig. 2.2, p. 30).",
      ["Draw perpendicular north–south and east–west axes with a shared origin.", "Divide 300 by 100 to get a 3 cm line. Measure 60° clockwise from north towards east. This is 30° above east.", "Draw 3 cm on that line and put the arrowhead away from the origin."], "A 3 cm arrow directed 60° east of north."),
    numerical("2.2", 31, "Draw a force vector at 60° to the x-axis", "Force 350 N. Angle 60° anticlockwise from the positive x-axis.", "Draw the force at the book’s scale.",
      "Use 1 cm for 100 N and measure the angle from the positive x-axis (Fig. 2.3, p. 31).",
      ["Draw horizontal x and vertical y axes from a common origin.", "Divide 350 by 100 to obtain 3.5 cm. Set a protractor on +x and measure 60° above it.", "Draw the line from the origin along that angle and place an arrowhead at the far end."], "A 3.5 cm arrow 60° above the positive x-axis."),
    numerical("2.3", 35, "Time for an eagle to cover the dive path", "Path distance 300 m. Average speed 60 m/s.", "Duration of the dive.",
      math`$v_{\mathrm{av}}=S/t$, so $t=S/v_{\mathrm{av}}$ (p. 35).`,
      [math`Use the path distance, $S=300\ \mathrm{m}$.`, math`Substitute $t=300\ \mathrm{m}/(60\ \mathrm{m\,s^{-1}})=5\ \mathrm{s}$. The metres cancel.`], "5 s."),
    numerical("2.4", 37, "Average acceleration of a plane", "The plane starts from rest and reaches 252 km/h in 20 s.", "Average acceleration along the runway.",
      math`$a_{\mathrm{av}}=(v_f-v_i)/t$, Equation 2.3 (p. 37).`,
      [math`Convert $252\ \mathrm{km\,h^{-1}}$ to $252\times1000/3600=70\ \mathrm{m\,s^{-1}}$.`, math`The velocity change from rest is $70\ \mathrm{m\,s^{-1}}$. Divide by $20\ \mathrm{s}$ to get $3.5\ \mathrm{m\,s^{-2}}$.`], "3.5 m/s² along the runway."),
    numerical("2.5", 46, "Height of a tower and impact velocity of a dropped bob", "The bob starts from rest and falls for 4 s. Use g = 10 m/s² as in the book.", "Tower height and impact velocity.",
      math`Take downward as positive. Use $S=v_it+\tfrac12gt^2$ and $v_f=v_i+gt$ (pp. 44–46).`,
      [math`With $v_i=0$, height equals $\tfrac12(10)(4^2)=80\ \mathrm{m}$.`, math`The impact velocity is $0+(10)(4)=40\ \mathrm{m\,s^{-1}}$ in the positive, downward direction.`], "80 m high, with an impact velocity of 40 m/s downward."),
    numerical("2.6", 46, "Time and maximum height of a vertical throw", "Initial velocity 30 m/s upward. The book takes gravitational acceleration to have magnitude 10 m/s².", "Time to the highest point and height above the starting point.",
      math`With upward positive, $a=-10\ \mathrm{m\,s^{-2}}$. Use $v_f=v_i+at$ and $v_f^2=v_i^2+2aS$ (pp. 46–47).`,
      [math`At the highest point, $v_f=0$. Then $t=(0-30)/(-10)=3\ \mathrm{s}$.`, math`Rearrange the squared-velocity equation to give $S=(0^2-30^2)/(2(-10))=45\ \mathrm{m}$.`, "The acceleration remains downward at the highest point even though the velocity is momentarily zero."], "3 s and 45 m above the starting point."),
  ]),
  inChapter(2, "checks", "Kinematics", [
    check("Brain Teaser p. 34", 34, "Why a car can change velocity at constant speed", "Its direction changes continuously as it follows the circular road, so its velocity changes.", "At each point the velocity points tangentially to the road. Two arrows can have the same length and still represent different velocities if they point in different directions."),
    check("Mini Exercise p. 44", 44, "Compare cyclists on a distance–time graph", "Each line shows one cyclist’s distance from the start over time. A travels farthest overall. B has the greatest speed initially and is stationary on its flat segment. C has the lowest nonzero speed. A and C have constant speeds throughout.", "Read final distances from the heights at the right end. Compare speeds by the slopes. B starts with the steepest segment, then its slope drops to zero. A and C each have a single straight, rising line."),
  ]),
  inChapter(3, "examples", "Dynamics", [
    numerical("3.1", 63, "Force on a block on a frictionless surface", "Mass 10 kg. Horizontal acceleration 2 m/s².", "Net horizontal force.",
      math`Newton’s second law: $F=ma$ (p. 63).`,
      ["The weight and the normal force balance vertically. Friction is negligible.", math`Multiply $10\ \mathrm{kg}$ by $2\ \mathrm{m\,s^{-2}}$ to get $20\ \mathrm{kg\,m\,s^{-2}}=20\ \mathrm{N}$.`], "20 N in the direction of acceleration."),
    numerical("3.2", 63, "Truck acceleration and time to double its speed", "Mass 3000 kg. Net driving force 7500 N. Speed changes from 36 km/h to 72 km/h.", "Acceleration and elapsed time.",
      math`Use $a=F/m$ and $t=(v_f-v_i)/a$ (pp. 37 and 63).`,
      [math`Divide $7500$ by $3000$ to get $2.5\ \mathrm{m\,s^{-2}}$.`, "Divide speeds in km/h by 3.6 to get 10 m/s initially and 20 m/s finally.", math`The change is $20-10=10\ \mathrm{m\,s^{-1}}$. Divide by $2.5\ \mathrm{m\,s^{-2}}$ to get $4\ \mathrm{s}$.`], "2.5 m/s² and 4 s."),
    numerical("3.3", 71, "Momentum of the object in the example", "Mass 15 g. Velocity 150 m/s.", "Momentum along the velocity direction.",
      math`Linear momentum is $p=mv$ (pp. 71–72).`,
      [math`Divide $15$ g by $1000$ to get $0.015$ kg.`, math`Multiply $0.015\times150=2.25\ \mathrm{kg\,m\,s^{-1}}$.`], "2.25 kg·m/s in the direction of motion."),
    numerical("3.4", 72, "Average force exerted on a cricket ball", "Mass 160 g. Incoming velocity −28 m/s, outgoing velocity +52 m/s. Contact time 0.004 s.", "Average force on the ball.",
      math`Use the impulse relationship $F_{\mathrm{av}}=m(v_f-v_i)/\Delta t$ (p. 72).`,
      ["Convert 160 g to 0.160 kg. With the outgoing direction positive, the velocity change is 52 − (−28) = 80 m/s.", math`The momentum change is $0.160\times80=12.8\ \mathrm{kg\,m\,s^{-1}}$. Divide by $0.004$ s to get $3200$ N.`], "3200 N in the direction the ball leaves the bat."),
    numerical("3.5", 73, "Opposite motion in the two-body momentum example", "Both bodies are initially at rest. Masses are m₁ and m₂. After the interaction the first mass moves at v₁.", "Velocity v₂ of the second body.",
      math`Neglect external impulse. Conservation of momentum gives $0=m_1v_1+m_2v_2$ (pp. 73–74).`,
      [math`Move $m_1v_1$ to the other side to get $m_2v_2=-m_1v_1$.`, math`Divide by $m_2$. The negative sign gives the direction relative to $v_1$.`], math`$v_2=-m_1v_1/m_2$, opposite to $v_1$.`),
    numerical("3.6", 74, "Common velocity after two balls collide", "A 3 kg ball moves at 5 m/s. A 2 kg ball is at rest. They move together after impact. External friction is negligible.", "Common velocity after the collision.",
      math`Use $m_1v_1+m_2v_2=(m_1+m_2)v$ (p. 74).`,
      [math`Initial momentum is $3\times5+2\times0=15\ \mathrm{kg\,m\,s^{-1}}$.`, math`The combined mass is $5\ \mathrm{kg}$. Divide $15$ by $5$ to get $3\ \mathrm{m\,s^{-1}}$.`], "3 m/s in the first ball’s original direction."),
  ]),
  inChapter(3, "checks", "Newton’s Laws of Motion", [
    check("Mini Exercise p. 61", 61, "Identify the paired forces in the three photographs", "| Figure | First force | Paired force |\n| --- | --- | --- |\n| 3.13 | The rocket pushes exhaust downward. | The exhaust pushes the rocket upward. |\n| 3.14 | The runner’s foot pushes the ground backward as they push off. | The ground pushes the runner forward. |\n| 3.15 | The swimmer pushes water backward during a stroke. | The water pushes the swimmer forward. |", "Newton’s third law pairs two forces of equal magnitude and opposite direction from the same interaction. The forces act on different bodies."),
  ]),
  inChapter(4, "examples", "Turning Effect of Forces", [
    numerical("4.1", 81, "Resultant of three forces at 30°, 45° and 60°", "200 N at 30°, 300 N at 45°, and 250 N at 60°. Angles are measured above the positive x-axis.", "Magnitude and direction of their resultant.",
      math`Use the head-to-tail rule in Fig. 4.2, p. 81. Check using $R_x=\sum F\cos\theta$, $R_y=\sum F\sin\theta$ (pp. 84–86).`,
      ["Use 100 N per cm. Draw arrows of 2.0, 3.0 and 2.5 cm at their stated angles, with the tail of each new arrow on the previous head. Measure from the first tail to the last head.",
        math`The component check gives $R_x=200\cos30^\circ+300\cos45^\circ+250\cos60^\circ=510.34$ N and $R_y=200\sin30^\circ+300\sin45^\circ+250\sin60^\circ=528.64$ N.`,
        math`Then $R=\sqrt{510.34^2+528.64^2}\approx734.8$ N and $\theta=\tan^{-1}(528.64/510.34)\approx46.0^\circ$. A carefully drawn diagram should be close to 7.35 cm at that angle.`],
      "Approximately 735 N at 46° above +x from the stated inputs. The book reports a graphical reading of 710 N at 43°, which differs from the component calculation."),
    numerical("4.2", 84, "Torque from the force on the spanner", "A 400 N force acts perpendicular to the end of a 25 cm spanner.", "Torque about the nut.",
      math`$\tau=F\ell$, with $\ell$ the perpendicular distance to the line of action, Equation 4.1 (p. 84).`,
      ["Convert 25 cm to 0.25 m. The force is perpendicular, so the full length is the moment arm.", "Multiply 400 N × 0.25 m = 100 N·m. With the pivot to the left and the force upward, the turning direction is anticlockwise as drawn."], "100 N·m anticlockwise in Fig. 4.10."),
    numerical("4.3", 87, "Horizontal and vertical components of a force", "A force of 160 N acts 60° above the positive horizontal direction.", "Its x- and y-components.",
      math`Use $F_x=F\cos\theta$ and $F_y=F\sin\theta$, Equations 4.2–4.3 (p. 87).`,
      [math`The side adjacent to the angle is $F_x=160(0.5)=80$ N.`, math`The opposite side is $F_y=160(0.8660)\approx138.6$ N. Both are positive for the directions shown.`], "80 N horizontally and approximately 138.6 N vertically."),
    numerical("4.4", 88, "Where to place the second force to balance a metre stick", "18 N perpendicular at 1.0 m from the pivot. A 60 N force acts at 30° to the stick and turns it the opposite way.", "Distance of the second force from the pivot.",
      math`Balance moments: $18\times1.0=(60\sin30^\circ)d$ (p. 88).`,
      ["The first torque has magnitude 18 N·m. The second force’s perpendicular component is 60 × 0.5 = 30 N. Its parallel component produces zero torque about the pin.", "Solve 30d = 18 to obtain d = 0.60 m."], "0.60 m from the pinned end."),
    numerical("4.5", 93, "Tensions in the two strings supporting a picture", "Weight 5 N at the centre. Strings A and B are vertical, each 20 cm from the centre.", "Tension in each string.",
      math`For static equilibrium, $\sum F_y=0$ and $\sum\tau=0$ (pp. 93–94).`,
      [math`Take moments about B. Its string has no moment arm. The centre weight is $0.20$ m from B and A is $0.40$ m away, so $T_1(0.40)=5(0.20)$.`,
        math`This gives $T_1=2.5$ N. With $T_1+T_2=5$ N, $T_2=2.5$ N.`], "2.5 N upward in each string."),
  ], 81),
  inChapter(4, "examples", "Centripetal Force", [
    numerical("4.5", 98, "Centripetal force on a stone moving in a circle", "Mass 150 g. Speed 8 m/s. Radius 1.2 m. Use the textbook's assumption of negligible gravitational effects.", "Inward force needed to maintain the circular path.",
      math`Use $F_c=mv^2/r$, Equation 4.11 (p. 98).`,
      [math`Convert the mass to $0.150\ \mathrm{kg}$ and square the speed: $8^2=64\ \mathrm{m^2\,s^{-2}}$.`, math`Calculate $F_c=0.150(64)/1.2=8\ \mathrm{N}$. The direction is radially inward.`], "8 N toward the centre. The book also prints Example 4.5 on p. 93 for the picture supported by two strings."),
  ], 98),
  inChapter(4, "activities", "Turning Effect of Forces", [
    check("4.1", 82, "Compare the turning effects of two children on a see-saw", "At equal distances the heavier child’s side goes down. The lighter child’s side goes down if moving the children makes the lighter child’s moment larger.", math`Use $\tau=Wd$ for each side. Compare the products of weight and perpendicular distance from the pivot. Equal products balance. Moving the heavier child closer reduces that side’s moment, and moving the lighter child farther away increases the other moment.`),
    check("4.2", 87, "Balance three weights on a metre rule", math`With the rule supported at its centre of gravity, the balance condition is $w_1\ell_1+w_2\ell_2=w_3\ell_3$.`, "Choose the support as the pivot. The rule’s own weight passes through it and gives zero moment. Add the moments on one side and compare them with the opposite moment on the other. For illustration, 1 N at 0.20 m and 2 N at 0.10 m balance 1 N at 0.40 m."),
  ]),
  inChapter(5, "examples", "Work, Energy and Power", [
    numerical("5.1", 108, "Force used to move a carton", "Work 200 J. Displacement 5 m along the force.", "Applied force.",
      math`Use $W=FS$ for a parallel force, Equation 5.1 (p. 108).`,
      [math`Rearrange to $F=W/S$.`, math`Calculate $200\ \mathrm{J}/5\ \mathrm{m}=40\ \mathrm{N}$ because a joule is a newton-metre.`], "40 N."),
    numerical("5.2", 108, "Work done pulling a suitcase", "Applied force 65 N at 30° above horizontal. Horizontal displacement 20 m.", "Work done by the applied force.",
      math`Use $W=FS\cos\theta$, Equation 5.2 (p. 108).`,
      ["Take the component of the pull along the displacement. It is 65 × cos 30°, or about 56.29 N.", "Multiply by 20 m. Using the book’s cosine value of 0.866 gives 1125.8 J."], "Approximately 1125.8 J."),
    numerical("5.3", 110, "Kinetic energy of a moving truck", "Mass 3000 kg. Speed 54 km/h.", "Kinetic energy.",
      math`$E_k=\tfrac12mv^2$, Equation 5.3 (p. 110).`,
      ["Convert the speed by dividing 54 by 3.6 to get 15 m/s.", math`Substitute $\tfrac12(3000)(15^2)=337{,}500$ J, then divide by 1000 to express the result in kJ.`], "337.5 kJ."),
    numerical("5.4", 111, "Gravitational potential energy gained by a ball", "Mass 180 g. Vertical rise 12 m. Use g = 10 m/s² as in the textbook.", "Increase in gravitational potential energy.",
      math`$\Delta E_p=mgh$, Equation 5.4 (pp. 111–112).`,
      ["Convert 180 g to 0.18 kg. The height is measured from the starting level.", math`Calculate $0.18\times10\times12=21.6$ J.`], "21.6 J."),
    numerical("5.5", 120, "Average power when accelerating a car", "Mass 1000 kg. Acceleration 4 m/s². Displacement 50 m in 5 s.", "Average mechanical power under the textbook’s assumption that the net force represents the driving force.",
      math`Use $F=ma$, $W=FS$ and $P=W/t$, Equations 5.1 and 5.5 (p. 120).`,
      ["The net force is 1000 × 4 = 4000 N. Over a 50 m displacement it does 4000 × 50 = 200,000 J of work.", "Divide by 5 s to get 40,000 W. If resistance is appreciable, the engine must also do work against it."], "40 kW under the textbook assumptions."),
    numerical("5.6", 122, "Efficiency of lifting a block up a slope", "Weight 120 N. Pull 100 N along a 20 m slope. Vertical rise 10 m.", "Percentage efficiency.",
      math`$\eta=100\,E_{\mathrm{out}}/E_{\mathrm{in}}$ percent (p. 122).`,
      ["The input work from the pull is 100 × 20 = 2000 J. The useful output is the gain in gravitational potential energy, 120 × 10 = 1200 J.", "Divide 1200 by 2000 and multiply by 100 to get 60%."], "60%."),
  ]),
  inChapter(6, "examples", "Density and Pressure", [
    numerical("6.1", 131, "Density of an iron block", "Mass 94 g. Dimensions 3 cm × 2 cm × 2 cm.", "Density in g/cm³ and kg/m³.",
      math`Use $\rho=m/V$, Equation 6.2 (p. 131).`,
      [math`The volume is $3\times2\times2=12\ \mathrm{cm^3}$.`, math`Divide $94/12=7.83\ldots\ \mathrm{g\,cm^{-3}}$. Since $1\ \mathrm{g\,cm^{-3}}=10^3\ \mathrm{kg\,m^{-3}}$, multiply by 1000.`], "About 7.8 g/cm³ or 7800 kg/m³, as rounded in the book."),
    numerical("6.2", 134, "Pressure from a 76 cm mercury column", "Density 13,600 kg/m³. Column height 76 cm. Use g = 10 m/s² as in the example.", "Pressure due to the column.",
      math`$P=\rho gh$ (p. 134).`,
      ["Convert 76 cm to 0.76 m.", math`Multiply $13{,}600\times10\times0.76=103{,}360\ \mathrm{Pa}$.`], math`Approximately $1.034\times10^5$ Pa.`),
    numerical("6.3", 134, "Water pressure on the ground floor from a full rooftop tank", "The tank is 2 m deep above a 20 m building. Water density 1000 kg/m³ and g = 10 m/s².", "Static gauge pressure at ground level.",
      math`$P=\rho gh$ with $h$ the vertical distance below the water surface (pp. 134–135).`,
      ["The surface is 20 + 2 = 22 m above the outlet. The shape of the tank does not affect the pressure for this height.",
        math`Multiply $1000\times10\times22=220{,}000\ \mathrm{Pa}$. This is the pressure above atmospheric pressure in the static case.`], math`$2.2\times10^5$ Pa, or 220 kPa.`),
    numerical("6.4", 140, "Pressure and lifting force in a hydraulic press", "Piston diameters are 5 cm and 25 cm. Input force 160 N on the smaller piston.", "Pressure transmitted to the large piston and the weight it can lift.",
      math`Pascal’s law gives $P=F_1/A_1=F_2/A_2$, with $A=\pi r^2$ (pp. 140–141).`,
      [math`Halve the diameters for radii $r_1=0.025$ m and $r_2=0.125$ m. The applied pressure is $160/(\pi(0.025)^2)\approx81{,}487$ Pa.`,
        math`The area ratio is $(0.125/0.025)^2=25$. Multiply $160$ N by $25$ to get $4000$ N.`], "About 81.5 kPa and 4000 N, or 4 kN."),
  ]),
  inChapter(6, "activities", "Elasticity and Pressure", [
    check("6.1", 129, "Interpret a spring’s force–extension plot", math`Within the proportional range, the graph of force against extension is a straight line through the origin. Its gradient is the spring constant $k$ in N/m.`, math`Subtract the initial scale position to get each extension, convert mass to force with $F=mg$, and use $k=\Delta F/\Delta x$. This plot uses illustrative values for a spring of stiffness 50 N/m.` + plot("Extension (m)", "Force (N)", [[0, 0], [0.01, 0.5], [0.02, 1], [0.03, 1.5]])),
    check("6.2", 132, "Use liquid displacement to find an irregular object’s volume", "The volume of the submerged object equals the increase in the reading. For example, a rise from 35 mL to 48 mL gives 13 cm³.", "Use a liquid in which the object does not dissolve. Read the meniscus at eye level before and after the object is fully submerged. The volume increase is 13 mL in the example, and 1 mL = 1 cm³."),
    check("6.3", 135, "Compare streams from holes at different depths", "The lowest hole experiences the greatest pressure and has the fastest outflow under the same conditions. The middle jet goes farthest in the drawing.", "Pressure due to the water increases with depth. Where a stream lands also depends on its time in the air. The lowest hole has the shortest drop to the ground, so the greatest pressure alone does not establish which jet lands farthest."),
    check("6.4", 135, "Explain why squeezing the bag produces jets in several directions", "Water emerges at each opening when the bag is squeezed.", "Squeezing increases pressure inside the liquid. This pressure increase is transmitted through the liquid to all the openings. Each jet then moves outward from its own hole."),
    check("6.5", 136, "Why the can crumples in the teacher’s demonstration", "Steam inside condenses during cooling. The pressure inside drops, so the outside air pushes the sides of the can inward.", "There is less gas inside after condensation. Compare the relatively low pressure inside the can with the atmospheric pressure acting on its outer walls."),
    check("6.6", 142, "Explain what a second syringe shows about a confined liquid", "The liquid transmits the pressure and moves the other plunger. The distances are equal when the syringe areas are equal and losses are negligible.", math`Water is approximately incompressible, so the displaced volumes obey $A_1d_1=A_2d_2$. A larger receiving syringe moves a shorter distance for the same displaced volume. The pressure change travels through the connected liquid.`),
  ]),
  inChapter(6, "checks", "Elasticity, Density and Pressure", [
    check("Quick Quiz p. 129", 129, "Effect of greater spring stiffness and measuring an unknown weight", "A stiffer spring gives a larger slope. To measure the unknown weight, find the extension it produces and read the matching force from the calibration line.", math`On a force-versus-extension graph, $k=\Delta F/\Delta x$. At a given extension, a stiffer spring needs more force. Use $W=kx$ only within the proportional range.`),
    check("Quick Quiz p. 131", 131, "Measure the volume of a floating object", "Use a sinker to hold the object entirely under the liquid. The difference between the combined submerged reading and the sinker-only reading gives the object’s volume.", "Use the same sinker and liquid for both readings and ensure complete submersion. For example, a rise from 52 mL with the sinker alone to 67 mL with both submerged gives 15 cm³ for the object."),
    check("Quick Quiz p. 132", 132, "Distinguish a solid silver spoon from stainless steel", "Compare their densities. Solid silver is denser than typical stainless steel alloys.", math`Measure mass and volume, then compute $\rho=m/V$. A thin silver coating need not produce the bulk density of solid silver, so density is evidence about the material through the spoon.`),
    check("Brain Teaser p. 133", 133, "Why a bulldozer uses broad tracks", "Broad tracks spread the weight over a larger contact area, reducing average pressure on the ground.", math`From $P=F/A$, the same weight acting on a larger area gives less pressure. This helps stop the vehicle sinking as deeply on soft ground.`),
    check("Quick Quiz p. 137", 137, "Compare the pressure from standing on one foot and two", "You exert more average pressure on one foot. If the two contact areas are equal, it is about twice as much.", math`Your total weight stays the same. The estimated contact area becomes half, so $P=F/A$ doubles.`),
    check("Quick Quiz p. 138", 138, "Can water replace mercury in a barometer?", "Yes in principle. A water barometer at standard atmospheric pressure would require a water column of about 10.3 m. Mercury supports the same pressure with a much shorter column.", math`Use $h=P/(\rho g)$. Water’s lower density requires a taller column. At standard pressure, $101{,}325/(1000\times9.81)\approx10.3$ m in the ideal calculation. Water vapour also affects a real reading.`),
  ]),
  inChapter(7, "examples", "Temperature", [
    numerical("7.1", 154, "Convert 30 °C to Fahrenheit and kelvin", "Celsius reading 30 °C.", "Equivalent Fahrenheit and Kelvin readings.",
      math`Use $T_F=\tfrac95T_C+32$ and $T_K=T_C+273$ as rounded in the book (p. 154).`,
      ["Multiply 30 by 9/5 to get 54. Add 32 to get 86 °F.", "Add 273 to 30 for the textbook result of 303 K. Using the exact offset of 273.15 gives 303.15 K."], "86 °F and approximately 303 K."),
  ]),
  inChapter(7, "activities", "Temperature and Heat", [
    check("7.1", 150, "Why the upper end of a metal spoon warms", "The end outside the water warms after a delay because heat travels through the metal.", "Energy moves from the hotter water into the immersed end and along the spoon by conduction. The spoon’s dry end does not need to touch the water to become warmer."),
  ]),
  inChapter(8, "activities", "Magnetism", [
    check("1", 162, "Sort objects by attraction to a magnet", "An iron nail and steel paper clips are usually attracted. Nickel is magnetic. Copper wire, glass, rubber, wood and most plastics show no noticeable attraction in this test.", "Classify the specimens by what you observe. For example, a ring may be a nickel alloy and some clips are nonmagnetic, so the label and appearance are clues rather than measurements."),
    check("2", 162, "Explain iron filings moving above a magnet", "The filings collect and follow the magnet through the card, plastic or glass.", "The magnetic field induces magnetism in the iron filings, strongest nearest the poles. This gives a visible effect of a field acting through a nonmagnetic separator."),
    check("3", 164, "Use a compass to identify induced poles", "Near a magnet’s north pole, the compass’s north-seeking end points away. Near its south pole it points towards the magnet. When the nail touches the south pole as drawn, the nail’s near end is induced north and its far end south.", "Use the rule that unlike poles attract and like poles repel. When the bar magnet is removed, the effect on the iron nail becomes much smaller because most of its induced magnetism is lost."),
    check("4", 165, "Compare chains of iron and steel nails", "The iron chain tends to collapse when removed from the bar magnet. The steel chain may stay together longer.", "Both materials become magnetised in the field. Soft iron generally loses most of that magnetism readily, while suitable steel retains more residual magnetism. The strength of the effect depends on the actual materials."),
    check("5", 169, "Describe the switch states of the classroom electromagnet", "With the switch on, the iron nail attracts the clips. With it off, the attraction drops and the clips usually fall.", "Electric current in the coil creates a magnetic field and magnetises the iron core. Opening the circuit stops the current, so the coil’s field disappears and the iron loses most of the induced magnetism."),
  ]),
];

export const class9PhysicsSolutions = [
  measuring, ...measurementQuestions, kinematics, ...motionQuestions, dynamics, ...dynamicsQuestions,
  moments, energy, matter, temperature, ...laterMultipleChoice, ...turningAndEnergyQuestions, ...matterAndHeatQuestions, ...magnetismAndScienceQuestions,
  ...inChapterPractice,
];
