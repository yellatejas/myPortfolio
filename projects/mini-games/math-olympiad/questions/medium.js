Bank.level('medium',({f,q,seq,sum,join,line,tiles,plane,rect,clock,track,frac,dice,gcd})=>{
  // 1 · Relationships
  f('scale','Ratios','choice',i=>{
    const a=2+i,b=a+1,k=4+i;
    return q(`A paint mix uses blue and white in the ratio ${a} to ${b}. A batch contains ${(a+b)*k} cups. How many cups are white?`,b*k,
      `Think in equal parts.|Add the two ratio terms to count all parts.|One part contains ${(a+b)*k} ÷ ${a+b} cups.|The batch has ${a+b} parts, each worth ${k} cups.|White uses ${b} parts, or ${b} × ${k} = ${b*k} cups.`,{kind:'ratio',a,b});
  });
  f('undo','Algebra','number',i=>{
    const a=3+i,b=2+i,n=7+i*2;
    return q(`A puzzle lock opens when ${a}(x − ${b}) = ${a*(n-b)}. What is x?`,n,
      `Keep the bracket together at first.|Divide both sides by its multiplier.|The bracket must equal ${n-b}.|Divide by ${a} to get x − ${b} = ${n-b}.|Add ${b} to both sides. x = ${n-b} + ${b} = ${n}.`);
  });
  f('midpoint','Geometry','graphic',i=>{
    const x=i%3,y=i%2,b=4+i%3,c=y+(i<2?2:4);
    return q(`Mark the midpoint of the segment from (${x}, ${y}) to (${b}, ${c}).`,`(${(b+x)/2}, ${(y+c)/2})`,
      `Go halfway along both directions.|Average the horizontal and vertical coordinates separately.|The horizontal gap is ${b-x}, so move ${(b-x)/2} units right from A.|The x-coordinate is (${x} + ${b}) ÷ 2 = ${(x+b)/2}.|The y-coordinate is (${y} + ${c}) ÷ 2 = ${(y+c)/2}. Mark (${(b+x)/2}, ${(y+c)/2}).`,{...plane([[x,y],[b,c]]),connect:true});
  });
  f('discount','Percentages','choice',i=>{
    const a=40+20*i,p=15+5*i;
    return q(`A pass priced at $${a} is discounted by ${p}%. What is the sale price in dollars?`,a*(100-p)/100,
      `Find what fraction of the price remains.|Subtract the discount percentage from 100%.|You pay ${100-p}% of the original price.|The discount saves ${p} × ${a} ÷ 100 = ${a*p/100} dollars.|Subtract the saving. ${a} − ${a*p/100} = ${a*(100-p)/100} dollars.`);
  });
  f('gap','Patterns','number',i=>{
    const a=i+2,v=seq(6,k=>a+k*(k+1));
    return q(`The gaps increase by 2 each time. What follows ${join(v.slice(0,5))}?`,v[5],
      `Look at neighboring terms.|Subtract each term from the next.|The last two gaps are 6 and 8.|The gaps are 2, 4, 6 and 8, so the next gap is 10.|Add it to the last term. ${v[4]} + 10 = ${v[5]}.`);
  });
  f('median','Statistics','graphic',i=>{
    const n=8+i,v=[n+2,n-4,n+5,n-1,n-3,n+1];
    return q(`Mark the median of these six jump lengths in cm — ${join(v)}.`,n,
      `The median splits a sorted list in half.|Sort all six lengths and find the middle pair.|The two central values are ${n-1} and ${n+1}.|In order the lengths are ${join(v.slice().sort((a,b)=>a-b))}.|Average positions 3 and 4. (${n-1} + ${n+1}) ÷ 2 = ${n} cm.`,line(n-4,n+5));
  });
  f('multiple','Number theory','choice',i=>{
    const a=i+3,b=a+1;
    return q(`Two bells ring together at noon. One rings every ${a} minutes, the other every ${b}. After how many minutes do they first ring together again?`,a*b,
      `Look for a time on both schedules.|Find the least common multiple.|Consecutive whole numbers share no factor greater than 1.|A common time must be divisible by both ${a} and ${b}. Their greatest common factor is 1.|Multiply to find their least common multiple. ${a} × ${b} = ${a*b} minutes.`);
  });
  f('die','Probability','number',i=>{
    const a=3+i;
    return q(`Roll two fair six-sided dice, one red and one blue. How many ordered outcomes give a total of ${a}?`,a-1,
      `The colors distinguish the dice.|Choose the red die first. The blue value is then fixed.|Try a red 1, then a red 2, until the blue value would fall below 1.|The red die can show 1 through ${a-1}. Each leaves a valid blue value from 1 to 6.|That gives ${a-1} ordered outcomes, from (1, ${a-1}) through (${a-1}, 1).`,dice('sum',a));
  });

  // 2 · Reverse thinking
  f('original','Percentages','number',i=>{
    const n=60+20*i,p=10+i*5,a=n*(100-p)/100;
    return q(`A helmet costs $${a} after a ${p}% discount. What was its original price in dollars?`,n,
      `The discount refers to the old price.|Write the price paid as a percent of the original.|${100-p}% of the original amount equals $${a}.|Let the original price be x. Then ${100-p}x ÷ 100 = ${a}.|Multiply by 100 and divide by ${100-p} to get x = ${n} dollars.`);
  });
  f('cross','Algebra','graphic',i=>{
    const a=i+2,b=a*(7-i)-3;
    return q(`Mark the value of x where ${a}x − 3 and ${b} are equal.`,7-i,
      `Set the two expressions equal.|Isolate the term containing x.|Add 3 to obtain ${a}x = ${b+3}.|Adding 3 to each side gives ${a}x = ${b+3}.|Divide by ${a}. The point is x = ${7-i}.`,line(0,9));
  });
  f('packs','Number theory','choice',i=>{
    const n=4+i,a=3*n,b=5*n;
    return q(`Split ${a} pens and ${b} pencils into the greatest possible number of identical kits with nothing left over. How many kits?`,n,
      `The kit count must divide both totals.|Look for the greatest common factor.|The ratio of pens to pencils reduces to 3 to 5.|Factor the supplies as 3 × ${n} and 5 × ${n}. The factors 3 and 5 share only 1.|Their greatest common factor is ${n}, giving ${n} kits of 3 pens and 5 pencils.`);
  });
  f('triangle','Geometry','choice',i=>{
    const a=24+6*i;
    return q(`An isosceles triangle has vertex angle ${a}° between its equal sides. How many degrees is one base angle?`,(180-a)/2,
      `All three angles sum to 180°.|The two base angles are equal.|Both base angles together total ${180-a}°.|Remove the vertex angle. 180° − ${a}° = ${180-a}°.|Split the remainder equally. ${180-a}° ÷ 2 = ${(180-a)/2}°.`,{kind:'triangle',angle:a});
  });
  f('win','Probability','number',i=>{
    const n=4+i,b=2+i;
    return q(`A bag contains ${n} red and ${b} blue beads. Draw a bead at random, replace it and draw again. What is the probability both are blue?`,frac(b*b,(n+b)**2),
      `Replacement restores the same chances.|Find the blue fraction on one draw.|The probability on each draw is ${b}/${n+b}.|There are ${n+b} beads and ${b} are blue. The two draws are independent.|Multiply the probabilities. (${b}/${n+b})² = ${frac(b*b,(n+b)**2)}.`,{kind:'ratio',a:n,b,colors:['red','blue']});
  });
  f('turn','Spatial reasoning','graphic',i=>{
    const a=i+1,b=[1,2,5,2,4][i];
    return q(`Rotate A (${a}, ${b}) half a turn about (3, 3). Mark the image.`,`(${6-a}, ${6-b})`,
      `The center lies halfway between A and its image.|Reverse both displacements from the center.|Both pairs of corresponding coordinates must sum to 6.|A half-turn sends x to 6 − x and y to 6 − y.|The new coordinates are (6 − ${a}, 6 − ${b}) = (${6-a}, ${6-b}).`,{...plane([[a,b]]),pivot:[3,3],rotation:180});
  });
  f('relay','Counting','choice',i=>{
    const n=5+i;
    return q(`A club of ${n} runners needs a captain and a different deputy. How many assignments are possible?`,n*(n-1),
      `The two jobs are distinct.|Choose the captain first.|For each captain, ${n-1} people remain eligible.|There are ${n} choices for captain, each followed by ${n-1} for deputy.|The product is ${n} × ${n-1} = ${n*(n-1)} assignments.`);
  });
  f('chase','Time & distance','number',i=>{
    const a=9+2*i,b=a+3+i,d=2+i;
    return q(`A cyclist at ${a} km/h has a ${(b-a)*d} km lead. A second cyclist follows at ${b} km/h. In how many hours will the second catch up?`,d,
      `Track how fast the lead shrinks.|Subtract the speeds because they ride in the same direction.|Each hour closes ${b-a} km of the lead.|The closing speed is ${b} − ${a} = ${b-a} km/h.|Time is ${(b-a)*d} ÷ ${b-a} = ${d} hours.`,track(b,a,false));
  });

  // 3 · Connect representations
  f('total','Algebra','choice',i=>{
    const a=9+i,b=2+i;
    return q(`If x + y = ${a} and x − y = ${b}, what is 4x?`,2*(a+b),
      `Try eliminating one unknown.|Add the two equations as written.|The y terms cancel and the left side becomes 2x.|Adding yields 2x = ${a} + ${b} = ${a+b}.|Double both sides to obtain 4x = ${2*(a+b)}.`);
  });
  f('units','Patterns','number',i=>{
    const n=15+3*i,r=n%4;
    return q(`What is the units digit of 2 raised to the power ${n}?`,[6,2,4,8][r],
      `Only keep the last digit at each doubling.|Write the units digits of the first five positive powers.|The four-digit cycle is 2, 4, 8, 6.|Doubling 6 ends in 2, so the cycle repeats. Dividing ${n} by 4 leaves ${r}.|Use position ${r||4} in the cycle. The units digit is ${[6,2,4,8][r]}.`);
  });
  f('mix','Fractions','graphic',i=>{
    const n=3+i;
    return q(`Shade three quarters of the ${4*n} tiles, then unshade one third of the shaded tiles. Show the final amount.`,2*n,
      `Apply the fractions in order.|Use four equal rows for the first step.|Three rows start shaded, then one of those rows loses its color.|Initially 3 × ${n} = ${3*n} tiles are shaded. One third of ${3*n} is ${n}.|Remove those ${n} tiles. ${3*n} − ${n} = ${2*n} remain shaded.`,tiles(4,n),`Multiply 3/4 by the fraction kept, 2/3, to get 1/2 of the grid.`);
  });
  f('three','Counting','choice',i=>{
    const n=4+i;
    return q(`How many groups of three students can be chosen from ${n} students if the order does not matter?`,n*(n-1)*(n-2)/6,
      `Count ordered selections first.|Reduce the number of choices after each pick.|Every group of 3 appears in 3 × 2 × 1 orders.|There are ${n} × ${n-1} × ${n-2} = ${n*(n-1)*(n-2)} ordered selections.|Divide by 6 to count each group once. The answer is ${n*(n-1)*(n-2)/6}.`);
  });
  f('ratio','Ratios','number',i=>{
    const n=4+i;
    return q(`A jar has red and blue beads in the ratio 2 to 3. After adding ${n} red beads, the counts are equal. How many beads were there originally?`,5*n,
      `The added beads fill the gap between colors.|Compare 2 parts with 3 parts.|The difference of one part represents ${n} beads.|Originally there were 2 + 3 = 5 equal parts. One part is ${n} beads.|The original total is 5 × ${n} = ${5*n} beads.`,{kind:'ratio',a:2,b:3,colors:['red','blue']});
  });
  f('mean','Statistics','graphic',i=>{
    const n=5+i;
    return q(`Four scores average ${n}. Three scores are ${n-4}, ${n+1} and ${n+2}. Mark the missing score.`,n+1,
      `Translate the mean into a total.|Multiply the mean by 4.|The three known scores add up to ${3*n-1}.|All four scores must add to 4 × ${n} = ${4*n}.|The missing score is ${4*n} − ${3*n-1} = ${n+1}.`,line(n-4,n+4));
  });
  f('sums','Probability','number',i=>{
    const n=7+i;
    return q(`What is the probability that two fair six-sided dice total ${n}?`,frac(13-n,36),
      `Treat the dice as distinct.|There are 6 × 6 equally likely ordered pairs.|The first die must show at least ${n-6} for the second to be at most 6.|A first roll from ${n-6} to 6 leaves exactly one partner. That gives ${13-n} pairs.|Divide by 36 equally likely outcomes. The probability is ${frac(13-n,36)}.`,dice('sum',n));
  });
  f('frame','Geometry','choice',i=>{
    const a=9+i,b=6+i,d=1+i%2;
    return q(`A ${a} by ${b} photo includes an inside border ${d} unit${d===1?'':'s'} wide on every edge. What is the border area in square units?`,a*b-(a-2*d)*(b-2*d),
      `Remove the unbordered rectangle from the whole.|The border cuts into both ends of each dimension.|The inside rectangle measures ${a-2*d} by ${b-2*d}.|The outer area is ${a*b}. The inner area is ${(a-2*d)*(b-2*d)}.|Their difference is ${a*b-(a-2*d)*(b-2*d)} square units.`,{...rect(a,b),inset:d});
  });

  // 4 · Indirect counts
  f('divisors','Number theory','number',i=>{
    const a=2+i,n=2**a*9;
    return q(`How many positive divisors does ${n} have, including 1 and itself?`,3*(a+1),
      `Factor the number into primes.|Choose an exponent for each prime independently.|The factorization is 2^${a} × 3².|A divisor can use 0 through ${a} twos and 0 through 2 threes.|That makes ${a+1} × 3 = ${3*(a+1)} choices, including zero of both primes.`);
  });
  f('direction','Spatial reasoning','graphic',i=>{
    const a=1+i,b=[4,5,1,1,2][i];
    return q(`Turn A (${a}, ${b}) clockwise by 90° around the star at (3, 3). Mark its image.`,`(${b}, ${6-a})`,
      `Measure displacements from the star.|A rightward step becomes a downward step, and up becomes right.|The displacement (u, v) becomes (v, −u).|Subtract the center to get (${a-3}, ${b-3}). Rotate to (${b-3}, ${3-a}).|Add the center back to obtain (${b}, ${6-a}).`,{...plane([[a,b]]),pivot:[3,3],rotation:90});
  });
  f('work','Time & work','choice',i=>{
    const n=2+i;
    return q(`One tap fills a pool in ${3*n} hours, another in ${6*n} hours. How many hours do they take together at constant rates?`,2*n,
      `Add rates instead of times.|Use the slower tap’s time as a common denominator.|The faster tap fills twice as much each hour.|Together the taps fill 2/${6*n} + 1/${6*n} = 3/${6*n} of the pool per hour.|One pool takes ${6*n} ÷ 3 = ${2*n} hours.`);
  });
  f('product','Algebra','number',i=>{
    const a=i+4,b=i+2;
    return q(`Two numbers sum to ${a+b} and have product ${a*b}. What is the sum of their squares?`,a*a+b*b,
      `Expand the square of a sum.|Compare (x + y)² with x² + y².|The extra cross term is 2xy = ${2*a*b}.|The square of the sum is ${a+b}² = ${(a+b)**2}. It includes 2xy.|Subtract twice the product to get ${(a+b)**2} − ${2*a*b} = ${a*a+b*b}.`,undefined,`The numbers are ${a} and ${b}. Squaring and adding gives the same result.`);
  });
  f('tiles','Counting','choice',i=>{
    const n=3+i;
    return q(`How many rectangles, including squares, have sides on the lines of a 2 by ${n} grid?`,3*n*(n+1)/2,
      `A rectangle is fixed by four boundary lines.|Choose two horizontal lines and two vertical lines.|There are 3 horizontal lines and ${n+1} vertical lines.|Choose the two horizontal boundaries in 3 ways. There are ${n+1} × ${n} ÷ 2 = ${n*(n+1)/2} vertical pairs.|Multiply the independent choices. 3 × ${n*(n+1)/2} = ${3*n*(n+1)/2} rectangles.`,tiles(2,n));
  });
  f('abs','Logic','graphic',i=>{
    const a=3+i,b=2+i%3;
    return q(`Two points on the number line are each ${b} units from ${a}. Mark the point farther from zero.`,a+b,
      `Distance can be measured in either direction.|Subtract the distance for one point and add it for the other.|One candidate is ${a-b}. Compare it with the point on the right.|The two points are ${a} − ${b} = ${a-b} and ${a} + ${b} = ${a+b}.|Both are nonnegative. The larger, ${a+b}, lies farther from zero.`,line(a-4,a+4,1,a));
  });
  f('coin','Probability','number',i=>{
    const n=3+i;
    return q(`A fair coin is tossed ${n} times. What is the probability of getting at least one tail?`,frac(2**n-1,2**n),
      `Count the opposite event.|To avoid tails, all tosses must be heads.|There is exactly one all-heads outcome.|There are 2^${n} = ${2**n} equally likely strings, one of which has no tails.|Remove it to leave ${2**n-1} good strings. The probability is ${frac(2**n-1,2**n)}.`,{kind:'coins',count:n,test:'tail'});
  });
  f('roundtrip','Time & distance','choice',i=>{
    const n=3+i;
    return q(`A cyclist covers ${12*n} km at ${2*n} km/h and returns along the same route at ${3*n} km/h. What is the average speed for the trip in km/h?`,frac(12*n,5),
      `Use total distance divided by total time.|Find the time for each leg separately.|The outward leg takes 6 hours and the return takes 4.|The route totals ${24*n} km. Time is 6 + 4 = 10 hours.|Average speed is ${24*n} ÷ 10 = ${frac(12*n,5)} km/h.`,undefined,'',[frac(5*n,2),2*n,3*n]);
  });

  // 5 · Competition puzzles
  f('productend','Number theory','number',i=>{
    const n=26+6*i;
    return q(`Multiply all the integers from 1 to ${n}. How many zeros end the product?`,Math.floor(n/5)+Math.floor(n/25),
      `A trailing zero comes from a factor of 10.|There are more twos than fives. Count the fives.|Each multiple of 25 supplies one extra factor of 5.|The multiples of 5 supply ${Math.floor(n/5)} fives. Multiples of 25 supply ${Math.floor(n/25)} extra. No factor reaches 125.|Count one five per multiple of 5 and one extra per multiple of 25. That gives ${Math.floor(n/5)+Math.floor(n/25)} zeros.`);
  });
  f('ballot','Percentages','choice',i=>{
    const p=55+5*i,n=60+20*i,d=(2*p-100)*n/100;
    return q(`Two candidates share all votes. The winner gets ${p}% and wins by ${d} votes. How many votes were cast?`,n,
      `Compare the candidates’ shares.|Find the loser’s percentage.|The margin equals ${2*p-100}% of the votes.|The loser got ${100-p}%, so ${p}% − ${100-p}% = ${2*p-100}% represents ${d} votes.|Scale to 100%. ${d} × 100 ÷ ${2*p-100} = ${n} votes.`);
  });
  f('reflection','Spatial reasoning','graphic',i=>{
    const a=1+i,b=[2,5,1,4,3][i];
    return q(`Reflect (${a}, ${b}) over the line y = x, then move one unit right. Mark the final point.`,`(${b+1}, ${a})`,
      `Track one transformation at a time.|Reflection across y = x swaps the coordinates.|After reflection the point is (${b}, ${a}).|Swap the two coordinates to get (${b}, ${a}).|Add 1 only to the new x-coordinate to reach (${b+1}, ${a}).`,{...plane([[a,b]]),diagonal:true,moveRight:1});
  });
  f('seats','Counting','number',i=>{
    const n=4+i,a=seq(n-1,k=>k+1).reduce((x,y)=>x*y,1);
    return q(`How many ways can ${n} friends sit in a row if two particular friends must sit together?`,2*a,
      `Treat the two friends as a single block.|Arrange the block with the remaining people.|You now have ${n-1} distinct items to put in order.|There are (${n-1})! = ${a} orders of these items.|Either friend can sit first inside the block, so the total is 2 × ${a} = ${2*a}.`);
  });
  f('apples','Logic','choice',i=>{
    const a=i+6,d=i+2;
    return q(`If each child gets ${a} apples, ${d} are left. If each gets ${a+2}, the basket is short by ${d+4}. How many children are there?`,d+2,
      `Compare the two distributions.|Moving from surplus to shortage uses both amounts.|The extra demand totals ${2*d+4} apples.|The second plan needs ${d} + ${d+4} = ${2*d+4} extra apples.|Each child gets 2 more. Divide by 2 to get ${d+2} children.`);
  });
  f('polygon','Geometry','graphic',i=>{
    const n=[5,6,8,9,10][i],a=180-360/n;
    return q(`A regular polygon has interior angles of ${a}°. Mark its number of sides.`,n,
      `Imagine walking around the polygon.|The turn at each corner is the exterior angle.|One turn is 180° − ${a}° = ${360/n}°.|All equal turns add to a full 360°. Each turn measures ${360/n}°.|The number of turns is 360 ÷ ${360/n} = ${n}. That is the number of sides.`,line(3,12));
  });
  f('marbles','Probability','number',i=>{
    const a=3+i,b=4+i,n=a+b;
    return q(`From ${a} red and ${b} blue marbles, draw two at random without replacement. What is the probability of one of each?`,frac(2*a*b,n*(n-1)),
      `Either color could appear first.|The second draw has one fewer marble to choose from.|Red then blue has probability (${a}/${n}) × (${b}/${n-1}).|Each order has probability ${a*b}/${n*(n-1)}. The two orders cannot both happen.|Double the fraction and simplify to get ${frac(2*a*b,n*(n-1))}.`,{kind:'ratio',a,b,colors:['red','blue']});
  });
  f('sum','Patterns','choice',i=>{
    const n=12+2*i;
    return q(`What is 1 − 2 + 3 − 4 + … + ${n-1} − ${n} + ${n+1}?`,n/2+1,
      `Group neighboring terms in pairs.|Each odd number followed by the next even number contributes −1.|There are ${n/2} such pairs and one unpaired term.|The paired terms total −${n/2}. The final term is ${n+1}.|Add them to get ${n+1} − ${n/2} = ${n/2+1}.`,undefined,`Leave 1 alone, then each pair like −2 + 3 contributes 1.`);
  });
});
