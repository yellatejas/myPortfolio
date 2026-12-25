Bank.level('easy',({f,q,seq,join,line,tiles,plane,rect,clock,track,frac})=>{
  // 1 · Make connections
  f('pair','Mental math','choice',i=>{
    const a=13+3*i,b=40-a,c=7+i;
    return q(`Three baskets hold ${a}, ${c} and ${b} plums. How many plums are there altogether?`,40+c,
      `Look for a friendly pair of numbers.|Try adding the first and last baskets.|Those two baskets make four tens.|Group the outer baskets. ${a} + ${b} = 40.|Add the middle basket. 40 + ${c} = ${40+c} plums.`);
  });
  f('garden','Fractions','graphic',i=>{
    const n=i+3;
    return q(`A garden has ${2*n} equal plots. Shade half of them for sunflowers.`,n,
      `Half means one of two equal parts.|Compare the two rows.|One complete row covers half the garden.|There are 2 rows with ${n} plots each.|One half is ${2*n} ÷ 2 = ${n} plots. Any ${n} work.`,tiles(2,n));
  });
  f('frog','Patterns','graphic',i=>{
    const a=i+2,b=i+1;
    return q(`A frog makes equal jumps. It lands on ${b}, ${b+a} and ${b+2*a}. Mark its next landing.`,b+3*a,
      `Look at the gaps between landings.|Subtract one landing from the next.|Each jump is ${a} spaces long.|Both gaps are ${a}, so the frog adds ${a} each time.|The next stop is ${b+2*a} + ${a} = ${b+3*a}.`,line(b,b+4*a,a,b+2*a));
  });
  f('gate','Geometry','number',i=>{
    const s=4+2*i;
    return q(`A square pen has sides of ${s} m. One whole side is a gate. How many meters of fence cover the other sides?`,3*s,
      `Think about the boundary of the square.|Leave the gate out of your count.|You need three equal lengths.|A square has 4 equal sides. Removing the gate leaves 4 − 1 = 3 sides.|The fence measures 3 × ${s} = ${3*s} m.`,rect(s,s),`Start with the perimeter of ${4*s} m and subtract the ${s} m gate.`);
  });
  f('lineup','Logic','choice',i=>{
    const a=4+i,b=7+2*i;
    return q(`Mia has ${a} runners ahead of her and ${b} behind her. How many runners are in the race?`,a+b+1,
      `Picture the line in three parts.|Count the runners on both sides first.|The two groups together contain ${a+b} runners, excluding Mia.|There are ${a} + ${b} = ${a+b} other runners.|Include Mia once to get ${a+b+1} runners.`);
  });
  f('dozen','Word problems','number',i=>{
    const n=2+i,b=9-i;
    return q(`A bakery needs ${12*n+b} rolls. It has ${n} full boxes of a dozen. How many more rolls does it need?`,b,
      `A dozen is a group of 12.|Multiply 12 by the number of boxes.|The full boxes hold ${12*n} rolls.|The bakery has ${n} × 12 = ${12*n} rolls.|Subtract from the order. ${12*n+b} − ${12*n} = ${b} rolls.`);
  });
  f('age','Riddles','choice',i=>{
    const n=10+i,d=i%3+2;
    return q(`In ${d} years I will turn ${n+d}. How old was I two years ago?`,n-2,
      `Draw a timeline with today in the middle.|Go backward from the future birthday.|First subtract ${d} years to get back to today.|My age now is ${n+d} − ${d} = ${n}.|Two years earlier I was ${n} − 2 = ${n-2}.`,undefined,`Go back ${d+2} years in a single step from age ${n+d}.`);
  });
  f('votes','Statistics','number',i=>{
    const a=3+i,b=11+2*i,c=7+i;
    return q(`Three teams received ${c}, ${b} and ${a} votes. How many votes separate first and last place?`,b-a,
      `Compare the tallest and shortest bars.|Find the largest and smallest totals.|Only ${b} and ${a} matter for this gap.|The winning team has ${b} votes. The last team has ${a}.|The difference is ${b} − ${a} = ${b-a} votes.`,{kind:'bars',values:[c,b,a]});
  });

  // 2 · Work backward
  f('time','Time & distance','graphic',i=>{
    const h=9+i%4,n=4+i,ans=(h+n-1)%12+1;
    return q(`A train leaves at ${h} o’clock. Select the hour it arrives after ${n} hours.`,ans,
      `The hour hand moves clockwise.|Move one tick per hour, wrapping after 12.|Count ${12-h} hour mark${h===11?'':'s'} to reach 12 from the start.|To get to 12, find 12 − ${h} = ${12-h} hour${h===11?'':'s'}.|From 12, move ahead ${n} − ${12-h} = ${ans} hour${ans===1?'':'s'}. The train arrives at ${ans} o’clock.`,{...clock(h),turns:n});
  });
  f('socks','Logic','choice',i=>{
    const n=i+3;
    return q(`A drawer has many socks in each of ${n} colors. In the dark, how many must you take to be sure of a matching pair?`,n+1,
      `Imagine the least lucky draw.|Keep drawing a new color for as long as possible.|After ${n} different colors, no new color is left.|The first ${n} socks could all have different colors.|The next sock must match. You need ${n} + 1 = ${n+1} socks.`);
  });
  f('side','Geometry','number',i=>{
    const w=9+i,h=3+2*i;
    return q(`A rectangular mat has a perimeter of ${2*(w+h)} cm. Its length is ${w} cm. What is its width in cm?`,h,
      `Opposite edges are equal.|Half the perimeter is one length plus one width.|One length and one width total ${w+h} cm.|Divide the perimeter by 2 to get ${w+h} cm.|Take away the length. ${w+h} − ${w} = ${h} cm.`,rect(w,'?'));
  });
  f('outfits','Counting','choice',i=>{
    const a=2+i,b=3+i%2;
    return q(`A puppet has ${a} hats and ${b} scarves, all different. How many outfits use exactly one of each?`,a*b,
      `Think of a tree of choices.|Pick a hat first and pair it with every scarf.|Each of the ${a} hats starts a group of ${b} outfits.|For one hat there are ${b} ways to pick a scarf.|The groups do not overlap, so ${a} × ${b} = ${a*b} outfits.`,{kind:'array',rows:a,cols:b});
  });
  f('mirror','Spatial reasoning','graphic',i=>{
    const x=1+i%2,y=1+i;
    return q(`Point A is at (${x}, ${y}). Tap its mirror image across the dashed vertical line at x = 3.`,`(${6-x}, ${y})`,
      `A mirror keeps distances to its surface equal.|Keep the second coordinate unchanged.|A is ${3-x} unit${x===2?'':'s'} left of the line. Move that far to the right of it.|Measure the horizontal gap. 3 − ${x} = ${3-x}.|The reflected x is 3 + ${3-x} = ${6-x}, so the point is (${6-x}, ${y}).`,{...plane([[x,y]]),mirror:3});
  });
  f('machine','Riddles','number',i=>{
    const a=6+i,b=7+i*2;
    return q(`A machine doubles my number and adds ${b}. The display reads ${2*a+b}. What went in?`,a,
      `Undo the operations in reverse order.|Undo the addition first.|The doubled number is ${2*a+b} − ${b}.|Subtract ${b} from ${2*a+b} to get ${2*a}.|Undo doubling. ${2*a} ÷ 2 = ${a}.`);
  });
  f('marbles','Fractions','choice',i=>{
    const a=3+i;
    return q(`One quarter of ${4*a} marbles are green. All others are blue. How many are blue?`,3*a,
      `Split the collection into four equal groups.|Only one group is green.|Each group has ${a} marbles.|One quarter is ${4*a} ÷ 4 = ${a} marbles.|Blue takes the other three groups, so 3 × ${a} = ${3*a}.`,tiles(4,a),`Subtract the green marbles from the total. ${4*a} − ${a} = ${3*a}.`);
  });
  f('posts','Word problems','number',i=>{
    const a=5+i,b=2+i%3;
    return q(`A straight path is ${a*b} m long. There is a post at each end and one every ${b} m along it. How many posts are there?`,a+1,
      `Think about the spaces between posts.|Divide the length by the spacing.|The path has ${a} gaps. Remember the starting post.|There are ${a*b} ÷ ${b} = ${a} gaps.|Each gap ends in one post. Add the first post for ${a+1} posts.`,line(0,a*b,b));
  });

  // 3 · Find hidden structure
  f('magic','Puzzles','choice',i=>{
    const a=[8,1,6,3,5,7,4,9,2].map(x=>x+i*2),k=[0,2,4,7,5][i],n=a[k],r=k<3?2:0;
    a[k]=null;
    return q(`In this magic square, the row with ${a.slice(r*3,r*3+3).join(", ")} has the same sum as every other row. What number belongs in the empty cell?`,n,
      `Look for a complete row.|Add the numbers in row ${r+1}.|Each row must total ${15+6*i}.|The complete row gives ${a.slice(r*3,r*3+3).join(' + ')} = ${15+6*i}.|The two known cells in the incomplete row total ${15+6*i-n}. The gap is ${15+6*i} − ${15+6*i-n} = ${n}.`,{kind:'matrix',cells:a});
  });
  f('jump','Number theory','graphic',i=>{
    const n=i+4,a=4*n-2;
    return q(`Mark the smallest multiple of ${n} greater than ${a}.`,4*n,
      `Multiples come from equal jumps starting at 0.|Find a multiple just below the target.|Three jumps land at ${3*n}, still too low.|The third multiple is 3 × ${n} = ${3*n}, less than ${a}.|One more jump reaches 4 × ${n} = ${4*n}. It is the first multiple past ${a}.`,line(a-3,a+5,1,a));
  });
  f('border','Patterns','number',i=>{
    const n=2+i;
    return q(`A ${n} by ${n} square grows to ${n+1} by ${n+1}. How many unit tiles must be added?`,2*n+1,
      `Think about the area before and after.|Compare the two square numbers.|The old square holds ${n*n} tiles.|The larger square has ${(n+1)**2} tiles and the smaller has ${n*n}.|Subtract to get ${(n+1)**2} − ${n*n} = ${2*n+1} new tiles.`,tiles(n,n),`Add a row of ${n} and then a column of ${n+1}, including the new corner.`);
  });
  f('shake','Counting','choice',i=>{
    const n=4+i;
    return q(`Each of ${n} friends shakes hands with every other friend once. How many handshakes take place?`,n*(n-1)/2,
      `Both people share a single handshake.|Count from each person’s point of view.|Counting ${n-1} for each person counts each pair twice.|Each friend meets ${n-1} others. That gives ${n*(n-1)} individual counts.|Divide by 2 for pairs. ${n*(n-1)} ÷ 2 = ${n*(n-1)/2}.`,undefined,`Add ${n-1} + ${n-2} + … + 1, counting only new partners each time.`);
  });
  f('shells','Logic','number',i=>{
    const a=8+2*i,b=3+i;
    return q(`Two jars hold ${2*a+b} shells. The red jar has ${b} more than the blue jar. How many are in the red jar?`,a+b,
      `Equal groups are easier to count.|Set aside the extra red shells.|The equal parts together hold ${2*a} shells.|Remove the extra ${b}. The two equal parts each contain ${2*a} ÷ 2 = ${a}.|Put the extras back in the red jar. ${a} + ${b} = ${a+b}.`);
  });
  f('mosaic','Fractions','graphic',i=>{
    const n=3+i;
    return q(`An artist wants two thirds of this ${3*n}-tile mosaic to be blue. Shade the correct number of tiles.`,2*n,
      `The denominator tells you how many equal parts to use.|Use the three rows as your equal parts.|One third of the mosaic has ${n} tiles.|Divide ${3*n} tiles into 3 equal rows of ${n}.|Two rows give 2 × ${n} = ${2*n} tiles. Any ${2*n} tiles work.`,tiles(3,n));
  });
  f('change','Mental math','choice',i=>{
    const a=23+3*i,b=8+i;
    return q(`You hand over 100 cents for two pencils at ${a} cents each and one eraser at ${b} cents. How much change in cents?`,100-2*a-b,
      `Find the total cost before the change.|Double only the pencil price.|The pencils together cost ${2*a} cents.|Add the eraser for a total of ${2*a} + ${b} = ${2*a+b} cents.|Subtract from 100. You get ${100-2*a-b} cents back.`);
  });
  f('mean','Statistics','number',i=>{
    const n=6+i;
    return q(`Kai wants an average of ${n} points over three rounds. He scored ${n-3} and ${n+1}. What exact score does he need next?`,n+2,
      `Imagine sharing the points equally.|Multiply the target average by 3.|The total must be ${3*n} points.|The first two scores add to ${n-3} + ${n+1} = ${2*n-2}.|The remaining score is ${3*n} − ${2*n-2} = ${n+2}.`,undefined,`A deficit of 3 and a surplus of 1 leave a deficit of 2. Aim 2 above average.`);
  });

  // 4 · Combine two ideas
  f('farm','Logic','number',i=>{
    const n=9+2*i,r=3+i;
    return q(`A farm has ${n} animals, all chickens or rabbits. They have ${2*(n+r)} legs in total. How many rabbits are there?`,r,
      `Try an imaginary all-chicken farm.|Count how many legs that farm would have.|Each swap from chicken to rabbit adds 2 legs.|With only chickens there would be ${2*n} legs, leaving ${2*r} extra.|Each rabbit accounts for 2 extra legs. ${2*r} ÷ 2 = ${r} rabbits.`);
  });
  f('cycle','Patterns','choice',i=>{
    const n=34+7*i,a=[3,7,2,8],r=(n-1)%4;
    return q(`A long ribbon repeats 3, 7, 2, 8 in that order. What number is in position ${n}, counting from 1?`,a[r],
      `Find the length of one whole cycle.|Set aside groups of four before the chosen spot.|There are ${n-1-r} positions in those full groups.|Skip ${(n-1-r)/4} groups of 4. The next group starts at ${n-r}.|Within it, position ${r+1} shows ${a[r]}.`,undefined,'',a.filter(v=>v!==a[r]));
  });
  f('clockwise','Spatial reasoning','graphic',i=>{
    const h=2+i*2,n=[1,2,3,1,3][i],a=(h+3*n-1)%12+1;
    return q(`A pointer starts at ${h} on a clock. Where does it point after ${n} clockwise quarter-turn${n===1?'':'s'}?`,a,
      `A full turn passes 12 equal spaces.|Divide those spaces by 4.|Each quarter-turn moves 3 hour marks.|Move ${n} × 3 = ${3*n} spaces clockwise.|Start at ${h} and count ${3*n} marks, wrapping after 12. You land on ${a}.`,{...clock(h),turns:3*n});
  });
  f('consecutive','Riddles','number',i=>{
    const n=11+3*i;
    return q(`Five consecutive whole numbers add to ${5*n}. What is the largest of them?`,n+2,
      `Think about the number in the center.|Pair the outside numbers and compare their average with the middle.|The center equals the total divided by 5.|The differences around the middle cancel. The middle is ${5*n} ÷ 5 = ${n}.|Count two places up to ${n+2}, the largest.`);
  });
  f('work','Time & work','choice',i=>{
    const n=3+i;
    return q(`Four identical printers together print ${8*n} pages in 2 minutes. How many pages can three of them print in 5 minutes at the same rate?`,15*n,
      `Find what one printer does in one minute.|Start by dividing the output equally among 4 printers.|One printer makes ${2*n} pages in 2 minutes.|One printer makes ${2*n} ÷ 2 = ${n} pages per minute.|Three printers working for 5 minutes make 3 × 5 × ${n} = ${15*n} pages.`);
  });
  f('squares','Geometry','number',i=>{
    const n=3+i;
    return q(`How many squares of all sizes have sides along the lines of this 2 by ${n} grid?`,3*n-1,
      `Group the squares by side length.|Count unit squares and then larger squares.|A 2 by 2 window can start in any column except the last.|There are 2 × ${n} = ${2*n} unit squares and ${n-1} squares of side 2.|No larger square fits. The total is ${2*n} + ${n-1} = ${3*n-1}.`,tiles(2,n));
  });
  f('moves','Counting','graphic',i=>{
    const x=1+i%3,y=1+i%2,b=i%2+2,c=i%3+1;
    return q(`Start at A (${x}, ${y}). Move ${b} steps right and ${c} up. Then move one step left. Mark the finish.`,`(${x+b-1}, ${y+c})`,
      `Horizontal and vertical moves are independent.|Cancel the left step against one right step.|The net move is ${b-1} right and ${c} up.|The new x is ${x} + ${b} − 1 = ${x+b-1}.|The new y is ${y} + ${c} = ${y+c}. Finish at (${x+b-1}, ${y+c}).`,plane([[x,y]]));
  });
  f('club','Word problems','choice',i=>{
    const n=12+2*i,a=9+i,b=4+i;
    return q(`In a class of ${n+a-b} students, ${n} play chess and ${a} play tennis. Everyone plays at least one. How many play both?`,b,
      `A student can appear on both lists.|Add the two list sizes.|Every extra name above the class size is a second appearance.|The lists contain ${n} + ${a} = ${n+a} names altogether.|Remove one count for every student. ${n+a} − ${n+a-b} = ${b} students appear twice.`);
  });

  // 5 · Olympiad finish
  f('reverse','Number theory','number',i=>{
    const a=4+i,b=1+i%3;
    return q(`My two digits sum to ${a+b}. Reversing them makes me ${9*(a-b)} smaller. What number am I?`,10*a+b,
      `Swapping two digits changes their place values.|Each unit of difference between digits changes the number by 9 when reversed.|The tens digit exceeds the ones digit by ${a-b}.|Remove the difference from the sum. ${a+b} − ${a-b} = ${2*b}, twice the ones digit.|The ones digit is ${b} and the tens digit is ${a}. The number is ${10*a+b}.`);
  });
  f('paths','Counting','choice',i=>{
    const n=3+i;
    return q(`A robot must go ${n} blocks east and 2 blocks north, one block per move. How many shortest routes are possible on an open grid?`,(n+1)*(n+2)/2,
      `A shortest route has no backward moves.|Choose which moves will go north.|There are ${n+2} choices for one north step, then ${n+1} for the other.|The ${n+2} moves contain just two north steps. Choosing their positions in order gives ${(n+1)*(n+2)} pairs.|Swapping these two choices gives the same route. Divide by 2 to get ${(n+1)*(n+2)/2}.`,tiles(2,n));
  });
  f('remainder','Fractions','graphic',i=>{
    const n=2+i;
    return q(`A baker sells half of ${4*n} buns, then half of what is left. Shade all the buns sold.`,3*n,
      `The second half refers to the smaller pile.|Use four rows to show the original collection.|After selling two rows, half of the remaining two rows is one row.|The first sale is ${2*n} buns. The second is ${2*n} ÷ 2 = ${n}.|Together that is ${2*n} + ${n} = ${3*n} buns sold.`,tiles(4,n));
  });
  f('bridge','Time & distance','number',i=>{
    const a=3+i,b=5+i,d=4+i;
    return q(`Two hikers start ${(a+b)*d} km apart and walk toward each other at ${a} and ${b} km per hour. How many hours until they meet?`,d,
      `Watch the gap between the hikers.|They both help close the gap each hour.|The distance shrinks by ${a+b} km per hour.|Add the speeds. ${a} + ${b} = ${a+b} km per hour.|Divide the starting gap by this rate. ${(a+b)*d} ÷ ${a+b} = ${d} hours.`,track(a,b));
  });
  f('tens','Puzzles','choice',i=>{
    const n=2+i;
    return q(`A book has pages numbered 1 through ${10*n+5}. How many times does the digit 2 appear in its page numbers?`,n+1+(n===2?6:10),
      `Count the ones and tens places separately.|Remember that page 22 contributes twice.|In the ones place, start at 2 and keep adding 10.|The ones digit is 2 on ${join(seq(n+1,k=>2+10*k))}, giving ${n+1} appearances.|The tens digit is 2 from 20 to ${Math.min(29,10*n+5)}. Add ${n===2?6:10} more to get ${n+1+(n===2?6:10)}.`);
  });
  f('odds','Patterns','graphic',i=>{
    const n=4+i;
    return q(`The pattern 1, 4, 9, 16, … grows by consecutive odd numbers. Mark term ${n+1} on the line.`,(n+1)**2,
      `Look for familiar shapes in the numbers.|Write the first terms as 1 × 1, 2 × 2 and 3 × 3.|Term ${n} is ${n*n}. The next gap is ${2*n+1}.|The odd gaps build squares. Term ${n+1} is a square of side ${n+1}.|Add the next border. ${n*n} + ${2*n+1} = ${(n+1)**2}.`,line((n+1)**2-2-i,(n+1)**2+6-i));
  });
  f('bags','Logic','number',i=>{
    const a=3+i,b=4+i%2;
    return q(`There are ${a} flavors of candy with plenty of each. How many candies must you draw blindly to guarantee ${b} of a single flavor?`,a*(b-1)+1,
      `Think of a draw that just misses the goal.|For each flavor, try stopping one short of the target.|You can have ${b-1} of each flavor and still fall short.|At most ${a} × ${b-1} = ${a*(b-1)} candies can avoid a group of ${b}.|One more forces some flavor to reach ${b}. The guarantee is ${a*(b-1)+1}.`);
  });
  f('cut','Geometry','choice',i=>{
    const a=9+i,b=6+i,h=2+i;
    return q(`Cut a ${h} cm square from one corner of a ${a} cm by ${b} cm rectangle. What is the perimeter of the L-shaped piece in cm?`,2*(a+b),
      `Trace the edges before and after the cut.|Compare removed edges with newly exposed edges.|Two lengths of ${h} cm disappear and two equal lengths appear.|The original perimeter is 2 × (${a} + ${b}) = ${2*(a+b)} cm.|The cut removes ${2*h} cm and adds back ${2*h} cm. The perimeter stays ${2*(a+b)} cm.`,{...rect(a,b),cut:h});
  });
});
