(()=>{
const {chart}=Bank;
const day='Mon/Tue/Wed/Thu';
chart('easy','sprout','B','Seedling diary',day,'cm',
  'Growth is the change in height over time.|Compare Monday with Thursday. Tap either bar to inspect the reading.|Subtract the starting height from the ending height.|A seedling can change its direction of growth in response to light.|Gardeners compare growth over equal time periods.',
  i=>{const a=2+i,b=5+2*i;return [[a,a+2,b+1,a+b],`Plant ${i+1} grew between Monday and Thursday. How many centimeters did it gain?`,b,`The plant started at ${a} cm and finished at ${a+b} cm. The gain is ${a+b} − ${a} = ${b} cm.`]});
chart('easy','temperature','E','Weather station','8 am/Noon/3 pm/8 pm','°C',
  'The temperature range is the warmest reading minus the coolest.|Compare the highest and lowest bars.|Read both values in degrees Celsius and count the gap between them.|Sunlight heats the ground, which then warms the air above it.|Weather stations track temperature swings to help growers protect crops.',
  i=>{const a=6+i,b=17+2*i;return [[a,b-2,b,a+2],`At weather station ${i+1}, how many degrees separate the warmest and coolest readings?`,b-a,`The high is ${b} °C and the low is ${a} °C. The range is ${b} − ${a} = ${b-a} °C.`,[2,0]]});
chart('easy','sky','A','Sky survey','North/East/South/West','meteors',
  'Counts from separate, nonoverlapping observations can be added.|Find the two directions named in the question.|Count only the meteors from those two sky sectors.|Meteors are streaks of light from material entering an atmosphere.|Observers divide the sky into sectors to count meteor activity.',
  i=>{const a=3+i,b=6+i*2;return [[a,b+1,b,4],`During watch ${i+1}, how many meteors appeared in the north and south sectors combined?`,a+b,`North showed ${a} and south showed ${b}. The total is ${a} + ${b} = ${a+b} meteors.`,[0,2]]});
chart('easy','travel','P','Toy car trial','Start/1 s/2 s/3 s','m from start',
  'Speed describes how far something moves in a given time.|Look at the equal steps in distance between consecutive times.|Use the distance after three seconds and divide by three.|A speedometer estimates how fast a vehicle is moving.|Vehicle designers compare distance and time to test motors.',
  i=>{const v=2+i;return [[0,v,2*v,3*v],`Car ${i+1} travels at steady speed along a track. How many meters does it cover each second?`,v,`The car goes ${v*3} m in 3 seconds. ${v*3} ÷ 3 = ${v} m each second.`]});
chart('easy','sound','P','Sound vibrations','A/B/C/D','vibrations per second',
  'For the same kind of sound source, faster vibration makes a higher pitch.|Inspect the bars for strings B and D.|Compare their counts for the same length of time.|Hertz means cycles per second.|Musicians compare vibration rates to tune instruments.',
  i=>{const a=80+i*10,b=a+20+10*i;return [[60,a,100,b],`In sound test ${i+1}, how many more times per second does string D vibrate than string B?`,b-a,`String D makes ${b} vibrations per second and B makes ${a}. The difference is ${b-a} vibrations per second.`,[1,3]]});
chart('easy','stone','C','Water displacement','Water/With rock','mL',
  'A fully submerged object pushes aside its own volume of water.|Compare the two liquid levels. No water spills.|Remove the starting amount from the final reading.|One milliliter is the same volume as one cubic centimeter.|Displacement measures the volume of an irregular solid.',
  i=>{const a=20+5*i,v=8+3*i;return [[a,a+v],`Rock ${i+1} sinks completely without soaking up water. What volume in mL does it displace?`,v,`The level rises from ${a} mL to ${a+v} mL. The rock displaces ${a+v} − ${a} = ${v} mL.`]});
chart('easy','bridge','G','Bridge builders','Flat/Folded/Arched','equal blocks held',
  'Equal test loads allow a fair comparison of shapes.|Find the two bridges made with flat and folded sheets.|Subtract the smaller count from the larger count.|Folds can make a thin sheet resist bending.|Engineers test models before committing to a bridge design.',
  i=>{const a=3+i,b=10+i*3;return [[a,b,b-2],`In bridge trial ${i+1}, how many extra blocks did the folded sheet support compared with the flat sheet?`,b-a,`Folded holds ${b}, flat holds ${a}. The folded bridge supports ${b-a} more blocks.`,[1,0]]});
chart('easy','sample','C','Balance readings','Empty/With sand','g',
  'The total mass includes both the container and its contents.|Find the empty cup’s reading first.|Take away the cup’s mass to isolate the sand.|A balance can be zeroed with a container on it. This is called taring.|Bakers use the tare feature when weighing ingredients.',
  i=>{const a=11+2*i,b=18+3*i;return [[a,b+a],`Cup ${i+1} was weighed before and after filling. What is the mass of just the sand in grams?`,b,`The filled cup weighs ${a+b} g. Subtracting the ${a} g cup leaves ${b} g of sand.`]});

chart('medium','chain','B','Energy transfer','Plants/Grazers','kJ stored',
  'Transfer efficiency compares the energy stored at two successive feeding levels.|Compare the grazer bar with the producer bar.|Divide the grazer energy by the plant energy, then multiply by 100.|Transfer efficiency differs among ecosystems and species.|Ecologists estimate how much food energy can support predators.',
  i=>{const a=400+100*i,n=6+2*i;return [[a,a*n/100],`In meadow ${i+1}, what percentage of the plant energy was stored by grazers?`,n,`The fraction is ${a*n/100}/${a}. Multiplying by 100 gives ${n}%.`]});
chart('medium','climate','E','Rainfall averages','Year 1/Year 2/Year 3','mm in April',
  'The arithmetic mean spreads the total equally across observations.|Use all three April measurements shown.|Add the values and divide by the number of years.|Climate normals commonly use 30-year periods, much longer than this exercise.|Reservoir planners compare rainfall across many years.',
  i=>{const a=26+4*i;return [[a-7,a+3,a+4],`For valley ${i+1}, what is the mean April rainfall in mm over the three years?`,a,`The sum is ${a*3} mm over 3 Aprils. ${a*3} ÷ 3 = ${a} mm.`,[0,1,2]]});
chart('medium','rift','E','Spreading ridge','0 Myr/2 Myr/4 Myr','km separation',
  'A constant spreading rate is the slope of separation versus time.|Read the first and last separation and note the time interval.|Find the change over four million years. Give the rate per million years.|One centimeter per year equals ten kilometers per million years.|Plate motion helps explain the ages of seafloor rocks.',
  i=>{const n=15+5*i;return [[0,n*2,n*4],`At ridge ${i+1}, two markers separate steadily. What is their total separation rate in km per million years (Myr)?`,n,`Separation grows by ${n*4} km over 4 Myr. The combined rate is ${n} km/Myr.`]});
chart('medium','radio','A','Space signals','A/B/C','one-way light minutes',
  'A radio request and its reply travel the distance twice.|Find the target probe’s one-way light travel time.|Double the one-way time if the reply is sent immediately.|Radio waves travel at the speed of light in a vacuum.|Time delays make autonomous navigation useful on distant worlds.',
  i=>{const a=5+2*i;return [[a-2,a,a+4],`On mission day ${i+1}, how many minutes pass between sending a command to probe B and receiving its immediate reply?`,a*2,`The signal needs ${a} min each way. The round trip is 2 × ${a} = ${2*a} min.`,[1]]});
chart('medium','accel','P','Acceleration run','0 s/2 s/4 s/6 s','velocity in m/s',
  'Acceleration is the change in velocity divided by elapsed time.|Read the velocities at zero and six seconds.|Take the final velocity minus the starting velocity before dividing.|An object can accelerate even at constant speed if its direction changes.|Accelerometers in phones detect changes in motion.',
  i=>{const b=i+1,n=i+2;return [[b,b+2*n,b+4*n,b+6*n],`Cart ${i+1} moves straight ahead. What is its average acceleration in m/s² during these six seconds?`,n,`Velocity changes by ${b+6*n} − ${b} = ${6*n} m/s. Over 6 s this gives ${n} m/s².`]});
chart('medium','pitch','P','Wave tank','1 Hz/2 Hz/4 Hz','wavelength in cm',
  'Wave speed equals frequency multiplied by wavelength.|Inspect the bar at 4 Hz. It tells you the length of one cycle.|At 4 Hz, four complete wavelengths pass a point in one second.|Wave speed depends on the medium and the kind of wave.|Engineers use wave models when designing breakwaters.',
  i=>{const n=5+i;return [[4*n,2*n,n],`In wave tank ${i+1}, what is the wave speed in cm/s at 4 Hz?`,4*n,`The wavelength is ${n} cm. Four cycles per second carry 4 × ${n} = ${4*n} cm each second.`,[2]]});
chart('medium','salinity','C','Solubility data','10 °C/30 °C/50 °C','g per 100 g water',
  'Solubility is the maximum solute mass that dissolves at equilibrium in a given amount of solvent.|Read the maximum for 30 °C, using the water mass as the reference.|Double that value for 200 g of water at the same temperature.|Some solids become less soluble when heated.|Solubility data help predict when crystals form as a solution cools.',
  i=>{const n=18+3*i;return [[n-5,n,n+9],`For model salt ${i+1}, how many grams can dissolve at most in 200 g of water at 30 °C?`,2*n,`At 30 °C, ${n} g dissolves per 100 g of water. Twice the water can hold ${n*2} g.`,[1]]});
chart('medium','power','G','Solar storage','Morning/Midday/Evening','energy in Wh',
  'Energy collected over distinct periods can be added before accounting for losses.|Read the three collection totals.|The battery stores 80% of their sum. Multiply the total by 0.8.|A watt-hour measures energy while a watt measures power.|System designers compare collected energy with battery capacity.',
  i=>{const a=20+5*i;return [[a,2*a,a],`Array ${i+1} sends its collected energy to a battery. If the battery stores 80%, how many Wh are stored?`,a*3.2,`The array collects ${a*4} Wh. At 80% storage, ${4*a} × 0.8 = ${a*16/5} Wh.`,[0,1,2]]});


chart('hard','allele','B','Population genetics','AA/Aa/aa','individuals',
  'Each diploid individual carries two alleles at this locus.|Count both copies in AA and one uppercase copy in Aa.|Divide the uppercase copy count by twice the population size and multiply by 100.|Allele frequencies can change even when a population stays the same size.|Ecologists track diversity within threatened populations.',
  i=>{const a=20+i*5;return [[a,40,60-a],`Population ${i+1} is diploid. What percentage of all alleles at this locus are A?`,a+20,`AA contributes ${a*2} copies and Aa contributes 40. Out of 200 copies, ${2*a+40} are A, or ${a+20}%.`,[0,1,2]]});
chart('hard','heat','P','Calorimetry','Initial/Final','°C',
  'Sensible heat transfer is Q = mcΔT when specific heat is constant.|Find the temperature change between the two readings.|Use the mass in grams and multiply by the specific heat and the temperature rise.|Water has a higher specific heat than many common metals.|Calorimeters use measured temperature changes to study energy transfer.',
  i=>{const m=50+10*i,t=i+4;return [[20,20+t],`A ${m} g sample has specific heat 2 J/(g·°C). With no phase change, how many joules did it absorb?`,m*t*2,`The rise is ${t} °C. Q = ${m} × 2 × ${t} = ${2*m*t} J.`]});
chart('hard','treatment','E','Water quality','Inlet/Outlet','mg/L',
  'Removal efficiency compares the decrease with the original concentration at equal flow.|Compare the inlet with the lower outlet reading.|Divide the drop by the inlet concentration and express it as a percent.|A high removal percentage can still leave a substantial concentration if the input is high.|Environmental engineers use paired measurements to evaluate treatment performance.',
  i=>{const a=80+20*i,k=55+i*5;return [[a,a*(100-k)/100],`Water travels through filter ${i+1} at constant flow. What percentage of the incoming pollutant mass is removed?`,k,`The decrease is ${a*k/100} mg/L. Dividing by ${a} mg/L and multiplying by 100 gives ${k}%.`]});
chart('hard','gradient','E','Geothermal gradient','0 km/1 km/2 km','°C',
  'A geothermal gradient is temperature change per kilometer of depth.|Read the surface value as the starting temperature, not zero.|Calculate the rise per kilometer and extend that trend to the requested depth.|Geothermal gradients vary widely near active volcanic zones.|Energy planners use underground temperature measurements to evaluate geothermal sites.',
  i=>{const n=22+2*i,d=3+i;return [[12,12+n,12+2*n],`If this local trend stays linear, predict the rock temperature in °C at ${d} km depth.`,12+d*n,`The rise is ${n} °C/km. Start at 12 °C and add ${d} × ${n} to obtain ${12+d*n} °C.`]});
chart('hard','redshift','A','Galaxy spectra','Rest/Observed','wavelength in nm',
  'Redshift z equals the wavelength increase divided by the rest wavelength.|Find the shift of the same spectral line between the two measurements.|Divide the difference by the rest value and multiply by 100 for a percentage.|The expansion of space can stretch wavelengths of light during travel.|Spectral lines help astronomers estimate galaxy redshifts.',
  i=>{const z=3+2*i;return [[500,500+z*5],`For galaxy ${i+1}, what percentage increase in wavelength does the observed line show relative to its rest value?`,z,`The change is ${5*z} nm. That is ${5*z} ÷ 500 × 100 = ${z}%.`]});
chart('hard','storage','G','Battery cycle','Input/Stored/Delivered','energy in kWh',
  'Round-trip efficiency compares final delivered energy with the original input.|Look at the first and last readings of this one energy journey.|The middle bar is an intermediate state. Avoid adding it to the output.|A battery can lose energy during both charging and discharge.|Engineers compare round-trip efficiency when designing renewable energy storage.',
  i=>{const n=62+i*4;return [[50,45,n/2],`For battery ${i+1}, calculate round-trip efficiency as a percentage.`,n,`The system delivers ${n/2} kWh from 50 kWh input. ${n/2} ÷ 50 × 100 = ${n}%.`]});
chart('hard','limiting','C','Limiting reactant','N₂/H₂','mol available',
  'The balanced equation determines how much product each reactant could supply.|Compare the mole amounts with the coefficients, not just with each other.|One mole of nitrogen needs three moles of hydrogen. Find which supply runs out first.|Having excess reactant cannot overcome a shortage of another required substance.|Engineers use mole ratios to predict theoretical product yields.',
  i=>{const n=4+i,h=[6,3,7,5,9][i];return [[n,h*3],`For batch ${i+1}, use N₂ + 3H₂ → 2NH₃. What is the maximum theoretical yield of NH₃ in moles?`,Math.min(n,h)*2,`Nitrogen could give ${2*n} mol and hydrogen could give ${2*h} mol. The smaller value limits production to ${2*Math.min(n,h)} mol.`]});
chart('hard','calibrate','G','Sensor error','Run 1/Run 2/Run 3','measured N',
  'Percent error compares the absolute difference from a reference with the reference magnitude.|Use all three readings to find the mean measured force.|Subtract the reference from the mean, take the absolute value, then divide by the reference and multiply by 100.|Repeating a measurement can reduce random uncertainty but does not eliminate a systematic offset.|Calibrating a force sensor against known loads reveals systematic errors.',
  i=>{const a=52+i;return [[a-2,a+1,a+1],`Sensor ${i+1} measures the same 50 N reference three times. What is the absolute percent error of its mean reading?`,(a-50)*2,`The average is ${a} N. Its error is ${a-50} N. Relative to 50 N this is ${(a-50)*2}%.`,[0,1,2]]});
})();
