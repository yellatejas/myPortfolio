Bank.level('hard',({f,q,seq,sum,join,line,tiles,plane,rect,clock,track,frac,dice,gcd})=>{
  // 1 · Recognize the right tool
  f('vieta','Algebra','choice',i=>{
    const a=3+i,b=5+i;
    return q(`The roots of x² − ${a+b}x + ${a*b} = 0 are r and s. What is (r + 1)(s + 1)?`,(a+1)*(b+1),
      `Use the sum and product of the roots.|Expand the requested expression first.|Compare (x − r)(x − s) with the given polynomial.|Matching coefficients gives r + s = ${a+b} and rs = ${a*b}.|Then rs + r + s + 1 = ${a*b} + ${a+b} + 1 = ${(a+1)*(b+1)}.`,undefined,`Evaluate the polynomial at −1. The two minus signs in (−1 − r)(−1 − s) cancel.`);
  });
  f('axes','Geometry','graphic',i=>{
    const a=i+1,b=[3,5,4,1,2][i];
    return q(`Find the intersection of x + y = ${a+b} and 2x + y = ${2*a+b}. Mark the point.`,`(${a}, ${b})`,
      `The intersection satisfies both equations.|Look for a variable with matching coefficients.|Subtract the first equation from the second to eliminate y.|Subtraction gives x = ${2*a+b} − ${a+b} = ${a}.|Substitute in the first equation. y = ${a+b} − ${a} = ${b}. Mark (${a}, ${b}).`,plane([]));
  });
  f('diagonals','Counting','number',i=>{
    const n=7+i;
    return q(`How many diagonals does a convex ${n}-gon have?`,n*(n-3)/2,
      `Count diagonals leaving one vertex.|Exclude the vertex itself and its two neighbors.|That leaves ${n-3} possible endpoints per vertex.|All ${n} vertices contribute ${n} × ${n-3} = ${n*(n-3)} endpoint counts.|Each diagonal appears at both ends. Divide by 2 to get ${n*(n-3)/2}.`,undefined,`Count all ${n*(n-1)/2} vertex pairs, then remove the ${n} edges.`);
  });
  f('maxdie','Probability','number',i=>{
    const n=i+2;
    return q(`Two fair six-sided dice are rolled. What is the probability that the larger value is exactly ${n}, allowing ties?`,frac(2*n-1,36),
      `Count outcomes in two nested squares.|Count pairs at most ${n} on both dice.|Remove pairs where both dice show at most ${n-1}.|There are ${n}² − ${n-1}² = ${2*n-1} pairs whose maximum is ${n}.|Divide by the 36 equally likely ordered pairs to get ${frac(2*n-1,36)}.`,dice('max',n));
  });
  f('progression','Sequences','choice',i=>{
    const a=3+i,d=2+i;
    return q(`An arithmetic progression has third term ${a+2*d} and seventh term ${a+6*d}. What is the sum of its first nine terms?`,9*(a+4*d),
      `Pair terms equally far from the middle.|The third and seventh terms balance around the fifth.|The fifth term is the average of ${a+2*d} and ${a+6*d}.|The middle term is (${a+2*d} + ${a+6*d}) ÷ 2 = ${a+4*d}.|It is also the mean of the nine terms. The sum is 9 × ${a+4*d} = ${9*(a+4*d)}.`);
  });
  f('residue','Number theory','graphic',i=>{
    const a=5+i,n=2*a+1,k=i+1,r=k+1;
    return q(`Mark the nonnegative remainder when ${n}² + ${k} is divided by ${a}.`,r,
      `Reduce before you square.|Find how ${n} relates to the divisor.|${n} is one more than twice ${a}.|The square of (2 × ${a} + 1) leaves remainder 1 because every other term is a multiple of ${a}.|Adding ${k} gives 1 + ${k} = ${r}, still smaller than ${a}.`,line(0,9));
  });
  f('circle','Mensuration','number',i=>{
    const n=4+i;
    return q(`A square has diagonal ${2*n}. A circle passes through all four vertices. What is its area divided by π?`,n*n,
      `Locate the circle’s center.|The square’s diagonals pass through the center.|The diagonal is a diameter, so halve it.|The radius is ${2*n} ÷ 2 = ${n}.|The area is π × ${n}². Dividing by π leaves ${n*n}.`,{kind:'circle',diameter:2*n});
  });
  f('reflect','Spatial reasoning','choice',i=>{
    const x=1+i,y=3+i;
    return q(`Reflect (${x}, ${y}) across the y-axis, then rotate the image 90° counterclockwise about the origin. What is the sum of the final coordinates?`,-x-y,
      `Track each transformation in order.|The reflection reverses the sign of x.|A counterclockwise quarter-turn sends (u, v) to (−v, u).|Reflect to obtain (−${x}, ${y}). Rotate that point to (−${y}, −${x}).|The sum is −${y} − ${x} = −${x+y}.`,undefined,'',[y-x,x-y,x+y]);
  });

  // 2 · Structure over calculation
  f('reciprocal','Algebra','number',i=>{
    const n=3+i;
    return q(`For real x ≠ 0, x + 1/x = ${n}. Find x³ + 1/x³.`,n**3-3*n,
      `Look for a symmetric identity.|Cube the given sum.|The middle terms combine to 3(x + 1/x).|Expanding gives ${n}³ = x³ + 1/x³ + 3 × ${n}.|Subtract the middle terms. ${n**3} − ${3*n} = ${n**3-3*n}.`);
  });
  f('mods','Number theory','graphic',i=>{
    const n=8+i,b=n%7,a=(b**2+2)%7;
    return q(`Mark the least nonnegative remainder of ${n}² + 2 upon division by 7.`,a,
      `Discard multiples of 7 before squaring.|Write ${n} as 7 plus a smaller number.|Only ${b}² + 2 matters for the remainder.|The square of 7 + ${b} differs from ${b}² by a multiple of 7.|Divide ${b**2+2} by 7. The remainder is ${a}.`,line(0,6));
  });
  f('permute','Combinatorics','choice',i=>{
    const a=2+i,b=2,n=a+b;
    return q(`A code consists of exactly ${a} stars and two circles in a row. How many distinct codes are possible?`,n*(n-1)/2,
      `Objects of the same shape are indistinguishable.|Focus on the positions of the circles.|Once two slots are chosen, every other slot is forced.|There are ${n} × ${n-1} ordered pairs of different slots.|The circles can swap without changing the code. Divide by 2 to get ${n*(n-1)/2}.`);
  });
  f('tangent','Geometry','number',i=>{
    const a=3*(i+1),d=5*(i+1);
    return q(`A point is ${d} units from the center of a circle of radius ${a}. How long is a tangent segment from that point to the circle?`,4*(i+1),
      `Join the center to the point of tangency.|A tangent is perpendicular to the radius there.|The hypotenuse has length ${d} and one leg has length ${a}.|By Pythagoras the other leg has square ${d}² − ${a}² = ${d*d-a*a}.|Take the positive square root. The length is ${4*(i+1)}.`,{kind:'tangent',radius:a,distance:d});
  });
  f('toss','Probability','choice',i=>{
    const n=4+i,a=n*(n-1)/2;
    return q(`Flip a fair coin ${n} times. What is the probability of exactly two heads?`,frac(a,2**n),
      `Count sequences with exactly two head positions.|Any pair of distinct positions works.|There are ${n} × ${n-1} ÷ 2 ways to choose the pair.|Choosing the two heads gives ${a} favorable sequences among 2^${n} = ${2**n} equally likely sequences.|Divide to obtain ${frac(a,2**n)}.`,{kind:'coins',count:n,test:'two'},'',[frac(a+1,2**n),frac(a-1,2**n),frac(a,2**(n-1))]);
  });
  f('vertex','Functions','graphic',i=>{
    const a=i+1,b=[3,2,4,5,1][i];
    return q(`Mark the lowest point of y = x² − ${2*a}x + ${a*a+b}.`,`(${a}, ${b})`,
      `Complete the square.|Use half the coefficient of x inside the square.|The square (x − ${a})² contributes a constant of ${a*a}.|Rewrite the expression as (x − ${a})² + ${b}.|The square reaches zero at x = ${a}. The minimum point is (${a}, ${b}).`,plane([]));
  });
  f('series','Sequences','number',i=>{
    const n=i+4;
    return q(`Find the exact value of 1/(1 × 2) + 1/(2 × 3) + … + 1/(${n} × ${n+1}).`,frac(n,n+1),
      `Turn products in denominators into differences.|Try subtracting consecutive unit fractions.|1/[k(k + 1)] equals 1/k − 1/(k + 1).|Every negative inner fraction cancels the next positive one.|The first and last terms survive. 1 − 1/${n+1} = ${frac(n,n+1)}.`);
  });
  f('average','Statistics','choice',i=>{
    const n=12+i;
    return q(`The mean of five distinct positive integers is ${n}. How large can the largest integer be?`,5*n-10,
      `A fixed mean fixes the total.|Make the other four numbers as small as possible.|Distinct positive integers start at 1, 2, 3 and 4.|The total is ${5*n}. The smallest possible sum of the other four is 10.|The largest can be ${5*n} − 10 = ${5*n-10}. It is greater than 4, so this works.`);
  });

  // 3 · Count by complements and symmetry
  f('gcd','Number theory','choice',i=>{
    const a=3+i;
    return q(`Two positive integers have greatest common divisor ${a} and least common multiple ${30*a}. One integer is ${5*a}. What is the other?`,6*a,
      `Connect the gcd and lcm through a product.|Compare prime exponents in the two integers.|Their product is gcd × lcm.|The two numbers multiply to ${a} × ${30*a} = ${30*a*a}.|Divide by ${5*a}. The other number is ${6*a}.`,undefined,`After dividing both by ${a}, the coprime parts multiply to 30. One is 5, so the other is 6.`);
  });
  f('integral','Algebra','graphic',i=>{
    const n=i+2,b=n+1;
    return q(`Mark the greatest integer x satisfying x² − ${2*n}x${n===2?'':' + '+(n*n-4)} < 0.`,b,
      `Look for an interval bounded by two roots.|Complete the square.|The inequality becomes (x − ${n})² < 4.|The distance from ${n} must be strictly less than 2. Thus ${n-2} < x < ${n+2}.|The upper endpoint is excluded. The largest allowed integer is ${b}.`,line(n-4,n+4));
  });
  f('paths','Combinatorics','number',i=>{
    const a=i+3,b=3,n=(a+1)*(a+2)*(a+3)/6;
    return q(`Travel from (0, 0) to (${a}, 3) using only unit steps right or up. How many paths avoid (1, 1)?`,n-a*(a+1),
      `Count all paths, then remove those through the forbidden point.|Each route has three upward steps. Choose their positions.|There are 2 ways to reach (1, 1). From there choose 2 up steps among ${a+1} moves.|All routes number C(${a+3}, 3) = ${n}. The forbidden ones number 2 × C(${a+1}, 2) = ${a*(a+1)}.|Subtract to get ${n} − ${a*(a+1)} = ${n-a*(a+1)} valid paths.`,{...tiles(b,a),blocked:[1,1]});
  });
  f('condition','Probability','number',i=>{
    const a=i+2;
    return q(`Two fair dice are rolled. Given that at least one shows ${a}, what is the probability that their sum is greater than ${2*a-1}?`,frac(13-2*a,11),
      `First shrink the sample space.|There are 6 pairs for each position of ${a}, with one overlap.|The other die must be at least ${a}. Count the double only once.|The condition leaves 6 + 6 − 1 = 11 pairs. For either order the other die can show any value from ${a} through 6.|Subtract the double count. There are 2 × ${7-a} − 1 = ${13-2*a} good pairs, giving ${frac(13-2*a,11)}.`,dice('given',a));
  });
  f('centroid','Geometry','graphic',i=>{
    const a=1+i,b=2+i%3;
    return q(`Mark the centroid of the triangle with vertices (${a-1}, ${b-1}), (${a+1}, ${b-1}) and (${a}, ${b+2}).`,`(${a}, ${b})`,
      `The centroid balances all three vertices.|Average the coordinates separately.|The x-coordinates sum to ${3*a}, and the y-coordinates sum to ${3*b}.|The horizontal mean is ${3*a} ÷ 3 = ${a}.|The vertical mean is ${3*b} ÷ 3 = ${b}. The centroid is (${a}, ${b}).`,{...plane([[a-1,b-1],[a+1,b-1],[a,b+2]]),connect:true});
  });
  f('sequence','Sequences','choice',i=>{
    const a=i+2,n=i+5;
    return q(`A sequence starts at a₁ = ${a} and obeys aₙ₊₁ = 2aₙ + 1. What is term ${n}?`,(a+1)*2**(n-1)-1,
      `Shift the sequence to remove the extra 1.|Add 1 to each side of the recurrence.|The shifted sequence starts at ${a+1} and doubles each step.|Since aₙ₊₁ + 1 = 2(aₙ + 1), the shifted term ${n} equals ${a+1} × 2^${n-1} = ${(a+1)*2**(n-1)}.|Undo the shift. The required term is ${(a+1)*2**(n-1)-1}.`);
  });
  f('grid','Counting','number',i=>{
    const n=3+i;
    return q(`How many axis-aligned rectangles in this ${n} by ${n} grid contain the bottom-left unit cell? Include squares.`,n*n,
      `Focus on which boundaries are forced.|The rectangle must reach the bottom and left edges.|Choose the top and right boundaries independently.|The left and bottom boundaries are fixed. There are ${n} possible widths and ${n} possible heights.|Multiply to obtain ${n} × ${n} = ${n*n} rectangles.`,{...tiles(n,n),target:true});
  });
  f('inclusion','Logic','choice',i=>{
    const n=30*(i+2);
    return q(`How many integers from 1 to ${n} are divisible by 2 or 3 but not by 6?`,n/2,
      `Draw the sets of multiples of 2 and 3.|Numbers divisible by 6 belong to both sets.|Remove the shared multiples once from each count.|There are ${n/2} multiples of 2, ${n/3} of 3 and ${n/6} of 6.|Subtract the overlap twice to exclude it completely. ${n/2} + ${n/3} − 2 × ${n/6} = ${n/2}.`,undefined,`In every block of six consecutive integers, exactly three qualify. Count the blocks and multiply by 3.`);
  });

  // 4 · Optimize and transform
  f('maxarea','Geometry','graphic',i=>{
    const a=5+i;
    return q(`A rectangle has perimeter ${4*a}. Mark the side length giving its largest possible area.`,a,
      `Fix the sum of the two sides.|Write the area as x(${2*a} − x).|This quadratic is symmetric about the midpoint of 0 and ${2*a}.|Complete the square. The area is ${a*a} − (x − ${a})².|The square is smallest at zero, so the maximum occurs at x = ${a}.`,line(a-3,a+5),`With a fixed sum, the product of two positive numbers is largest when they are equal.`);
  });
  f('zeros','Number theory','number',i=>{
    const n=22+7*i,a=Math.floor(n/3),b=Math.floor(n/9),c=Math.floor(n/27);
    return q(`What is the greatest integer k for which 3^k divides ${n}! exactly, with no remainder?`,a+b+c,
      `Count the copies of 3 contributed by all factors.|Count multiples of 3, then extra copies from 9 and 27.|The multiples of 3 supply ${a} initial copies.|Multiples of 9 contribute ${b} extra copies. Multiples of 27 add ${c} more. None reach 81.|The exponent is ${a} + ${b} + ${c} = ${a+b+c}.`);
  });
  f('arrange','Combinatorics','choice',i=>{
    const n=5+i,a=(n-1)*(n-2)/2;
    return q(`A row has ${n} seats. Choose exactly two to paint gold so that they do not touch. How many choices?`,a,
      `Start with all unordered pairs.|Remove the pairs sharing an edge.|Each gap between neighboring seats gives one forbidden pair.|All pairs total ${n} × ${n-1} ÷ 2 = ${n*(n-1)/2}. There are ${n-1} adjacent pairs.|Subtract to leave ${a} legal choices.`);
  });
  f('power','Algebra','number',i=>{
    const a=i+2,b=a+2;
    return q(`Real numbers p and q satisfy p + q = ${a+b} and p² + q² = ${a*a+b*b}. Find p⁴ + q⁴.`,a**4+b**4,
      `Use the square of a sum twice.|Recover pq from (p + q)².|Twice the product is ${(a+b)**2} − ${a*a+b*b}.|The product pq is ${a*b}. Squaring p² + q² includes the extra term 2p²q².|Subtract that term. ${(a*a+b*b)**2} − 2 × ${(a*b)**2} = ${a**4+b**4}.`);
  });
  f('rotate','Spatial reasoning','graphic',i=>{
    const a=i+1,b=[5,4,2,1,3][i];
    return q(`Turn A (${a}, ${b}) 90° counterclockwise about (3, 3), then reflect across x = 3. Mark the image.`,`(${b}, ${a})`,
      `Work relative to the center of the grid.|A quarter-turn sends (u, v) to (−v, u).|In the original grid, this turn gives (6 − y, x).|The rotated point is (${6-b}, ${a}). Reflection in x = 3 replaces the first coordinate by 6 minus itself.|The image is (${b}, ${a}). Together the moves exchange x and y.`,{...plane([[a,b]]),mirror:3,pivot:[3,3],rotation:-90},`The combined motion is reflection in the diagonal y = x. Just swap the coordinates.`);
  });
  f('expect','Probability','choice',i=>{
    const n=4+i;
    return q(`A fair coin is flipped ${n} times. What is the expected number of adjacent pairs of flips that differ? Count overlapping pairs.`,frac(n-1,2),
      `Treat each neighboring pair as one small experiment.|There is one pair per gap.|Each gap has probability 1/2 of showing a change.|There are ${n-1} gaps. Each contributes an average of 1/2 because HT and TH are two of four equally likely pairs.|Expectations add even for overlapping pairs. The result is ${n-1} × 1/2 = ${frac(n-1,2)}.`,{kind:'coins',count:n,test:'changes'},'',[frac(n,2),frac(n-2,2),frac(n-1,4)]);
  });
  f('inverse','Functions','number',i=>{
    const a=i+2,b=3+i;
    return q(`A function satisfies f(x) + 2f(−x) = ${a}x + ${3*b} for every real x. Find f(−2).`,b+2*a,
      `Use both signs of x.|Substitute 2 and −2 to create two equations.|Double the equation at 2, then subtract the one at −2.|The equations are f(2) + 2f(−2) = ${2*a+3*b} and f(−2) + 2f(2) = ${3*b-2*a}.|Elimination gives 3f(−2) = ${3*(b+2*a)}. Divide by 3 to get ${b+2*a}.`);
  });
  f('paint','Counting','choice',i=>{
    const n=4+i;
    return q(`Paint the outside of a cube measuring ${n} × ${n} × ${n}, then cut it into unit cubes. How many have exactly two painted faces?`,12*(n-2),
      `Classify cubes by their position.|Two painted faces require an edge position away from the corners.|Each of 12 edges has two endpoints to exclude.|Each edge contributes ${n} − 2 = ${n-2} cubes. Corners have three painted faces.|The count is 12 × ${n-2} = ${12*(n-2)} cubes.`);
  });

  // 5 · Olympiad finish
  f('triples','Combinatorics','number',i=>{
    const a=8+i;
    return q(`How many ordered triples of positive integers (a, b, c) satisfy a + b + c = ${a} with a ≥ 3?`,(a-3)*(a-4)/2,
      `Handle the extra lower bound first.|Replace a by a smaller positive variable a − 2.|The three positive parts now sum to ${a-2}.|Line up ${a-2} identical dots. To make three nonempty groups, choose two of the ${a-3} internal gaps for dividers.|There are ${a-3} × ${a-4} ÷ 2 = ${(a-3)*(a-4)/2} choices. Adding 2 back to the first part gives every valid triple once.`);
  });
  f('roots','Algebra','graphic',i=>{
    const n=2+i;
    return q(`The equation x² − 2kx + ${n*n-1} = 0 has real roots differing by exactly 2. Mark the positive value of k.`,n,
      `The roots are equally spaced about their mean.|Their sum is 2k, so their mean is k.|The roots must be k − 1 and k + 1.|Their product is (k − 1)(k + 1) = k² − 1 = ${n*n-1}.|Hence k² = ${n*n}. Choose the positive root, k = ${n}.`,line(0,8));
  });
  f('choose','Number theory','choice',i=>{
    const a=i+2,n=3*2**a;
    return q(`How many ordered pairs of positive integers (x, y) satisfy 1/x + 1/y = 1/${n}?`,(2*a+1)*3,
      `Turn the equation into a product.|Clear denominators and add ${n}² to complete a factorization.|The equation becomes (x − ${n})(y − ${n}) = ${n}².|Both x and y exceed ${n}. Each positive divisor of ${n}² fixes the first factor and determines the second.|Since ${n}² = 2^${2*a} × 3², it has (${2*a} + 1) × 3 = ${(2*a+1)*3} positive divisors, one per ordered pair.`);
  });
  f('independent','Probability','number',i=>{
    const n=i+4;
    return q(`From a random ordering of ${n} distinct books, what is the probability that two specified books have exactly one book between them?`,frac(2*(n-2),n*(n-1)),
      `Only the two positions matter.|Choose an unordered pair of shelf positions.|A valid pair is (j, j + 2), with j starting at 1.|There are ${n*(n-1)/2} equally likely pairs of positions. A gap of one book allows ${n-2} starting positions.|Divide the favorable count by all pairs and simplify. The probability is ${frac(2*(n-2),n*(n-1))}.`);
  });
  f('inradius','Geometry','choice',i=>{
    const n=i+2;
    return q(`A right triangle has legs ${3*n} and ${4*n}. What is the radius of its inscribed circle?`,n,
      `Join the incenter to all three vertices.|The resulting triangles share the inradius as their altitude.|The area equals inradius times half the perimeter.|The hypotenuse is ${5*n}, so the semiperimeter is ${6*n}. The area is ${3*n} × ${4*n} ÷ 2 = ${6*n*n}.|Divide area by semiperimeter. ${6*n*n} ÷ ${6*n} = ${n}.`,{kind:'right',a:3*n,b:4*n},`For a right triangle use (leg + leg − hypotenuse) ÷ 2. This gives (${3*n} + ${4*n} − ${5*n}) ÷ 2 = ${n}.`);
  });
  f('pigeon','Logic','graphic',i=>{
    const a=i+4;
    return q(`Choose distinct numbers from 1 to ${2*a}. Mark the fewest needed to guarantee two that sum to ${2*a+1}.`,a+1,
      `Group numbers with their complements.|Pair the smallest with the largest and continue inward.|The list splits into ${a} disjoint pairs.|One number from each pair gives ${a} choices without a target sum.|One more number must complete a pair. The minimum guarantee is ${a+1}.`,line(a-3,a+5));
  });
  f('symmetric','Algebra','number',i=>{
    const a=2+i,b=a+1,c=1;
    return q(`Given x + y + z = ${a+b+c}, xy + yz + zx = ${a*b+a+b} and xyz = ${a*b}, find (x + 1)(y + 1)(z + 1).`,2*(a+1)*(b+1),
      `Avoid solving for each variable.|Expand and group terms by degree.|The degree-two terms add to xy + yz + zx.|Expansion gives xyz + (xy + yz + zx) + (x + y + z) + 1.|Substitute the given values. ${a*b} + ${a*b+a+b} + ${a+b+c} + 1 = ${2*(a+1)*(b+1)}.`);
  });
  f('factor','Patterns','choice',i=>{
    const n=5+i;
    return q(`Evaluate the product (1 − 1/2²)(1 − 1/3²) … (1 − 1/${n}²).`,frac(n+1,2*n),
      `Factor a difference of squares.|Write each factor as [(k − 1)/k] × [(k + 1)/k].|Group the first fractions together and the second fractions together.|Adjacent numerators and denominators cancel in the first product, leaving 1/${n}. The second collapses to ${n+1}/2.|Multiply and simplify to get ${frac(n+1,2*n)}.`,undefined,'',[frac(n-1,2*n),frac(n-1,n),frac(n,2*(n+1))]);
  });
});
