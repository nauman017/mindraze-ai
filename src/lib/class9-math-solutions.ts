import type { BookSolution, SolutionSection } from "./book-solutions";
import { punjabWorksheetExcludedQuestions } from "./punjab-exams";

const edition = { id: "mathematics-9", textbook: "Mathematics 9, English medium (PCTB)" };

function section(chapterNumber: number, title: string, topic: string, answerPage: number | undefined, concept: string, items: BookSolution[]): SolutionSection {
  const excluded = punjabWorksheetExcludedQuestions(edition, title);
  return {
    id: "math9-" + title.toLowerCase().replace(/[ .]/g, "-"),
    courseId: edition.id,
    chapterId: "punjab-" + chapterNumber,
    chapterNumber, title, topic, answerPage, concept,
    items: items.map((item) => excluded.includes(item.number) ? { ...item, excluded2027: true } : item),
    book: edition.textbook,
  };
}

function worked(number: string, page: number, hint: string, steps: string[], answer: string, exam2027?: BookSolution["exam2027"]): BookSolution {
  return { number, page, hint, working: steps.map((step, index) => (index + 1) + ". " + step).join("\n"), answer, ...(exam2027 ? { exam2027 } : {}) };
}

const r = String.raw;

const linearProgramming = section(5, "Exercise 5.2", "Feasible Solution", 267,
  "Sketch each boundary as a solid line. Shade the intersection of the half-planes in the first quadrant. Evaluate the objective at the vertices of this feasible region and compare the values.",
  [
    worked("1", 94, "Write both constraints as bounds on the height y.", [
      r`Shade $y\le(x+8)/2$ and $y\ge x-4$ in the first quadrant.`,
      r`At the shared boundary, $2(x-4)-x=8$, so $x=16$ and $y=12$. The axes supply the other vertices $(0,0),(4,0),(0,4)$.`,
      r`Evaluate $2x+5y$ at $(0,0),(4,0),(16,12),(0,4)$ to get $0,8,92,20$.`,
    ], r`Maximum $92$ at $(16,12)$.`),
    worked("2", 94, "Check which boundary line actually cuts the first-quadrant region.", [
      r`The line $5x+4y=20$ and the axes give a triangle with vertices $(0,0),(4,0),(0,5)$.`,
      r`At these vertices $2x+5y$ takes the values $0,8,25$, all within the bound of $30$. Since it is linear, the entire triangle also satisfies that bound.`,
      r`At the same vertices, the objective $x+3y$ gives $0,4,15$.`,
    ], r`Maximum $15$ at $(0,5)$.`),
    worked("3", 95, "One boundary limits y from above and the other from below.", [
      r`Shade $y\le4-2x$ and $y\ge4x-2$ in the first quadrant.`,
      r`The boundary lines meet where $4-2x=4x-2$, giving $(1,2)$. The two axes give the remaining vertices $(0,0),(1/2,0),(0,4)$.`,
      r`At $(0,0),(1/2,0),(1,2),(0,4)$, the values of $2x+3y$ are $0,1,8,12$.`,
    ], r`Maximum $12$ at $(0,4)$.`),
    worked("4", 95, "The feasible region lies above one line and below the other.", [
      r`Shade above $x+y=3$ and below $7x+5y=35$ in the first quadrant.`,
      r`The boundaries intersect at $(10,-7)$ outside the first quadrant. The feasible vertices are the axis intersections $(3,0),(5,0),(0,7),(0,3)$.`,
      r`At these vertices $2x+y$ gives $6,10,7,3$, respectively.`,
    ], r`Minimum $3$ at $(0,3)$.`),
    worked("5", 95, "Check the axes and the intersection of both constraint lines.", [
      r`The smaller first-quadrant intercepts are $(5,0)$ and $(0,7)$. Include the origin.`,
      r`From $2x+y=10$ get $y=10-2x$. Then $x+2(10-2x)=14$ gives $x=2$, $y=6$.`,
      r`At $(0,0),(5,0),(2,6),(0,7)$, the objective $2x+3y$ takes the values $0,10,22,21$.`,
    ], r`Maximum $22$ at $(2,6)$.`),
    worked("6", 95, "Use both ends of the feasible interval on the x-axis.", [
      r`Shade above $3x+5y=15$ and below $x+3y=9$ in the first quadrant.`,
      r`Both lines meet at $(0,3)$. On the x-axis the constraints give $5\le x\le9$, so $(5,0)$ and $(9,0)$ complete the triangle.`,
      r`At $(0,3),(5,0),(9,0)$ the objective $3x+y$ equals $3,15,27$.`,
    ], r`Minimum $3$ at $(0,3)$ and maximum $27$ at $(9,0)$.`),
  ],
);

const reviewFive = section(5, "Review Exercise 5", "Linear Equations and Inequalities", 267,
  "Use a closed dot for an included endpoint on a number line and an open dot for an excluded endpoint. For simultaneous inequalities, shade only points that satisfy both.",
  [
    worked("1", 95, "Check each option against the notation, definition, or substitution.", [
      r`**(i)** $2x+1=1$ has a first-degree variable and an equality sign. **(ii)** $5x-10=10$ gives $5x=20$, hence $x=4$. **(iii)** Subtract $6x+4$ to get $x<2$.`,
      r`**(iv)** A vertical line gives a left and a right half-plane. **(v)** Replacing the inequality sign by $=$ gives the associated equation. **(vi)** The symbol $<$ makes $3x+4<0$ an inequality. **(vii)** A corner point is a vertex.`,
      r`**(viii)** Substituting $(0,0)$ gives $0>8$, $0>6$, $0<0$, and $0>4$, all false. The printed key lists (c), which would be true with $\le$ in place of $<$.`,
      r`**(ix)** The common solution region subject to the first-quadrant constraints is the feasible region. **(x)** The expression to optimize is the objective function.`,
    ], "(i) c, (ii) c, (iii) c, (iv) d, (v) b, (vi) b, (vii) b, (viii) no valid printed option, (ix) b, (x) b.", {
      note: "PECTAA excludes parts (vii), (ix) and (x).",
      working: r`**(i)–(vi)** Use the degree, solve the equation or inequality, and check the notation. A vertical line separates the plane into left and right halves. Replace the inequality sign with equality to find the associated equation. **(viii)** Substituting $(0,0)$ makes all four printed choices false. The key lists (c), which needs $\le$ rather than $<$ to hold.`,
      answer: "(i) c, (ii) c, (iii) c, (iv) d, (v) b, (vi) b, (viii) no valid printed option.",
    }),
    worked("2", 96, "Clear the denominators first. Reverse an inequality when dividing by a negative.", [
      r`**(i)** $x+5=3-3x$ gives $4x=-2$. Put a single filled point at $-1/2$.`,
      r`**(ii)** Multiply by 6 to get $4x+2+3=6-2(x-1)$. Thus $6x=3$. Put a single filled point at $1/2$.`,
      r`**(iii)** $3x+7<16$ gives $x<3$. Draw an open circle at 3 and shade left.`,
      r`**(iv)** $5x-15\ge16x-4$ gives $-11x\ge11$, so $x\le-1$. Draw a filled circle at $-1$ and shade left.`,
    ], r`(i) $\{-1/2\}$, (ii) $\{1/2\}$, (iii) $(-\infty,3)$, (iv) $(-\infty,-1]$.`),
    worked("3", 96, "Sketch the two solid boundaries in each part and check the direction of shading.", [
      r`**(i)** For $3x-4y=12$, plot $(4,0),(0,-3)$. For $3x+2y=3$, plot $(1,0),(0,3/2)$. The lines intersect at $(2,-3/2)$. The inequalities require points on or above both lines.`,
      r`**(ii)** For $2x+y=4$, plot $(2,0),(0,4)$. For $x+2y=6$, plot $(6,0),(0,3)$. The lines meet at $(2/3,8/3)$. Both inequalities are satisfied at the origin, so shade below both lines.`,
    ], r`(i) $y\ge \max((3x-12)/4,(3-3x)/2)$. (ii) $y\le\min(4-2x,(6-x)/2)$.`),
    worked("4", 96, "Use the three vertices of the first-quadrant triangle.", [
      r`$x+y\le4$ gives vertices $(0,0),(4,0),(0,4)$ with the axes.`,
      r`Evaluate $x+4y$ at these points to get $0,4,16$.`,
    ], r`Maximum $16$ at $(0,4)$.`),
    worked("5", 96, "Find the three corners of the lower boundary of the feasible region.", [
      r`The boundary lines meet where $x+3y=3$ and $x+y=2$, hence $2y=1$ and $x=3/2$. The feasible boundary meets the axes at $(3,0)$ and $(0,2)$.`,
      r`At $(3,0),(3/2,1/2),(0,2)$, $3x+5y$ takes values $9,7,10$. Above the lower boundary the objective increases as $y$ increases for a fixed $x$. To the right of $(3,0)$ it is at least $9$.`,
    ], r`Minimum $7$ at $(3/2,1/2)$.`),
  ],
);

const appliedTrigonometry = section(6, "Exercise 6.6", "Angles of Elevation and Depression", 269,
  "Draw the horizontal and vertical sides of each right triangle. Use tangent for height and horizontal distance, and sine for height and hypotenuse. Use degree mode for the numerical evaluations.",
  [
    worked("1", 120, "The 40 m distance is adjacent to the 60° angle.", [
      r`$\tan60^\circ=h/40$. Multiply by 40 and use $\tan60^\circ=\sqrt3$.`,
    ], r`$40\sqrt3\ \mathrm{m}\approx69.28\ \mathrm{m}$.`),
    worked("2", 120, "The altitude bisects both the base and the vertex angle.", [
      r`Each right triangle has a $60^\circ$ angle at the apex and a $5\ \mathrm{cm}$ opposite side. Therefore $\tan60^\circ=5/h$.`,
    ], r`$5/\sqrt3\ \mathrm{cm}\approx2.89\ \mathrm{cm}$.`),
    worked("3", 120, "The height is opposite and the horizontal distance is adjacent.", [
      r`$\tan\theta=72/100=0.72$. In degree mode, $\theta=\tan^{-1}(0.72)\approx35.7539^\circ$. The key lists $35.7^\circ$.`,
    ], r`Approximately $35.75^\circ$.`),
    worked("4", 120, "The ladder is the hypotenuse.", [
      r`$\sin60^\circ=10/L$. Hence $L=10/(\sqrt3/2)$.`,
    ], r`$20/\sqrt3\ \mathrm{m}\approx11.55\ \mathrm{m}$.`),
    worked("5", 120, "The ship sees the top at the same angle as the angle of depression.", [
      r`$\tan60^\circ=150/d$, where $d$ is the horizontal distance to the tower.`,
    ], r`$150/\sqrt3\ \mathrm{m}\approx86.60\ \mathrm{m}$.`),
    worked("6", 120, "Use the same height in both right triangles.", [
      r`Let $d$ be the distance after walking. Then $h=d\tan30^\circ=(d+100)\tan15^\circ$.`,
      r`Eliminate $d$ to get $h=100/(\cot15^\circ-\cot30^\circ)=100/((2+\sqrt3)-\sqrt3)=50$. The printed key gives an angle, despite the question asking for a height.`,
    ], r`$50\ \mathrm{m}$.`),
    worked("7", 120, "The tower and shadow are perpendicular sides.", [
      r`$\tan\theta=300/450=2/3$, so $\theta=\tan^{-1}(2/3)$.`,
    ], r`Approximately $33.69^\circ$.`),
    worked("8", 120, "At 45°, the height equals the remaining horizontal distance.", [
      r`If the cliff is $h$ metres high, the original horizontal distance was $h+100$. Thus $\tan25^\circ=h/(h+100)$.`,
      r`Rearrange to $h=100\tan25^\circ/(1-\tan25^\circ)$.`,
    ], r`Approximately $87.37\ \mathrm{m}$, or $87.4\ \mathrm{m}$ to one decimal place.`),
    worked("9", 120, "Find the two horizontal distances from the foot of the hill, then subtract.", [
      r`Near shore: $d_{\mathrm{near}}=300/\tan70^\circ\approx109.191\ \mathrm{m}$.`,
      r`Far shore: $d_{\mathrm{far}}=300/\tan50^\circ\approx251.730\ \mathrm{m}$.`,
      r`The river width is $d_{\mathrm{far}}-d_{\mathrm{near}}\approx142.539\ \mathrm{m}$.`,
    ], r`River width $\approx142.54\ \mathrm{m}$. The near shore is $\approx109.19\ \mathrm{m}$ from the hill.`),
    worked("10", 120, "The stretched string is the hypotenuse.", [
      r`$\sin50^\circ=h/120$, so $h=120\sin50^\circ\approx91.9253$. The key displays $91.92\ \mathrm{m}$.`,
    ], r`Approximately $91.93\ \mathrm{m}$ above the hand.`),
  ],
);

const angleMeasurement = section(6, "Exercise 6.1", "Circular Measure in Radians", 267,
  "A full turn is $360^\\circ=2\\pi$ radians. In radian measure the arc length is $r\\theta$ and the sector area is $r^2\\theta/2$.",
  [
    worked("1", 103, "Add or subtract one full turn to find a coterminal angle.", [
      r`**(i)** $65+360=425$, and $65^\circ$ lies in I. **(ii)** $135-360=-225$, and $135^\circ$ lies in II.`,
      r`**(iii)** $-40+360=320$, between $270$ and $360$, so IV. **(iv)** $210-360=-150$, so III. **(v)** $-150+360=210$, also III.`,
    ], r`(i) I, $425^\circ$. (ii) II, $-225^\circ$. (iii) IV, $320^\circ$. (iv) III, $-150^\circ$. (v) III, $210^\circ$.`),
    worked("2", 103, "Multiply the fractional degree by 60, then multiply the remaining fraction of a minute by 60.", [
      r`**(i)** $0.456(60)=27.36$ minutes, and $0.36(60)=21.6$ seconds.`,
      r`**(ii)** $0.7891(60)=47.346$ minutes, and $0.346(60)=20.76$ seconds.`,
      r`**(iii)** $0.5678(60)=34.068$ minutes, and $0.068(60)=4.08$ seconds.`,
    ], r`(i) $123^\circ27^\prime21.6^{\prime\prime}$, (ii) $58^\circ47^\prime20.76^{\prime\prime}$, (iii) $90^\circ34^\prime4.08^{\prime\prime}$.`),
    worked("3", 103, "Divide minutes by 60 and seconds by 3600 before adding.", [
      r`**(i)** $65+32/60+15/3600=65.5375$.`,
      r`**(ii)** $42+18/60+45/3600=42.3125$.`,
      r`**(iii)** $78+45/60+36/3600=78.76$.`,
    ], r`(i) $65.5375^\circ$, (ii) $42.3125^\circ$, (iii) $78.76^\circ$.`),
    worked("4", 103, "Multiply the number of degrees by π/180.", [
      r`**(i)** $36\pi/180=\pi/5$. **(ii)** $22.5\pi/180=\pi/8$. **(iii)** $67.5\pi/180=3\pi/8$.`,
    ], r`(i) $\pi/5$, (ii) $\pi/8$, (iii) $3\pi/8$ radians.`),
    worked("5", 103, "Multiply the number of radians by 180/π.", [
      r`Cancel $\pi$ and calculate **(i)** $180/16$, **(ii)** $11(180)/5$, **(iii)** $7(180)/6$.`,
    ], r`(i) $11.25^\circ$, (ii) $396^\circ$, (iii) $210^\circ$.`),
    worked("6", 103, "Find arc length first. The area is half the product of radius and arc length.", [
      r`**(i)** $\ell=6(\pi/3)=2\pi$ and $A=6(2\pi)/2=6\pi$.`,
      r`**(ii)** $\ell=(4.8/\pi)(5\pi/6)=4$ and $A=(4.8/\pi)(4)/2=9.6/\pi$.`,
    ], r`(i) $6.28\ \mathrm{cm}$ and $6\pi\ \mathrm{cm^2}$ (about $18.85$). (ii) $4\ \mathrm{cm}$ and $9.6/\pi\ \mathrm{cm^2}$ (about $3.06$). The key uses $\pi\approx3.14$ for part (i).`),
    worked("7", 104, "The sector occupies one sixth of the circle.", [
      r`$60/360=1/6$. Multiply the circle area $144\pi$ by $1/6$, and multiply $1/6$ by 100 for the percentage.`,
    ], r`$24\pi\ \mathrm{cm^2}\approx75.40\ \mathrm{cm^2}$ and $16.67\%$.`),
    worked("8", 104, "Divide the sector angle by the full angle in radians.", [
      r`$(\pi/8)/(2\pi)=1/16$. Convert the fraction to a percentage.`,
    ], r`$6.25\%$.`),
    worked("9", 104, "The straight edge becomes a slant radius. The arc becomes the base circumference.", [
      r`The slant height is $12\ \mathrm{cm}$. The angle $150^\circ$ is $5\pi/6$ radians, so the arc is $12(5\pi/6)=10\pi\ \mathrm{cm}$.`,
      r`Solve $2\pi R=10\pi$ for the base radius $R$.`,
    ], r`Slant height $12\ \mathrm{cm}$ and base radius $5\ \mathrm{cm}$.`),
  ],
);

const triangleRatios = section(6, "Exercise 6.2", "Trigonometric Ratios", 267,
  "For an acute angle with opposite side $o$, adjacent side $a$ and hypotenuse $h$, use $\\sin=o/h$, $\\cos=a/h$ and $\\tan=o/a$. The reciprocal ratios and complementary angles follow from these definitions.",
  [
    worked("1", 106, "The two legs exchange roles when you move from θ to φ.", [
      r`Identify $(o,a,h)$ for $\theta$. They are $(4,3,5)$, $(8,15,17)$ and $(5,12,13)$.`,
      r`The requested order (i)–(x) is $o/h,\ a/h,\ o/a,\ h/a,\ h/o,\ o/a,\ a/o,\ h/a,\ h/o,\ o/h$. Substitute each side triple.`,
    ], [
      "**(a)** $4/5,3/5,4/3,5/3,5/4,4/3,3/4,5/3,5/4,4/5$.",
      "**(b)** $8/17,15/17,8/15,17/15,17/8,8/15,15/8,17/15,17/8,8/17$.",
      "**(c)** $5/13,12/13,5/12,13/12,13/5,5/12,12/5,13/12,13/5,5/13$. The key reverses secant and cosecant in parts (iv) and (v) of this triangle.",
    ].join("\n\n")),
    worked("2", 106, "Mark AC as the hypotenuse before reading the legs.", [
      r`For $\theta$ at $C$, the opposite leg is $c$ and adjacent leg is $a$. For $\phi$ at $A$, they are $a$ and $c$. The hypotenuse is $b$ in both cases.`,
    ], r`(i) $c/b$, (ii) $a/b$, (iii) $c/a$, (iv) $a/b$, (v) $c/b$, (vi) $a/c$.`),
    worked("3", 107, "Pair each ratio with its reciprocal using the 3–4–5 triangle.", [
      r`**(i)** $\sin\theta\csc\theta=(3/5)(5/3)=1$.`,
      r`**(ii)** $\cos\theta\sec\theta=(4/5)(5/4)=1$.`,
      r`**(iii)** $\tan\theta\cot\theta=(3/4)(4/3)=1$.`,
    ], "Each of the three products equals 1."),
    worked("4", 107, "Use the corresponding complementary ratio and evaluate it with the special-angle triangles.", [
      r`**(i)–(iii)** $\cos60^\circ,\sin60^\circ,\cot60^\circ$.`,
      r`**(iv)–(vi)** $\cot30^\circ,\cos30^\circ,\sin30^\circ$.`,
      r`**(vii)–(ix)** $\cos45^\circ,\cot45^\circ,\sin45^\circ$.`,
    ], r`(i) $1/2$, (ii) $\sqrt3/2$, (iii) $1/\sqrt3$, (iv) $\sqrt3$, (v) $\sqrt3/2$, (vi) $1/2$, (vii) $1/\sqrt2$, (viii) $1$, (ix) $1/\sqrt2$.`),
    worked("5", 107, "Relative to the 60° angle, adjacent = a and opposite = c.", [
      r`The angle at $A$ is $30^\circ$, so $a:c:b=1:\sqrt3:2$. This follows by bisecting an equilateral triangle.`,
      r`Use $\pi/3=60^\circ$ and $\pi/6=30^\circ$. Read the ratios in order as $a/c,\ a/b,\ c/a,\ b/c,\ a/c,\ a/b,\ c/b,\ a/c,\ b/c,\ c/a$. The printed key gives $a/b$ for part (i), but $BC/AB=a/c$.`,
    ], r`(i) $1/\sqrt3$, (ii) $1/2$, (iii) $\sqrt3$, (iv) $2/\sqrt3$, (v) $1/\sqrt3$, (vi) $1/2$, (vii) $\sqrt3/2$, (viii) $1/\sqrt3$, (ix) $2/\sqrt3$, (x) $\sqrt3$.`),
  ],
);
triangleRatios.answerEndPage = 268;

const coordinateApplications = section(7, "Exercise 7.3", "Applications of Coordinate Geometry in Real-Life Situations", 270,
  "For flat grids, use the horizontal and vertical differences as the legs of a right triangle. Find midpoints by averaging the matching coordinates. Latitude and longitude require a different distance model on the surface of the Earth.",
  [
    worked("1", 144, "Find the two coordinate differences.", [
      r`$\Delta x=9-2=7$ and $\Delta y=12-6=6$. The distance is $\sqrt{7^2+6^2}$.`,
    ], r`$\sqrt{85}\ \mathrm{km}\approx9.22\ \mathrm{km}$.`),
    worked("2", 144, "Average the two x-values and then the two y-values.", [
      r`$M=((5+15)/2,(7+3)/2)$.`,
    ], "$(10,5)$."),
    worked("3", 144, "Use the distance formula with lengths in metres.", [
      r`$d=\sqrt{(10-4)^2+(8-3)^2}=\sqrt{36+25}$.`,
    ], r`$\sqrt{61}\ \mathrm{m}\approx7.81\ \mathrm{m}$.`),
    worked("4", 144, "The east-west and north-south coordinate differences are perpendicular.", [
      r`$d=\sqrt{(12-7)^2+(10-2)^2}=\sqrt{25+64}$.`,
    ], r`$\sqrt{89}\ \mathrm{km}\approx9.43\ \mathrm{km}$.`),
    worked("5", 144, "Find the point halfway between the endpoints.", [
      r`$M=((3+9)/2,(9+13)/2)$.`,
    ], "$(6,11)$."),
    worked("6", 144, "Use the midpoint formula for A and B.", [
      r`$M=((3+7)/2,(4+10)/2)$.`,
    ], "$(5,7)$."),
    worked("7", 144, "For the textbook grid method, the changes are 8 and 20.", [
      r`On a flat coordinate grid, $d=\sqrt{(20-12)^2+(-45-(-65))^2}=\sqrt{8^2+20^2}=4\sqrt{29}$.`,
      r`For a physical surface distance, let $\varphi_1=12^\circ$, $\varphi_2=20^\circ$, and $\Delta\lambda=20^\circ$. The spherical law of cosines gives $d=6371\arccos(\sin\varphi_1\sin\varphi_2+\cos\varphi_1\cos\varphi_2\cos\Delta\lambda)$ km, with the inverse cosine measured in radians.`,
    ], r`Textbook grid value $4\sqrt{29}\approx21.54$ coordinate units. The spherical surface estimate is $2{,}313\ \mathrm{km}$.`),
    worked("8", 144, "Use two lengths and two widths.", [
      r`The horizontal side length is $8-0=8$ and the vertical side length is $5-0=5$. Then $P=2(8+5)$.`,
    ], "26 units of fencing."),
    worked("9", 145, "Use signed longitudes in the coordinate differences.", [
      r`The flat-grid method gives $d=\sqrt{(50-40)^2+(-80-(-100))^2}=\sqrt{100+400}=10\sqrt5$.`,
      r`To convert the latitude and longitude to a physical great-circle distance, use $\varphi_1=40^\circ$, $\varphi_2=50^\circ$ and $\Delta\lambda=20^\circ$ in the spherical formula from Question 7.`,
    ], r`Textbook grid value $10\sqrt5\approx22.36$ coordinate units. The spherical surface estimate is $1{,}916\ \mathrm{km}$.`),
    worked("10", 145, "Read the rectangle sides from differences of equal-axis coordinates.", [
      r`The side lengths are $8-3=5$ and $6-1=5$. Then $P=2(5+5)$.`,
    ], "20 units."),
    worked("11", 145, "Use the length of AB and BC.", [
      r`$AB=5-0=5$ and $BC=3-0=3$. Then $P=2(5+3)$.`,
    ], "16 units of fencing."),
  ],
);

const trigIdentities = section(6, "Exercise 6.3", "Trigonometric Identities", 268,
  "Write $s=\\sin\\theta$ and $c=\\cos\\theta$. Use $s^2+c^2=1$. The identities below assume all denominators in the original expressions are nonzero.",
  [
    worked("1", 110, "Find a positive right-triangle side triple for each first-quadrant ratio.", [
      r`Using $o^2+a^2=h^2$, the triples $(o,a,h)$ are **(i)** $(2,\sqrt5,3)$, **(ii)** $(\sqrt7,3,4)$, **(iii)** $(1,2,\sqrt5)$, **(iv)** $(2\sqrt2,1,3)$, **(v)** $(\sqrt2,\sqrt3,\sqrt5)$.`,
      r`Read the remaining ratios from $\sin=o/h$, $\cos=a/h$, $\tan=o/a$, $\csc=h/o$, $\sec=h/a$, $\cot=a/o$. Skip the given ratio.`,
    ], [
      r`**(i)** $\cos=\sqrt5/3,\ \tan=2/\sqrt5,\ \csc=3/2,\ \sec=3/\sqrt5,\ \cot=\sqrt5/2$.`,
      r`**(ii)** $\sin=\sqrt7/4,\ \tan=\sqrt7/3,\ \csc=4/\sqrt7,\ \sec=4/3,\ \cot=3/\sqrt7$.`,
      r`**(iii)** $\sin=1/\sqrt5,\ \cos=2/\sqrt5,\ \csc=\sqrt5,\ \sec=\sqrt5/2,\ \cot=2$.`,
      r`**(iv)** $\sin=2\sqrt2/3,\ \cos=1/3,\ \tan=2\sqrt2,\ \csc=3/(2\sqrt2),\ \cot=1/(2\sqrt2)$.`,
      r`**(v)** $\sin=\sqrt{2/5},\ \cos=\sqrt{3/5},\ \tan=\sqrt{2/3},\ \csc=\sqrt{5/2},\ \sec=\sqrt{5/3}$.`,
    ].join("\n\n")),
    worked("2", 111, "Expand the square and regroup.", [
      r`$(s+c)^2=s^2+2sc+c^2=(s^2+c^2)+2sc$.`,
    ], r`$1+2sc$.`),
    worked("3", 111, "Use the definition of tangent.", [
      r`$\tan\theta=s/c$, so $1/\tan\theta=c/s$.`,
    ], r`$c/s$.`),
    worked("4", 111, "Dividing by a reciprocal is multiplication by the original ratio.", [
      r`$s/\csc\theta+c/\sec\theta=s^2+c^2$.`,
    ], "$1$."),
    worked("5", 111, "Replace sine squared.", [
      r`$c^2-s^2=c^2-(1-c^2)$.`,
    ], "$2c^2-1$."),
    worked("6", 111, "Replace cosine squared.", [
      r`$c^2-s^2=(1-s^2)-s^2$.`,
    ], "$1-2s^2$."),
    worked("7", 111, "Use the conjugate of the numerator.", [
      r`$\frac{1-s}{c}=\frac{(1-s)(1+s)}{c(1+s)}=\frac{1-s^2}{c(1+s)}=\frac{c^2}{c(1+s)}$.`,
    ], r`$\frac{c}{1+s}$.`),
    worked("8", 111, "Express secant and tangent with a common denominator.", [
      r`$(\sec\theta-\tan\theta)^2=(1-s)^2/c^2$. Substitute $c^2=(1-s)(1+s)$ and cancel.`,
    ], r`$\frac{1-s}{1+s}$.`),
    worked("9", 111, "Combine tangent and cotangent before squaring.", [
      r`$\tan\theta+\cot\theta=s/c+c/s=(s^2+c^2)/(sc)=1/(sc)$.`,
      r`Square to get $(1/c^2)(1/s^2)$.`,
    ], r`$\sec^2\theta\csc^2\theta$.`),
    worked("10", 111, "Use the fact that secant plus tangent and secant minus tangent are reciprocals.", [
      r`Set $u=\sec\theta+\tan\theta$. Since $(\sec\theta+\tan\theta)(\sec\theta-\tan\theta)=1$, the fraction is $(u-1)/(1-1/u)$.`,
      r`Write the denominator as $(u-1)/u$ and cancel $u-1$.`,
    ], r`$u=\tan\theta+\sec\theta$.`),
    worked("11", 111, "Factor the difference of cubes.", [
      r`$s^3-c^3=(s-c)(s^2+sc+c^2)$. Combine $s^2+c^2=1$.`,
    ], "$(s-c)(1+sc)$."),
    worked("12", 111, "Apply the difference-of-cubes identity using sine squared and cosine squared.", [
      r`$s^6-c^6=(s^2-c^2)(s^4+s^2c^2+c^4)$.`,
      r`$s^4+s^2c^2+c^4=(s^2+c^2)^2-s^2c^2=1-s^2c^2$.`,
    ], "$(s^2-c^2)(1-s^2c^2)$."),
  ],
);

const specialAngles = section(6, "Exercise 6.4", "Trigonometric Ratios of Special Angles", 268,
  "Use side ratios $1:\\sqrt3:2$ for a $30^\\circ$–$60^\\circ$–$90^\\circ$ triangle and $1:1:\\sqrt2$ for a $45^\\circ$–$45^\\circ$–$90^\\circ$ triangle.",
  [
    worked("1", 113, "Use exact ratios, converting π/6, π/3, and π/4 to degrees first.", [
      r`**(i)–(iv)** Read the sine, cosine, and tangents from the $30^\circ$ and $60^\circ$ triangle.`,
      r`**(v)–(x)** Take reciprocals for secant, cotangent and cosecant. The $\cos(\pi/3)$ and $\sin60^\circ$ parts use the basic ratios.`,
      r`**(xi)–(xii)** Each leg of the $45^\circ$ triangle is $1$ and its hypotenuse is $\sqrt2$.`,
    ], r`(i) $1/2$, (ii) $\sqrt3/2$, (iii) $1/\sqrt3$, (iv) $\sqrt3$, (v) $2$, (vi) $1/2$, (vii) $1/\sqrt3$, (viii) $\sqrt3/2$, (ix) $2/\sqrt3$, (x) $2$, (xi) $1/\sqrt2$, (xii) $1/\sqrt2$.`),
    worked("2", 113, "Substitute exact values before multiplying or adding.", [
      r`**(i)** $2(\sqrt3/2)(1/2)$. **(ii)** $2(\sqrt3/2)(1/2)$. **(iii)** $2/\sqrt2+2/\sqrt2$.`,
      r`**(iv)** $3/4+1/4$. **(v)** $\sqrt3/4-\sqrt3/4$. **(vi)** $3/4-1/4$.`,
      r`**(vii)** $\sqrt3/4+\sqrt3/4$. **(viii)** $(1/\sqrt3)(\sqrt3)+1$.`,
    ], r`(i) $\sqrt3/2$, (ii) $\sqrt3/2$, (iii) $2\sqrt2$, (iv) $1$, (v) $0$, (vi) $1/2$, (vii) $\sqrt3/2$, (viii) $2$.`, {
      note: "PECTAA excludes parts (vii) and (viii).",
      working: r`**(i)** $2(\sqrt3/2)(1/2)$. **(ii)** $2(\sqrt3/2)(1/2)$. **(iii)** $2/\sqrt2+2/\sqrt2$. **(iv)** $3/4+1/4$. **(v)** $\sqrt3/4-\sqrt3/4$. **(vi)** $3/4-1/4$.`,
      answer: r`(i) $\sqrt3/2$, (ii) $\sqrt3/2$, (iii) $2\sqrt2$, (iv) $1$, (v) $0$, (vi) $1/2$.`,
    }),
    worked("3", 113, "Both sine and cosine of 45° contribute the same factor.", [
      r`Factor out $1/\sqrt2$ in each expression. The resulting numerators are **(i)** $2-2$, **(ii)** $3+4$, and **(iii)** $5-3$.`,
    ], r`(i) $0$, (ii) $7/\sqrt2$, (iii) $\sqrt2$.`, {
      note: "PECTAA excludes part (iii).",
      working: r`Factor out $1/\sqrt2$. The remaining numerators are **(i)** $2-2$ and **(ii)** $3+4$.`,
      answer: r`(i) $0$, (ii) $7/\sqrt2$.`,
    }),
  ],
);

const rightTriangles = section(6, "Exercise 6.5", "Solution of a Triangle", 268,
  "In the textbook notation, the side named with a lowercase letter is opposite the matching angle. When $B=90^\\circ$, $b$ is the hypotenuse and $b^2=a^2+c^2$.",
  [
    worked("1", 116, "Identify the hypotenuse and the given leg in each drawing.", [
      r`**(i)** $x=4\tan30^\circ=4/\sqrt3$ and $z=4/\cos30^\circ=8/\sqrt3$.`,
      r`**(ii)** The $45^\circ$ legs are equal, so $x=\sqrt3$ and $z=\sqrt{3+3}=\sqrt6$.`,
      r`**(iii)** $x=2\cos60^\circ=1$ and $y=2\sin60^\circ=\sqrt3$.`,
      r`**(iv)** The $45^\circ$ legs are equal, so $x=4$ and $z=4\sqrt2$.`,
    ], r`(i) $(x,y,z)=(4/\sqrt3,4,8/\sqrt3)$, (ii) $(\sqrt3,\sqrt3,\sqrt6)$, (iii) $(1,\sqrt3,2)$, (iv) $(4,4,4\sqrt2)$, in centimetres.`),
    worked("2", 117, "Use the Pythagorean theorem and inverse tangent.", [
      r`**(i)** $b=\sqrt{3+13}=4$. $A=\tan^{-1}(\sqrt3/\sqrt{13})\approx25.66^\circ$, so $C\approx64.34^\circ$. The printed key gives $25.64^\circ$ and $64.36^\circ$.`,
      r`**(ii)** $b=\sqrt{16+16}=4\sqrt2$. Equal legs imply $A=C=45^\circ$.`,
    ], r`(i) $b=4\ \mathrm{cm}$, $A\approx25.66^\circ$, $C\approx64.34^\circ$. (ii) $b=4\sqrt2\ \mathrm{cm}$, $A=C=45^\circ$.`),
    worked("3", 117, "A diagonal forms a right triangle with two sides of the square.", [
      r`$d^2=60^2+60^2=7200$. Both diagonals have the same length.`,
    ], r`$60\sqrt2\ \mathrm{m}$ each.`),
    worked("4", 117, "Complete the missing angle and use a ratio that connects a known side to the required side.", [
      r`**(i)** $A=30^\circ$, $b=c/\sin60^\circ=6$, $a=b\sin30^\circ=3$.`,
      r`**(ii)** $A=45^\circ$, so $c=a=8$ and $b=8\sqrt2$.`,
      r`**(iii)** $b=\sqrt{12^2+6^2}=6\sqrt5$. $A=\tan^{-1}(12/6)\approx63.43^\circ$ and $C\approx26.57^\circ$.`,
      r`**(iv)** $C=30^\circ$, $b=4/\cos60^\circ=8$, $a=4\tan60^\circ=4\sqrt3$.`,
      r`**(v)** $C=60^\circ$, $b=4/\cos30^\circ=8/\sqrt3$, $a=4\tan30^\circ=4/\sqrt3$.`,
      r`**(vi)** $c=\sqrt{10^2-6^2}=8$. $A=\sin^{-1}(6/10)\approx36.87^\circ$, $C\approx53.13^\circ$.`,
    ], "The missing sides in centimetres and angles in degrees are shown for each part above."),
    worked("5", 117, "The canal width is the perpendicular leg PR.", [
      r`$PR=\sqrt{13^2-5^2}=12\ \mathrm{m}$. At $Q$, $\tan\angle PQR=12/5$. Use radian mode for the inverse tangent.`,
    ], r`$12\ \mathrm{m}$ and $\angle PQR\approx1.18$ radians.`),
    worked("6", 117, "The diagonal BD appears in both right triangles.", [
      r`In $ABD$, $BD^2=17^2-10^2=189$. In $BCD$, $x^2=BD^2-8^2=125$.`,
    ], r`$x=5\sqrt5\ \mathrm{cm}$.`),
    worked("7", 117, "The ladder is the hypotenuse of length 8 m.", [
      r`The height reached is $h=\sqrt{8^2-2^2}=\sqrt{60}$.`,
    ], r`$2\sqrt{15}\ \mathrm{m}\approx7.75\ \mathrm{m}$.`),
    worked("8", 118, "Write the Pythagorean equation and factor after expanding.", [
      r`$x^2+(x+7)^2=(x+9)^2$ reduces to $x^2-4x-32=0$.`,
      r`$(x-8)(x+4)=0$. Side lengths are positive, so choose $8$.`,
    ], r`$x=8\ \mathrm{m}$.`),
    worked("9", 118, "Use the Pythagorean theorem in the marked right triangles.", [
      r`**(i)** $x=\sqrt{20^2-12^2}=\sqrt{256}=16$.`,
      r`**(ii)** $BD=\sqrt{5^2-4^2}=3$. Since $AB=BC=4$, $AD=\sqrt{4^2+3^2}=5$.`,
    ], r`(i) $16\ \mathrm{cm}$, (ii) $5\ \mathrm{cm}$.`),
  ],
);
rightTriangles.answerEndPage = 269;

const reviewSix = section(6, "Review Exercise 6", "Trigonometry", 269,
  "Use degrees for angle-of-elevation calculations. In the identity proofs, write $s=\\sin\\theta$, $c=\\cos\\theta$, and work where every original denominator is nonzero.",
  [
    worked("1", 120, "Evaluate each option with the appropriate ratio, identity, or angle conversion.", [
      r`**(i)** $\tan^{-1}(2)\approx1.107$ radians. **(ii)** $13\sin30^\circ=6.5$. **(iii)** $50\tan45^\circ=50$.`,
      r`**(iv)** $\sec^2\theta-\tan^2\theta=1$. **(v)** $\cos^2\theta=1-(3/5)^2=16/25$. **(vi)** $5(180)/24=37.5$.`,
      r`**(vii)** $292.5\pi/180=1.625\pi$. **(viii)** $\cos(\pi/2-\theta)=\sin\theta$. **(ix)** $\sin60^\circ=\sqrt3/2$. **(x)** $c^2+s^2=1$ at every real angle.`,
    ], "(i) d, (ii) a, (iii) a, (iv) b, (v) c, (vi) b, (vii) d, (viii) a, (ix) d, (x) a.", {
      note: "PECTAA excludes part (iii).",
      working: r`**(i)** $\tan^{-1}(2)\approx1.107$ radians. **(ii)** $13\sin30^\circ=6.5$. **(iv)** $\sec^2\theta-\tan^2\theta=1$. **(v)** $\cos^2\theta=16/25$. **(vi)** $5(180)/24=37.5$. **(vii)** $292.5\pi/180=1.625\pi$. **(viii)** $\cos(\pi/2-\theta)=\sin\theta$. **(ix)** $\sin60^\circ=\sqrt3/2$. **(x)** $\cos^2\theta+\sin^2\theta=1$.`,
      answer: "(i) d, (ii) a, (iv) b, (v) c, (vi) b, (vii) d, (viii) a, (ix) d, (x) a.",
    }),
    worked("2", 122, "Convert minutes to degrees before multiplying by π/180.", [
      r`**(a)** $255^\circ$, $75.75^\circ$, and $142.5^\circ$, multiplied by $\pi/180$, give $17\pi/12$, $101\pi/240$, and $19\pi/24$.`,
      r`**(b)** Multiply the radian coefficients by 180 to obtain $127.5^\circ$, $105^\circ$, $123.75^\circ$. Multiply the fractional degrees by 60 to get minutes.`,
    ], r`(a) $17\pi/12,\ 101\pi/240,\ 19\pi/24$ rad. (b) $127^\circ30^\prime,\ 105^\circ,\ 123^\circ45^\prime$.`),
    worked("3", 122, "Rewrite reciprocal and quotient ratios in terms of sine and cosine.", [
      r`**(i)** Multiply $s/(1-c)$ by $(1+c)/(1+c)$ and replace $1-c^2$ with $s^2$. This gives $(1+c)/s$.`,
      r`**(ii)** $s(1/s-s)=1-s^2=c^2=1/\sec^2\theta$.`,
      r`**(iii)** Multiply numerator and denominator by $sc$ to get $(c-s)/(c+s)$. Divide by $c$ to obtain $(1-\tan\theta)/(1+\tan\theta)$.`,
      r`**(iv)** $s/c+c/s=(s^2+c^2)/(sc)=1/(sc)$.`,
      r`**(v)** Use denominator $(c-s)(c+s)=c^2-s^2=1-2s^2$. The numerator $(c+s)^2+(c-s)^2=2(c^2+s^2)=2$.`,
      r`**(vi)** $(1+c)/(1-c)=(1+c)^2/(1-c^2)=((1+c)/s)^2=(\csc\theta+\cot\theta)^2$.`,
    ], "All six identities follow on their common domains.", {
      note: "PECTAA excludes parts (iii)–(vi).",
      working: r`Write $s=\sin\theta$ and $c=\cos\theta$. **(i)** Multiply $s/(1-c)$ by $(1+c)/(1+c)$ and replace $1-c^2$ with $s^2$ to get $(1+c)/s$. **(ii)** $s(1/s-s)=1-s^2=c^2=1/\sec^2\theta$.`,
      answer: "Parts (i) and (ii) hold wherever the original expressions are defined.",
    }),
    worked("4", 122, "From tangent, take the opposite leg as 3 and the adjacent leg as √2.", [
      r`The hypotenuse is $\sqrt{3^2+(\sqrt2)^2}=\sqrt{11}$. All ratios are positive in the first quadrant.`,
    ], r`$\sin=3/\sqrt{11},\ \cos=\sqrt{2/11},\ \csc=\sqrt{11}/3,\ \sec=\sqrt{11/2},\ \cot=\sqrt2/3$.`),
    worked("5", 122, "Use tangent because the height and horizontal distance are legs.", [
      r`$\tan28^\circ=30/d$, so $d=30/\tan28^\circ$.`,
    ], r`Approximately $56.42\ \mathrm{m}$.`),
    worked("6", 122, "The ladder is the hypotenuse and the height is opposite the angle.", [
      r`$h=10\sin65^\circ$.`,
    ], r`Approximately $9.06\ \mathrm{m}$.`),
  ],
);

const reviewSeven = section(7, "Review Exercise 7", "Coordinate Geometry", 270,
  "Compare slopes and coordinate differences before choosing a line form. Every point used in a line equation must satisfy the same equation.",
  [
    worked("1", 145, "Match each form to its defining quantities.", [
      r`**(i)** Slope and intercept appear in $y=mx+c$. **(ii)** Parallel nonvertical lines have equal slopes. **(iii)** Slopes with product $-1$ are perpendicular.`,
      r`**(iv)** $d=\sqrt{3^2+4^2}=5$. **(v)** $M=((-2+6)/2,(4-2)/2)=(2,1)$. **(vi)** $m=(5-2)/(4-1)=1$ and $c=2-1=1$.`,
      r`**(vii)** $y-y_1=m(x-x_1)$ uses one point and a slope. **(viii)** $3y=-2x+6$ gives $y=-2x/3+2$.`,
      r`**(ix)** Divide both displacements by the corresponding components of the unit direction vector. **(x)** The normal form is $x\cos\alpha+y\sin\alpha=p$.`,
    ], "(i) c, (ii) a, (iii) b, (iv) a, (v) b, (vi) a, (vii) b, (viii) a, (ix) c, (x) d."),
    worked("2", 146, "Use the distance formula.", [r`$d=\sqrt{(7-2)^2+(8-3)^2}=\sqrt{50}$.`], r`$5\sqrt2$ units.`),
    worked("3", 146, "Average the corresponding coordinates.", [r`$M=((4-6)/2,(-2+3)/2)$.`], "$(-1,1/2)$."),
    worked("4", 146, "Gradient is rise divided by run.", [r`$m=(6-2)/(4-1)$.`], "$4/3$."),
    worked("5", 146, "Find the slope using both points, then the intercept using either one.", [
      r`$m=(11-7)/(5-3)=2$. Substitute $(3,7)$ into $y=2x+c$: $7=6+c$, so $c=1$.`,
    ], "$y=2x+1$."),
    worked("6", 146, "Two parallel nonvertical lines have the same rise per unit of run.", [r`The second line has the first line’s gradient $2/3$.`], "$2/3$."),
    worked("7", 146, "Keep the signs when finding the coordinate differences.", [r`$d=\sqrt{(8-12)^2+(-4-5)^2}=\sqrt{16+81}$.`], r`$\sqrt{97}\approx9.85$ units.`),
    worked("8", 146, "Calculate the midpoint separately in each coordinate.", ["$M=((2+10)/2,(3+7)/2)$."], "$(6,5)$."),
    worked("9", 146, "The horizontal change is 8 and the vertical change is 12.", [
      r`$m=12/8=3/2$. $d=\sqrt{8^2+12^2}=\sqrt{208}=4\sqrt{13}$.`,
    ], r`Gradient $3/2$, distance $4\sqrt{13}\approx14.42$ units.`),
    worked("10", 146, "Check whether the given points fit the stated slope and intercept.", [
      r`**(a)** The stated slope and intercept give $y=-3x+2$.`,
      r`**(b)** The specified point $(1,2)$ gives $y-2=-3(x-1)$, or $y=-3x+5$. **(c)** The two specified points give $(y-2)/(-7-2)=(x-1)/(4-1)$, which is also $y=-3x+5$. The book supplies different lines for (a) and for (b)–(c).`,
      r`**(d)** On the stated line from (a), the intercepts are $2/3$ and $2$, so $x/(2/3)+y/2=1$.`,
      r`**(e)** Use $(0,2)$ and the direction $(1,-3)$ to get $x/1=(y-2)/(-3)$. For unit direction components, $x/(1/\sqrt{10})=(y-2)/(-3/\sqrt{10})$.`,
      r`**(f)** Divide $3x+y=2$ by $\sqrt{10}$ to get $(3/\sqrt{10})x+(1/\sqrt{10})y=2/\sqrt{10}$. The normal angle is approximately $18.43^\circ$.`,
    ], r`Parts (a), (d), (e), and (f) describe $y=-3x+2$. Parts (b) and (c) use the book’s specified points and describe $y=-3x+5$.`),
  ],
);

function graph(yLabel: string, start: number, end: number, f: (x: number) => number, xLabel = "x", comparison?: { labels: [string, string]; evaluate: (x: number) => number }) {
  const sample = (evaluate: (x: number) => number) => Array.from({ length: 31 }, (_, i) => {
    const x = start + (end - start) * i / 30;
    return [Number(x.toFixed(3)), Number(evaluate(x).toFixed(3))];
  });
  const data = { xLabel, yLabel, points: sample(f), ...(comparison && { labels: comparison.labels, second: sample(comparison.evaluate) }) };
  const fence = String.fromCharCode(96).repeat(3);
  return "\n\n" + fence + "plot\n" + JSON.stringify(data) + "\n" + fence;
}

const plottingFunctions = section(10, "Exercise 10.1", "Functions and their Graphs", 271,
  "Plot intercepts and a few check points, then connect them in the correct shape. Keep the branches separate wherever the function is undefined.",
  [
    worked("1", 192, "Two distinct points determine each straight line.", [
      r`**(i)** $(0,-5)$ and $(2,1)$ give slope $3$. **(ii)** $(0,8)$ and $(4,0)$ give slope $-2$. **(iii)** $(0,-1)$ and $(2,0)$ give slope $1/2$.`,
    ], "Extend each straight line through its two points." +
      graph("(i) y = 3x − 5", -2, 4, x => 3*x-5) +
      graph("(ii) y = −2x + 8", -2, 6, x => -2*x+8) +
      graph("(iii) y = x/2 − 1", -2, 4, x => x/2-1)),
    worked("2", 192, "Factor to locate the zeros. Use the vertex to guide each parabola.", [
      r`**(i)** $(x+3)(x+1)(x-2)$, so plot zeros at $-3,-1,2$ and the intercept $(0,-6)$. Use $-3.5\le x\le2.5$.`,
      r`**(ii)** $(x+2)(x-1)$ gives zeros $-2,1$. The symmetry line is $x=-1/2$, with vertex $(-1/2,-9/4)$.`,
      r`**(iii)** $x(x+1)(x+2)$ has zeros $-2,-1,0$. The values at $x=-1.5$ and $x=-0.5$ are $3/8$ and $-3/8$, respectively.`,
      r`**(iv)** $(5x+3)(x-1)$ gives zeros $-3/5,1$. The symmetry line is $x=1/5$ and the vertex is $(1/5,-16/5)$.`,
    ], "The two parabolas open upward. Draw the cubics only over the specified intervals." +
      graph("(i) cubic", -3.5, 2.5, x => (x+3)*(x+1)*(x-2)) +
      graph("(ii) y = x² + x − 2", -3, 2, x => x*x+x-2) +
      graph("(iii) cubic", -2.5, 0.5, x => x*(x+1)*(x+2)) +
      graph("(iv) y = 5x² − 2x − 3", -1.4, 1.8, x => 5*x*x-2*x-3)),
    worked("3", 192, "Find the domain and asymptotes before joining any points.", [
      r`**(i)** $4^x$ passes through $(-1,1/4),(0,1),(1,4)$ and increases. **(ii)** $5^{-x}$ passes through $(-1,5),(0,1),(1,1/5)$ and decreases. Both have horizontal asymptote $y=0$.`,
      r`**(iii)** $1/(x-3)$ has asymptotes $x=3,y=0$ and contains $(2,-1),(4,1)$. **(iv)** $2/x+3$ has asymptotes $x=0,y=3$ and contains $(-1,1),(1,5)$.`,
      r`**(v)** $\sqrt x$ has $x\ge0$ and contains $(0,0),(1,1),(4,2),(9,3)$. **(vi)** $3\sqrt[3]x$ extends through $(-8,-6),(0,0),(8,6)$.`,
      r`**(vii)** $2/x^2$ has two positive branches, includes $(\pm1,2)$ and $(\pm2,1/2)$, and has asymptotes $x=0,y=0$.`,
    ], "Use the points and asymptotes above for each graph. The reciprocal branches are shown separately to preserve the gaps." +
      graph("(i) y = 4ˣ", -2, 2, x => 4**x) +
      graph("(ii) y = 5⁻ˣ", -2, 2, x => 5**(-x)) +
      graph("(iii) x < 3", -2, 2.75, x => 1/(x-3)) + graph("(iii) x > 3", 3.25, 8, x => 1/(x-3)) +
      graph("(iv) x < 0", -5, -0.25, x => 2/x+3) + graph("(iv) x > 0", 0.25, 5, x => 2/x+3) +
      graph("(v) square root", 0, 9, Math.sqrt) + graph("(vi) cube root", -8, 8, x => 3*Math.cbrt(x)) +
      graph("(vii) x < 0", -4, -0.4, x => 2/(x*x)) + graph("(vii) x > 0", 0.4, 4, x => 2/(x*x))),
  ],
);
plottingFunctions.answerEndPage = 273;

const appliedFunctions = section(10, "Exercise 10.2", "Exponential Growth or Decay of a Practical Phenomenon through its Graph", 273,
  "A tangent shows the instantaneous gradient of a curve. The break-even point of two lines is where revenue equals cost. Label the variables and use the stated domain when plotting.",
  [
    worked("1", 197, "Draw the parabola through the five integer input values before drawing the tangent.", [
      r`For $x=-1,0,1,2,3$, the curve gives $y=9,3,1,3,9$. Its vertex is $(1,1)$.`,
      r`Near $x=2$, $f(2+h)=3+4h+2h^2$. The nearby secant gradient is $4+2h$, approaching $4$. Draw a line through $(2,3)$ with rise $4$ for every unit of run.`,
    ], "Gradient $4$. Tangent $y=4x-5$." + graph("y", -1, 3, x => 2*x*x-4*x+3, "x", { labels: ["Parabola", "Tangent"], evaluate: x => 4*x-5 })),
    worked("2", 197, "Use points on both sides of x = 1 to sketch the parabola.", [
      r`$y=3x^2+x+1$ contains $(-2,11),(-1,3),(0,1),(1,5),(2,15)$.`,
      r`$f(1+h)=5+7h+3h^2$, so the nearby secant gradient $7+3h$ approaches $7$. Use $(1,5)$ and $(2,12)$ to draw the tangent.`,
    ], "Gradient $7$. Tangent $y=7x-2$." + graph("y", -2, 2, x => 3*x*x+x+1, "x", { labels: ["Parabola", "Tangent"], evaluate: x => 7*x-2 })),
    worked("3", 197, "Count years from 2016. The exponent is negative.", [
      r`**(a)** Plot $S=1000e^{-t}$ on $0\le t\le9$. It starts at $(0,1000)$ and falls towards zero.`,
      r`**(b)** $2019$ corresponds to $t=3$, so $S=1000e^{-3}\approx49.79$. $2023$ corresponds to $t=7$, so $S=1000e^{-7}\approx0.912$.`,
    ], "About 50 students in 2019 and 1 in 2023 under the given model." + graph("Students", 0, 9, t => 1000*Math.exp(-t), "Years after 2016")),
    worked("4", 197, "Draw both straight lines through their values at Q = 0 and Q = 300.", [
      r`Demand passes through $(0,400)$ and $(300,-1100)$. Supply passes through $(0,24)$ and $(300,924)$.`,
      r`On the same axes the lines cross at $400-5Q=3Q+24$, so $Q=47$ and $P=165$.`,
    ], "Demand slopes downward and supply slopes upward. The intersection is $(47,165)$." +
      graph("Price", 0, 300, x => 400-5*x, "Quantity", { labels: ["Demand", "Supply"], evaluate: x => 3*x+24 })),
    worked("5", 197, "Read the starting salary from the intercept and the yearly change from the slope.", [
      r`$S(0)=45000$ and $S(5)=67500$. Join the two endpoints on $0\le x\le5$.`,
    ], "Starts at Rs. 45,000 and increases by Rs. 4,500 per year, reaching Rs. 67,500 after five years." +
      graph("Salary (Rs.)", 0, 5, x => 45000+4500*x, "Years")),
    worked("6", 197, "Set the functions equal, then subtract cost from revenue at 250.", [
      r`**(a)** $1200+20x=50x$ gives $x=40$. Both functions give Rs. $2000$.`,
      r`**(b)** At $250$, revenue is Rs. $12500$ and cost is Rs. $6200$.`,
      r`**(c)** Plot the cost line through $(0,1200),(40,2000)$ and the revenue line through $(0,0),(40,2000)$ on the same axes.`,
    ], "Break-even $(40,2000)$. Profit at 250 bags is Rs. 6,300." +
      graph("Rupees", 0, 75, x => 1200+20*x, "Bags", { labels: ["Cost", "Revenue"], evaluate: x => 50*x })),
    worked("7", 197, "Use the profit function given directly in the problem.", [
      r`The line $p=10x-70$ passes through $(0,-70)$ and $(7,0)$. For $500$ copies, $p=5000-70$.`,
    ], "Profit Rs. 4,930." + graph("Profit (Rs.)", 0, 500, x => 10*x-70, "Copies")),
    worked("8", 197, "Check the requested input against the model’s stated domain.", [
      r`On $0\le x\le150$ the curve passes through $(0,1500),(50,2500),(100,4500),(150,7500)$.`,
      r`$200$ lies outside the stated interval. If the same formula is extrapolated, $1500+10(200)+0.2(200)^2=11500$.`,
    ], "The given model ends at 150 shirts. Extrapolating it to 200 gives Rs. 11,500." +
      graph("Cost (Rs.)", 0, 150, x => 1500+10*x+0.2*x*x, "Shirts")),
  ],
);
appliedFunctions.answerEndPage = 274;

const reviewTen = section(10, "Review Exercise 10", "Graphs of Functions", 274,
  "Use a table of test points for each curve. Mark intercepts, vertices and intersections to guide the sketch.",
  [
    worked("1", 198, "Use intercepts, signs, and the place where the variable occurs.", [
      r`**(i)** $x=5$ is vertical. **(ii)** The coefficient of $x$ is $5$. **(iii)** $y(0)=-1$. **(iv)** $x^3=0$ only at $0$.`,
      r`**(v)** The base $3$ is greater than one. **(vi)** The negative squared coefficient opens downward. **(vii)** The positive squared coefficient opens upward.`,
      r`**(viii)** The variable is in the exponent of $5^x$. **(ix)** $2/x$ is reciprocal. **(x)** The largest power in $-3x^3+7$ is $3$.`,
    ], "(i) d, (ii) c, (iii) c, (iv) a, (v) a, (vi) b, (vii) a, (viii) d, (ix) b, (x) b."),
    worked("2", 198, "Sketch both behaviours without crossing an asymptote.", [
      r`**(i)** For $x=-2,0,2,4$, the values of $3^{-x}$ are $9,1,1/9,1/81$.`,
      r`**(ii)** For $x=-2,-1,1,2$, the values of $2/x$ are $-1,-2,2,1$. This function excludes $0$.`,
    ], "The first curve decays towards zero. The reciprocal curve has asymptotes $x=0$ and $y=0$." +
      graph("(i) y = 3⁻ˣ", -2, 4, x => 3**(-x)) +
      graph("(ii) x < 0", -4, -0.3, x => 2/x) + graph("(ii) x > 0", 0.3, 4, x => 2/x)),
    worked("3", 199, "Calculate the exponential term first and subtract it from one.", [
      r`**(a)** The function starts at zero and increases towards $200000$. Plot it from $t=0$ to $t=50$.`,
      r`**(b)** $200000(1-e^{-0.25})\approx44239.84$ and $200000(1-e^{-1.75})\approx165245.21$.`,
    ], "About 44,240 magazines at week 5 and 165,245 at week 35." +
      graph("Sales", 0, 50, x => 200000*(1-Math.exp(-0.05*x)), "Weeks")),
    worked("4", 199, "The same values of x² serve both parabolas.", [
      r`**(i)** $y=x^2-3$ has vertex $(0,-3)$ and zeros at $x=\pm\sqrt3$. **(ii)** $y=15-x^2$ has vertex $(0,15)$ and zeros at $x=\pm\sqrt{15}$.`,
    ], "The first opens upward and the second downward. Both are symmetric about $x=0$." +
      graph("(i) y = x² − 3", -5, 5, x => x*x-3) + graph("(ii) y = 15 − x²", -5, 5, x => 15-x*x)),
    worked("5", 199, "Read the zeros directly from the three factors.", [
      r`The zeros are $x=-4,1,3$. The $y$-intercept is $6$. At the ends of the interval, $y(-5)=-24$ and $y(4)=12$.`,
    ], "Draw a smooth cubic through these points on the given interval." +
      graph("Cubic", -5, 4, x => (x+4)*(x-1)*(x-3)/2)),
    worked("6", 199, "Complete the square to find the demand curve’s vertex.", [
      r`$P_s=Q^2+5$ has vertex $(0,5)$. $P_d=(Q-5)^2-25$ has vertex $(5,-25)$.`,
      r`Their intersection satisfies $Q^2+5=Q^2-10Q$, hence $Q=-1/2$ and $P=21/4$. Both curves open up.`,
    ], "Sketch both parabolas from $Q=-20$ to $Q=20$, using the two vertices and the intersection." +
      graph("Price", -20, 20, x => x*x+5, "Quantity", { labels: ["Supply", "Demand"], evaluate: x => x*x-10*x })),
    worked("7", 199, "Subtract the variable cost per unit from the selling price.", [
      r`At break-even, $60000+250x=1200x$, so $x=60000/950=1200/19$. Both lines then have value $1440000/19$.`,
      r`Plot cost through $(0,60000)$ and $(100,85000)$, and revenue through $(0,0)$ and $(100,120000)$ on the same axes.`,
      r`At 100 units the difference is $120000-85000=35000$.`,
    ], "The lines cross at about $(63.16,75789.47)$. For whole televisions, 64 is the first profitable quantity. At 100 the profit is Rs. 35,000." +
      graph("Rupees", 0, 100, x => 60000+250*x, "Televisions", { labels: ["Cost", "Revenue"], evaluate: x => 1200*x })),
  ],
);
reviewTen.answerEndPage = 275;

const constructTriangles = section(11, "Exercise 11.1", "Construction of Triangles", undefined,
  "Use a ruler and compass for lengths and arcs. Use a protractor to mark the assigned angles. Leave the construction marks visible. The printed key does not supply worked steps for this exercise.",
  [
    worked("1", 207, "The perpendicular bisectors meet at a point equidistant from all three vertices.", [
      r`**(i)** Draw $AB=5$ cm. Draw an arc of radius 7 cm from $A$ and one of radius 6 cm from $B$. Name the chosen intersection $C$ and join it to $A,B$.`,
      r`**(ii)** Draw $BA=7.1$ cm. At $B$ mark $135^\circ$ from ray $BA$ and measure $BC=6.5$ cm on the new ray. Join $A$ to $C$.`,
      r`For each triangle, construct the perpendicular bisectors of $AB$ and $BC$ with equal-radius arcs from the endpoints of each side. Label the intersection $O$. Then $OA=OB=OC$, so the perpendicular bisector of $AC$ also passes through $O$.`,
    ], "Both triangles have concurrent perpendicular bisectors. In (ii), the circumcentre lies outside the obtuse triangle."),
    worked("2", 207, "A median joins a vertex to the midpoint of the opposite side.", [
      r`**(i)** Draw $LM=4.9$ cm. From $L$ mark a ray at $51^\circ$ to $LM$ and from $M$ a ray at $38^\circ$ to $ML$, on the same side. Their intersection is $N$.`,
      r`**(ii)** Draw $NM=4.8$ cm and a ray from $N$ at $30^\circ$ to $NM$. Draw a circle of radius 8.1 cm about $M$. Its forward intersection with the ray is $L$.`,
      r`Find the midpoint of each side using its perpendicular bisector. Join each midpoint to the opposite vertex. The common point is the centroid $G$. Check that the vertex-to-$G$ part of each median is twice the $G$-to-midpoint part.`,
    ], "The three medians meet at the centroid in each construction."),
    worked("3", 207, "Check the angle sum before attempting part (ii).", [
      r`**(i)** Draw $AB=4.5$ cm. Make a $45^\circ$ ray from $A$ and mark $C$ at 5.3 cm on it. Join $BC$.`,
      r`Bisect angles $A$ and $B$ by drawing equal arcs from points marked the same distance from each vertex on its arms. Their bisectors meet at $I$. Equal perpendicular distances from $I$ to the three sides show that the bisector of $C$ also passes through $I$.`,
      r`**(ii)** The two given angles add to $150^\circ+60^\circ=210^\circ$, greater than $180^\circ$.`,
    ], "In (i) the three bisectors meet at the incentre. The measurements in (ii) cannot form a triangle."),
    worked("4", 207, "An altitude runs from a vertex perpendicular to the opposite side.", [
      r`Draw $ED=4.8$ cm, mark a ray at $45^\circ$ from $E$, and set $EF=4$ cm on the ray. Join $DF$.`,
      r`Drop perpendiculars from $D$ to $EF$ and from $F$ to $DE$. Label their intersection $H$. Drop a third perpendicular from $E$ to $DF$ and verify it passes through $H$.`,
    ], "The orthocentre is the interior point $H$ where the three altitudes meet."),
    worked("5", 207, "The circle may cross the angle ray twice when its radius is shorter than the known base but longer than the perpendicular distance to the ray.", [
      r`**(i)** Draw $BC=5$ cm and the $62^\circ$ ray from $B$. Draw the circle about $C$ with radius 4.7 cm. The perpendicular distance is $5\sin62^\circ\approx4.41<4.7<5$. Both circle intersections lie on the ray and each gives a vertex $D$.`,
      r`**(ii)** Draw $ML=6$ cm and the $42^\circ$ ray from $M$. Draw a circle about $L$ with radius 5 cm. The perpendicular distance is $6\sin42^\circ\approx4.01<5<6$. Both circle intersections lie on the ray and each gives a vertex $N$.`,
    ], "Both parts have two possible triangles on the chosen side of the base."),
  ],
);
const loci = section(11, "Exercise 11.2", "Loci and Construction", undefined,
  "With two conditions, draw both loci and take their intersection. Distances to lines or segments are the shortest distances. The printed key does not supply worked steps for this exercise.",
  [
    worked("1", 212, "A fixed distance from one point gives a circle.", ["Mark $A,B$ 8.2 cm apart. Open the compass to 5 cm, place it at $A$, and draw a full circle."], "Circle with centre $A$ and radius 5 cm."),
    worked("2", 212, "A finite segment has rounded ends in its offset locus.", ["Draw $CD=5.7$ cm. Use perpendiculars at $C$ and $D$ to mark offsets of 2.2 cm on both sides.", "Connect the offset marks on each side with a parallel segment. Join the ends with outward semicircles of radius 2.2 cm centred at $C$ and $D$."], "A closed curve of two parallel segments and two semicircles."),
    worked("3", 212, "Inside the angle, equal distance to its two arms means an angle bisector.", [
      r`Mark $\angle ABC=105^\circ$. With the compass at $B$, strike both arms. From those marks, draw equal-radius arcs meeting inside the angle. Draw a ray from $B$ through their intersection.`,
    ], r`The internal bisector makes $52.5^\circ$ with each arm. If considering the full intersecting lines, include the external bisector of the straight lines as well.`),
    worked("4", 212, "Take equal compass radii greater than half the segment.", [
      "Draw $EF=5.4$ cm. Draw arcs centred at $E,F$ with the same radius greater than 2.7 cm. Draw the line through the two arc intersections.",
    ], "Perpendicular bisector of $EF$, crossing it 2.7 cm from each end."),
    worked("5", 212, "Each city gives a circle. A valid point lies on both circles and on the island.", [
      "At 1 cm per km, mark $A,B$ 8 cm apart. Draw circles of radii 6.8 cm from $A$ and 7.3 cm from $B$. Mark their intersections and keep any cross that lies on the island.",
    ], "Two geometric candidates. The island outline determines which candidates are on land."),
    worked("6", 212, "First build the triangle from two sides and the included angle.", [
      r`Draw $DC=7.6$ cm. At $D$ draw a $45^\circ$ ray from $DC$ and set $DE=5.9$ cm. Join $CE$.`,
      r`**(a)** Draw the perpendicular bisector of $CD$. **(b)** Draw the internal bisector of $\angle DCE$. **(c)** Label the crossing $X$ and verify $XC=XD$ and equal perpendicular distances from $X$ to the two sides through $C$.`,
    ], "The intersection of the perpendicular bisector and the internal angle bisector is $X$."),
    worked("7", 212, "Compare the circle radius with the distance from L to the perpendicular bisector.", [
      r`Draw $LM=7$ cm and meet the $70^\circ$ ray from $L$ with the $45^\circ$ ray from $M$ on the same side to locate $N$.`,
      r`Draw the perpendicular bisector of $LM$ and a circle of radius 3 cm about $L$. The bisector is at least $7/2=3.5$ cm from $L$, so these loci do not meet.`,
    ], "There is no point satisfying both printed distance conditions."),
    worked("8", 212, "The common point is on the angle bisector at R.", [
      r`Draw $RS=6.8$ cm, erect a perpendicular at $S$, and measure $ST=7.5$ cm. Join $RT$.`,
      r`Draw the internal bisector of $\angle SRT$ and a circle of radius 4.5 cm centred at $R$. Mark where the forward bisector crosses the circle.`,
    ], "The single intersection on the internal bisector is the required point."),
    worked("9", 212, "Check the gap between W and the locus 2 cm from UV.", [
      r`Draw $UV=7.2$ cm and turn right angles at $U,V$ to construct the rectangle with height $5.6$ cm. Draw the 2 cm offset locus of the segment $UV$ and a circle of radius 3.5 cm centred at $W$.`,
      r`Every point on the first locus is at least $5.6-2=3.6$ cm from $W$ by the triangle inequality. The radius $3.5$ cm is smaller.`,
    ], "The individual loci can be drawn, but they have no common point for the printed measurements."),
    worked("10", 212, "Navigation requires equal distances, not a specified distance.", [
      r`Draw $AB$ and use equal arcs from $A$ and $B$ to locate its perpendicular bisector. For every $P$ on this bisector, $PA=PB$.`,
    ], "Perpendicular bisector of $AB$."),
    worked("11", 212, "Distinguish the exact boundary from the whole area within the boundary.", [
      "Choose a map scale, for example 1 cm for 10 km. Draw a circle around the infection source using a 1 cm map radius.",
    ], "A 10 km-radius circle is the locus. The disk including its boundary is the area within 10 km."),
    worked("12", 213, "Convert 24 km to the map length and intersect the corresponding loci.", [
      r`On the island map draw the radius $24/10=2.4$ cm circle about $A$. Draw the perpendicular bisector of $BC$.`,
      r`Mark any intersections that lie on the island. Depending on the map arrangement, there may be zero, one, or two marks.`,
    ], "Possible treasure locations are the on-island intersections of the circle and perpendicular bisector."),
    worked("13", 213, "The distance range from the banana tree forms an annulus.", [
      r`At the stated scale, draw $AB=9$ cm, where $A$ is the apple tree and $B$ the banana tree. Draw the circle about $A$ with radius 6.4 cm.`,
      r`Draw circles about $B$ of radii 5.4 and 8.2 cm. Keep the portions of the apple-centred circle between the two banana-centred curves.`,
    ], "Two symmetric arcs, one on each side of $AB$. Include the endpoints only if the distance limits are treated as inclusive."),
  ],
);
const reviewEleven = section(11, "Review Exercise 11", "Loci and Construction", 276,
  "The key lists the multiple-choice answers. The construction steps below use the textbook’s scales and measurements.",
  [
    worked("1", 213, "Choose the correct definition or construction condition.", [
      r`**(i)** The triangle inequality is strict. **(ii)** An equilateral triangle has at least two equal sides. **(iii)** If two angles sum to less than $90^\circ$, the third exceeds $90^\circ$.`,
      r`**(iv)** A median joins a vertex to a side midpoint. **(v)** The angle bisectors are concurrent at the incentre. **(vi)** A fixed distance from a point defines a circle.`,
      r`**(vii)** Equal distances to two points define their perpendicular bisector. **(viii)** A fixed distance from a line gives two parallels. **(ix)** Equal distances to intersecting lines give their angle bisectors. **(x)** The boundary of the region is the circle of radius 2 km.`,
    ], "(i) b, (ii) a, (iii) c, (iv) a, (v) a, (vi) a, (vii) b, (viii) d, (ix) c, (x) c.", {
      note: "PECTAA excludes part (x).",
      working: "Apply the strict triangle inequality and use the 180° sum for triangle angles. A median joins a vertex to a side midpoint. Angle bisectors meet at the incentre. A fixed distance from a point gives a circle. Equal distances to two points give their perpendicular bisector. A fixed distance from a line gives two parallels, and equal distances to two intersecting lines give their angle bisectors.",
      answer: "(i) b, (ii) a, (iii) c, (iv) a, (v) a, (vi) a, (vii) b, (viii) d, (ix) c.",
    }),
    worked("2", 214, "The 10 cm side is the hypotenuse.", [
      r`Draw a 6 cm segment. Erect a perpendicular at one endpoint and mark 8 cm along it. Join the free endpoints. The third side is $\sqrt{6^2+8^2}=10$ cm.`,
    ], "Right triangle with legs 6 cm and 8 cm and hypotenuse 10 cm."),
    worked("3", 214, "Start with the side between the two known angles.", [
      r`Draw $AB=5.3$ cm. Mark rays making $30^\circ$ with $AB$ at $A$ and $120^\circ$ with $BA$ at $B$, on the same side of the base. Their intersection is $C$.`,
      r`Use equal arcs from $A$ and $B$ to construct the perpendicular bisector of $AB$.`,
    ], "Triangle $ABC$ and the perpendicular bisector of $AB$."),
    worked("4", 214, "Use the angle ray and the circle centred at E.", [
      r`Draw $DE=7.3$ cm. At $D$, draw a ray making $42^\circ$ to $DE$. Draw a circle with centre $E$ and radius 5.4 cm.`,
      r`The distance from $E$ to the ray is about $7.3\sin42^\circ=4.88$ cm. Since $4.88<5.4<7.3$, the circle crosses the ray twice. Join each possible $F$ to $E$.`,
    ], "Two possible triangles on the chosen side of $DE$."),
    worked("5", 214, "Locate Z using two distances, then bisect the angle at X.", [
      r`Draw $XY=8$ cm. Intersect the 6.5 cm arc about $X$ and 7 cm arc about $Y$ to give $Z$. Join the sides.`,
      r`Draw the internal bisector of $\angle YXZ$ for the locus inside the triangle. For the full intersecting lines, the external bisector also gives equal distances.`,
    ], "The internal angle bisector through $X$ is the locus within the triangle."),
    worked("6", 214, "Use the angle bisector at G and the perpendicular bisector of FG.", [
      r`Draw $GF=6.4$ cm. At $G$ make a $122^\circ$ angle, and mark $H$ on the new ray at 6.4 cm. Join $FH$.`,
      r`**(a)** Construct the perpendicular bisector of $FG$. **(b)** Construct the $61^\circ$ internal bisector at $G$. **(c)** Extend the internal bisector beyond $FH$ to reach the perpendicular bisector.`,
    ], "The requested crossing lies on the extended internal bisector, outside the triangle."),
    worked("7", 214, "Use the scale for each given distance.", [
      r`Mark $Q,R$ 7.3 cm apart. **(i)** Draw a circle of radius 3.2 cm about $Q$. **(ii)** Draw two parallel lines 4.8 cm from the line $QR$, one on each side.`,
      "If the two requirements are imposed simultaneously, the circle cannot reach either parallel because 3.2 cm is less than 4.8 cm.",
    ], "The separate loci are the circle and two parallels. Their intersection is empty."),
    worked("8", 214, "A distance less than 30 m from C gives the interior of a scaled circle.", [
      r`Draw a $7$ cm by $6$ cm rectangle with $AB=7$ cm. Draw the circle of radius 3 cm about $C$ and a parallel to $AB$ at 2.5 cm towards $C$.`,
      r`Shade the region inside the rectangle, strictly inside the circle, and on the side of the parallel farther from $AB$. The entire interior quarter-circle at $C$ meets the distance-to-$AB$ condition because its nearest edge to $AB$ is at least $6-3=3$ cm away.`,
    ], "Shade the interior quarter-disk at $C$, excluding the circular arc at exactly 30 m."),
  ],
);

export const additionalClass9MathSolutions = [
  linearProgramming, reviewFive, angleMeasurement, triangleRatios, trigIdentities, specialAngles,
  rightTriangles, appliedTrigonometry, reviewSix, coordinateApplications, reviewSeven,
  plottingFunctions, appliedFunctions, reviewTen, constructTriangles, loci, reviewEleven,
];
