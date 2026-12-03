import type { SolutionSection } from "./book-solutions";

const courseId = "computer science-10";
const notice = "https://pectaa.edu.pk/wp-content/uploads/2026/11/Revised-ALP-Notification-Grade-10-1257.pdf";
type Answer = [number: string, page: number, title: string, answer: string, working: string];

function paper(part: string, label: string, rows: Answer[]): SolutionSection {
  return {
    id: "computer10-model-2027-" + part,
    courseId, chapterId: "punjab-1", chapterNumber: 1, topic: "Operating Systems: Structure and Services",
    title: "2027 Theory Model Paper · " + label, kind: "model",
    book: "PECTAA 2027 Computer Science and Entrepreneurship model paper",
    sourceUrl: notice + "#page=" + rows[0][1],
    concept: "The model paper draws from several units. Practise every option here, then follow the paper's choice instructions for a timed attempt.",
    items: rows.map(([number, page, title, answer, working]) => ({ number, page, title, working, answer, hint: "" })),
  };
}

export const class10ComputerModelPaper = [
  paper("objective", "Multiple Choice", [
    ["1(i)", 50, "Identify the operating system's role on a shared computer", "(a) Fair access and protection of user data.", "The operating system coordinates resource use between accounts and enforces permissions on their files."],
    ["1(ii)", 50, "Evaluate Python floor division of 10 by 3", "(b) 3.", "The quotient is about 3.333. Floor division returns the integer at or below the quotient, which here is 3."],
    ["1(iii)", 50, "Identify the Python power operator", "(b) **.", "In Python, 2 ** 3 evaluates to 8 because it raises 2 to the third power."],
    ["1(iv)", 50, "Choose the list method that adds one item at the end", "(b) append().", "Calling append with one argument adds that object as one element after the current last item."],
    ["1(v)", 50, "Choose a way to collect many student opinions", "(b) A survey.", "Ask students the same questions and record responses consistently so they can be compared."],
    ["1(vi)", 50, "Choose the next step after collecting data", "(a) Clean the data and validate it.", "Check for invalid, missing or duplicate values before analysis. Document how each issue was handled."],
    ["1(vii)", 50, "Identify the data used by supervised learning", "(c) Examples with target labels.", "Each training example includes the expected output, such as a category or a numeric target."],
    ["1(viii)", 51, "Expand the abbreviation AI", "(b) Artificial intelligence.", "The term refers to computer systems carrying out tasks associated with intelligence, such as recognising patterns or processing language."],
    ["1(ix)", 51, "Identify a common purpose of factory robots", "(c) Repetitive or hazardous work.", "A robot can repeat a task consistently or work in a position that would expose people to hazards."],
    ["1(x)", 51, "Choose the material that identifies a proposed trademark", "(c) A representation of the logo and business name.", "The model paper expects material showing the mark itself. A bank statement, receipt or social profile does not show what is to be registered."],
  ]),
  paper("short", "Short Answers", [
    ["2(i)", 51, "Explain how the operating system mediates access to hardware", "It turns an application's general request into an operation the hardware can perform through system services and drivers.", "Example: an application asks the operating system to print. The operating system and printer driver handle the device-specific commands."],
    ["2(ii)", 51, "Define a thread", "A thread is a sequence of instructions that can be scheduled for execution within a process.", "Threads in one process can share its address space. Each has execution state of its own, such as a stack and program counter."],
    ["2(iii)", 51, "Explain the purpose of comments", "Comments explain the intent, assumptions or non-obvious decisions in code and help readers maintain it.", "A Python line comment begins with # outside a string. It provides information for the reader and does not execute as an instruction."],
    ["2(iv)", 51, "Explain why the Python environment is set up first", "A working environment provides an interpreter and a way to write, run and debug programs.", "Check the interpreter version and run a small test file. A project can pin its packages to keep future runs reproducible."],
    ["2(v)", 51, "Give two Python variable naming rules", "A name cannot start with a digit, and a reserved keyword cannot be used as a name.", "score2 and _score are valid examples. 2score violates the first rule, while class violates the second."],
    ["2(vi)", 51, "Distinguish arithmetic from logical operations", "Arithmetic operators compute numbers. Logical operators combine or reverse conditions.", "For example, 7 + 2 gives 9, while (7 > 2) and (2 > 0) combines two conditions and evaluates to True."],
    ["3(i)", 51, "Compare Python if and if-else", "The if block runs when its condition is true. An else block gives the alternative action when the condition is false.", "With if alone, the conditional block can be skipped. With if-else, exactly one of the two branches runs."],
    ["3(ii)", 51, "State what append does in a Python list", "It adds one object to the end of the existing list.", "For example, if scores is [60, 72], scores.append(95) leaves it as [60, 72, 95]. The method changes the list in place."],
    ["3(iii)", 51, "Give two applications of data science", "A retailer can forecast demand from sales history. A transport service can estimate travel time from past journey data.", "In each example, historical observations help estimate an outcome that can guide a decision."],
    ["3(iv)", 52, "Explain why data needs validation", "Validation checks that values fit the required format, range and relationships, reducing errors in later analysis.", "For a test marked out of 100, flag a mark of 143 and confirm it at the source before accepting or correcting it."],
    ["3(v)", 52, "Explain why the collection source matters", "A suitable source can supply relevant and reliable data for the group and time period being studied.", "A survey of only one class may describe that class. A school-wide conclusion needs a wider group or a clearly stated limitation."],
    ["3(vi)", 52, "Define a database", "A database is an organised collection of data that can be stored, retrieved and updated.", "A relational database can store students and their results in separate tables and connect them using a student identifier."],
    ["4(i)", 52, "Explain supervised learning", "It fits a model on examples whose target outputs are already known, then uses that model to predict outputs for new examples.", "Train on labelled examples and assess performance on examples held out of training. For instance, known categories can teach a classifier to sort new items."],
    ["4(ii)", 52, "Explain why data quantity and quality matter in AI", "A larger representative dataset can cover more situations. Accurate, relevant data gives the model a better basis for learning.", "Duplicating a biased sample increases its size while leaving the missing cases unrepresented. Check both coverage and quality."],
    ["4(iii)", 52, "State the role of natural language processing", "NLP helps software analyse, interpret or generate human language.", "Applications include extracting the main topics of a document, translating a passage and classifying messages by purpose."],
    ["4(iv)", 52, "Explain bias in an AI system", "Bias can produce systematically uneven or unfair results for particular groups or situations.", "It may come from unrepresentative examples or labels. Compare errors on relevant groups and check how the input data was collected."],
    ["4(v)", 52, "Define a patent", "A patent grants legal protection for a qualifying invention for a limited period.", "An invention such as a novel mechanism illustrates the subject of a patent. A distinctive business name illustrates a trademark."],
    ["4(vi)", 52, "Expand and explain SWOT", "SWOT identifies strengths, weaknesses, opportunities and threats.", "Strengths and weaknesses describe internal factors. Opportunities and threats come from the external environment."],
  ]),
  paper("long", "Long Answers", [
    ["5", 52, "Explain the layers of an operating system", "A layered view separates applications, system interfaces, kernel services, and hardware access. Each layer relies on services provided below it.", "1. **Application and user interface.** A text editor or file manager asks for an operation such as reading a file.\n2. **System-call interface.** The request crosses from user space into the operating system through a controlled interface.\n3. **Kernel services.** The kernel checks permission and coordinates file access, memory and process execution.\n4. **Device interface and hardware.** Storage drivers communicate with the storage device and return its result. A driver may be inside the kernel in a real system.\n\nIn a file-read example, the request flows down through these steps and the result returns to the application. This organisation helps isolate responsibilities and localise changes."],
    ["6", 52, "Use a Python loop to print the odd integers through 20", "\x60\x60\x60python\nfor number in range(1, 21, 2):\n    print(number)\n\x60\x60\x60\n\nThe output contains 1, 3, 5, 7, 9, 11, 13, 15, 17 and 19.", "Start with the first odd value, 1. Adding 2 preserves oddness. The loop's exclusive stop is 21, so the last produced value is 19."],
    ["7", 52, "Explain how to solve a problem and adapt to new evidence", "Define the problem, investigate the causes, compare options, try a solution and test it. Improve the plan when observations or constraints change.", "1. **Define a measurable goal.** For example, reduce the time students wait for a stationery item.\n2. **Gather evidence.** Record when demand peaks and which items run out.\n3. **Compare options.** Options include changing when stock is replenished or letting students reserve items.\n4. **Test a small change.** Try early replenishment and compare wait times with the baseline.\n5. **Adapt.** If the waiting time remains high because of the checkout process, change that part of the plan and measure again. Base the change on the observed cause."],
  ]),
];
