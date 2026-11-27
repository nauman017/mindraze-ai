import type { Chapter, Course, Subject } from "./study";

export const punjabExamYear = 2027;
export const pectaaCatalog = "https://pectaa.edu.pk/curriculum-compliance/";
const grade9 = "https://pectaa.edu.pk/wp-content/uploads/2026/11/ALP-9-Notification-06.11.2026-F_Redacted.pdf";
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

export function punjabExamResources(course: Pick<Course, "grade" | "subject" | "textbook" | "curriculumTrack">) {
  if (!course.textbook) return null;
  const tech = course.grade === "Class 10" && course.curriculumTrack !== "Matric" ? techBooks[course.subject] : undefined;
  return {
    track: tech ? "Matric-Tech" : "Matric",
    syllabus: tech ? grade10Tech : course.grade === "Class 10" ? grade10 : course.subject === "Computer Science" ? grade9Computer : grade9,
    textbookLink: course.curriculumTrack === "Matric" ? techBooks[course.subject]?.regularTextbook : undefined,
    regular: tech ? { ...tech, syllabus: grade10 } : undefined,
  };
}

// Only explicit matches from the 2027 notices. Missing entries carry no exam status.
const exclusions: Record<string, Record<string, true | string[]>> = {
  "biology-9": {
    "punjab-1": ["Relation of Biology with Other Sciences", "Careers in Biology", "Science as a Collaborative Field", "Malaria - An Example of Biological Method"],
    "punjab-2": ["Advantages of Classification", "History of Classification"],
    "punjab-3": ["Structural Advantages of Plant and Animal Cells", "Division of Labour within and across Cells"],
    "punjab-4": ["Comparison between Meiosis and Mitosis"],
    "punjab-5": ["Emergent Properties", "Role of Organ System in Homeostasis"],
    "punjab-8": ["Use of Respiratory Energy in Body"],
    "punjab-9": ["Roles of Nitrogen and Magnesium"],
    "punjab-11": true,
  },
  "biology-10-matric": {
    "punjab-1": ["Nutrition and its Importance", "Disorders of the Digestive System"],
    "punjab-2": ["Respiratory Disorders"],
    "punjab-3": ["Cardiovascular Disorders"],
    "punjab-4": ["Disorders of Kidney"],
    "punjab-6": ["Role of Hormones in Sexual Development"],
    "punjab-7": ["Structure of Chromosome"],
    "punjab-8": ["Introduction of Biotechnology", "Potential Risks of Biotechnology"],
    "punjab-9": ["Pathogens"],
    "punjab-10": ["Darwin?s Observations", "Species and Speciation"],
  },
  "physics-9": {
    "punjab-1": ["Mass Measuring Instruments", "Time Measuring Instruments", "Errors in Measurements", "Uncertainty in a Measurement", "Precision and Accuracy"],
    "punjab-2": ["Types of Motion", "Gradient of a Distance-Time Graph", "Gradient of a Speed-Time Graph"],
    "punjab-3": ["Fundamental Forces", "Forces in a Free-Body Diagram", "Limitations of Newton's Laws of Motion", "Mechanical and Electronic Balances"],
    "punjab-4": ["Centre of Gravity and Centre of Mass", "Improvement of Stability", "Application of Stability in Real Life"],
    "punjab-5": ["Sources of Energy", "The Advantages and Disadvantages of Methods of Energy Production"],
    "punjab-6": ["Measurement of Atmospheric Pressure", "Measurement of Pressure by Manometer"],
    "punjab-7": ["Kinetic Molecular Theory of Matter", "Sensitivity, Range and Linearity of Thermometers", "Structure of a Liquid-in-Glass Thermometer"],
    "punjab-8": ["Domain Theory of Magnetism", "Applications of Magnets in Recording Technology", "Soft Iron as Magnetic Shield"],
    "punjab-9": ["Interdisciplinary Research", "Scientific Base of Technologies and Engineering"],
  },
  "physics-10-matric": {
    "punjab-10": ["Specific Heat Capacity", "Evaporation", "Superconductivity"],
    "punjab-11": ["Heat Transfer through Radiation"],
    "punjab-12": ["Properties of Waves", "Seismic and Tsunami Waves"],
    "punjab-13": ["Reflection of Sound (Echo)", "Refraction and Diffraction of Sound", "Acoustic Protection of Buildings"],
    "punjab-14": ["Optical Fibre", "Optical Devices", "Gravitational Lens and Acoustic Lens", "Dispersion of Light by Prism"],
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
    "punjab-16": ["Oxidation–Reduction Reactions", "Electrolysis of Molten Lead(II) Chloride"],
    "punjab-17": ["Change in Mass During a Chemical Reaction", "Change in Temperature During a Chemical Reaction", "Factors Affecting Rates of Reactions", "Importance of Chemical Kinetics in Food Industries"],
    "punjab-19": ["Sulphuric Acid", "Reactivity Series of Metals", "Role of Oxides of Nitrogen in Spreading Air Pollutants"],
    "punjab-21": ["Isomerism", "Functional Groups"],
  },
  "mathematics-9": {
    "punjab-1": ["Introduction to Real Numbers", "Applications of Real Numbers in Daily Life"],
    "punjab-3": ["Mathematics as the Study of Patterns, Structures and Relationships", "Relations as Tables, Ordered Pairs and Graphs", "Function Notation"],
  },
  "mathematics-10": {
    "punjab-1": ["Properties of Complex Conjugate", "Properties of the Modulus of a Complex Number"],
    "punjab-11": ["Cumulative Frequency Polygon or Ogive", "Construction of an Ogive"],
    "punjab-12": ["Multiplication Law of Probability", "Independent Events", "Dependent Events", "Conditional Probability"],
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
