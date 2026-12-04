import type { Chapter, Course, Subject } from "./study";

export const punjabExamYear = 2027;
export const pectaaCatalog = "https://pectaa.edu.pk/curriculum-compliance/";
const grade9 = "https://pectaa.edu.pk/wp-content/uploads/2026/11/ALP-9-Notification-06.11.2026-F.pdf";
const computer9Textbook = "https://drive.google.com/file/d/1C8pGmjCU0swY_N4fhpeVcx_-0oRrEss3/view";
const grade9Computer = "https://pectaa.edu.pk/wp-content/uploads/2026/11/ALP-Notification-14.11.2026-1255-1.pdf";
const grade10 = "https://pectaa.edu.pk/wp-content/uploads/2026/11/Revised-ALP-Notification-Grade-10-1257.pdf";
const grade10Tech = "https://pectaa.edu.pk/wp-content/uploads/2026/11/Revised-ALP-Notification-Matric-Tech-Grade-10-1254.pdf";

const techBooks: Partial<Record<Subject, { regularTextbook: string; difference: string }>> = {
  Biology: {
    regularTextbook: "https://drive.google.com/file/d/1-8TsnRfFOQ3JxAT9QXsBGH4Xf5fquZEo/view",
    difference: "Regular Matric Biology has additional chapters on Diseases and Immunity and Evolution.",
  },
  Chemistry: {
    regularTextbook: "https://drive.google.com/file/d/1aBRpmByZw4NwmbLGrVcRY8JT5rjPN-_1/view",
    difference: "Regular Matric Chemistry uses different chapter numbering and exam scope.",
  },
  Physics: {
    regularTextbook: "https://drive.google.com/file/d/1hKqLk92UoWm_jOuDnr4hGYhXlmymUMxd/view",
    difference: "Regular Matric Physics includes additional chapters on Electronics and Space and Environment, and uses different numbering for Nuclear Physics.",
  },
};

const theoryPages: Record<Subject, readonly [number[], number[]]> = {
  Mathematics: [[18, 19, 20], [14, 15, 16]],
  English: [[47, 48, 49], [2, 3]],
  Physics: [[2, 3], [27, 28, 29]],
  Chemistry: [[10, 11], [56, 57, 58, 59, 60, 61]],
  Biology: [[29, 30, 31], [38, 39]],
  "Computer Science": [[2], [48]],
};

// PECTAA notification 1266 lists the excluded practicals for both grades.
const practicalRules: Partial<Record<Subject, { page: number; grades: readonly [readonly string[], readonly string[]] }>> = {
  Physics: { page: 36, grades: [[
    "Measuring gravitational acceleration by free fall",
    "Comparing limiting friction with normal reaction",
    "Finding an unknown weight using moments",
    "Measuring solid density with a measuring cylinder",
    "Plotting load against extension for a helical spring",
  ], [
    "Measuring the critical angle of a semicircular glass slab",
    "Tracing light through a glass prism and measuring deviation",
    "Investigating resistors in series",
    "Investigating resistors in parallel",
    "Building a NAND-gate burglar alarm",
    "Building a NOT-gate fire alarm",
    "Finding a solid’s specific heat by mixing in a polystyrene cup",
    "Plotting temperature against time while heating ice to water and steam",
  ]] },
  Biology: { page: 46, grades: [[
    "Observing transpiration from a potted plant under a bell jar",
    "Comparing how wind, light and temperature affect transpiration",
  ], [
    "Comparing changes in potato strips in concentrated salt solution and water",
    "Comparing breathing rates at rest and after exercise",
    "Demonstrating tar in cigarette smoke and comparing lung images",
    "Observing a frog’s shin muscle contraction in the prescribed setup",
  ]] },
  "Computer Science": { page: 53, grades: [[
    "Practical 10 · Building a webpage with lists, a table and CSS formatting",
    "Practical 11 · Formatting headings, paragraphs and background with an external stylesheet",
    "Practical 12 · Displaying textbox input with a JavaScript button event",
    "Practical 13 · Displaying the sum of two inputs using a JavaScript button",
  ], [
    "Practical 35 · Recording symptoms of suspected hardware problems",
    "Practical 36 · Checking system information and device status for hardware problems",
    "Practical 37 · Diagnosing a hardware problem with basic troubleshooting",
    "Practical 57 · Plotting four students’ marks in a bar chart",
    "Practical 58 · Plotting a dataset’s trend in a line chart",
  ]] },
  Chemistry: { page: 69, grades: [[
    "Showing how temperature affects solubility",
    "Separating a mixture using physical methods",
    "Preparing 100 cm³ of 0.1 mol/dm³ sodium hydroxide solution",
    "Preparing 100 cm³ of 0.1 mol/dm³ sodium carbonate solution",
    "Preparing 250 cm³ of 0.1 mol/dm³ hydrochloric acid solution",
  ], [
    "Identifying carboxylic acids with the sodium carbonate test",
    "Standardising sodium hydroxide solution by titration",
    "Comparing conductivity in different solutions",
    "Demonstrating thermal decomposition of sugar",
  ]] },
};

export function punjabExamResources(course: Pick<Course, "grade" | "subject" | "textbook" | "curriculumTrack">) {
  if (!course.textbook) return null;
  const tech = course.grade === "Class 10" && course.curriculumTrack !== "Matric" ? techBooks[course.subject] : undefined;
  const syllabus = tech ? grade10Tech : course.grade === "Class 10" ? grade10 : course.subject === "Computer Science" ? grade9Computer : grade9;
  const gradeIndex = course.grade === "Class 10" ? 1 : 0;
  const practical = practicalRules[course.subject];
  return {
    track: tech ? "Matric-Tech" : "Matric",
    syllabus,
    theory: tech ? [] : theoryPages[course.subject][gradeIndex].map((page) => ({ page, href: syllabus + "#page=" + page })),
    practical: !tech && practical ? { page: practical.page, href: grade10 + "#page=" + practical.page, excluded: practical.grades[gradeIndex] } : undefined,
    textbookLink: course.grade === "Class 9" && course.subject === "Computer Science" ? computer9Textbook : course.curriculumTrack === "Matric" ? techBooks[course.subject]?.regularTextbook : undefined,
    regular: tech ? { ...tech, syllabus: grade10 } : undefined,
  };
}

// Only explicit matches from the 2027 notices. Missing entries carry no exam status.
const exclusions: Record<string, Record<string, true | string[]>> = {
  // PECTAA notices 1238 (PDF pp. 10–11, 47) and 1266 (PDF p. 2).
  "english-9": { "punjab-5": true, "punjab-8": true, "punjab-10": true },
  "english-10": { "punjab-4": true, "punjab-7": true, "punjab-10": true },
  "chemistry-9": {
    "punjab-1": ["States of Matter", "Allotropic Forms of Substances", "Effect of Temperature on the Solubility of Solutes"],
    "punjab-2": ["Isotopes and their Masses"],
    "punjab-3": ["Properties of Ionic and Covalent Compounds", "Nature of Bonding and Properties"],
    "punjab-5": ["Everyday Applications of Exothermic Reactions", "Bond Energies and Reaction Enthalpy"],
    "punjab-6": ["Changing the Physical Conditions of a Chemical Reaction"],
    "punjab-7": ["Acid Rain and its Effects"],
    "punjab-8": ["Metallic Character and Reactivity"],
    "punjab-9": ["Physical Properties of Metals and Non-metals"],
    "punjab-10": ["Global Warming (Greenhouse Effect)", "Strategies to Reduce Environmental Issues"],
    "punjab-11": ["Important Reactions"],
    "punjab-12": true,
    "punjab-13": true,
  },
  "biology-9": {
    "punjab-1": [
      "Relation of Biology with Other Sciences", "Careers in Biology", "Science as a Collaborative Field",
      "Malaria - An Example of Biological Method", "The Science of Biology Key Points (pp. 21–22)",
    ],
    "punjab-2": [
      "Advantages of Classification", "History of Classification",
      "Classification of Fruit Fly, Human and Pea Table (p. 28)", "Different Classification Systems Comparison (p. 31)",
      "Characteristics of the Domains and Kingdoms Table (p. 35)", "COVID-19 Box (p. 36)", "Biodiversity Key Points (p. 38)",
    ],
    "punjab-3": [
      "Structural Advantages of Plant and Animal Cells", "Division of Labour within and across Cells",
      "Cilia and Flagella Side Box (p. 52)", "Plant and Animal Cell Comparison Table (pp. 52–53)", "The Cell Key Points (p. 59)",
    ],
    "punjab-4": ["Comparison between Meiosis and Mitosis", "G0 Phase Side Box (p. 65)", "Cell Cycle Key Points (p. 76)"],
    "punjab-5": ["Emergent Properties", "Role of Organ System in Homeostasis", "Tissues, Organs and Organ Systems Key Points (p. 90)"],
    "punjab-6": ["Biomolecules Key Points (pp. 105–106)"],
    "punjab-7": ["Enzymes Key Points (p. 116)"],
    "punjab-8": [
      "Use of Respiratory Energy in Body",
      "Table Comparing Aerobic and Anaerobic Respiration (p. 128)",
      "Table Comparing Photosynthesis and Respiration (p. 129)",
      "Figure 8.8 – ATP Yield (p. 129)",
      "Bioenergetics Key Points (p. 130)",
    ],
    "punjab-9": ["Roles of Nitrogen and Magnesium", "Plant Physiology Key Points (p. 148)"],
    "punjab-10": ["Reproduction in Plants Key Points (p. 163)"],
    "punjab-11": true,
  },
  "biology-10-matric": {
    "punjab-1": ["Nutrition and its Importance", "Disorders of the Digestive System"],
    "punjab-2": [
      "Respiratory Disorders", "Effects of Smoking on the Respiratory System",
      "Lung Cancer Statistics Side Box (p. 19)", "Secondhand Smoke Side Box (p. 20)",
      "Tobacco Use in Pakistan Side Box (p. 20)", "Vaping Side Box (p. 20)", "World No Tobacco Day Side Box (p. 21)",
    ],
    "punjab-3": ["Cardiovascular Disorders"],
    "punjab-4": ["Disorders of Kidney"],
    "punjab-5": ["Background Information", "Table 5.2 – Major Endocrine Glands and Their Functions"],
    "punjab-6": ["Role of Hormones in Sexual Development"],
    "punjab-7": ["Structure of Chromosome"],
    "punjab-8": ["Introduction of Biotechnology", "Potential Risks of Biotechnology"],
    "punjab-9": ["Pathogens", "Table 9.1 – Types of Pathogens"],
    "punjab-10": ["Darwin’s Observations", "Species and Speciation"],
  },
  "physics-9": {
    "punjab-1": ["Mass Measuring Instruments", "Time Measuring Instruments", "Errors in Measurements", "Uncertainty in a Measurement", "Precision and Accuracy"],
    "punjab-2": ["Types of Motion", "Gradient of a Distance-Time Graph", "Gradient of a Speed-Time Graph"],
    "punjab-3": ["Fundamental Forces", "Forces in a Free-Body Diagram", "Limitations of Newton's Laws of Motion", "Mechanical and Electronic Balances"],
    "punjab-4": ["Centre of Gravity and Centre of Mass", "Improvement of Stability", "Application of Stability in Real Life", "Rotational and Translational Motion Comparison"],
    "punjab-5": ["Sources of Energy", "The Advantages and Disadvantages of Methods of Energy Production"],
    "punjab-6": ["Measurement of Atmospheric Pressure", "Measurement of Pressure by Manometer", "Applications of Hooke’s Law"],
    "punjab-7": ["Kinetic Molecular Theory of Matter", "Sensitivity, Range and Linearity of Thermometers", "Structure of a Liquid-in-Glass Thermometer"],
    "punjab-8": ["Domain Theory of Magnetism", "Applications of Magnets in Recording Technology", "Soft Iron as Magnetic Shield", "Uses of Permanent Magnets", "Magnetic Relay", "Telephone Receiver", "Alignment of Magnetic Domains"],
    "punjab-9": ["Interdisciplinary Research", "Scientific Base of Technologies and Engineering"],
  },
  "physics-10-matric": {
    "punjab-10": ["Specific Heat Capacity", "Evaporation", "Superconductivity"],
    "punjab-11": ["Heat Transfer through Radiation"],
    "punjab-12": ["Properties of Waves", "Seismic and Tsunami Waves"],
    "punjab-13": ["Reflection of Sound (Echo)", "Refraction and Diffraction of Sound", "Acoustic Protection of Buildings"],
    "punjab-14": ["Optical Fibre", "Optical Devices", "Gravitational Lens and Acoustic Lens", "Dispersion of Light by Prism", "Refraction Through a Prism", "Total Internal Reflection"],
    "punjab-15": ["Applications of Electrostatics", "Conduction of Electric Charges", "Accumulation of Charges"],
    "punjab-16": ["Combination of Resistances", "Resistor Colour Codes", "Common Use of Electricity", "Household Circuits and Safety Measures"],
    "punjab-17": ["Electric Motor", "Use of Magnetic Effects of Current"],
    "punjab-18": ["A.C. Generator", "Deflection of Electron Beam in Electric and Magnetic Fields", "Waveform on Oscilloscope", "Scattering of Light in the Atmosphere"],
    "punjab-19": ["Analog and Digital Electronics", "Boolean Logic", "Applications of Logic Gates"],
    "punjab-20": ["Atomic Structure", "Atomic Nucleus", "Isotopes", "Radioactive Decay", "Effects and Uses of Nuclear Radiation"],
    "punjab-21": ["Sun and Planetary Data"],
  },
  "chemistry-10-matric": {
    "punjab-14": ["Heating and Cooling Curves", "Rates of Diffusion of Medicines in the Human Body"],
    "punjab-15": ["Limiting Reactant", "Yield"],
    "punjab-16": ["Oxidation–Reduction Reactions", "Electrolysis of Dilute and Concentrated Metal Halide Solutions", "Electrolysis of Concentrated Metal Halide Solutions", "Electrolysis of Molten Lead(II) Chloride", "Electrolysis of Dilute Sulphuric Acid", "Electrolysis of Dilute Copper Sulphate Solution", "Corrosion", "Metal Reactivity from Voltage Data"],
    "punjab-17": ["Change in Mass During a Chemical Reaction", "Change in Temperature During a Chemical Reaction", "Factors Affecting Rates of Reactions", "Importance of Chemical Kinetics in Food Industries"],
    "punjab-18": ["Reaction of an Acid with an Insoluble Base"],
    "punjab-19": ["Sulphuric Acid", "Reactivity Series of Metals", "Role of Oxides of Nitrogen in Spreading Air Pollutants"],
    "punjab-20": ["Treatment of Domestic Water Supply", "Water Scarcity in Pakistan", "Elements Essential for Plant Growth"],
    "punjab-21": ["Isomerism", "Functional Groups", "Naming Alcohols", "Naming Carboxylic Acids", "Naming Esters"],
    "punjab-22": ["Sources of Organic Compounds", "Refining of Petroleum"],
    "punjab-23": ["Applications of Alcohols as Fuels", "Role of Ethanol in Industries", "Impact of Alcohols on Daily Life"],
    "punjab-24": ["Industrial Applications of Carboxylic Acids and Esters", "Carboxylic Acids and Esters in Daily Life"],
    "punjab-25": ["Vitamins", "Applications of Biochemistry"],
    "punjab-26": ["Plastics", "Importance of Polymers in the Textile Industry", "Adverse Effects of Plastics"],
  },
  "mathematics-9": {
    "punjab-1": ["Introduction to Real Numbers", "Applications of Real Numbers in Daily Life"],
    "punjab-2": ["Laws of Logarithms"],
    "punjab-3": ["Mathematics as the Study of Patterns, Structures and Relationships", "Binary Relations", "Relations as Tables, Ordered Pairs and Graphs", "Functions, Domain and Range", "Function Notation", "Linear and Quadratic Functions"],
    "punjab-4": ["Square Root of an Algebraic Expression", "Real-World Problems of Factorization"],
    "punjab-5": ["Feasible Solution", "Maximum and Minimum Values in the Feasible Region"],
    "punjab-6": ["Angles of Elevation and Depression"],
    "punjab-7": ["Applications of Coordinate Geometry in Real-Life Situations"],
    "punjab-8": true,
    "punjab-9": ["Geometrical Properties of Polygons and their Applications"],
    "punjab-10": ["Exponential Growth or Decay of a Practical Phenomenon through its Graph", "Gradients of Curves by Drawing Tangents", "Applications of Graphs in Real Life"],
    "punjab-11": ["Intersection of Loci", "Real-Life Applications of Loci"],
    "punjab-12": ["Weighted Mean"],
    "punjab-13": ["Expected Frequency", "Real-Life Applications of Expected Frequency"],
  },
  "mathematics-10": {
    "punjab-1": ["Properties of Complex Conjugate", "Properties of the Modulus of a Complex Number", "Simultaneous Linear Equations with Complex Coefficients"],
    "punjab-2": ["Solving Quadratic Equations by Graphs", "Graphical Intersection of Linear and Quadratic Functions", "Solving Quadratic Inequalities in One Unknown", "Applications of Quadratic Equations"],
    "punjab-3": ["Associative Law of Matrix Multiplication", "Distributive Laws of Matrix Multiplication", "Applications of Matrices", "The Role of Mathematics in Scientific Theories and Technological Advancement"],
    "punjab-4": ["Real-Life Problems Involving Functions", "Real-Life Problems Involving Absolute Value Functions"],
    "punjab-5": ["Exponential Equations", "Reciprocal Equations", "Equations of the Form (x + a)(x + b)(x + c)(x + d) = k", "Real-World Problems"],
    "punjab-6": ["Translation by a Vector", "Geometric Problems Involving Vectors"],
    "punjab-7": ["Trigonometric Problems in Three Dimensions", "Three-Figure Bearings"],
    "punjab-8": ["Theorems on Congruent Arcs, Chords and Central Angles"],
    "punjab-10": ["Completing a Circle from a Given Arc Without Finding its Centre"],
    "punjab-11": ["Cumulative Frequency Polygon or Ogive", "Construction of an Ogive", "Variance and Standard Deviation for Grouped Data"],
    "punjab-12": ["Addition Law for Non-Mutually Exclusive Events", "Multiplication Law of Probability", "Independent Events", "Dependent Events", "Conditional Probability"],
  },
  // PECTAA notice 1255, PDF p. 2. These rules apply to the 2026–27 edition.
  "computer-science-9-2026": {
    "punjab-1": ["Number Systems and Conversions", "Data Representation in Computing Systems", "Binary Arithmetic Operations"],
    "punjab-2": true,
    "punjab-4": ["Introduction to LARP", "Error Identification and Debugging"],
    "punjab-5": ["Styling with CSS", "Introduction to JavaScript"],
    "punjab-8": ["Intellectual Property Rights"],
  },
  "computer science-10": {
    "punjab-1": ["Process Scheduling Concepts"],
    "punjab-2": true,
    "punjab-5": ["Tools for Data Visualization"],
    "punjab-6": ["Linear Regression"],
    "punjab-8": ["Ethical Business Practices & Digital Ethics", "Legal Framework & Compliance"],
  },
};

function normalized(value: string) {
  return value.normalize("NFKC").toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");
}

// PECTAA notification 1238, PDF pp. 18–20. Logic is covered by the whole-chapter rule.
const excludedMath9Exercises = new Set(["1.3", "2.4", "3.3", "4.4", "5.2", "6.6", "7.3", "9.4", "10.2", "11.2"]);
const excludedMath9Items: Record<string, string> = {
  "Review Exercise 1": "3 8 9 10",
  "Review Exercise 2": "1(iv) 1(ix) 1(x) 6(ii) 6(iii) 7 8 9 10",
  "Exercise 3.2": "9 11 12 13", "Review Exercise 3": "1(vii) 1(viii) 1(ix) 1(x) 10 11 12 13 14 15 16",
  "Review Exercise 4": "1(vi) 4 5", "Review Exercise 5": "1(vii) 1(ix) 1(x) 3 4 5",
  "Exercise 6.3": "10 11 12", "Exercise 6.4": "2(vii) 2(viii) 3(iii)", "Exercise 6.5": "5 6 9",
  "Review Exercise 6": "1(iii) 3(iii) 3(iv) 3(v) 3(vi) 5 6",
  "Exercise 7.1": "6 9 10", "Exercise 7.2": "2(iii) 2(iv) 12 13", "Review Exercise 7": "4 5 6 7 8 9 10",
  "Exercise 9.1": "8 9", "Exercise 9.2": "5 8", "Review Exercise 9": "1(iv) 1(vi) 1(vii) 1(viii) 1(ix) 1(x) 2 4 7 8 9",
  "Review Exercise 10": "3 5 6 7", "Review Exercise 11": "1(x) 2 3 4 5 6 7 8",
  "Exercise 12.1": "8", "Exercise 12.2": "11(ii) 13 14 15 16 17 18 19 20", "Review Exercise 12": "7 12",
  "Exercise 13.2": "5 6 7 8", "Review Exercise 13": "1(v) 2(ii) 3 4 5 6 7",
};

// PECTAA notification 1266, PDF pp. 14–16. Keep the whole exercises separate from item-level exclusions.
const excludedMath10Exercises = new Set(["2.5", "2.7", "4.3", "5.5", "6.3", "7.4", "8.2", "12.3"]);
const excludedMath10Items: Record<string, string> = {
  "Exercise 1.3": "2 3 4", "Exercise 1.4": "2", "Review Exercise 1": "5 8",
  "Exercise 2.1": "5", "Exercise 2.2": "3", "Exercise 2.3": "4 8 9",
  "Exercise 3.4": "2(ii) 2(iii) 2(v)", "Exercise 3.5": "8", "Exercise 3.6": "3 4 5 6 7 8 9",
  "Review Exercise 3": "3(iii) 3(iv) 3(v) 3(viii) 6 7 8", "Review Exercise 4": "9 10 11",
  "Exercise 5.4": "1(iv) 1(v) 1(vi) 1(vii) 1(viii) 1(ix) 1(x) 1(xi) 1(xii)",
  "Review Exercise 5": "1(vii) 1(viii) 4(iii) 4(iv) 4(v) 4(vi) 4(vii) 5 6 7",
  "Review Exercise 6": "1(vii) 6 7 8 9 10", "Exercise 7.3": "1 2 3 4 5",
  "Review Exercise 7": "1(ix) 1(x) 4 5 6 7", "Review Exercise 8": "4 5 6 7 8",
  "Exercise 9.1": "4 5 9 10", "Exercise 9.2": "4 5 6 7", "Review Exercise 9": "4 5 6 7",
  "Exercise 10.1": "4 7", "Exercise 10.2": "1 2 3 4", "Review Exercise 10": "5 6",
  "Exercise 11.1": "1 2 3 5 8 9", "Exercise 11.2": "6 7 10 13(ii) 13(iii)", "Review Exercise 11": "2 4 6 9",
  "Exercise 12.2": "1 2 7 9 13 14", "Review Exercise 12": "3 4 5 6",
};

export function isPunjabExerciseExcluded(course: Pick<Course, "id" | "textbook">, title: string) {
  if (!course.textbook || !title.startsWith("Exercise ")) return false;
  const exercise = title.slice("Exercise ".length);
  return (course.id === "mathematics-9" && excludedMath9Exercises.has(exercise))
    || (course.id === "mathematics-10" && excludedMath10Exercises.has(exercise));
}

export function punjabWorksheetExcludedQuestions(course: Pick<Course, "id" | "textbook">, title: string) {
  const rules = course.id === "mathematics-9" ? excludedMath9Items : course.id === "mathematics-10" ? excludedMath10Items : undefined;
  return course.textbook && rules && Object.hasOwn(rules, title) ? rules[title].split(" ") : [];
}

// The English Review 2 spans five units and is stored under the final unit.
export function isPunjabCrossUnitReview(courseId: string, chapterId: string, title: string) {
  return courseId === "english-10" && chapterId === "punjab-10" && title === "Review 2 · Units 6–10";
}

export function isExcludedFromPunjabExam(course: Pick<Course, "id" | "textbook">, chapter: Pick<Chapter, "id">, topic?: string) {
  const rule = course.textbook ? exclusions[course.id]?.[chapter.id] : undefined;
  return rule === true || (topic !== undefined && Array.isArray(rule) && rule.some((item) => normalized(item) === normalized(topic)));
}

export function hasPunjabExamScope(course: Pick<Course, "id" | "textbook">) {
  return Boolean(course.textbook && exclusions[course.id]);
}

export function punjabExcludedTopics(course: Pick<Course, "id" | "textbook">, chapter: Pick<Chapter, "id">): string[] {
  const rule = course.textbook ? exclusions[course.id]?.[chapter.id] : undefined;
  return Array.isArray(rule) ? rule : [];
}

export function punjabExamTopics(course: Pick<Course, "id" | "textbook">, chapter: Chapter) {
  return (chapter.topics ?? []).filter((topic) => !chapter.suggestedTopics?.includes(topic) && !isExcludedFromPunjabExam(course, chapter, topic));
}
