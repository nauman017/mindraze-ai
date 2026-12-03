import type { BookSolution, SolutionSection } from "./book-solutions";

const notice = "https://pectaa.edu.pk/wp-content/uploads/2026/11/Revised-ALP-Notification-Grade-10-1257.pdf";
type Entry = [number: string, title: string, working: string, answer: string, excluded2027?: true];

function practical(courseId: string, chapterNumber: number, topic: string, page: number, entries: Entry[]): SolutionSection {
  return {
    id: courseId + "-practical-model-2027",
    courseId, chapterId: "punjab-" + chapterNumber, chapterNumber, topic,
    title: "2027 Practical Model Paper", kind: "practical",
    book: "PECTAA 2027 practical model paper", sourceUrl: notice + "#page=" + page,
    concept: "Use these worked models to practise the official sample tasks. Record your own readings and use the specimens or apparatus supplied by the examiner.",
    items: entries.map(([number, title, working, answer, excluded2027]): BookSolution => ({
      number, page, title, hint: "", working, answer, ...(excluded2027 ? { excluded2027 } : {}),
    })),
  };
}

const notebook: Entry = ["3", "Prepare the practical notebook",
  "Include the aim, setup, procedure, readings with units, calculation, result and relevant precautions for each completed investigation. For digital tasks, include the saved file and verified output.",
  "Present your own completed practical record for checking."];
const biologyNotebook: Entry = ["4", notebook[1], notebook[2], notebook[3]];
const mount: Entry = ["1", "Prepare and draw the specimen supplied",
  "For a thin wet mount, spread the specimen in a drop of the assigned mounting liquid, lower a coverslip at an angle to reduce air bubbles and focus on low power first. Follow the examiner's directions for other preparations. Draw a large labelled outline that follows what you observe and record the magnification.",
  "For example, on onion epidermis draw adjacent cells and label their cell walls. Label nuclei only if visible. The required labels depend on the assigned specimen."];
const spotting: Entry = ["2", "Identify the five supplied specimens or models",
  "Make a row for labels A–E. For each, record an identification and a visible feature that supports it. Check a feature even when the specimen is oriented differently from its textbook diagram.",
  "Example: leaf epidermis showing stomata, identified by paired guard cells around a pore. The actual A–E identities depend on the specimens provided."];

export const punjabPracticalSolutions = [
  practical("physics-9", 1, "Physical Quantities and Measurements", 37, [
    ["1 · A", "Measure a cylinder with Vernier calipers",
      "Find the least count and signed zero error. Measure the diameter at several positions and orientations, and measure the axial length. Record the main scale, matching Vernier division and zero correction for each reading. Subtract the signed zero error and average the corrected values separately. On your sketch show the diameter $d$ and length $L$. Calculate $A=\\pi d^2/4$ and $V=AL$.",
      "Illustration: $d=2.00\\,\\mathrm{cm}$ and $L=5.00\\,\\mathrm{cm}$ give $A=3.14\\,\\mathrm{cm}^2$ and $V=15.7\\,\\mathrm{cm}^3$."],
    ["1 · B", "Verify force and moment balance on a suspended rule",
      "Find the balance point of the unloaded rule and record its weight. Suspend it horizontally on two force-measuring supports. Add a known load and record every force and position. Compare upward and downward totals. Take moments about one support using perpendicular distances, and include the rule's weight at its centre of mass. For supports at 0.20 m and 0.80 m reading 5 N each, with the 6 N rule and a 4 N load acting at 0.50 m, the forces total 10 N each way. About the left support, the opposite moments are $5(0.60)=6(0.30)+4(0.30)=3.0\\,\\mathrm{N\\,m}$.",
      "Both the resultant force and resultant moment are zero within measurement uncertainty."],
    notebook,
    ["4", "Explain zero correction and moments in the viva", "A positive zero reading adds an offset to each measurement. A force produces a moment equal to its magnitude times the perpendicular distance from its line of action to the pivot.", "Subtract a positive zero error. A force whose line of action goes through the pivot has zero moment."],
  ]),
  practical("physics-10-matric", 14, "Light", 37, [
    ["2 · A", "Measure the refractive index of water with a concave mirror",
      "Set the mirror face up. Adjust a pin near its vertical axis until the tip and its reflected image show no relative motion as you move your eye slightly. Measure the dry pin height $R$ from the pole. Repeat with a shallow layer of water and record $R'$ from the same pole. Sketch the mirror, pole, liquid surface and both pin positions. For the thin-layer approximation use $n\\approx R/R'$.",
      "Illustration: $R=24.0\\,\\mathrm{cm}$ and $R'=18.0\\,\\mathrm{cm}$ give $n\\approx1.33$, without a unit."],
    ["2 · B", "Plot the magnetic field of a circular coil",
      "Use the insulated coil and teacher-approved low-voltage supply. Place the coil vertically through a horizontal card and mark the wire positions and current direction. Switch on briefly. Move a plotting compass around the card and mark where its north end points. Draw smooth lines tangent to successive marks, with arrows. Compare with reversed current and switch off between trials.",
      "The field near the centre is largely axial. Reversing the current reverses the field direction, as predicted by the right-hand grip rule."],
    notebook,
    ["4", "Explain no parallax and the coil direction in the viva", "Move your eye to compare the pin and image. For the coil, curl your right-hand fingers around it in the conventional current direction.", "No relative motion indicates the pin and image positions coincide. The right thumb points along the axial field."],
  ]),
  practical("chemistry-9", 1, "States of Matter and Phase Changes", 70, [
    ["1 · A", "Compare miscible and immiscible pairs of liquids",
      "Use labelled tubes and the teacher's assigned liquids. For example, mix equal portions of water and ethanol in one tube and water and vegetable oil in another. Allow both mixtures to settle and record their stable number of layers. Temporary cloudiness during mixing can be a dispersion. Keep ethanol away from flames.",
      "Water and ethanol form one liquid phase. Water and vegetable oil form two layers, with the oil above the water."],
    ["1 · B", "Purify copper sulfate by recrystallisation",
      "In the supervised lab, dissolve the impure sample in the minimum suitable amount of hot water. Filter the warm liquid to remove insoluble material. Gently concentrate the filtrate, then allow it to cool. Collect the crystals, rinse as instructed with a little cold distilled water and blot dry. Use the designated waste container.",
      "Blue hydrated copper sulfate crystals separate on cooling. Insoluble material was removed by filtration. Much of the soluble impurity remains in the mother liquor."],
    notebook,
    ["4", "Explain the separation principles in the viva", "Compare liquid layering with crystal formation from a cooling concentrated solution.", "An immiscible pair forms separate liquid phases. Reduced solubility on cooling allows crystals to separate from the solution."],
  ]),
  practical("chemistry-10-matric", 15, "Stoichiometry", 70, [
    ["2 · A", "Find the concentration of the supplied hydrochloric acid",
      "Use the teacher-supplied standard base, indicator and procedure. With standard sodium carbonate and methyl orange, pipette the carbonate aliquot into a flask and titrate it with the acid from the burette. Repeat to obtain concordant titres. Balance $\\mathrm{Na_2CO_3}+2\\mathrm{HCl}\\rightarrow2\\mathrm{NaCl}+\\mathrm{H_2O}+\\mathrm{CO_2}$ and use $c_{\\mathrm{HCl}}=2c_{\\mathrm{Na_2CO_3}}V_{\\mathrm{Na_2CO_3}}/V_{\\mathrm{HCl}}$. For another assigned base use its own balanced equation and indicator.",
      "Illustration: 25.00 mL of 0.0500 mol/L carbonate and a mean acid titre of 24.80 mL give 0.101 mol/L hydrochloric acid."],
    ["2 · B", "Compare the conductivity of supplied solutions",
      "Use the supervised low-voltage conductivity tester. Keep electrode spacing and immersion constant, compare with distilled water, then rinse and blot the electrodes between samples. Record the instrument readings under the same conditions.",
      "Salt solution normally conducts more readily than sugar solution because it supplies mobile ions. The revised notice excludes this practical on PDF p. 69, despite its appearance as an alternative on the sample paper.", true],
    notebook,
    ["4", "Explain a titre and how repeat readings are used", "Subtract the initial burette reading from the final reading. Compare repeat titres to identify a consistent set.", "Average the concordant titres. Use the balanced equation to relate the measured amount of reagent to the amount of analyte."],
  ]),
  practical("biology-9", 8, "Bioenergetics", 47, [
    mount, spotting,
    ["3(a)", "Demonstrate photosynthesis with Hydrilla",
      "In the supervised setup put the plant under an inverted funnel in water. Set a water-filled inverted collection tube over the funnel stem. Illuminate the plant, then count bubbles or measure collected gas over a set interval. Compare with a low-light setup under matching temperature, time and plant conditions. Label the plant, water, light, funnel and collection tube on the sketch.",
      "The lit plant generally releases more gas under matched conditions. A teacher-led positive oxygen test provides stronger evidence that it is oxygen than counting bubbles alone."],
    biologyNotebook,
    ["5", "Explain a fair photosynthesis comparison", "Keep temperature, plant quantity and observation time comparable. Identify what the gas observation can show by itself.", "Changing light alone makes the comparison more informative. A count shows gas release. A glowing splint relighting in the supervised test supports oxygen identification."],
  ]),
  practical("biology-10-matric", 3, "Human Blood Circulatory System", 47, [
    mount, spotting,
    ["3(b)", "Identify organs in a prepared frog specimen or model",
      "Use the examiner-provided specimen or model. Locate the heart and paired lung sacs. Identify the large lobes of the liver, then follow the widened stomach to the coiled small intestine and the wider terminal intestine. Draw the observed orientation and note one feature for each identification.",
      "Heart belongs to the circulatory system. Lungs belong to the respiratory system. Liver, stomach and intestines belong to the digestive system."],
    biologyNotebook,
    ["5", "Explain how you distinguished two digestive organs", "Trace the connection between the stomach and small intestine on the supplied specimen or model.", "The stomach is a widened sac. The small intestine continues from it as a narrower, elongated and coiled tube."],
  ]),
  practical("computer-science-9-2026", 6, "Data Science and Data Gathering", 55, [
    ["1 · A", "Diagnose a peripheral problem and install an appropriate driver",
      "On the authorised lab computer, record the symptom and device model. Check the connection and try a known-good port when appropriate. Inspect the device status. For a driver issue select the compatible driver from the operating system's update channel or the approved manufacturer source. Follow the lab supervisor's permissions. Retest one function and document the result.",
      "For example, a printer record should show the initial symptom, the connection and driver checks, the action performed, and a working test page if the issue was resolved."],
    ["1 · B", "Organise, calculate and chart data in a spreadsheet",
      "Enter labels and marks in two headed columns. For 72, 84, 66 and 90 in B2:B5, calculate the mean with =AVERAGE(B2:B5) and the highest mark with =MAX(B2:B5). Sort the complete range so labels stay with their corresponding marks. Select the labelled data, make a column chart, and save and verify the workbook.",
      "The mean is 78 and the maximum is 90. The displayed chart should retain the correct pairing between labels and values."],
    notebook,
    ["4", "Explain device drivers and spreadsheet ranges", "Describe what you checked before replacing a driver and identify the cells used by the formulas.", "A driver lets the operating system communicate with hardware. B2:B5 refers to four data cells, excluding the heading."],
  ]),
  practical("computer science-10", 3, "Introduction to Python Programming", 55, [
    ["2 · A", "Create a student table and insert a sample record",
      "Work in the lab's practice database. Make StudentID the unique row identifier. Specify the columns in the insert and use sample data. Query the result to verify it.",
      "\x60\x60\x60sql\nCREATE TABLE student (\n  StudentID INTEGER PRIMARY KEY,\n  Name VARCHAR(80) NOT NULL,\n  Age INTEGER,\n  Class VARCHAR(20),\n  Marks INTEGER\n);\n\nINSERT INTO student (StudentID, Name, Age, Class, Marks)\nVALUES (1, 'Amina', 15, '10', 91);\n\nSELECT StudentID, Name, Age, Class, Marks FROM student WHERE StudentID = 1;\n\x60\x60\x60\n\nThe query returns the single sample record."],
    ["2 · B", "Print the even numbers from 1 through 20",
      "Start at 2 and advance by 2. The stop value is exclusive, so use 21 to include 20.",
      "\x60\x60\x60python\nfor number in range(2, 21, 2):\n    print(number)\n\x60\x60\x60\n\nThe first value is 2, the last is 20 and ten numbers are printed."],
    notebook,
    ["4", "Explain a primary key and the upper bound of range", "Consider inserting another row with the same StudentID. Trace the final step of the Python loop.", "The primary key rejects a duplicate identifier. Python excludes the stop value, so a stop of 21 includes 20."],
  ]),
];
