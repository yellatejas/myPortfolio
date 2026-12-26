(()=>{
  const {model}=Bank;
  // All targets are computed from the same units and readings shown on screen.
  const lab=(level,key,cat,title,control,unit,range,output,outUnit,build,text)=>
    model(level,key,cat,title,key,control,unit,range,output,outUnit,key,build,text);
  lab('easy','lever','P','Balance beam','Left distance','steps',[1,8,1],'Left turning effect','weight-steps',i=>{
    const load=i+2,n=[4,6,3,5,2][i];
    return [{load,right:n},n-1,`Balance the beam. The right side has ${n} weights at step ${load}. Where should ${load} weights go on the left?`,`Both sides give ${n} × ${load} = ${load*n} weight-steps.`];
  },'The turning effect depends on both weight and distance from the pivot.|Watch the triangle at the center and the two load positions.|Multiply the number of weights by their distance on each side.|A seesaw is a lever with a pivot between the two riders.|A long wrench lets a mechanic turn a bolt with a smaller force.');
  lab('easy','solar','G','Solar workshop','Panels','',[1,9,1],'Total power','W',i=>{
    const watts=3+i,n=7-i;
    return [{watts},n-1,`Each sunlit panel supplies ${watts} W. Connect enough panels to produce exactly @.`,`${n} panels × ${watts} W per panel = ${n*watts} W.`];
  },'Equal panels add their power when sunlight and operating conditions stay the same.|Count the blue panels. Each one adds the same amount to the meter.|Divide the requested power by the rating of one panel.|Solar cells turn light energy directly into electrical energy.|Designers estimate the rooftop area needed to power a building.');
  lab('easy','rain','E','Rain collector','Rain each hour','mm',[1,10,1],'Depth','mm',i=>{
    const hours=i+2,n=[3,6,2,8,5][i];
    return [{hours},n-1,`The gauge starts empty. Set steady rainfall to collect @ in ${hours} hours, with no losses.`,`${hours} hours × ${n} mm per hour = ${n*hours} mm.`];
  },'A rain gauge adds up the rain falling over time.|Watch the level in the straight-sided gauge and the duration above it.|Share the total depth equally among the hours.|One millimeter of rain on a square meter is one liter of water.|Farmers use rainfall totals to plan irrigation.');
  lab('easy','poles','P','Magnet bench','Facing poles and gap','',[0,5,1],'Interaction','',i=>{
    const labels=['N–S · near','N–S · middle','N–S · far','N–N · far','N–N · middle','N–N · near'];
    const n=[0,3,2,5,1][i];
    return [{labels},n,`Can you produce a @? Adjust the facing poles and distance.`,`At this gap, ${n<3?'unlike poles pull together':'like poles push apart'}.`];
  },'Opposite magnetic poles attract. Matching poles repel.|Look at the two letters facing each other and the space between them.|Choose the direction first. A smaller gap gives a stronger effect for these magnets.|A magnet has both a north and a south pole.|Magnetic catches use attraction to keep doors shut.');
  lab('easy','phase','A','Moon tracker','Orbit step','',[0,7,1],'View from Earth','',i=>{
    const n=[4,2,0,6,3][i];
    return [{},n,`Adjust the Moon’s orbit to show “@”. Light comes from the right. Count counterclockwise from step 0.`,`The Moon is ${n} eighths of a turn from the sunward position. The visible bright part changes with the angle.`];
  },'The Sun lights half the Moon. The fraction of that half we can see changes as the Moon orbits.|Compare the Moon’s position with the small view from Earth.|The bright fraction grows in the first half of the orbit and shrinks in the second.|A lunar eclipse needs alignment near a crossing of the Moon’s tilted orbit.|Moon phase calendars help observers plan dark-sky viewing.');
  lab('easy','zoom','B','Pond microscope','Objective','×',[4,24,2],'Total magnification','×',i=>{
    const eye=[5,10,5,10,10][i],n=2+i;
    return [{eye},n,`The eyepiece magnifies ${eye}×. Choose an objective for a total magnification of @. Observe how the pond organism changes size.`,`The eyepiece and objective multiply. ${eye} × ${4+n*2} = ${eye*(4+n*2)}.`];
  },'A compound microscope uses two sets of lenses to magnify an image.|Look at the eyepiece label and the circular field of view.|Divide the desired total magnification by the eyepiece power.|Greater magnification alone does not guarantee finer detail.|Microscopes reveal tiny organisms that are hard to see in pond water.');
  lab('easy','states','C','Water particles','Temperature','°C',[-10,110,30],'State','',i=>{
    const names=['a rigid solid','liquid water warmer than 40 °C but cooler than 65 °C','a gas','a liquid below 30 °C','a liquid above 70 °C'];
    const index=[0,2,4,1,3][i];
    return [{},index,`At normal sea-level pressure, make this sample of pure water ${names[i]}. Use the slider settings.`,`Compare ${index*30-10} °C with the freezing and boiling points, 0 °C and 100 °C.`];
  },'Water can change state when it gains or loses energy.|Watch whether the dots stay in rows, slide together or spread throughout the container.|At normal pressure water is liquid between its freezing and boiling points.|Molecules in ice still vibrate even when they stay in fixed positions.|Freezers remove heat so liquid water can turn into ice.');
  lab('easy','rover','G','Rover mission','Drive time','s',[1,10,1],'Travel','m',i=>{
    const speed=1+i,n=8-i;
    return [{speed},n-1,`A rover moves at ${speed} m each second. Program its run time to stop at the @ marker.`,`${speed} m per second for ${n} seconds gives ${n*speed} m.`];
  },'At a steady speed the rover travels equal distances in equal times.|Watch the wheels and compare the endpoint with the ruler.|Count how many equal steps of one second fit into the distance.|Real rovers can estimate travel from wheel rotations.|Programmers give small robots timed driving instructions.');

  lab('medium','circuit','P','Circuit builder','Supply voltage','V',[1,12,1],'Current','A',i=>{
    const resistance=[2,3,4,5,6][i],n=[6,9,4,10,3][i];
    if(i>=3){
      const turns=20,amps=n/resistance,target=amps*turns;
      return [{resistance,turns},n-1,
        `Close the switch. What voltage gives this electromagnet ${target} ampere-turns? Its ${turns}-turn coil has a resistance of ${resistance} Ω. Multiply current by turns to get ampere-turns.`,
        `The current must be ${target} ÷ ${turns} = ${amps} A. This needs ${amps} × ${resistance} = ${n} V.`,
        ['Current in a coil produces a magnetic field. After it settles, current equals voltage divided by resistance.',
         'Compare the current meter and the ampere-turns reading beside the coil.',
         'Divide the requested ampere-turns by the turn count before applying Ohm’s law.',
         'Reversing the current reverses the magnetic poles of an electromagnet.',
         'A scrapyard crane switches an electromagnet on to lift steel and off to release it.']];
    }
    return [{resistance},n-1,`Close the switch, then set the voltage to drive @ through a model lamp with constant resistance ${resistance} Ω.`,`${n} V ÷ ${resistance} Ω = ${n/resistance} A in the closed loop.`];
  },'For an ohmic device, voltage equals current multiplied by resistance.|Inspect the switch gap and resistance label. The lamp needs a complete loop.|Multiply the target current by the resistance to find the supply voltage.|Real filament lamps change resistance as they warm up.|Ohm’s law helps engineers size resistors for indicator lights.');
  lab('medium','water','C','Molecule builder','Oxygen molecules','',[1,6,1],'H₂O molecules','',i=>{
    const n=[2,4,1,5,3][i];
    return [{},n-1,`In the particle model, hydrogen adjusts to match the oxygen. Set the oxygen count to make exactly ${n*2} water molecules.`,`${n} O₂ and ${n*2} H₂ supply ${n*2} oxygen atoms and ${n*4} hydrogen atoms.`];
  },'Atoms are rearranged during a reaction. Each water molecule contains one oxygen atom.|Compare the pairs of red oxygen atoms with the single red center in each product.|Every O₂ molecule supplies two oxygen atoms. Count atoms rather than just molecules.|The equation 2H₂ + O₂ → 2H₂O conserves both kinds of atoms.|Particle models help students check that chemical equations are balanced.');
  lab('medium','offspring','B','Inheritance lab','Offspring in model','',[4,40,4],'Expected dominant trait','',i=>{
    const ratio=i%2?2:3,n=i+2;
    return [{ratio},n-1,`For Aa × ${ratio===2?'aa':'Aa'} with complete dominance, adjust the group size until @ offspring are expected to show the dominant trait. Use the inheritance grid.`,`${n*4} × ${ratio}/4 = ${n*ratio} expected to express the trait.`];
  },'Each square in this single-gene model is equally likely. One uppercase allele is enough for the dominant trait.|Count the squares containing at least one uppercase letter.|Multiply the sample size by the fraction of squares with a capital letter.|Expected counts describe an average. A small real group may differ.|Inheritance grids help predict trait frequencies across many offspring.');
  lab('medium','orbit','A','Orbital clock','Orbit radius','AU',[1,9,1],'Period','years',i=>{
    const n=[1,4,9,2,6][i];
    return [{},n-1,`Choose a circular orbit around a Sun-mass star with a year lasting about @. The meter rounds to four decimal places.`,`At ${n} AU, the period is the square root of ${n**3} years².`];
  },'A planet farther from the same star moves more slowly along a longer path.|Follow the planet and compare the orbit radius with the period meter.|For this star, period squared in years equals radius cubed in AU.|One astronomical unit is approximately the average Earth–Sun distance.|Astronomers estimate orbital distances from regular dips in starlight.');
  lab('medium','gear','G','Gear train','Input speed','rpm',[10,100,10],'Output speed','rpm',i=>{
    const driver=12,driven=[24,36,48,24,36][i],n=[6,3,8,5,9][i];
    return [{driver,driven},n-1,`A ${driver}-tooth gear drives a ${driven}-tooth gear. Set the input speed so the output turns at @.`,`${n*10} × ${driver} ÷ ${driven} = ${n*10*driver/driven} rpm.`];
  },'Meshing gears pass the same number of teeth per minute at their contact.|Compare the driver and output tooth counts and watch the opposite rotations.|The larger gear needs more teeth to pass for each complete turn.|A pair of external gears reverses the direction of rotation.|Robot drivetrains use gears to trade speed for torque.');
  lab('medium','mirror','P','Mirror studio','Incidence angle','°',[5,75,5],'Angle between rays','°',i=>{
    const n=[15,30,45,55,70][i];
    return [{},n/5-1,`Move the incident beam until the opening between the two rays above the mirror is @. Measure angles from the normal.`,`The incoming and outgoing rays each make ${n}° with the normal. Together they span ${2*n}°.`];
  },'The angle of reflection equals the angle of incidence.|Compare the rays on either side of the dashed perpendicular line.|The normal bisects the opening between the two rays.|A smooth mirror produces a sharp image because its local normals are aligned.|Designers direct light through periscopes with angled mirrors.');
  lab('medium','seismic','E','Seismic station','Source distance','km',[12,120,12],'Arrival gap','s',i=>{
    const n=[2,4,7,5,9][i];
    return [{p:6,s:3},n-1,`P waves travel at 6 km/s and S waves at 3 km/s in this uniform model. Move the station until the arrival gap is @.`,`S takes ${4*n} s and P takes ${2*n} s. The difference is ${2*n} s.`];
  },'The faster P wave arrives first. Greater distance increases the time gap.|Compare the two arrival marks along the time scale.|Compute distance divided by each speed and subtract the shorter time.|S waves cannot travel through a liquid outer core.|Networks use arrival differences and realistic speed models to locate earthquakes.');
  lab('medium','wind','G','Wind farm','Wind speed','m/s',[1,9,1],'Available power','W',i=>{
    const base=2+i,n=[3,4,6,2,5][i];
    return [{base},n-1,`The wind crossing this rotor carries ${base} W at 1 m/s. Adjust speed until it carries @. Assume fixed area and air density.`,`Power scales as ${base} × ${n}³ = ${base*n**3} W.`];
  },'Available wind power grows with the cube of speed.|Look at the moving air and the output meter as you change speed.|Doubling wind speed multiplies the available power by eight.|A working turbine captures only part of the power in moving air.|Wind surveys help planners compare possible turbine sites.');


  lab('hard','drop','P','Vacuum drop','Fall time','s',[1,9,1],'Distance','m',i=>{
    const g=[10,4,8,6,12][i],n=[5,4,7,6,3][i];
    return [{g},n-1,`On a world with g = ${g} m/s² a ball falls from rest in a vacuum. Stop the model when it has fallen @. Assume uniform gravity.`,`½ × ${g} × ${n}² = ${g*n*n/2} m.`];
  },'Constant acceleration from rest gives displacement proportional to time squared.|Compare the widening gaps between successive positions of the ball.|Use d = ½gt². Double the target distance, divide by g and take the positive square root.|In a vacuum, objects dropped together from rest fall equally fast regardless of mass.|Engineers use accelerated motion models to estimate landing speeds.');
  lab('hard','gas','C','Gas piston','Volume','L',[1,10,1],'Pressure','kPa',i=>{
    const constant=(4+i)*(60+i*5),n=[4,5,6,7,8][i];
    return [{constant},n-1,`An ideal gas starts at 2 L and ${constant/2} kPa. Keep temperature and amount fixed. Move the piston to reach @.`,`The initial product is ${constant} kPa·L. At ${n} L, ${constant} ÷ ${n} = ${constant/n} kPa.`];
  },'At fixed temperature and particle count, absolute pressure varies inversely with volume.|Watch how a fixed number of dots occupies a changing space under the piston.|The product of pressure and volume remains constant. Divide the initial product by the target pressure.|For a fixed amount of ideal gas, doubling the volume at constant temperature halves the pressure.|Pistons illustrate the relationship between gas pressure and volume.');
  lab('hard','carbon','B','Forest carbon budget','Daylight','h',[4,16,1],'Daily net uptake','g C',i=>{
    const rate=i+3,cost=12+2*i,n=[8,11,7,13,10][i];
    return [{rate,cost},n-4,`Plants fix ${rate} g C per daylight hour. Daily respiration releases ${cost} g C. Set daylight for a net gain of @ over one day.`,`${n} × ${rate} − ${cost} = ${n*rate-cost} g C per day.`];
  },'Net primary production is gross fixation minus plant respiration.|Compare the green gross uptake bar with the fixed orange loss bar.|Add the respiration loss to the net target to recover the gross amount needed.|Plants respire in daylight and darkness.|Carbon budgets help ecologists estimate how much plant material a habitat can support.');
  lab('hard','decay','E','Geologic clock','Elapsed half-lives','',[0,6,1],'Parent remaining','%',i=>{
    const n=[3,5,1,4,2][i];
    return [{},n,`In a closed mineral sample, find the elapsed number of half-lives when @ of the original parent isotope remains.`,`Starting at 100%, divide by two ${n} time${n===1?'':'s'}. The result is ${100/2**n}%.`];
  },'A fixed fraction of the remaining parent isotope decays in each half-life.|Compare the bright parent dots with all 64 starting dots.|Repeatedly halve the starting percentage. Count the intervals, excluding the initial state.|Different isotopes have very different characteristic half-lives.|Geologists use suitable isotope systems to estimate the ages of rocks.');
  lab('hard','gravity','A','Gravity field','Radius from center','R',[1,8,1],'Acceleration','m/s²',i=>{
    const g=[36,32,25,72,16][i],n=[3,4,5,6,2][i];
    return [{g},n-1,`Surface gravity is ${g} m/s². Move a probe to where it experiences @. Measure from the center in planet radii R.`,`At ${n} R the strength is ${g} ÷ ${n}² = ${g/n**2} m/s².`];
  },'Outside a spherical planet gravitational acceleration follows an inverse-square law.|Use the distance from the center, including the planet’s radius.|Find the ratio of surface gravity to target gravity, then take its square root.|Orbiting astronauts are still pulled by gravity. They are in continuous free fall.|Mission planners calculate how gravitational acceleration changes along a spacecraft’s path.');
  lab('hard','induction','P','AC transformer','Secondary turns','',[10,100,10],'Output voltage','V',i=>{
    const primary=20+10*i,volts=primary/5,n=[4,7,3,9,5][i];
    return [{primary,volts},n-1,`An ideal transformer has ${primary} primary turns and ${volts} V AC input. Choose a secondary winding to produce @ AC.`,`${volts} × ${n*10} ÷ ${primary} = ${n*2} V.`];
  },'The voltage ratio of an ideal transformer equals its turns ratio.|Compare the primary and secondary winding counts on the same core.|Find volts per turn on the input side. The same value applies to the output side.|A steady magnetic flux alone cannot induce a voltage in a stationary winding.|Electric grids use transformers to change AC voltage for transmission and distribution.');
  lab('hard','acid','C','Acidity scale','pH','',[1,13,1],'pOH','',i=>{
    const n=[3,9,5,11,7][i];
    return [{},n-1,`A dilute aqueous sample at 25 °C has a hydroxide concentration of 10${String(14-n).split('').map((k,j)=>(j===0?'⁻':'')+'⁰¹²³⁴⁵⁶⁷⁸⁹'[k]).join('')} mol/L. Choose its pH on the ideal scale.`,`The pOH is ${14-n}. Subtract it from 14 to obtain pH ${n}.`];
  },'At 25 °C, pH and pOH add to approximately 14 in this ideal dilute model.|Look for the complementary pOH reading and watch the indicator color.|For a concentration of 10 to a negative power, the magnitude of that exponent gives pOH here.|One pH step represents a tenfold change in hydrogen ion activity.|Water quality teams monitor pH to understand conditions for aquatic life.');
  lab('hard','motor','G','Electric motor','Input power','W',[10,120,10],'Useful power','W',i=>{
    const eff=50+i*10,n=[6,9,4,8,10][i];
    return [{eff},n-1,`An electric motor is ${eff}% efficient at its operating point. Set the input needed to deliver @ of mechanical power.`,`${n*10} W × ${eff}/100 = ${n*eff/10} W of mechanical power.`];
  },'Efficiency is useful output divided by total input.|Compare the useful output with the energy flow leaving as heat and other losses.|Divide the required output by efficiency expressed as a decimal.|Friction and electrical resistance can convert energy into heat.|Motor efficiency helps estimate a robot’s battery requirements.');
})();
