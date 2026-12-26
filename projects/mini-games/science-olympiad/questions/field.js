(()=>{
const {field}=Bank;
field('easy','beak','B','Bird detectives','Which bird is best equipped to @?','Beak shape/Action',
  'Body structures can help an animal get food.|Compare the shape and motion columns of the field guide.|Imagine how a tool with that shape would handle the food.|A bird’s beak also helps it care for its feathers.|Wildlife observers use feeding behavior to identify birds from a distance.',`
Finch|Short, thick|Crush|crack hard seeds|A thick short beak can press hard on a seed coat.
Heron|Long, sharp|Spear|catch a fish with a quick jab|A pointed bill reaches into the water and strikes a fish.
Duck|Flat, fringed|Strain|sift tiny food from muddy water|Fringes let water escape while holding back food.
Hummingbird|Thin, long|Reach|reach nectar deep in a tube-shaped flower|A narrow bill fits inside long blossoms.
Hawk|Hooked|Tear|tear meat into small pieces|The curved tip grips and pulls pieces from food.`);
field('easy','rock','E','Rock collection','Which sample most likely @?','Visible feature/Texture',
  'Rock features can preserve clues about how a rock formed.|Use both the surface pattern and the size of the grains.|Think about cooling, settling or pressure as possible causes.|Rocks can change from one major type to another over time.|Geologists compare textures to reconstruct past landscapes.',`
Pumice|Gas holes|Frothy|formed when gas bubbles were trapped in lava|Escaping gas left many spaces in the cooling rock.
Sandstone|Sand grains|Gritty|formed as sand grains became cemented together|The visible grains are pieces of older rocks.
Granite|Big crystals|Coarse|cooled slowly beneath Earth’s surface|Large interlocking crystals had time to grow.
Slate|Thin sheets|Very fine|could split into flat roofing tiles|Aligned minerals let slate split into sheets.
Obsidian|Glassy|Smooth|cooled so quickly that crystals hardly had time to form|Rapid cooling produced volcanic glass.`);
field('easy','year','A','Planet race','Which planet would @?','Year in days/Place from Sun',
  'A planet’s year is one complete orbit.|Compare the day counts with 365 days on Earth.|Shorter years mean more trips around the Sun in the same time.|Planets orbit in paths shaped like slightly stretched circles.|Spacecraft planners use orbital periods to time encounters. Values shown are rounded.',`
Mercury|88|1|complete more than four orbits in one Earth year|Four trips take about 352 days.
Venus|225|2|complete a year in a little over 200 days|One trip takes about 225 days.
Earth|365|3|make one orbit in about 52 weeks|Fifty-two weeks make 364 days, close to this orbital period.
Mars|687|4|need almost two Earth years for one orbit|Two Earth years are about 730 days.
Jupiter|4333|5|take more than ten Earth years to orbit once|Ten Earth years are about 3,650 days.`);
field('easy','eclipse','A','Shadow theater','Which sky scene would produce @?','Order from Sun/Alignment',
  'An eclipse happens when one body blocks light reaching another.|Compare which object is in the middle and whether a shadow actually hits another body.|The middle body casts a shadow away from the Sun.|The Moon’s tilted orbit means that eclipses do not happen every month.|Astronomers map shadow paths to predict where an eclipse will be visible.',`
Scene A|Moon → Earth|Shadow hits Earth|a solar eclipse somewhere on Earth|The Moon blocks some sunlight from reaching Earth.
Scene B|Earth → Moon|In Earth’s umbra|a lunar eclipse in Earth’s dark inner shadow|Earth blocks direct sunlight from reaching the Moon.
Scene C|Moon → Earth|Shadow misses|a new moon without an eclipse|The Moon is sunward but the shadow passes off Earth.
Scene D|Earth → Moon|Shadow misses|a full moon without an eclipse|The Moon is opposite the Sun and passes outside Earth’s shadow.
Scene E|Right angle|Moon off to side|a quarter phase with half the disk lit|From Earth we see half of the sunlit side.`);
field('easy','friction','P','Stopping track','The same toy car rolls onto each level surface at the same speed. Which surface @?','Surface/Stop in cm',
  'For equal starts, a shorter stopping distance means a larger average resisting force.|Compare the distance readings on the test track.|Imagine how far the car travels before losing all its motion.|Friction can transfer motion energy into heat.|Engineers compare stopping distances when choosing tire materials.',`
A|Thick rug|10|stops the car within 12 cm|Only the 10 cm run ends before 12 cm.
B|Felt|20|stops it twice as far from the start as a 10 cm trial|Two groups of 10 cm make 20 cm.
C|Cardboard|35|would stop the car between 30 and 40 cm|The stopping point lies halfway between those marks.
D|Wood|55|would let the car cross 50 cm but stop before 60 cm|The reading is above 50 and below 60.
E|Smooth tile|80|offers the least average resistance in this set|The longest stopping run uses the smallest average resisting force.`);
field('easy','materials','C','Materials lab','Which sample would you choose for @?','Light passes?/Bends easily?',
  'Materials have properties that make them useful for different jobs.|Compare both columns of the material tests.|First decide what should happen to light, then decide whether the object should bend.|Frosted surfaces scatter light in many directions.|Designers test samples before selecting materials for new products.',`
Glass pane|Clearly|No|a flat, rigid window with a clear view|It passes a sharp image and stays stiff.
Foil|No|Yes|a bendable cover that blocks light|A thin metal sheet is flexible and opaque.
Wood board|No|No|a stiff wall panel that blocks light|The board blocks light and holds its shape.
Clear film|Clearly|Yes|a flexible wrap you can see through clearly|The thin film bends while allowing a clear view.
Frosted pane|Blurry|No|a stiff screen that admits light but hides details|Scattering lets light through while blurring the view.`);
field('easy','robots','G','Robot rescue','Every robot starts facing north and moves after turning. Which robot reaches a flag @?','First turn/Forward',
  'Direction and distance together determine an endpoint.|Imagine north at the top of the map and track each first turn.|A right turn from north points east. A half turn points south.|Wheel turns can help robots estimate travel distance.|Robots follow planned paths through warehouses.',`
Aster|Right 90°|3 m|3 m east|A right quarter-turn aims east before the 3 m drive.
Bolo|Left 90°|2 m|2 m west|A left quarter-turn aims west, then the drive covers 2 m.
Cora|Half turn|4 m|4 m south|A half-turn reverses direction, taking the robot south.
Dune|No turn|5 m|5 m north|It keeps its original heading and drives 5 m.
Echo|Right 90°|6 m|6 m east|It turns toward the east and travels 6 m.`);
field('easy','fair','G','Fair test','To test @, which trial changes the right setting and keeps the other one the same?','Light per day/Water per day',
  'A fair comparison changes only the variable being tested.|Compare each row with the starting light and water amounts given in the question.|Eliminate any row that changes a second variable or leaves the tested setting unchanged.|Repeating a fair test helps reveal whether a result is consistent.|Gardeners compare growing conditions before changing an entire garden.',`
Tray A|8 h|20 mL|more light from 6 h and 20 mL|Only light increases, from 6 to 8 hours.
Tray B|6 h|30 mL|more water from 6 h and 20 mL|Only the amount of water increases to 30 mL.
Tray C|4 h|20 mL|less light from 6 h and 20 mL|Light falls to 4 hours and water stays fixed.
Tray D|6 h|10 mL|less water from 6 h and 20 mL|Water decreases without changing the length of daylight.
Tray E|8 h|40 mL|more water from 8 h and 30 mL|Light remains at 8 hours while water increases to 40 mL.`);

field('medium','selection','B','Island finches','In this simplified population model, which group @?','Beak width/Surviving young per pair',
  'Reproductive success measures contribution to the next generation.|Compare the offspring counts for the different beak measurements.|A larger average count means a greater contribution per breeding pair, assuming similar later survival.|Natural selection changes trait frequencies over generations when traits are inherited.|Ecologists track populations to see how environmental changes affect survival.',`
Group A|6 mm|1|contributes the fewest young per pair|The mean of one surviving offspring is the smallest in the table.
Group B|8 mm|3|has three times the offspring of a pair averaging one|The average is three young per pair.
Group C|10 mm|5|would leave 50 young from 10 pairs at its measured rate|Each pair averages five, giving 50 across ten pairs.
Group D|12 mm|6|has the largest reproductive contribution per pair|No other group exceeds six young per pair.
Group E|14 mm|2|has the widest beaks but only a third of the peak rate of six|The widest measurement is 14 mm and the rate is two.`);
field('medium','electricity','E','Clean electricity','For a town selecting one simulated project, which plan @?','Power in MW/Land in ha',
  'Compare benefits and costs in the same units across all designs.|Read each plan’s power and land columns together.|Reject a plan if it violates either constraint.|Power describes a rate. Energy production also depends on operating time.|Land constraints affect renewable power siting.',`
Plan A|12|4|offers at least 10 MW on at most 4 hectares|The plan produces 12 MW on 4 hectares.
Plan B|24|12|can supply at least 22 MW while using at most 12 hectares|Its 24 MW output and 12 hectares meet both bounds.
Plan C|9|2|uses the least land in this set|Two hectares is the smallest land area.
Plan D|40|30|would be needed for a minimum output of 35 MW|Only 40 MW clears the threshold.
Plan E|18|6|can supply 17 MW or more on at most 6 hectares|It produces 18 MW and fits the site.`);
field('medium','weather','E','Weather maps','Which observation gives the strongest evidence for @?','Air temp./Air or sky',
  'Weather depends on temperature, moisture and moving air.|Compare each sky observation with the freezing point of water.|Focus on where water changes state and whether clouds are growing vertically.|Dew forms when a surface cools moist air to its dew point.|Weather observations guide forecasts for roads and aviation.',`
Site A|−5 °C|Ice crystals falling|snow reaching the ground|Air below freezing and falling ice crystals support snow.
Site B|12 °C|Low cloud at ground|reduced visibility in fog|Cloud droplets suspended at ground level scatter light.
Site C|28 °C|Towering dark cloud|a developing thunderstorm|A deep rising cloud suggests strong convection.
Site D|4 °C|Drops on cool grass|overnight dew without freezing|Liquid droplets formed on the cool surface above freezing.
Site E|−3 °C|Crystals on grass|frost deposited on vegetation|Water vapor can form ice directly on a cold surface.`);
field('medium','stars','A','Stellar colors','Which star @? Compare these modeled stars.','Surface K/Radius in Suns',
  'Hotter stars have a shorter peak wavelength. A star’s emitting area also affects luminosity.|Read both temperature and radius when a comparison calls for them.|A blue-white surface is hotter than a red surface. Equal temperatures let you compare areas directly.|A star can be hot but faint if it has a very small surface area.|Astronomers study color and luminosity to estimate stellar properties.',`
Star A|3000|0.4|has the lowest surface temperature|The smallest kelvin value gives the coolest surface.
Star B|5800|1|most closely matches both the Sun’s size and its roughly 5800 K surface|Its radius is one solar radius and its temperature is 5800 K.
Star C|10000|0.01|is hotter than the Sun but only one hundredth of its radius|The temperature is high but its emitting area is very small.
Star D|5800|10|emits 100 times the Sun’s power at the Sun’s surface temperature|The area scales as radius squared, so a tenfold radius gives 100 times the area.
Star E|18000|3|has the shortest peak wavelength|The hottest surface has its peak at the shortest wavelength.`);
field('medium','mission','A','Mission control','Which mission profile best allows a spacecraft to @?','Path/Instrument',
  'Spacecraft paths and instruments must both fit the observation.|Compare the flight path with the instrument in the neighboring column.|Ask whether the task needs repeated passes, contact with the ground or a broad view.|Light travel delay makes real-time control difficult far from Earth.|Mission teams choose an orbit and instruments together.',`
Atlas|Polar orbit|Mapping camera|photograph many latitudes on repeated passes|A polar path crosses high and low latitudes while the planet turns.
Boreal|Surface rover|Wheel sensors|measure wheel slip on a rocky plain|A mobile vehicle can monitor its wheels while driving on terrain.
Cinder|Flyby|Fast camera|image an asteroid during one brief close pass|A fast camera collects images as the probe passes without entering orbit.
Delta|Surface lander|Seismometer|measure vibrations through the ground over many months|A stationary ground sensor can detect distant seismic events.
Eon|Solar orbit|Solar telescope|study the Sun directly over an extended interval|A dedicated solar telescope repeatedly observes the star.`);
field('medium','bulb','P','Circuit faults','Each test uses the same supply. Which circuit @? Assume ideal wires and a working lamp.','Switch/Other component',
  'Current needs a closed conducting path. Extra series resistance limits the current.|Read the switch first and then the material or component in the path.|Plastic interrupts the path. A larger series resistance reduces current.|Conductors carry moving charges while insulators greatly restrict their flow.|Switches and resistors help control current in electronic devices.',`
A|Closed|Copper wire|has the brightest lamp among these options|The closed copper path adds negligible resistance.
B|Open|Copper wire|has a working conductor but an interrupted switch path|The copper wire conducts but the switch leaves a gap.
C|Closed|Plastic strip|stays dark because of an insulator despite a closed switch|Plastic blocks conduction through the loop.
D|Closed|10 Ω resistor|adds exactly half the series resistance of a 20 Ω resistor|The added 10 Ω is half of 20 Ω.
E|Closed|20 Ω resistor|has the largest added resistance that still permits steady current|The largest finite added resistance in a complete circuit is 20 Ω.`);
field('medium','ion','C','Particle identity','Which species @?','Protons/Electrons',
  'Protons are positive and electrons are negative. Their counts determine net charge.|Read both counts for each species.|Subtract the electron count from the proton count and retain the sign.|Gaining or losing electrons changes an atom’s charge without changing its element.|Ions transport charge in many battery electrolytes.',`
Ion A|11|10|has charge +1|Eleven positive charges exceed ten negative charges by one.
Ion B|8|10|has charge −2|Two more electrons than protons give a double negative charge.
Atom C|10|10|is neutral|Ten positive and ten negative charges cancel.
Ion D|12|10|has charge +2|Twelve protons and ten electrons leave two positive charges.
Ion E|17|18|has charge −1|One extra electron gives a single negative charge.`);
field('medium','structure','G','Bridge safety','Which model @? Use the recorded test results.','Mass in g/Failure load N',
  'The strength-to-mass ratio compares failure load with model mass.|Use the two numbers in each row to calculate newtons per gram.|Divide failure load by mass. A higher result means greater load per gram.|A real bridge needs a safety margin below its failure load.|Engineers test material efficiency when designing lightweight structures.',`
Beam A|10|30|holds 3 N per gram|Dividing 30 N by 10 g gives 3 N/g.
Beam B|20|100|holds 5 N per gram|Dividing 100 N by 20 g gives 5 N/g.
Beam C|15|30|has a ratio of 2 N per gram|Dividing 30 N by 15 g gives 2 N/g.
Beam D|25|100|can carry 4 N per gram at the failure threshold|Dividing 100 N by 25 g gives 4 N/g.
Beam E|10|60|has a ratio of 6 N per gram|Dividing 60 N by 10 g gives 6 N/g.`);


field('hard','diversity','B','Biodiversity survey','Choose the community that @. Each count represents a different species.','Species/Counts',
  'Species richness counts species. Evenness describes how equally individuals are distributed.|Read the counts across each row and compare group sizes.|A population dominated by one species has lower evenness than an equal split at the same richness.|Communities can have equal richness but very different relative abundances.|Conservation teams monitor richness and evenness independently.',`
Plot A|2|50, 50|has minimum richness and perfectly equal abundances|There are two species with the same count.
Plot B|3|80, 10, 10|has a dominant species making up four fifths of 100 individuals|The leading group contains 80 of 100 individuals.
Plot C|4|25, 25, 25, 25|has four species at equal relative abundance|Each of the four species represents one quarter of the community.
Plot D|4|70, 20, 5, 5|has four species but the two rarest together make up just 10%|The last two counts add to 10 out of 100.
Plot E|5|20 each|has the greatest richness and perfect evenness|Five species each account for one fifth of all individuals.`);
field('hard','sensor','G','Experimental controls','The reference is 20 units. Which data set @?','Mean/Min to max',
  'Accuracy concerns agreement with the reference. Precision concerns the spread of repeated measurements.|Compare the average with 20 and the width of each observed interval.|A narrow range can still sit far from the reference because of systematic error.|A constant offset changes the mean without changing the range.|Instrument calibration checks systematic errors against known standards.',`
Set A|20|19.9 to 20.1|has an accurate mean and a range of just 0.2|The average meets the target and the observed extremes differ by only 0.2.
Set B|24|23.9 to 24.1|is tightly clustered but biased high by 20%|The average is 4 above 20 and the range is only 0.2.
Set C|20|14 to 26|has zero mean error but a range of 12|The extremes differ by 12 even though the mean is exactly 20.
Set D|18|17.9 to 18.1|is tightly clustered around a value 10% low|The average is 2 below 20 with a range of 0.2.
Set E|23|16 to 30|combines a high mean with a range greater than 12|The mean exceeds 20 and the range is 14.`);
field('hard','albedo','E','Climate feedback','Each surface receives identical sunlight. Which surface @? Treat transmission as zero.','Albedo/Surface',
  'Albedo is the fraction of incoming radiation reflected by a surface.|Read the decimal albedo and compare it with 1.|For an opaque surface, the absorbed fraction is 1 minus the reflected fraction.|Melting bright ice can expose darker surfaces that absorb more sunlight.|Urban planners compare roofing materials to reduce summer heat uptake. The readings are illustrative.',`
Zone A|0.80|Snow|absorbs only 20% of the incoming energy|The remaining fraction after reflection is 0.20.
Zone B|0.10|Dark roof|absorbs nine times as much as a surface with albedo 0.90|Absorption is 0.90 compared with 0.10 for the reference.
Zone C|0.30|Grass|reflects 90 W/m² out of an incident 300 W/m²|The reflected fraction is 90 divided by 300.
Zone D|0.50|Pale soil|absorbs and reflects equal amounts|One half of the incoming radiation is reflected.
Zone E|0.65|Bright roof|absorbs 70 W/m² out of 200 W/m²|The absorbed fraction is 0.35, leaving reflectance 0.65.`);
field('hard','mineral','E','Mineral tests','Which mineral matches this inference — @? Higher Mohs numbers scratch lower ones.','Mohs hardness/Cleavage',
  'Hardness describes resistance to scratching. Cleavage describes preferred splitting directions.|Inspect hardness and cleavage independently.|Use the reference hardness to eliminate candidates, then compare the fracture pattern.|Mohs hardness is an ordered scale. The steps are not equal intervals.|Geologists combine several properties when identifying a mineral.',`
Talc|1|1 perfect|the softest sample, scratched by every other candidate|It ranks lowest on the hardness scale.
Halite|2.5|3 at 90°|a soft mineral splitting into cube-like pieces|Three perpendicular cleavage directions form cubes.
Calcite|3|3 oblique|a rhomb-shaped fragment with hardness above 2.5 and below 4|Its three cleavage directions meet at non-right angles and its hardness is 3.
Quartz|7|None|a sample scratching hardness 6 with no cleavage|Hardness 7 and the absence of cleavage identify it here.
Fluorite|4|4 directions|a sample scratched by hardness 5 but able to scratch hardness 3|Its hardness lies between those tests at 4.`);
field('hard','transit','A','Exoplanet dips','Which candidate @? Assume central transits of identical stars with uniform brightness.','Light blocked/Period',
  'The transit depth approximates the squared ratio of planet radius to star radius.|Compare the blocked-light fractions, then check the orbital period.|Convert percent to a fraction before taking its square root.|Real star disks can appear dimmer near their edges.|Repeated brightness measurements allow planet size and orbital period to be estimated.',`
Planet A|1%|10 days|has one tenth the stellar radius|The square root of 0.01 is 0.1.
Planet B|4%|25 days|has one fifth the stellar radius|The square root of 0.04 is 0.2.
Planet C|0.25%|6 days|has a radius 5% of the star’s|The square root of 0.0025 is 0.05.
Planet D|9%|30 days|has three tenths the stellar radius|The square root of 0.09 is 0.3.
Planet E|2.25%|15 days|has a radius 15% of the star’s|The square root of 0.0225 is 0.15.`);
field('hard','escape','A','Escape speeds','Which world has an escape speed @ times Earth’s? Ignore rotation and air.','Mass in Earths/Radius in Earths',
  'Escape speed scales with the square root of the mass-to-radius ratio.|Check that both columns use units relative to Earth.|Divide relative mass by relative radius, then take the positive square root.|The escape speed at a given radius is √2 times the circular orbital speed there.|A launch team must account for gravitational energy as well as atmospheric drag.',`
A|2|2|1|The mass and radius increase equally, keeping their ratio at one.
B|8|2|2|The ratio is four, giving a speed factor of two.
C|0.25|1|0.5|The ratio is one quarter, so its square root is one half.
D|18|2|3|The ratio is nine, giving a speed factor of three.
E|4.5|2|1.5|The ratio is 2.25 and its square root is 1.5.`);
field('hard','bond','C','Structure and bonding','Which solid best matches @? Use the model properties below.','Solid conducts?/Other property',
  'Electrical conduction requires mobile charges. Bonding influences motion and melting behavior.|Inspect solid conductivity and the test in the final column.|Free electrons can move in metals. Mobile ions can carry current in molten salts.|Different structures of carbon can conduct electricity very differently.|Material selection depends on the behavior of both electrons and bonds.',`
Solid A|Yes|Malleable|a typical metal with delocalized electrons and sliding layers|Conduction and malleability support metallic bonding.
Solid B|No|Molten conducts|an ionic lattice whose charges become mobile on melting|The solid locks ions in place, but melting allows them to move.
Solid C|No|Melts at 40 °C|a low-melting molecular solid with weak attractions between molecules|The low melting point and lack of conduction match a simple molecular solid.
Solid D|No|Very hard, high melt|a rigid insulating covalent network|Strong bonds throughout the structure explain hardness and a high melting temperature.
Solid E|Yes|Layers flake off|a graphite-like layered conductor|Mobile electrons conduct within sheets that can slide apart.`);
field('hard','periodic','C','Electron shells','Which ground-state neutral atom would @? Use this simplified model of the first 18 elements.','Inner electrons/Outer electrons',
  'For these main-group atoms the outer-shell count helps predict common ion charges.|Read the outer count, and add both columns if you need the atomic number.|Atoms near a full shell can gain a few electrons. Atoms just beyond a filled shell can lose a few.|Members of the same main group often have similar chemical properties.|Valence counts help predict formulas of simple ionic compounds.',`
Na|10|1|form a common +1 ion by losing one outer electron|Its one outer electron can be lost to leave ten electrons.
Mg|10|2|form a common +2 ion by reaching the neon configuration|Losing two outer electrons leaves ten.
Cl|10|7|need just one additional electron to complete an octet|The outer count is seven and needs one more.
O|2|6|gain two electrons to reach neon’s configuration|The atom has eight electrons initially, two short of ten.
Ar|10|8|already have a filled third-shell octet|The ten inner and eight outer electrons correspond to argon.`);
})();
