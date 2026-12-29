// The two hosts, a woman and a man at one small desk: both are on screen for the whole ride, look about, blink and pull faces, and now and then one of them says something. Their pictures come from tools/host_portrait.py, their voices are a computer's and their words are in tools/host_lines.txt (tools/voice_build.py).
// makeHost({ sound }) gives { el, watch(event, t), say(kind, t), react(kind), family, line, fresh(), stop() }. watch: every event of the ride, for the tricks and the faces. say: the moments the game names itself: start, chug, bong, crew (the girls behind you, on a card of their own: tools/crew_portrait.py), named (with its kind: 'named:cliff', 'air', 'pipe', 'hip'), glory, fizz, crash, caught, win. t: ride seconds.
// Neither has to be asked sparingly: they choose what is worth a word (makeTalk), and let the rest pass with a face. say() answers the line, or false. No line comes twice on one run, and which one comes is counted, not drawn by chance. adult and drink lines are left out in family mode; a kind with nothing left then stays quiet. hot: innuendo.
export const LINES = [
  { id: 'start1', who: 'H', kind: 'start', say: 'Stretch first, hot stuff!', at: [0, 2.016], adult: 1, hot: 1 },
  { id: 'start2', who: 'G', kind: 'start', say: 'Go shred the gnar!', at: [2.266, 1.536] },
  { id: 'start3', who: 'H', kind: 'start', say: 'Dropping in! Somebody hold my pager!', at: [4.052, 2.859] },
  { id: 'start4', who: 'G', kind: 'start', say: 'Warm up properly. Nobody likes a quick finish!', at: [7.161, 3.147], adult: 1, hot: 1 },
  { id: 'start5', who: 'H', kind: 'start', say: 'Pow day! Everybody call in sick!', at: [10.558, 2.606] },
  { id: 'start6', who: 'G', kind: 'start', say: 'Duct tape on the boots. Total pro!', at: [13.414, 2.535] },
  { id: 'start7', who: 'H', kind: 'start', say: 'Smile, you\'re on TV!', at: [16.199, 1.918] },
  { id: 'start8', who: 'G', kind: 'start', say: 'Duck stance, baggy pants. We\'re in business!', at: [18.367, 2.695], adult: 1 },
  { id: 'start9', who: 'H', kind: 'start', say: 'They used to ban snowboards here. Cute!', at: [21.312, 2.754] },
  { id: 'start10', who: 'G', kind: 'start', say: 'Dust on crust? Still beats work!', at: [24.317, 2.474] },
  { id: 'start11', who: 'H', kind: 'start', say: 'Be bold. I\'ve got a date at four!', at: [27.04, 2.482] },
  { id: 'start12', who: 'G', kind: 'start', say: 'Helmet on, standards off!', at: [29.772, 1.902] },
  { id: 'start13', who: 'H', kind: 'start', say: 'Bluebird or whiteout, you look good!', at: [31.924, 2.505] },
  { id: 'start14', who: 'G', kind: 'start', say: 'Pop in the mixtape. Here we go!', at: [34.68, 2.187] },
  { id: 'start15', who: 'H', kind: 'start', say: 'Show me something my ex couldn\'t!', at: [37.117, 2.181], adult: 1, hot: 1 },
  { id: 'start16', who: 'G', kind: 'start', say: 'No posers past this point!', at: [39.548, 2.075] },
  { id: 'chug1', who: 'H', kind: 'chug', say: 'Hydrated and dangerous!', at: [41.873, 2.012], drink: 1 },
  { id: 'chug2', who: 'G', kind: 'chug', say: 'Breakfast. The most important beer of the day!', at: [44.136, 2.791], drink: 1 },
  { id: 'chug3', who: 'H', kind: 'chug', say: 'Down in one! I\'m impressed!', at: [47.177, 2.07], drink: 1, adult: 1 },
  { id: 'chug4', who: 'G', kind: 'chug', say: 'Liquid courage. Solid plan!', at: [49.497, 2.246], drink: 1 },
  { id: 'bong1', who: 'H', kind: 'bong', say: 'Hit it, then hit it!', at: [51.994, 1.654], adult: 1 },
  { id: 'bong2', who: 'G', kind: 'bong', say: 'Pilot to tower: we are very high!', at: [53.898, 2.325], adult: 1 },
  { id: 'bong3', who: 'H', kind: 'bong', say: 'Deep breath. Hold it. Good!', at: [56.473, 2.257], adult: 1 },
  { id: 'bong4', who: 'G', kind: 'bong', say: 'That\'s what they mean by powder lungs!', at: [58.98, 2.268], adult: 1 },
  { id: 'big1', who: 'H', kind: 'big', say: 'You see the steeze on that?!', at: [61.499, 2.202] },
  { id: 'big2', who: 'G', kind: 'big', say: 'Stomped it! They felt that in the lodge!', at: [63.95, 2.293] },
  { id: 'big3', who: 'H', kind: 'big', say: 'Nice work. Call me later!', at: [66.494, 2.122], adult: 1, hot: 1 },
  { id: 'big4', who: 'G', kind: 'big', say: 'Nice package. Great delivery!', at: [68.866, 2.261], adult: 1, hot: 1 },
  { id: 'big5', who: 'H', kind: 'big', say: 'Do that again. Slower!', at: [71.377, 2.018], adult: 1, hot: 1 },
  { id: 'big6', who: 'G', kind: 'big', say: 'Crispy! Extra crispy!', at: [73.645, 1.949] },
  { id: 'big7', who: 'H', kind: 'big', say: 'You\'re the best!', at: [75.844, 1.385] },
  { id: 'big8', who: 'G', kind: 'big', say: 'Put that on the mixtape! Side A!', at: [77.479, 2.172] },
  { id: 'big9', who: 'H', kind: 'big', say: 'Buttery landing! Pass the toast!', at: [79.901, 2.504] },
  { id: 'big10', who: 'G', kind: 'big', say: 'My frosted tips just stood up!', at: [82.655, 2.26] },
  { id: 'big11', who: 'H', kind: 'big', say: 'Page me! 911!', at: [85.165, 2.325] },
  { id: 'big12', who: 'G', kind: 'big', say: 'Smoother than a divorce lawyer!', at: [87.74, 2.002], adult: 1 },
  { id: 'big13', who: 'H', kind: 'big', say: 'So stoked I dropped my nachos!', at: [89.992, 2.338] },
  { id: 'big14', who: 'G', kind: 'big', say: 'Fat nugs, nice air!', at: [92.58, 1.685], adult: 1 },
  { id: 'big15', who: 'H', kind: 'big', say: 'Tell me somebody taped that on VHS!', at: [94.515, 2.739] },
  { id: 'big16', who: 'G', kind: 'big', say: 'You absolute weapon!', at: [97.503, 1.682] },
  { id: 'big17', who: 'H', kind: 'big', say: 'I felt that in my perm!', at: [99.436, 1.829] },
  { id: 'big18', who: 'G', kind: 'big', say: 'That goes in the shred film. Slow motion!', at: [101.515, 2.73] },
  { id: 'big19', who: 'H', kind: 'big', say: 'Not a poser. We checked!', at: [104.495, 2.109] },
  { id: 'big20', who: 'G', kind: 'big', say: 'Rode it hard, put it away wet!', at: [106.854, 2.176], adult: 1, hot: 1 },
  { id: 'big21', who: 'H', kind: 'big', say: 'Okay, show-off. Keep going!', at: [109.28, 2.401] },
  { id: 'big22', who: 'G', kind: 'big', say: 'Tasty! Like gas station sushi!', at: [111.931, 2.36] },
  { id: 'big23', who: 'H', kind: 'big', say: 'Better than my second wedding!', at: [114.54, 2.03], adult: 1 },
  { id: 'big24', who: 'G', kind: 'big', say: 'Mama, get the camera!', at: [116.82, 1.681] },
  { id: 'big25', who: 'H', kind: 'big', say: 'My safe word is "encore"!', at: [118.751, 2.062], adult: 1, hot: 1 },
  { id: 'big26', who: 'G', kind: 'big', say: 'Cleaner than my criminal record!', at: [121.063, 2.101], adult: 1 },
  { id: 'big27', who: 'H', kind: 'big', say: 'Too steezy for this hill!', at: [123.414, 1.837] },
  { id: 'big28', who: 'G', kind: 'big', say: 'That\'s how you get free drinks!', at: [125.501, 1.976], drink: 1 },
  { id: 'big29', who: 'H', kind: 'big', say: 'Save some for the bedroom!', at: [127.727, 1.944], adult: 1, hot: 1 },
  { id: 'big30', who: 'G', kind: 'big', say: 'Put that on my tombstone!', at: [129.921, 1.86] },
  { id: 'huge1', who: 'H', kind: 'huge', say: 'Someone\'s getting laid tonight!', at: [132.031, 2.392], adult: 1, hot: 1 },
  { id: 'huge2', who: 'G', kind: 'huge', say: 'Hung like a chimpanzee in Vegas!', at: [134.673, 2.249], adult: 1, hot: 1 },
  { id: 'huge3', who: 'H', kind: 'huge', say: 'You hucked that into next week!', at: [137.172, 2.003] },
  { id: 'huge4', who: 'G', kind: 'huge', say: 'Did you pack a lunch up there?!', at: [139.425, 2.015] },
  { id: 'huge5', who: 'H', kind: 'huge', say: 'Air traffic control wants a word!', at: [141.69, 2.328] },
  { id: 'huge6', who: 'G', kind: 'huge', say: 'My pager just exploded!', at: [144.268, 2.051] },
  { id: 'huge7', who: 'H', kind: 'huge', say: 'Phew. I need a cigarette!', at: [146.57, 2.336], adult: 1, hot: 1 },
  { id: 'huge8', who: 'G', kind: 'huge', say: 'That\'s illegal in nine provinces!', at: [149.156, 2.399] },
  { id: 'huge9', who: 'H', kind: 'huge', say: 'I\'m stoked. I\'m sweating. I\'m single!', at: [151.805, 2.691], adult: 1 },
  { id: 'huge10', who: 'G', kind: 'huge', say: 'Rewind the tape! Rewind the tape!', at: [154.746, 2.203] },
  { id: 'huge11', who: 'H', kind: 'huge', say: 'My hairspray didn\'t survive that!', at: [157.199, 2.334] },
  { id: 'huge12', who: 'G', kind: 'huge', say: 'I just spilled my whole beer!', at: [159.783, 2.007], drink: 1 },
  { id: 'huge13', who: 'H', kind: 'huge', say: 'Hook up your brother!', at: [162.041, 1.88], adult: 1, hot: 1 },
  { id: 'huge14', who: 'G', kind: 'huge', say: 'Go big or go home? You moved out!', at: [164.17, 2.407] },
  { id: 'huge15', who: 'H', kind: 'huge', say: 'Marry me. Or just buy me dinner!', at: [166.827, 2.487], adult: 1 },
  { id: 'huge16', who: 'G', kind: 'huge', say: 'Houston called. They want you back!', at: [169.565, 2.169] },
  { id: 'huge17', who: 'H', kind: 'huge', say: 'So big. Will it even fit on TV?', at: [171.983, 2.83], adult: 1, hot: 1 },
  { id: 'huge18', who: 'G', kind: 'huge', say: 'That was longer than my last marriage!', at: [175.064, 2.358], adult: 1 },
  { id: 'huge19', who: 'H', kind: 'huge', say: 'Cancel my four o\'clock. And my husband!', at: [177.672, 2.953], adult: 1, hot: 1 },
  { id: 'huge20', who: 'G', kind: 'huge', say: 'Bigger than my ex\'s lawyer bill!', at: [180.875, 2.139], adult: 1 },
  { id: 'grab1', who: 'H', kind: 'grab', say: 'Grab it like you mean it!', at: [183.264, 1.701], adult: 1, hot: 1 },
  { id: 'grab2', who: 'G', kind: 'grab', say: 'Held it like the last slice of pizza!', at: [185.215, 2.435] },
  { id: 'grab3', who: 'H', kind: 'grab', say: 'Steezy grab! Frame it!', at: [187.899, 2.016] },
  { id: 'grab4', who: 'G', kind: 'grab', say: 'That\'s a grab, not a boot check!', at: [190.166, 2.008] },
  { id: 'grab5', who: 'H', kind: 'grab', say: 'Good hands. Noted!', at: [192.424, 1.996], adult: 1, hot: 1 },
  { id: 'grab6', who: 'G', kind: 'grab', say: 'Held on like a wallet chain!', at: [194.669, 2.019] },
  { id: 'tail1', who: 'H', kind: 'tail', say: 'Is that a tail grab, or a promise?', at: [196.938, 2.442], adult: 1, hot: 1 },
  { id: 'tail2', who: 'G', kind: 'tail', say: 'Tail grab! Straight off the VHS cover!', at: [199.63, 2.753] },
  { id: 'poked1', who: 'H', kind: 'poked', say: 'Tweaked like a TV antenna!', at: [202.633, 2.209] },
  { id: 'poked2', who: 'G', kind: 'poked', say: 'Boned out! That\'s the technical term!', at: [205.092, 2.445], adult: 1 },
  { id: 'poked3', who: 'H', kind: 'poked', say: 'Poked it like a doorbell!', at: [207.787, 1.811] },
  { id: 'poked4', who: 'G', kind: 'poked', say: 'Tweaked it past the warranty!', at: [209.848, 1.929] },
  { id: 'method1', who: 'H', kind: 'method', say: 'That method was my locker poster!', at: [212.027, 2.516] },
  { id: 'method2', who: 'G', kind: 'method', say: 'Textbook method! And I never read!', at: [214.793, 2.467] },
  { id: 'method3', who: 'H', kind: 'method', say: 'A method that good needs a frame!', at: [217.51, 2.367] },
  { id: 'method4', who: 'G', kind: 'method', say: 'Method! Smells like nineteen ninety-four!', at: [220.126, 2.656] },
  { id: 'stale1', who: 'H', kind: 'stale', say: 'Stale! The good kind!', at: [223.032, 1.912] },
  { id: 'stale2', who: 'G', kind: 'stale', say: 'Stalefish! Tastes fresh to me!', at: [225.194, 2.223] },
  { id: 'spin1', who: 'H', kind: 'spin', say: 'I\'m dizzy, and I\'m sitting down!', at: [227.667, 2.424] },
  { id: 'spin2', who: 'G', kind: 'spin', say: 'Round and round, like my mixtape!', at: [230.341, 2.201] },
  { id: 'spin3', who: 'H', kind: 'spin', say: 'Take me dancing like that!', at: [232.792, 1.978] },
  { id: 'spin4', who: 'G', kind: 'spin', say: 'More spins than a laundromat!', at: [235.02, 1.911] },
  { id: 'spin5', who: 'H', kind: 'spin', say: 'Somebody stop the record!', at: [237.182, 1.925] },
  { id: 'spin6', who: 'G', kind: 'spin', say: 'I lost count at one!', at: [239.357, 1.728] },
  { id: 'cork1', who: 'H', kind: 'cork', say: 'Corked! Like a fine cheap wine!', at: [241.334, 2.319], drink: 1 },
  { id: 'cork2', who: 'G', kind: 'cork', say: 'Corked it! Pop goes the party!', at: [243.903, 2.219] },
  { id: 'cork3', who: 'H', kind: 'cork', say: 'Off axis and on fire!', at: [246.372, 2.027] },
  { id: 'flip1', who: 'H', kind: 'flip', say: 'Flipped it! Hairspray held!', at: [248.649, 1.983] },
  { id: 'flip2', who: 'G', kind: 'flip', say: 'Flipped it like a pancake!', at: [250.882, 1.867] },
  { id: 'flip3', who: 'H', kind: 'flip', say: 'Hold on to your wallet chain!', at: [252.999, 2.047] },
  { id: 'flip4', who: 'G', kind: 'flip', say: 'Heels over head over heels!', at: [255.296, 2.003] },
  { id: 'fakie1', who: 'H', kind: 'fakie', say: 'Rode off fakie! Backwards looks good!', at: [257.55, 2.73] },
  { id: 'fakie2', who: 'G', kind: 'fakie', say: 'Landed fakie! I drive like that!', at: [260.53, 2.394] },
  { id: 'fakie3', who: 'H', kind: 'fakie', say: 'Leaving backwards? Rude. I like it!', at: [263.173, 2.723] },
  { id: 'fakie4', who: 'G', kind: 'fakie', say: 'Fakie! The mullet leads the way!', at: [266.146, 2.156] },
  { id: 'butter1', who: 'H', kind: 'butter', say: 'So buttery I gained a pound!', at: [268.552, 2.203] },
  { id: 'butter2', who: 'G', kind: 'butter', say: 'Butter! Spread it thick!', at: [271.005, 1.663] },
  { id: 'butter3', who: 'H', kind: 'butter', say: 'Buttery! Somebody bring popcorn!', at: [272.917, 2.416] },
  { id: 'butter4', who: 'G', kind: 'butter', say: 'Smooth as a slow jam!', at: [275.584, 1.799] },
  { id: 'rail1', who: 'H', kind: 'rail', say: 'Slide right into my inbox!', at: [277.633, 2.298], adult: 1, hot: 1 },
  { id: 'rail2', who: 'G', kind: 'rail', say: 'Jib it like you stole it!', at: [280.18, 1.693] },
  { id: 'rail3', who: 'H', kind: 'rail', say: 'That\'s how we jibbed in the nineties!', at: [282.124, 2.249] },
  { id: 'rail4', who: 'G', kind: 'rail', say: 'Slicker than a used car salesman!', at: [284.622, 2.239] },
  { id: 'rail5', who: 'H', kind: 'rail', say: 'Long, hard and metal. You nailed it!', at: [287.111, 2.66], adult: 1, hot: 1 },
  { id: 'rail6', who: 'G', kind: 'rail', say: 'Jibbed it! Handrails fear you!', at: [290.021, 2.04] },
  { id: 'rail7', who: 'H', kind: 'rail', say: 'Sparks! Check your wallet chain!', at: [292.312, 2.298] },
  { id: 'bonk1', who: 'H', kind: 'bonk', say: 'Bonk! Anybody home?', at: [294.86, 1.929] },
  { id: 'bonk2', who: 'G', kind: 'bonk', say: 'Bonk! Like a game show buzzer!', at: [297.039, 2.009] },
  { id: 'slash1', who: 'H', kind: 'slash', say: 'Faceshots! Cheaper than a spa day!', at: [299.297, 2.569] },
  { id: 'slash2', who: 'G', kind: 'slash', say: 'Slash it! Spray the front row!', at: [302.117, 2.148] },
  { id: 'slash3', who: 'H', kind: 'slash', say: 'Pow in my hair! Worth it!', at: [304.514, 2.107] },
  { id: 'slash4', who: 'G', kind: 'slash', say: 'Sprayed the gapers! Good shot!', at: [306.871, 2.015] },
  { id: 'sketchy1', who: 'H', kind: 'sketchy', say: 'Sketchy! But cute!', at: [309.136, 1.857] },
  { id: 'sketchy2', who: 'G', kind: 'sketchy', say: 'Rolling down the windows! Nice breeze?', at: [311.243, 2.546] },
  { id: 'sketchy3', who: 'H', kind: 'sketchy', say: 'Arms like a windmill! Still counts!', at: [314.039, 2.662] },
  { id: 'sketchy4', who: 'G', kind: 'sketchy', say: 'Sketchier than my first van!', at: [316.951, 2.043] },
  { id: 'named-cliff1', who: 'H', kind: 'named:cliff', say: 'Going down? Yes please!', at: [319.244, 2.216], adult: 1, hot: 1 },
  { id: 'named-cliff2', who: 'G', kind: 'named:cliff', say: 'Hucked it! That\'s not on the trail map!', at: [321.711, 2.352] },
  { id: 'named-cliff3', who: 'H', kind: 'named:cliff', say: 'Steep, deep, and hucked!', at: [324.313, 1.859] },
  { id: 'named-cliff4', who: 'G', kind: 'named:cliff', say: 'No Jerrys down there!', at: [326.422, 1.778] },
  { id: 'named-cliff5', who: 'H', kind: 'named:cliff', say: 'You hucked that with your eyes open?!', at: [328.451, 2.209] },
  { id: 'named-cliff6', who: 'G', kind: 'named:cliff', say: 'Balls of steel! Handle with care!', at: [330.909, 2.274], adult: 1, hot: 1 },
  { id: 'named-air1', who: 'H', kind: 'named:air', say: 'Get it up! Keep it up!', at: [333.434, 1.886], adult: 1, hot: 1 },
  { id: 'named-air2', who: 'G', kind: 'named:air', say: 'Biggest thing on this hill! After my ego!', at: [335.57, 2.709] },
  { id: 'named-air3', who: 'H', kind: 'named:air', say: 'The locals named it. You own it!', at: [338.528, 2.404] },
  { id: 'named-air4', who: 'G', kind: 'named:air', say: 'Long enough to flip the tape!', at: [341.183, 1.932] },
  { id: 'named-air5', who: 'H', kind: 'named:air', say: 'Hold that! I\'m winding the camera!', at: [343.365, 2.451] },
  { id: 'named-pipe1', who: 'H', kind: 'named:pipe', say: 'Lay some pipe, honey!', at: [346.066, 1.707], adult: 1, hot: 1 },
  { id: 'named-pipe2', who: 'G', kind: 'named:pipe', say: 'We used to dig these by hand!', at: [348.023, 2.054] },
  { id: 'named-pipe3', who: 'H', kind: 'named:pipe', say: 'Wall to wall steeze!', at: [350.327, 1.857] },
  { id: 'named-pipe4', who: 'G', kind: 'named:pipe', say: 'That pipe\'s legal here too!', at: [352.433, 1.993], adult: 1 },
  { id: 'named-pipe5', who: 'H', kind: 'named:pipe', say: 'A real pipe! Put down the shovels!', at: [354.677, 2.568] },
  { id: 'named-hip1', who: 'H', kind: 'named:hip', say: 'Hips like that should be banned!', at: [357.494, 1.956], adult: 1, hot: 1 },
  { id: 'named-hip2', who: 'G', kind: 'named:hip', say: 'Hips don\'t lie, and neither do I!', at: [359.7, 2.136] },
  { id: 'named-hip3', who: 'H', kind: 'named:hip', say: 'Hit the hip! Hip, hip, hooray!', at: [362.086, 2.282] },
  { id: 'named1', who: 'H', kind: 'named', say: 'That was a secret spot. Was!', at: [364.618, 2.433] },
  { id: 'named2', who: 'G', kind: 'named', say: 'They\'ll name a sandwich after you!', at: [367.301, 2.061] },
  { id: 'named3', who: 'H', kind: 'named', say: 'You know all the right spots!', at: [369.612, 1.914], adult: 1, hot: 1 },
  { id: 'glory1', who: 'H', kind: 'glory', say: 'Glory\'s forever!', at: [371.776, 1.576] },
  { id: 'glory2', who: 'G', kind: 'glory', say: 'Tastes like bad decisions!', at: [373.602, 1.99], drink: 1 },
  { id: 'glory3', who: 'H', kind: 'glory', say: 'Hydration is important, sweetie!', at: [375.842, 2.461] },
  { id: 'glory4', who: 'G', kind: 'glory', say: 'Colder than a hand-dug pipe!', at: [378.553, 1.953] },
  { id: 'glory5', who: 'H', kind: 'glory', say: 'Glory\'s forever. Hangovers aren\'t!', at: [380.756, 2.777], drink: 1 },
  { id: 'glory6', who: 'G', kind: 'glory', say: 'Get that down you, champ!', at: [383.783, 1.742] },
  { id: 'glory7', who: 'H', kind: 'glory', say: 'Are you trying to get lucky?', at: [385.775, 1.86], drink: 1, adult: 1, hot: 1 },
  { id: 'glory8', who: 'G', kind: 'glory', say: 'That\'s one of your five a day!', at: [387.885, 1.937] },
  { id: 'glory9', who: 'H', kind: 'glory', say: 'Drink up. I get prettier!', at: [390.072, 2.025], drink: 1 },
  { id: 'glory10', who: 'G', kind: 'glory', say: 'Barkeep! Same again, and a room!', at: [392.347, 2.158], drink: 1, adult: 1, hot: 1 },
  { id: 'glory11', who: 'H', kind: 'glory', say: 'You\'re cut off. Kidding!', at: [394.754, 1.819], drink: 1 },
  { id: 'crash1', who: 'H', kind: 'crash', say: 'Finished already? That\'s okay, sweetie!', at: [396.823, 2.687], adult: 1, hot: 1 },
  { id: 'crash2', who: 'G', kind: 'crash', say: 'Yard sale! Everything must go!', at: [399.76, 2.236] },
  { id: 'crash3', who: 'H', kind: 'crash', say: 'Bail! Bail! Oh. Too late!', at: [402.245, 2.366] },
  { id: 'crash4', who: 'G', kind: 'crash', say: 'It happens to every guy!', at: [404.861, 2.636], adult: 1, hot: 1 },
  { id: 'crash5', who: 'H', kind: 'crash', say: 'Ten for drama. Zero for landing!', at: [407.747, 2.955] },
  { id: 'crash6', who: 'G', kind: 'crash', say: 'Found your goggles. Not your dignity!', at: [410.952, 2.382] },
  { id: 'crash7', who: 'H', kind: 'crash', say: 'Want me to kiss it better?', at: [413.585, 1.932], adult: 1, hot: 1 },
  { id: 'crash8', who: 'G', kind: 'crash', say: 'Who invited Jerry?!', at: [415.767, 1.73] },
  { id: 'crash9', who: 'H', kind: 'crash', say: 'Well, that\'s one way to exfoliate!', at: [417.747, 2.563] },
  { id: 'crash10', who: 'G', kind: 'crash', say: 'Biggest error of the day!', at: [420.561, 2.217] },
  { id: 'crash11', who: 'H', kind: 'crash', say: 'Gaper alert! Kidding. Get up!', at: [423.028, 2.525] },
  { id: 'crash12', who: 'G', kind: 'crash', say: 'I\'ve seen laundry fold better!', at: [425.803, 2.083] },
  { id: 'crash13', who: 'H', kind: 'crash', say: 'Nice bail! Very nineties!', at: [428.136, 2.459] },
  { id: 'crash14', who: 'G', kind: 'crash', say: 'Biffed it! Full biff!', at: [430.845, 1.698] },
  { id: 'crash15', who: 'H', kind: 'crash', say: 'Relax, the tape ran out!', at: [432.793, 2.188] },
  { id: 'crash16', who: 'G', kind: 'crash', say: 'Gravity\'s still undefeated!', at: [435.231, 1.974] },
  { id: 'crash17', who: 'H', kind: 'crash', say: 'Next time, buy the mountain dinner first!', at: [437.455, 3.055], adult: 1, hot: 1 },
  { id: 'crash18', who: 'G', kind: 'crash', say: 'Everybody saw. Everybody!', at: [440.76, 2.237] },
  { id: 'crew1', who: 'C', kind: 'crew', say: 'Hey you! Wait for us!', at: [443.248, 2.077] },
  { id: 'crew2', who: 'D', kind: 'crew', say: 'We\'ve got mixtapes and nachos!', at: [445.575, 2.513] },
  { id: 'crew3', who: 'C', kind: 'crew', say: 'I\'ll be in the hot tub, hot stuff!', at: [448.338, 2.578], adult: 1, hot: 1 },
  { id: 'crew4', who: 'D', kind: 'crew', say: 'Room for one more in the van!', at: [451.166, 2.288] },
  { id: 'crew5', who: 'C', kind: 'crew', say: 'What\'s your pager number?', at: [453.704, 2.024] },
  { id: 'crew6', who: 'D', kind: 'crew', say: 'Can\'t wait to see you at my place tonight!', at: [455.977, 2.791], adult: 1, hot: 1 },
  { id: 'crew7', who: 'C', kind: 'crew', say: 'You forgot our high five!', at: [459.018, 2.14] },
  { id: 'crew8', who: 'D', kind: 'crew', say: 'Hey, baggy pants! Over here!', at: [461.408, 2.343], adult: 1 },
  { id: 'crew9', who: 'C', kind: 'crew', say: 'Room 69. Bring snacks!', at: [464.001, 2.704], adult: 1, hot: 1 },
  { id: 'crew10', who: 'D', kind: 'crew', say: 'Race you to the hot chocolate!', at: [466.955, 2.373] },
  { id: 'crew11', who: 'C', kind: 'crew', say: 'Nice stance! Slow down!', at: [469.578, 2.184] },
  { id: 'crew12', who: 'D', kind: 'crew', say: 'We only bite if you ask!', at: [472.013, 2.166], adult: 1, hot: 1 },
  { id: 'crew13', who: 'C', kind: 'crew', say: 'You dropped your wallet chain!', at: [474.429, 2.216] },
  { id: 'crew14', who: 'D', kind: 'crew', say: 'Come and be in our shred film!', at: [476.895, 2.201] },
  { id: 'caught1', who: 'H', kind: 'caught', say: 'Playing hard to get? Not hard enough!', at: [479.346, 2.667], adult: 1, hot: 1 },
  { id: 'caught2', who: 'G', kind: 'caught', say: 'Group hug! Nobody\'s mad!', at: [482.263, 1.859] },
  { id: 'caught3', who: 'H', kind: 'caught', say: 'Caught by the beach crew. Poor you!', at: [484.372, 2.44] },
  { id: 'caught4', who: 'G', kind: 'caught', say: 'You slowed down on purpose. I would!', at: [487.062, 2.487], adult: 1 },
  { id: 'caught5', who: 'H', kind: 'caught', say: 'Tagged! Somebody page your mother!', at: [489.799, 2.473] },
  { id: 'caught6', who: 'G', kind: 'caught', say: 'Busted! Like a snowboarder in eighty-five!', at: [492.522, 2.544] },
  { id: 'caught-yeti1', who: 'H', kind: 'caught:yeti', say: 'That\'s a big hairy hug!', at: [495.316, 1.788] },
  { id: 'caught-yeti2', who: 'G', kind: 'caught:yeti', say: 'Hairy, sweaty, needs a hug. Same!', at: [497.354, 2.277], adult: 1 },
  { id: 'caught-yeti3', who: 'H', kind: 'caught:yeti', say: 'He\'s a cuddler. And single!', at: [499.881, 2.1], adult: 1, hot: 1 },
  { id: 'win1', who: 'H', kind: 'win', say: 'Boots off, hot tub on!', at: [502.232, 1.981], adult: 1, hot: 1 },
  { id: 'win2', who: 'G', kind: 'win', say: 'You shredded it! Every last gnar!', at: [504.462, 2.23] },
  { id: 'win3', who: 'H', kind: 'win', say: 'That\'s a wrap! Dub me a copy!', at: [506.943, 2.352] },
  { id: 'win4', who: 'G', kind: 'win', say: 'Park it, legend. You\'re done!', at: [509.544, 1.936] },
  { id: 'win5', who: 'H', kind: 'win', say: 'Glory\'s forever. So is the tab!', at: [511.73, 2.529], drink: 1 },
  { id: 'win6', who: 'G', kind: 'win', say: 'Roll the credits! Cue the punk rock!', at: [514.509, 2.446] },
  { id: 'win7', who: 'H', kind: 'win', say: 'Stoked! Nachos on the network!', at: [517.205, 2.439] },
  { id: 'win8', who: 'G', kind: 'win', say: 'First round\'s on you, champ!', at: [519.894, 1.87], drink: 1 },
  { id: 'win9', who: 'H', kind: 'win', say: 'You finished right on time. Rare!', at: [522.015, 2.506], adult: 1, hot: 1 },
  { id: 'win10', who: 'G', kind: 'win', say: 'What a run! What a liver!', at: [524.77, 1.782], drink: 1 },
  { id: 'win11', who: 'H', kind: 'win', say: 'Somebody get that rider a towel!', at: [526.803, 2.347] },
  { id: 'fizz1', who: 'H', kind: 'fizz', say: 'All over me! Do it again!', at: [529.4, 2.234], adult: 1, hot: 1 },
  { id: 'fizz2', who: 'G', kind: 'fizz', say: 'That\'s my whole paycheque!', at: [531.883, 1.8] },
  { id: 'fizz3', who: 'H', kind: 'fizz', say: 'Champagne shower! Don\'t blink!', at: [533.934, 2.351], drink: 1 },
  { id: 'fizz4', who: 'G', kind: 'fizz', say: 'Rich people hate this trick!', at: [536.535, 1.964] },
  { id: 'fizz5', who: 'H', kind: 'fizz', say: 'Ruined my perm! Ten out of ten!', at: [538.749, 2.553] },
  { id: 'fizz6', who: 'G', kind: 'fizz', say: 'Popped too early. We\'ve all been there!', at: [541.553, 2.289], adult: 1, hot: 1 },
  { id: 'intro-points1', who: 'H', kind: 'intro:points', say: 'Win points for rad tricks!', at: [544.092, 2.06] },
  { id: 'intro-bonus1', who: 'G', kind: 'intro:bonus', say: 'Get bonus points when you grab a pint, joint, or bikini on the run down!', at: [546.402, 4.652], drink: 1, adult: 1 },
  { id: 'intro-family1', who: 'G', kind: 'intro:family', say: 'Get bonus points when you grab a root beer or a scarf on the run down!', at: [551.304, 4.395] },
];
// ---- which line, and when ----
// Two of them, turn about. turn: whose go it is, 'H' or 'G'. The line heard least so far comes first, so a week of play works its way through all of them before one comes back.
const root = (k) => String(k).split(':')[0], fits = (family, used) => LINES.filter((l) => !used.has(l.id) && !(family && (l.drink || l.adult)));
const heard = (l, said) => (said[l.id] || 0) * (l.hot ? 0.6 : 1); // innuendo is a fifth of the lines and comes back a little sooner than the rest
// Within one kind and one voice the innuendo is spread evenly among the rest, a clean one first, so a first evening is no ruder than a whole week.
const PLACE = new Map(); for (const l of LINES) { const all = LINES.filter((q) => q.kind === l.kind && q.who === l.who && !q.hot === !l.hot); PLACE.set(l, l.hot ? (all.indexOf(l) + 1) / (all.length + 1) : all.indexOf(l) / all.length); }
const least = (list, said, turn) => { const mine = list.filter((l) => l.who === turn); return (mine.length ? mine : list).sort((a, b) => heard(a, said) - heard(b, said) || PLACE.get(a) - PLACE.get(b))[0]; };
export function pickLine(kind, family, said, used = new Set(), turn = 'H') { // said: { id: how many times ever }. used: what has been said on this run, and will not be said again before the next one
  const fit = fits(family, used), k = root(kind), from = (q) => least(fit.filter((l) => l.kind === q), said, turn);
  const l = from(kind) || (kind === 'named:rail' && from('rail')) || (kind !== 'caught:yeti' && from(k)) || (/^(named|huge|fizz)$/.test(k) && from('big')); if (!l) return null; said[l.id] = (said[l.id] || 0) + 1; used.add(l.id); return l;
}
// A landed trick -> the kinds of line that are true of it, the closest first. Empty: nothing worth a word.
export function kindsOf(t) {
  if (!t || t.landing === 'bail') return []; const k = [], air = t.airTime || 0; if (t.snow) return /BUTTER/i.test(t.snow.name || '') && t.score >= 14 ? ['butter'] : [];
  if (t.landing !== 'clean') return air > 1.6 && (t.grab || t.spin || t.flips) ? ['sketchy'] : [];
  if (t.rail) return /bonk/.test(t.rail.name) ? ['bonk'] : t.score >= 22 && (t.rail.time || 0) > 0.35 ? ['rail'] : []; if (!(t.grab || t.spin || t.flips) || t.score < 54) return [];
  const held = (t.grabHold || 0) > 0.6; if (t.butter) k.push('butter'); if (t.cork) k.push('cork'); if (t.flips) k.push('flip'); if (t.spin >= 360) k.push('spin');
  if (t.grab && held && !(t.combo?.length > 1)) { if (t.grab === 1) k.push('method'); if (t.grab === 6) k.push('stale'); if (t.grab === 3) k.push('tail'); if (t.tweakAvg > 0.6) k.push('poked'); k.push('grab'); } if (!t.switchIn && t.switchOut && t.spin) k.push('fakie');
  k.push(t.sig || t.spin >= 720 || t.flips > 1 || air > 2.6 ? 'huge' : 'big'); return k;
}
// How much a moment is worth, and how long it has been quiet before such a one gets a word. The same sort of moment is worth a little less each time it comes round on one ride.
const WORTH = { start: 5, intro: 5, win: 5, chug: 5, bong: 5, crash: 4, caught: 4, fizz: 3, air: 3, crew: 2, trick: 2, glory: 1, slash: 1 }, SORT = { named: 'air', huge: 'air', big: 'trick', grab: 'trick', poked: 'trick', tail: 'trick', method: 'trick', stale: 'trick', spin: 'trick', cork: 'air', flip: 'air', fakie: 'trick', butter: 'trick', rail: 'trick', bonk: 'trick', sketchy: 'trick' }, sort = (k) => SORT[root(k)] || root(k);
const QUIET = (w) => (w >= 5 ? 1 : w >= 4 ? 9 : w >= 3 ? 16 : w >= 2 ? 21 : w >= 1 ? 27 : 99);
export function makeTalk({ said = {} } = {}) {
  const used = new Set(); let at = -99, turn = 'H', n = {}, spoken = 0, last = 0, greet = 0;
  return { said, used, get turn() { return turn; }, fresh() { used.clear(); },
    ride() { at = -99; n = {}; last = 0; }, // the clock of a new ride starts at nought
    offer(kinds, t, family = false) { // kinds: one or more that are all true of this moment. t: ride seconds. -> the line, or null: let it pass
      kinds = [].concat(kinds); if (!kinds.length) return null; if (t < 3 && last > 8) { at = -99; n = {}; } last = t; if (t < at) at = t - 8; // wound back
      if (kinds[0] === 'start' && greet++ % 2) return null; // they greet every other ride
      const s = kinds.map(sort).sort((a, b) => WORTH[b] - WORTH[a])[0], w = WORTH[s] - (WORTH[s] < 5 ? n[s] || 0 : 0); if (s === 'crew' && n.crew || t - at < QUIET(w)) return null;
      const fit = fits(family, used), c = (l) => heard(l, said); let best = null; for (let i = 0; i < kinds.length; i++) { const k = kinds[(i + spoken) % kinds.length], l = least(fit.filter((q) => q.kind === k), said, turn); if (l && (!best || c(l) < c(best) || c(l) === c(best) && best.who !== turn && l.who === turn)) best = l; }
      const l = best || pickLine(kinds[0], family, { ...said }, new Set(used), turn); if (!l) return null; said[l.id] = (said[l.id] || 0) + 1; used.add(l.id); if (l.kind !== 'crew') turn = l.who === 'H' ? 'G' : 'H'; at = t; n[s] = (n[s] || 0) + 1; spoken++; return l; } };
}
// ---- the desk ----
// Both sit at one small desk in the lower left corner for the whole ride: he on the left, she on the right, small while quiet and nearly half as big again while talking, the head coming out over the edge of the box. Their words stand beside them, clear of the rider and the hint; under a thumb the desk moves up out of its way and the words go below it.
// Each picture is a strip: eight talking frames, then nine silent faces. The crew's strip has twelve, all talk.
const base = new URL('../assets/', import.meta.url).href, TALK = 8, N = 17, NC = 12, SHOW = 2.3, FACE = { idle: 8, half: 9, shut: 10, action: 11, partner: 12, wow: 13, grin: 14, wince: 15, shock: 16 };
const CSS = `
.host{position:absolute;left:var(--l,3vw);bottom:var(--b,calc(56*var(--u)));--w:calc(176*var(--u));--h:calc(204*var(--u));display:flex;align-items:flex-end;pointer-events:none}
.desk{position:relative;flex:none;width:calc(var(--w)*1.94);height:var(--h)}
.desk::before,.guest::before{content:"";position:absolute;inset:0;border-radius:calc(18*var(--u));background:radial-gradient(circle at 50% 46%,#ffd98a 0 17%,#ff9a3d 17.4% 27%,transparent 27.5%),linear-gradient(#4b2a7b,#ff2e7e 58%,#ff8a2b);box-shadow:0 0 0 calc(4*var(--u)) var(--cream,#fff7ea),0 0 0 calc(8*var(--u)) var(--ink,#170b2b)}
.cast{position:absolute;inset:calc(-120*var(--u)) 0 0;overflow:hidden;border-radius:0 0 calc(18*var(--u)) calc(18*var(--u))}
.cast i{position:absolute;bottom:calc(-6*var(--u));width:var(--w);height:calc(var(--w)*1.25);transform-origin:50% 100%;transition:transform .26s cubic-bezier(.2,1.4,.4,1)}
.cast i.G{left:calc(-2*var(--u))}.cast i.H{right:calc(-2*var(--u))}
.cast i.talk{transform:scale(1.42);z-index:1}.cast i.G.talk{transform-origin:22% 100%}.cast i.H.talk{transform-origin:78% 100%}.cast:has(.talk) i:not(.talk){transform:scale(.92)}
.cast b,.guest b{position:absolute;inset:0;background-repeat:no-repeat;background-position:${FACE.idle / (N - 1) * 100}% 0;background-size:${N * 100}% 100%;transform-origin:50% 100%;animation:host-breathe 1.9s ease-in-out infinite alternate}
.cast .H b{background-image:url(${base}host.webp);animation-delay:-.8s}.family .H b,.host.family .H b{background-image:url(${base}host-family.webp)}.cast .G b{background-image:url(${base}cohost.webp)}
@keyframes host-breathe{to{transform:translateY(calc(-1.6*var(--u))) scale(1.004,1.014)}}
.guest{position:relative;flex:none;width:var(--w);height:var(--h);margin-left:calc(26*var(--u));display:none}.guest::before{background:radial-gradient(circle at 60% 42%,#fff3b0 0 20%,#ffd04a 20.6% 32%,transparent 32.6%),linear-gradient(#14a7ac,#29c6c6 45%,#ff7ab0 46%,#ff2e7e)}
.guest i{position:absolute;inset:0;overflow:hidden;border-radius:calc(18*var(--u))}.guest b{top:auto;height:calc(var(--w)*1.25);background-image:url(${base}crew.webp);background-size:${NC * 100}% 100%;background-position:0 0}.host.family .guest b{background-image:url(${base}crew-family.webp)}.host.crew .guest{display:block}
.host p{position:absolute;left:calc(100% + 44*var(--u));bottom:calc(96*var(--u));width:max-content;max-width:calc(560*var(--u));margin:0;padding:.34em .72em .44em;font:700 calc(46*var(--u))/1.08 "Washed Text",sans-serif;color:var(--ink,#170b2b);background:var(--cream,#fff7ea);border-radius:calc(20*var(--u));box-shadow:0 0 0 calc(5*var(--u)) var(--ink,#170b2b);text-wrap:balance;opacity:0;transform:translateX(calc(-14*var(--u))) scale(.94);transform-origin:0 70%;transition:opacity .12s,transform .2s cubic-bezier(.2,1.5,.4,1)}
.host p::before{content:"";position:absolute;right:calc(100% - 1*var(--u));bottom:calc(26*var(--u));border:calc(15*var(--u)) solid transparent;border-right:calc(24*var(--u)) solid var(--ink,#170b2b);border-left:0}.host p::after{content:"";position:absolute;right:calc(100% - 3*var(--u));bottom:calc(32*var(--u));border:calc(9*var(--u)) solid transparent;border-right:calc(15*var(--u)) solid var(--cream,#fff7ea);border-left:0}
.host.on p{opacity:1;transform:none}#hud .host.wait{opacity:1!important}.host.crew p{background:#ffd1ec}body:not(.touch) .host.crew p::after{border-right-color:#ffd1ec}.touch .host.crew p::after{border-bottom-color:#ffd1ec!important}
@media (min-aspect-ratio:1/1){body:not(.touch) #hud:has(.desk) .threat{bottom:calc(var(--b,56px) + 322*var(--u))}}
.touch .host{bottom:auto;top:calc(350*var(--u));left:var(--l)}.touch .host p{left:0;bottom:auto;top:calc(100% + 36*var(--u))}.touch .host p::before{right:auto;left:calc(70*var(--u));bottom:calc(100% - 1*var(--u));border:calc(15*var(--u)) solid transparent;border-bottom:calc(24*var(--u)) solid var(--ink,#170b2b);border-top:0}.touch .host p::after{right:auto;left:calc(76*var(--u));bottom:calc(100% - 3*var(--u));border:calc(9*var(--u)) solid transparent;border-bottom:calc(15*var(--u)) solid var(--cream,#fff7ea);border-top:0}.touch .host.her p::before{left:calc(250*var(--u))}.touch .host.her p::after{left:calc(256*var(--u))}.touch .host.crew p::before,.touch .host.crew p::after{left:calc(440*var(--u))}.touch .host.crew p{min-width:calc(500*var(--u))}
@media (max-aspect-ratio:1/1){#hud .host{bottom:auto;top:34vh;--w:calc(150*var(--u));--h:calc(172*var(--u))}}
.calm .cast b,.calm .guest b{animation:none}.calm .cast i,.calm .host p{transition:none}
@media (prefers-reduced-motion:reduce){.cast b,.guest b{animation:none}.cast i,.host p{transition:none}}`;
export function makeHost({ sound = null, lean = false, mute = false } = {}) { // lean: on a phone only the pictures in use. mute: no voice, the words are there to read
  const el = document.createElement('div'); el.className = 'host never'; el.innerHTML = '<div class="desk" aria-hidden="true"><div class="cast"><i class="G"><b></b></i><i class="H"><b></b></i></div></div><div class="guest" aria-hidden="true"><i><b></b></i></div><p role="status"></p>'; if (!document.getElementById('host-css')) { const s = document.createElement('style'); s.id = 'host-css'; s.textContent = CSS; document.head.append(s); }
  for (const n of lean ? ['host', 'cohost', 'crew'] : ['host', 'host-family', 'cohost', 'crew', 'crew-family']) new Image().src = `${base}${n}.webp`; if (!mute) sound?.loadVoice?.(`${base}voice-host.mp3`);
  let said = {}; try { said = JSON.parse(localStorage.getItem('video-part-said-3')) || {}; } catch { /* a first visit, or no storage */ }
  const talk = makeTalk({ said }), words = el.lastChild, still = matchMedia('(prefers-reduced-motion:reduce)'), calm = () => still.matches || !!el.closest('.calm');
  const seat = (who, cls, n) => ({ who, box: el.querySelector(cls), pic: el.querySelector(`${cls} b`), n, shown: -1, face: 0, from: 0, till: 0, then: 0 }), C = { G: seat(3, '.cast .G', N), H: seat(11, '.cast .H', N), crew: seat(23, '.guest i', NC) };
  let off = 0, next = null, now = null, family = false, held = null, heldOff = 0; // now: the line being said. held: a named jump, waiting for the landing of the very same moment
  const show = (s, f) => { if (s.shown !== f) { s.shown = f; s.pic.style.backgroundPosition = `${f / (s.n - 1) * 100}% 0`; } }, h = (n) => { n = Math.imul(n ^ (n >>> 15), 0x2c1b3c6d); n = Math.imul(n ^ (n >>> 12), 0x297a2d39); return ((n ^ (n >>> 15)) >>> 0) / 4294967296; };
  // The face of the moment is worked out from the clock: a look at the slope, a look at the other, a blink. Thirteen glances a second at the clock, and the page is only touched when a face changes.
  const quiet = (s, t) => { const k = Math.floor((t + s.who * 0.37) / 2.3), u = (t + s.who * 0.37) - k * 2.3, a = h(k * 131 + s.who), b = 0.3 + 1.5 * h(k * 77 + s.who * 5), d = u - b; if (!calm() && d >= 0 && d < 0.23) return d < 0.075 || d > 0.15 ? FACE.half : FACE.shut; return a < 0.46 ? FACE.idle : a < 0.82 ? FACE.action : a < 0.94 ? FACE.partner : FACE.grin; };
  const tick = () => { if (!el.isConnected || el.parentElement.hidden) return; const t = performance.now() / 1000; for (const k in C) { const s = C[k], me = now && (now.l.kind === 'crew' ? 'crew' : now.l.who) === k; if (k === 'crew' && !me) continue; if (me) { const u = t - now.t - 0.12; show(s, u < 0 || u > now.l.at[1] - 0.1 ? (k === 'crew' ? 0 : FACE.grin) : calm() ? 1 : Math.floor(h(Math.floor(u / 0.095) * 53 + s.who) * (k === 'crew' ? NC : TALK))); } else show(s, t >= s.from && t < s.till ? s.face : t >= s.till && t < s.then ? FACE.grin : quiet(s, t)); } };
  setInterval(tick, 75);
  // One or both pull a face and say nothing. hop: a small jump in the seat
  const pull = (who, face, secs, wait = 0, after = 0, hop = 0) => { const s = C[who], t = performance.now() / 1000; if (now && now.l.who === who) return; s.face = FACE[face]; s.from = t + wait; s.till = s.from + secs; s.then = s.till + after; if (hop && !calm()) s.box.animate?.([{ translate: '0 0' }, { translate: `0 ${-hop}%`, offset: 0.35 }, { translate: '0 0' }], { duration: 380, delay: wait * 1000, easing: 'ease-out' }); };
  const both = (face, secs, after = 0, hop = 0) => { const g = talk.turn === 'G'; pull(g ? 'G' : 'H', face, secs, 0, after, hop); pull(g ? 'H' : 'G', face, secs, 0.16, after, hop); };
  const react = (kind) => { const s = sort(kind); if (s === 'crash') both('wince', 1.5, 0, -5); else if (s === 'caught') both('shock', 1, 1.2, 4); else if (s === 'air' || s === 'fizz' || s === 'win') both('wow', 1.2, 1.1, 8); else if (root(kind) === 'sketchy') both('wince', 0.8, 0.8); else if (s === 'trick' || s === 'glory' || s === 'slash' || s === 'crew') pull(talk.turn, 'grin', 1.3, 0, 0, 3); };
  const shut = () => { now = null; el.classList.remove('on', 'crew'); C.G.box.classList.remove('talk'); C.H.box.classList.remove('talk'); if (next) { const [k, t] = next; next = null; say([k], t); } };
  function say(kinds, t) { // the line, or false: then they only pull a face
    clearTimeout(heldOff); held = null; const l = now ? null : talk.offer(kinds, t, family); if (kinds.length) react(kinds[0]); if (!l) return false; try { localStorage.setItem('video-part-said-3', JSON.stringify(said)); } catch { /* fine without */ }
    const crew = l.kind === 'crew', other = l.who === 'H' ? 'G' : 'H', secs = Math.max(SHOW, l.at[1] + 0.45); now = { l, t: performance.now() / 1000 }; words.textContent = l.say; words.style.maxWidth = l.say.length > 24 ? `min(${(Math.min(l.say.length, 60) * 0.24 + 2.4).toFixed(1)}em, 62vw)` : ''; el.classList.add('on'); el.classList.toggle('her', l.who === 'H'); el.classList.toggle('crew', crew);
    if (crew) both('partner', 0.5, secs - 0.8); else { C[l.who].box.classList.add('talk'); C[l.who].till = C[l.who].then = 0; if (!/crash|caught/.test(l.kind)) pull(other, 'partner', secs * 0.55, 0.1, 1.2); else pull(other, 'wince', secs * 0.5, 0, 1.2); }
    sound?.voice?.(l.at[0], l.at[1]); clearTimeout(off); off = setTimeout(shut, secs * 1000); tick(); return l;
  }
  const clock = (t) => (Number.isFinite(t) ? t : performance.now() / 1000);
  return { el, LINES, react, get family() { return family; }, set family(v) { family = !!v; el.classList.toggle('family', family); }, get busy() { return !!now; }, get line() { return now?.l || null; },
    say(kind, t) { t = clock(t); if (root(kind) === 'named') { clearTimeout(heldOff); held = [kind]; heldOff = setTimeout(() => held && say(held, t), 60); return true; } return say(held ? [...held, kind] : [kind], t); }, // a named jump and the trick that was landed on it are one moment
    watch(e, t) { const d = e.data || {}; if (e.type === 'land') { const k = kindsOf(d.trick); if (k.length) say(held ? [...k, ...held] : k, clock(t)); } else if (e.type === 'butter') { const k = kindsOf(d.did); if (k.length) say(k, clock(t)); } else if (e.type === 'slash') { if (d.speed > 20) say(['slash'], clock(t)); } else if (e.type === 'chaser' || e.type === 'slab') both('shock', 1.6, 0, 5); else if (e.type === 'escaped' || e.type === 'chasergone') both('wow', 0.9, 1.4, 6); else if (e.type === 'takeoff' && d.popped) for (const k of ['G', 'H']) if (performance.now() / 1000 > C[k].then) pull(k, 'action', 1.4, k === 'G' ? 0.1 : 0); }, // every event of the ride, in order
    intro(t = 0) { shut(); next = [family ? 'intro:family' : 'intro:bonus', clock(t) + 3]; return say(['intro:points'], clock(t)); }, // how to win, in two breaths, she first
    fresh() { talk.fresh(); }, // a new run
    stop() { next = null; clearTimeout(off); clearTimeout(heldOff); held = null; shut(); talk.ride(); sound?.voice?.(null); } };
}
