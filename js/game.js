// Crown of Tides — story, rooms and puzzle logic. Pure data + functions, no DOM,
// so the walkthrough test can run it in Node.
//
// A result from act()/choose()/travel() can carry:
//   say:   lines; each a string (narrator) or [speaker, text]
//   go:    {to, x, y}  move rooms
//   die:   text        death screen
//   choose:{id, prompt, options:[[optId, text]]}  ask the player
//   map:   true        open the sea chart
//   win:   'short' | 'long'
(function (root) {
  'use strict';

  const MAX_SCORE = 428;

  const ITEMS = {
    ring: { name: 'Signet ring', desc: 'Your signet ring, carved with the leaping stag of Thornmere. Proof of who you are, to anyone willing to look.' },
    bottle: { name: 'Corked bottle', desc: 'A green bottle with a rolled-up note inside. The cork is jammed in tight. Somebody really wanted this message to arrive.' },
    conch: { name: 'Conch shell', desc: 'A big spiral conch. Hold it to your ear and you hear the sea... and, very faintly, something that sounds like a voice.' },
    glowcap: { name: 'Glowcap', desc: 'A fat mushroom glowing a soft, steady green. Better than a lantern, and it smells faintly of mint.' },
    whistle: { name: 'Silver whistle', desc: 'A slender silver whistle. Three notes are etched along its side, rising like a wave.' },
    oilcan: { name: 'Oil can', desc: 'A brass oil can with a long spout. Pim has written "DO NOT DRINK" on it, which raises questions.' },
    emptylantern: { name: 'Empty lantern', desc: 'A brass lantern from Pim, empty and cold. It needs true fire from the Great Forge.' },
    bun: { name: 'Sweet bun', desc: 'One of Marla\'s sweet buns, sticky with honey. It smells like heaven. You are saving it, for reasons you can\'t quite explain.' },
    thread: { name: 'Spider silk', desc: 'A single strand of Madame Weft\'s silk, finer than hair and stronger than rope. It shines like silver.' },
    songsheet: { name: 'Song sheet', desc: 'Fennick\'s handwritten Lullaby of the Isles. "Sing it to anything with teeth," he said.' },
    keys: { name: 'Key ring', desc: 'A heavy ring of castle keys, lifted from a sleeping guard. One of them is black, with a silver bow.' },
    coin: { name: 'Old coin', desc: 'A worn gold coin stamped with a smuggler\'s skull. Lucky, maybe.' },
    tabard: { name: 'Servant\'s tabard', desc: 'A sea-green tabard with the castle crest. Wearing it, you look like every other servant in the castle. That\'s the point.' },
    prism: { name: 'Lamp prism', desc: 'A cracked glass prism from the lighthouse lamp. Hold it up to the sun and it throws a dazzling flash of rainbow light.' },
    rattler: { name: 'Clockwork rattler', desc: 'Pim\'s "DO NOT WIND" invention. Wind it and it makes the loudest, most horrible racket on any island. Pim says it was meant to be an alarm clock.' },
    stinkhorn: { name: 'Stinkhorn', desc: 'A Mistwood mushroom that smells like a fish that died of embarrassment inside an old boot. Your eyes water just holding it.' },
    pickle: { name: 'Fire pickle', desc: 'One of Marla\'s famous fire pickles, pickled in pepper, vinegar and something she won\'t name. Sailors dare each other to eat them. Most lose.' },
    kelp: { name: 'Cold kelp', desc: 'A slimy strip of kelp from the Sentinel rocks, cold as the deep sea and clammy to the touch.' },
    seaglass: { name: 'Sea glass', desc: 'A smooth piece of green sea glass, frosted by the waves. It glows like a jewel when you hold it to the light.' },
    parchment: { name: 'Parchment', desc: 'A sheet of good parchment and a stick of charcoal, from Bram. Enough for one short letter.' },
    reply: { name: 'Elowen\'s letter', desc: 'In a quick, slanted hand: "Rowan. Pip found me. I\'m watched every hour. Varrick tells everyone Father is dying, but at night I hear him boast that Father merely SLEEPS, in the tower. He keeps his secrets in his study, and the key never leaves the guard who sleeps in the cellar. He will not have a mirror in any room, not even for the wedding. Wear my ribbon. Bertha in the kitchen will know it, and so will I. Hurry. Sundown. E."' },
    ribbon: { name: 'Sea-green ribbon', desc: 'A ribbon of sea-green silk that smells faintly of roses. Elowen\'s.' },
    lantern: { name: 'Forge lantern', desc: 'A brass lantern holding a living ember from the Clockmakers\' forge. It never goes out and it never burns your fingers.' },
    fish: { name: 'Silver fish', desc: 'A plump silver fish, wrapped in paper. It smells exactly like a fish.' },
    compass: { name: 'Magic map', desc: 'Old Bram\'s magic map of the Tidewater Isles. The ink moves with the tides, and the little compass rose always points the way home. Touch an island on it, outdoors, and the map carries you there.' },
    feather: { name: 'Feather of Dawn', desc: 'A long golden feather from the roc of the Sentinel Isle. It glows like the first minute of morning. Old stories say dawn breaks any spell cast in the dark.' },
    mirror: { name: 'Mirror shell', desc: 'A shell polished to a perfect mirror by the mer-queen Nerissa. "What is cast at you," she said, "send home."' },
    guide: { name: 'Traveller\'s Guide', desc: 'A TRAVELLER\'S GUIDE TO THE TIDEWATER ISLES. "The Isle of Mists: home of the Oracle. Do not follow the lights. The Isle of Clocks: home of the Clockmakers, whose forge-fire never dies. Sentinel Isle: two stone guardians, one of whom always lies. The Coral Strand: where the mer-folk answer only to music."\n\nOn the back, in faded ink: "SMUGGLERS\' SIGNS. Every isle has its mark: a crown for the Crown, a curl of mist for the Mists, a gear for the Clocks, a spire for the Sentinels, a shell for the Strand."' },
    letter: { name: "Varrick's letter", desc: 'A letter from Varrick\'s desk, in his own hand: "The old king sleeps in the tower and will not wake. The true will is ash. My copy names me regent and Elowen\'s husband. The scribe has been paid. Burn this." He did not burn it.' }
  };

  const ISLES = {
    crown: { name: 'Isle of the Crown', to: 'docks', x: 160, y: 172 },
    mists: { name: 'Isle of Mists', to: 'mistshore', x: 210, y: 176 },
    clocks: { name: 'Isle of Clocks', to: 'clockharbor', x: 226, y: 176 },
    sentinels: { name: 'Sentinel Isle', to: 'sentbase', x: 30, y: 182 },
    reef: { name: 'Coral Strand', to: 'reef', x: 226, y: 176 }
  };

  // Other places on the Crown the magic map can set you down, so the cliffs are not three screens from every landing.
  const STOPS = { docks: ISLES.crown, square: { to: 'square', x: 160, y: 186 }, beach: { to: 'beach', x: 160, y: 172 }, cliffs: { to: 'cliffs', x: 225, y: 152 } };
  const PTS_AT = {crown:{ring:4,bottle:4,conch:4,board:2,token:6,paid:4,bun:2,song:5,boatwise:2,shears:3,wren:5,birds:6,rain:6,lit:6,compass:4,glass:2,pledge:2,note:3,reply:4,door:6,tunnel:3,warren:5,bull:5,finn:5,press:5,keys:6,finnwreck:2,wish:2,lamp:2,hound:5,peek:2,swap:4,letter:6,tabard:6,tobble:3,wkeeps:1,wfaith:1,kingswalk:6,gallery:4,trust:8,unmask:5,locketup:2,unbind:8,defeat:12,duel:8,king:12},mists:{lightwise:2,glowcap:3,oracle:3,whistle:8,thread:6,scrap:2,court:2,wisp:4},clocks:{clocks:2,oilcan:4,clock:8,fish:3,lantern:3,forge:6,forgerain:5},checker:{cupwise:2,q_red:4,q_white:4,shield:4},sayings:{blanket:4,worm:4,primer:2,bee:4},thorns:{brook:4,archer:5,btrust:3,rose:4,briar:8},sentinels:{land1:3,land2:3,land3:3,goat:5,aerie:6,feed:4,feather:7,sentq:4},deep:{toll:4,riddle:5,bones:4,locket:3,keepsake:3,maren:10,ferry:6},reef:{w_goggle:4,w_lugs:4,w_snoot:4,w_lick:4,w_grabby:4,summon:4,mirror:7,octo:3,pearl:3}};   // generated by tools/chart_points.js
  const DEATH_AT = {"Lost at Sea":"crown","Wishing Well Robber":"crown","Led Astray":"mists","Follow the Light":"mists","Lunch Introduces Itself":"mists","Stuck on You":"mists","Gear Trouble":"clocks","Melted Down":"clocks","Hot Hands":"clocks","Your Very Good Health":"checker","Seeing Red":"checker","Free Passage":"crown","In Over Your Head":"sayings","In Hot Water":"thorns","A Point Well Made":"thorns","Stop and Smell the Roses":"thorns","The Wrong Stair":"sentinels","Leap of Logic":"sentinels","Goat 1, You 0":"sentinels","Bird Food":"sentinels","Feather Thief":"sentinels","Forget It":"deep","The Wrong Word":"deep","Table Manners":"deep","Lagoon Lunch":"reef","Five Against One":"reef","A Better Look":"crown","The Sump":"crown","A Short Drop":"crown","Deep Thoughts":"crown","Brass Tacks":"crown","Pressed for Time":"crown","Wakey Wakey":"crown","Polite to a Fault":"crown","Tiptoe Fail":"crown","Bad Dog":"crown","Hound Offended":"crown","Empty Suit":"crown","Wrong Password":"crown","Wedding Crasher":"crown","Objection Overruled":"crown","What Letter?":"crown","Sea Urchin":"crown","Negotiations Fail":"crown","Wrong Prop":"crown","Touché":"crown","Mind the Gap":"crown","Uninvited Guest":"crown"};   // generated by tools/chart_points.js

  const newState = (rand = Math.random) => ({
    room: 'beach', x: 160, y: 172, inv: [], score: 0, won: false,
    flags: { liar: rand() < 0.5 ? 'granite' : 'basalt', safe: rand() < 0.5 ? 'left' : 'right', lore: Math.floor(rand() * 3), steps: Math.floor(rand() * 3), count: Math.floor(rand() * 3), route: Math.floor(rand() * 6) }
  });

  // ---- helpers ----
  const has = (s, i) => s.inv.includes(i);
  const gain = (s, i) => { if (!has(s, i)) s.inv.push(i); };
  const lose = (s, i) => { s.inv = s.inv.filter(x => x !== i); };
  const flag = (s, f) => !!s.flags[f];
  const set = (s, f) => { s.flags[f] = true; };
  // Award points once per key.
  const pts = (s, key, n) => { const k = 'pts_' + key; if (s.flags[k]) return; s.flags[k] = true; s.score += n; };
  const say = (...lines) => ({ say: lines });
  // Walking into danger gets one warning first, as in the old games; do it again and you die.
  // The warning is forgotten when you leave the room (see enter), so a slip later is warned again.
  const brink = (s, key, warning, death) => flag(s, 'warn_' + key) ? { die: death } : (set(s, 'warn_' + key), say(warning));
  const LAGOON_WARN = 'You dip a foot into the lagoon. Something long and heavy slides past under the surface, in no hurry at all.\n\nPerhaps not. One more step and you will find out what it eats.';
  // The open sea: walk into it and the tide takes you, like the old games.
  const LAGOON_DEATH = 'You wade into the turquoise lagoon. Something large and toothy, which is not a Tide Warden, decides you are lunch.\n\nThe queen\'s lagoon keeps its own guards.';
  const sea = (rect, death, warning) => ({
    id: 'sea', name: 'the sea', rect,
    look: () => say('Endless blue water, all the way to the horizon.'),
    hand: () => say('The water is cold, and very, very salty.'),
    talk: () => say('You call out across the waves. The sea does not answer. It rarely does.'),
    walk: s => brink(s, 'sea', warning || 'You wade in up to your knees. The current grabs at your legs and pulls, hard, as if the sea would like to keep you.\n\nYou scramble back to dry ground. Any deeper would be the end of you.', death || 'You wade into the surf for a refreshing swim. A riptide has other plans.\n\nIt carries you past the reef, past the horizon, and into the next chapter of somebody else\'s story.')
  });
  const once = (s, f, lines) => flag(s, f) ? null : (set(s, f), lines);

  // No boat sails while the lighthouse is dark: the magic map is the only way between the isles.
  const boatFrom = home => s => flag(s, 'compass') ? { map: true }
    : say(home === 'docks' ? ['nell', 'She\'s laid up, and she stays laid up. I\'m not sailing blind past a dark lighthouse. If you want the isles, you want Bram\'s map.'] : 'The boat is going nowhere. You will need another way off this island.');

  // ---- conversations: Talk opens a topic menu, and each answer loops back to it ----
  const TALKS = {};
  function openTalk(s, who, lead) {
    const T = TALKS[who], list = T.topics(s).filter(Boolean);
    const r = { choose: { id: 'talk_' + who, prompt: T.prompt, options: list.map(([k, l]) => [k, l]).concat([['bye', 'Goodbye']]) } };
    if (lead && lead.length) r.say = lead;
    return r;
  }
  const L = (who, ...lines) => lines.map(x => [who, x]);

  TALKS.bram = { prompt: 'Ask Old Bram about...', topics: s => [
    ['wares', 'What will you trade?', s => {
      const out = L('bram', 'Bram trades fair, lad. Bring me what the sea gives up and I\'ll find you something useful for it.');
      if (!flag(s, 'traded')) out.push(['bram', 'A message in a bottle buys my magic map. Nothing like a stranger\'s secrets, and no boat\'s sailing anyway.']);
      if (!flag(s, 'traded_glass')) out.push(['bram', 'Parchment and charcoal, for a nice piece of sea glass. The tide pools past the Coral Strand are thick with it, so the mer-folk say. Somebody might want to write a letter one day.']);
      out.push(['bram', 'And bring me anything else you find. I\'ll tell you what it\'s worth, even if I don\'t want it. Especially then.']);
      return out;
    }],
    ['town', 'What\'s happening in town?', s => flag(s, 'lit')
      ? L('bram', 'Hester\'s light is burning again! The Steward\'s men came stamping down the docks about it. First smile I\'ve seen in Saltmarrow in weeks.')
      : L('bram', 'A wedding nobody wants, a king nobody\'s allowed to see, and a lighthouse that\'s been dark for six weeks. You\'re the fourth wreck since it went out. Hester\'s fit to spit.')],
    ['varrick', 'Tell me about the Steward.', () => L('bram', 'Varrick turned up three years ago with nothing but a black coat and a black pearl. A month after he was made Steward, the king took ill. Make of that what you will.', 'Never seen him without that pearl. Never seen him look in a mirror, either. Vain men usually can\'t stop.')],
    ['isles', 'Tell me about the isles.', () => L('bram', 'The Oracle lives on the Isle of Mists. She listens to shells. The Clockmakers have the only fire that never dies. Sentinel Isle\'s got two stone liars, well, one liar. And the mer-folk on the Coral Strand only come up for music.')],
    flag(s, 'got_reply') && ['elowen', 'Have you heard from the princess?', () => L('bram', 'The princess? She used to come in here as a girl and try on the mermaid\'s comb. Said one day a prince would come out of a mirror for her.', 'Huh. Look at you.')]
  ] };

  TALKS.marla = { prompt: 'Ask Marla about...', topics: s => [
    ['gossip', 'Any gossip?', () => L('marla', 'The princess used to slip down here in a cloak and pretend nobody knew her. Bertha, the castle cook, would come fetch her. Thick as thieves, those two.', 'If you ever need a friend inside the castle, it\'s Bertha.')],
    ['castle', 'What\'s the castle like inside?', () => L('marla', 'Servants\' hall runs from the cellar up to the gallery. Varrick keeps that great hound in it. My cousin\'s lad guards the cellar, and from what I hear he spends the whole night asleep with a mug of wedding wine.', 'He keeps the castle keys on his belt, too. Silly boy.')],
    ['king', 'What happened to the king?', () => L('marla', 'Took to his bed three weeks after Varrick took the Steward\'s chain. Nobody\'s seen him since. "Too ill for visitors." I\'ve seen ill. That\'s not ill, that\'s hidden.')],
    ['fennick', 'What\'s wrong with the bard?', s => flag(s, 'strung') ? L('marla', 'He\'s playing again, bless him. Put the cat to sleep for a whole day.') : L('marla', 'Broke his best string and won\'t shut up about it. Says only spider silk will do. Spiders! In the Mistwood! He\'d sooner eat his lute.')]
  ] };

  TALKS.fennick = { prompt: 'Ask Fennick about...', topics: s => [
    ['string', flag(s, 'strung') ? 'That lullaby...' : 'Your broken string?', s => flag(s, 'strung')
      ? L('fennick', 'The Lullaby of the Isles works on anything with teeth. Sea-serpents, wolves, tax collectors. Sing it soft, sing it all the way through.')
      : L('fennick', 'Only spider silk is fine enough, and only Madame Weft in the Mistwood spins it. They say she bargains rather than bites, if you bring her what she wants. I hear she hates the dark.')],
    ['legends', 'Know any old legends?', () => L('fennick', 'The Ballad of the Singing Cliffs! Smugglers carved a door in the rock that only opens to a three-note tune. The tune was lost, but the Oracle hears everything the sea remembers.', 'Second verse is about a mermaid queen who only rises for music. Third verse is about my lute, but I wrote that one.')],
    ['wedding', 'What do you think of the wedding?', () => L('fennick', 'I was hired to play it. I\'d rather play a funeral for the groom. Don\'t tell anyone I said that. Actually, do.')]
  ] };

  TALKS.nell = { prompt: 'Ask the ferrywoman about...', topics: s => [
    ['isles', 'Where can you take me?', s => flag(s, 'lit') ? L('nell', 'Now the light\'s back? Anywhere, tomorrow, once I\'ve caulked her. You\'ll be quicker with that map of yours, and you know it.') : L('nell', 'Nowhere. Four wrecks since the lighthouse went dark, yours included. The ferry stays tied up.', 'Old Bram has a map he swears is magic. Touch an isle and you\'re there, he says. He\'ll trade it for the right bit of flotsam. Ask him.')],
    ['lighthouse', 'Why is the lighthouse dark?', s => flag(s, 'lit') ? L('nell', 'It\'s lit! Hester came down the stairs singing. Never heard her sing before. Never want to again, but still.') : L('nell', 'Steward\'s orders. Hester says the lamp only takes true fire now, from the Clockmakers\' forge. And the Clockmakers have been stuck since the Steward\'s men visited. Funny, that.')],
    ['self', 'How long have you run the ferry?', () => L('nell', 'Thirty years. Seen four shipwrecks this month and one prince. You\'re the more surprising of the two.')]
  ] };

  TALKS.oracle = { prompt: 'Ask the Oracle about...', topics: s => [
    ['pearl', 'Varrick\'s black pearl?', () => L('oracle', 'Stolen from the queen of the mer-folk. It drinks the sea\'s magic. While it is whole, Varrick\'s spells cannot be fought. But they can be turned. Find the queen on the Coral Strand.')],
    ['king', 'Can the king be woken?', () => L('oracle', 'A sleep cast in the dark breaks at dawn. High on Sentinel Isle nests the roc, whose feathers hold the first light of morning. She gives them only to those who show her kindness.')],
    ['princess', 'Is Elowen in danger?', () => L('oracle', 'She is bound, not broken. She cannot think clearly near the pearl. But she remembers your face. Show her something of yours she would know.')],
    ['tunnel', 'How do I get into the castle?', () => L('oracle', 'The smugglers\' way, under the Singing Cliffs, opens to the whistle\'s song. It is dark beneath. Carry light that will not fail you.')]
  ] };

  TALKS.hester = { prompt: 'Ask Hester about...', topics: s => [
    ['map', 'How does the map work?', () => L('hester', 'Touch an island, under open sky, and it carries you there. Doesn\'t work indoors. Ink sulks without the wind.')],
    ['gull', flag(s, 'note_sent') ? 'Any word from the castle?' : 'Can you get a message into the castle?', s => {
      if (flag(s, 'got_reply')) return L('hester', 'Pip brought back that ribbon and the princess\'s letter, didn\'t he? Read it again, lad. Girls in towers notice things.');
      if (flag(s, 'note_sent')) return L('hester', 'Pip\'s still out. Gulls hate being watched. Go about your business, and come back after.');
      if (!has(s, 'parchment')) return L('hester', 'Pip, my gull, used to carry notes to the princess\'s tower window when she was small. He\'d go again, but you\'ll need something to write on. Bram trades in odds and ends.');
      lose(s, 'parchment'); set(s, 'note_sent'); pts(s, 'note', 3);
      return { say: ['You write a short note in charcoal: "Elowen, I saw you in the mirror. I am here, on your island. Tell me how to help you. Rowan of Thornmere."', ['hester', 'Pip! Off you go.'], 'A grey gull hops onto the window sill, takes the rolled note in its beak, and wheels away toward the castle towers.', ['hester', 'Give him time. Go see to your other business and come back.']] };
    }],
    ['bram', 'Bram says you owe him a kettle.', () => L('hester', 'Bram owes me thirty years of apologies. He can wait for his kettle.')]
  ] };

  TALKS.nerissa = { prompt: 'Ask Queen Nerissa about...', topics: s => [
    ['pearl', 'The stolen pearl?', () => L('nerissa', 'The heart of the sea\'s magic. Varrick took it from my coral throne while I slept. Every spell he casts draws on it. Turn his own magic back at it, and it will break.')],
    ['wardens', 'The Tide Wardens?', () => L('nerissa', 'My little guards. Very loyal, very silly. I hope you did not hurt them. Lick has never once been beaten by a pickle, he tells me. He will be unbearable now.')],
    ['varrick', 'Who is Varrick, really?', () => L('nerissa', 'A sea-witch\'s apprentice who ran away with his master\'s books. Proud, clever, and terrified of his own reflection. Sorcerers who steal always are.')]
  ] };

  TALKS.bertha = { prompt: 'Ask Bertha about...', topics: s => [
    ['elowen', 'The princess?', () => L('bertha', 'I\'ve cooked for that girl since she was in nappies. She\'s not herself. Walks like a sleepwalker. Varrick\'s done something to her, mark my words.')],
    ['varrick', 'The Steward?', () => L('bertha', 'Eats like a bird, sneers like a cat. Won\'t have a mirror in any room he uses. Had me take down the big one in the hall, the night before he took the chain.')],
    ['hound', 'That hound in the hall?', s => flag(s, 'hound') ? L('bertha', 'You put Brutus to sleep? You beautiful boy! He\'s eaten three of my pies this week.') : L('bertha', 'Brutus. Varrick\'s beast. Can\'t be bribed, can\'t be fought. But I\'ve seen him nod off when the minstrels play soft.')]
  ] };

  // Bram appraises anything you bring him, and his opinions are clues.
  const APPRAISE = {
    guide: 'That\'s my own pamphlet, lad. Mind the back page. Smugglers cut those signs all over these isles.',
    conch: 'Pretty, but I\'ve got a hundred of those. Now, the Oracle out on the Isle of Mists listens to shells. Says the sea tells her things.',
    ring: 'Keep that, lad. A crest like that might open doors someday. Or at least open a princess\'s eyes.',
    fish: 'I deal in treasures, not lunch. Though I\'ve heard rocs go mad for silver fish.',
    whistle: 'Mer-silver, that. Old smuggler work. The mer-folk on the Coral Strand used to rise for a tune played on one of those.',
    glowcap: 'Glowcap. Lights up a dark wood, or a dark tunnel. Spiders love them, I\'m told. Don\'t ask me how I know.',
    lantern: 'True fire from the Great Forge! Hester\'s been wanting that for six weeks.',
    emptylantern: 'Good brass. Empty, though. The Clockmakers\' forge fills lanterns with fire that never dies, when it\'s running.',
    prism: 'Hester\'s old lamp prism. Throw sunlight through that and you\'d blind a gull. Or anything with one big eye.',
    rattler: 'Pim\'s rattler! Don\'t you dare wind it in my shop. That thing could deafen a whale.',
    stinkhorn: 'Get that OUT. ...Well. If you ever need to knock out something with a big nose, that\'ll do it.',
    pickle: 'One of Marla\'s fire pickles? Nobody who\'s tasted one has ever forgotten it. Some of them are still running.',
    kelp: 'Cold, wet and clammy. Sea-folk feel like that. Land-folk don\'t.',
    feather: 'A dawn feather from the roc! My grandmother said one could wake anyone from an enchanted sleep. Don\'t you sell that. Not even to me.',
    mirror: 'Mer-queen\'s work. A true mirror. Magic can\'t pass through one, it bounces right back. Now who would be afraid of that, I wonder?',
    letter: 'Put that away before somebody sees it, lad. Show it to Captain Orla, nobody else. She\'s the only honest sword in that castle.',
    keys: 'Castle keys. I didn\'t see those. I didn\'t see you, either.',
    songsheet: 'Fennick\'s lullaby! He played it in here once and I woke up two days later.',
    tabard: 'A servant\'s tabard. Clever. Nobody ever looks at servants.',
    coin: 'Smuggler\'s gold! Toss it in the fountain for luck. That\'s what the old smugglers did.',
    thread: 'Spider silk! Fennick would give his left ear for that. Well, a song, anyway.',
    bun: 'One of Marla\'s buns? Save it. Goats, children and princes can\'t resist them.',
    oilcan: 'Pim\'s oil can. He\'ll want that back, so use it before he notices.',
    compass: 'My own map, and the best trade I ever made or the worst. Under open sky, touch an isle, and off you go. Don\'t try it indoors; the ink sulks.',
    parchment: 'Good parchment, that. Hester\'s gull could carry a letter written on it, if you knew who to write to.',
    reply: 'A letter from the princess! Read it twice, lad. Girls in towers notice things.',
    ribbon: 'Sea-green silk, royal weave. That\'s the princess\'s ribbon. Anyone in the castle who loves her would know it.'
  };

  // ---- the Tide Wardens: one for each sense ----
  const WARDEN = (id, name, sense, rect, at, look, taunt, beat, wrong) => ({
    id, name, rect, at, gone: s => flag(s, 'w_' + id),
    look: () => say(look),
    talk: () => say([id, taunt]),
    hand: s => brink(s, 'warden', 'You raise a hand to push the imp aside. All five Wardens turn to look at you at once, and five small grins get wider.\n\nYou lower your hand. That felt like a very bad idea.', 'You try to shove the ' + name + ' aside.\n\nThe Tide Wardens are small, but there are five of them, and they have been waiting all year for someone to drag into the lagoon.'),
    item: (s, i) => {
      if (i !== beat[0]) return say([id, wrong]);
      lose(s, i); set(s, 'w_' + id); pts(s, 'w_' + id, 4);
      const lines = [beat[1]];
      if (!wardensLeft(s)) lines.push('The last of the Tide Wardens flees into the surf. The beach is clear, all the way to the lagoon.', ['rowan', 'Sight, hearing, smell, taste and touch. I\'ve never been so glad to own a pickle.']);
      return say(...lines);
    }
  });
  const WARDENS = [
    WARDEN('goggle', 'sight warden', 'sight', [104, 150, 24, 30], [116, 188], 'Goggle, the warden of sight: one huge unblinking eye, the size of a dinner plate.', 'I SEE you, land-folk! I see everything! Nothing gets past this eye!', ['prism', 'You hold Hester\'s prism up to the sun. A blaze of rainbow light flashes straight into Goggle\'s enormous eye.\n"AAGH! COLORS! TOO MANY COLORS!" He staggers in circles and dives into the sea.'], 'I can see that won\'t work!'),
    WARDEN('lugs', 'hearing warden', 'hearing', [134, 144, 26, 30], [146, 188], 'Lugs, the warden of hearing: two ears like sails, twitching at every sound.', 'I can hear your heart beating, land-folk! Ba-dum, ba-dum!', ['rattler', 'You wind Pim\'s rattler and set it down. It explodes into the most horrible racket ever made: bells, bangs, squeals and a noise like a goose falling down stairs.\nLugs clamps his ears shut, howls, and bolts into the waves.'], 'I hear you fumbling. Pathetic!'),
    WARDEN('snoot', 'smell warden', 'smell', [164, 150, 26, 30], [176, 188], 'Snoot, the warden of smell: a nose like a prize parsnip, sniffing the air constantly.', 'I smell land-folk! Sweat and leather and... is that a shipwreck?', ['stinkhorn', 'You wave the stinkhorn under Snoot\'s magnificent nose.\nHis eyes cross. His knees wobble. "That... is... the most beautiful..." he gasps, and keels over backwards into a tide pool. The others drag him away.'], 'Smells like failure!'),
    WARDEN('lick', 'taste warden', 'taste', [194, 144, 26, 30], [206, 188], 'Lick, the warden of taste: a tongue as long as your arm, licking everything in reach.', 'I taste intruders! Give me a lick and I\'ll know what you are!', ['pickle', 'You offer Lick the fire pickle. He snatches it and crunches it with relish.\nThere is a pause. His face goes pink, then red, then a purple you didn\'t know faces could go. Steam comes out of his ears. He sprints into the lagoon and stays under for a very long time.'], 'Tastes like a trick! Bleh!'),
    WARDEN('grabby', 'touch warden', 'touch', [222, 152, 28, 30], [232, 190], 'Grabby, the warden of touch: two huge, twitchy hands, always reaching.', 'Let me feel your hand, land-folk! Warm hands mean land-folk! Cold hands mean sea-folk!', ['kelp', 'You wrap your hand in the cold, slimy kelp and offer it to Grabby.\nHe shakes it. He shivers. "Oh! Cold and clammy! Sorry, cousin, didn\'t recognize you!" He waves you through and wanders off along the beach, still shaking out his fingers.'], 'Warm! Warm and land-ish! Nice try!')
  ];
  const wardensLeft = s => WARDENS.filter(w => !flag(s, 'w_' + w.id)).length;

  // The first time you try the castle gate, the Grand Steward comes out to see who is asking.
  function varrickAtTheGate(s, first) {
    set(s, 'met_varrick');
    return say(first, ['rowan', 'I am Rowan, Prince of Thornmere. I have come a month\'s sail to see the Princess Elowen.'], 'The guards exchange a look. Before either can answer, the gate behind them swings open, and the square goes very quiet.', 'A tall man in black steps out. A black pearl hangs at his throat, and the bunting above him stops moving in the wind.', ['varrick', 'A prince. Washed up with the driftwood, by the smell. How very romantic.'], ['varrick', 'I am Varrick, Grand Steward of these isles. The princess is not receiving. She is to be married at sundown. To me.'], ['varrick', 'You have until then to find a boat, Prince of Thornmere. After that I shall stop being hospitable.'], 'He looks at you a moment longer than is comfortable, as if deciding where to put you. Then the gate closes behind him.', 'On the castle wall, a raven with a silver ring on its leg shakes out its wings and settles down to watch you.');
  }
  // After that, his raven is never far away.
  const SPY = { beach: [95, 40], square: [70, 64], checker: [35, 22], thorngate: [165, 30], stair: [186, 26] };
  const spyHere = s => flag(s, 'met_varrick') && !flag(s, 'beaten') && !flag(s, 'raven_turned');
  const spySpot = room => ({
    id: 'spy', name: 'raven', rect: [SPY[room][0] - 9, SPY[room][1] - 14, 18, 16], gone: s => !spyHere(s),
    look: () => say('A raven with a silver ring on one leg. It was on the castle wall. You are almost sure it was also on the last island. It looks at you with one eye, then the other.'),
    hand: () => say('You take a step toward it. It hops exactly one step further off. It has done this before.'),
    talk: () => say(['rowan', 'Tell your master I am still here.'], 'The raven tilts its head. "STEWARD," it croaks, very softly, and goes on watching.')
  });
  const ROOMS = {
    // ================= ISLE OF THE CROWN =================
    beach: {
      outdoors: true,
      name: 'Shipwreck Beach', isle: 'crown', scale: [138, 0.8, 194, 1.05],
      walk: [16, 138, 292, 194],
      block: [[0, 166, 52, 34]],
      enter: s => once(s, 'seen_beach', [
        'Salt water. Sand in places sand should never be. You are alive, which is more than can be said for your ship.',
        'Somewhere beyond these dunes is Elowen\'s castle. Time to find out whether she was worth a shipwreck.'
      ]),
      spots: [
        sea([0, 88, 320, 34]),
        { id: 'west', name: 'path to the cliffs', rect: [0, 110, 16, 56], at: [18, 150], exit: { to: 'cliffs', x: 290, y: 168 } },
        { id: 'east', name: 'path to the village', rect: [304, 110, 16, 90], at: [290, 170], exit: { to: 'square', x: 26, y: 172 } },
        {
          id: 'wreck', name: 'wreckage', rect: [30, 90, 85, 48], at: [80, 150],
          look: s => say(flag(s, 'ring_taken')
            ? 'What\'s left of the Gallant Stag. You\'ll miss her. You\'ve already taken anything worth taking.'
            : 'What\'s left of the Gallant Stag. Among the splintered planks, something gold catches the light.'),
          hand: s => {
            if (flag(s, 'ring_taken')) return say('Nothing else in the wreck but splinters and regret.');
            set(s, 'ring_taken'); gain(s, 'ring'); pts(s, 'ring', 4);
            return say('You dig through the splinters and find your signet ring, still on its chain. Your father would have been furious if you\'d lost it.');
          }
        },
        {
          id: 'bottle', name: 'bottle', rect: [190, 156, 20, 16], at: [196, 176], gone: s => flag(s, 'bottle_taken'),
          look: () => say('A green glass bottle, half buried in the sand. There\'s a note inside.'),
          hand: s => { set(s, 'bottle_taken'); gain(s, 'bottle'); pts(s, 'bottle', 4); return say('You pull the bottle out of the sand. The cork won\'t budge, but the note inside looks old.'); }
        },
        {
          id: 'conch', name: 'conch shell', rect: [250, 172, 22, 16], at: [256, 186], gone: s => flag(s, 'conch_taken'),
          look: () => say('A large pink conch shell, bigger than your hand.'),
          hand: s => { set(s, 'conch_taken'); gain(s, 'conch'); pts(s, 'conch', 4); return say('You pick up the conch. When you hold it near your ear you could swear the sea is whispering a name.'); }
        },
        { id: 'sea', name: 'sea', rect: [0, 78, 320, 36], look: () => say('The sea that ate your ship looks perfectly innocent now. Typical.'), hand: () => say('You\'ve had quite enough of the sea for one day.') }
      ]
    },

    cliffs: {
      outdoors: true,
      name: 'The Singing Cliffs', isle: 'crown', scale: [135, 0.82, 194, 1.05],
      walk: [55, 135, 306, 194],
      spots: [
        { id: 'east', name: 'path to the beach', rect: [306, 120, 14, 80], at: [304, 168], exit: { to: 'beach', x: 24, y: 168 } },
        {
          id: 'door', name: 'carved door', rect: [222, 50, 58, 82], at: [250, 142],
          look: s => say(flag(s, 'door_open')
            ? 'The stone door stands open. A cold draft breathes out of the dark.'
            : 'A doorway carved into the cliff, framed by a ring of carved musical notes. In the middle is a small round hole, about the size of a whistle\'s mouth.'),
          hand: s => flag(s, 'door_open') ? say('It\'s already open.') : say('You push. You pull. The door has clearly been a cliff for a very long time and intends to stay one.'),
          talk: s => flag(s, 'door_open') ? say('The darkness does not answer.') : say(['rowan', 'Open sesame?'], 'Nothing. Worth a try.'),
          item: (s, i) => {
            if (i !== 'whistle') return null;
            if (flag(s, 'door_open')) return say('The door is already open.');
            set(s, 'door_open'); pts(s, 'door', 6);
            return say('You put the silver whistle to your lips and play the three etched notes. The carved notes on the rock glow one by one, and with a deep grinding sound the door rolls aside.');
          },
          walk: s => {
            if (!flag(s, 'door_open')) return null;
            if (!has(s, 'glowcap') && !has(s, 'lantern')) return brink(s, 'tunnel', 'You peer into the opening. It is black as pitch in there. You cannot see the floor, or whether there is one.\n\nGoing in without a light would be a very short adventure.', 'You step into the pitch-black tunnel. Three steps in, the floor stops. You don\'t.\n\nNext time, maybe bring a light.');
            return { go: { to: 'tunnel', x: 30, y: 172 } };
          }
        },
        {
          id: 'edge', name: 'cliff edge', rect: [0, 115, 48, 85],
          look: () => say('A sheer drop to the rocks and surf far below. Gulls wheel beneath you. Beneath you!'),
          hand: s => brink(s, 'cliff', 'You lean out over the edge. Loose stones skitter away and fall for a long, long time before you hear them land.\n\nClimbing down here would be the last thing you ever did.', 'You decide to climb down the cliff for a better look.\n\nYou get a much better look, very quickly.'),
          walk: () => say('You get as close to the edge as your stomach allows, which isn\'t very close.')
        },
        { id: 'sea', name: 'sea', rect: [0, 60, 190, 50], look: () => say('The Tidewater Isles dot the horizon: one wrapped in purple mist, one bristling with tiny towers, one a single great spire of rock.') }
      ]
    },

    square: {
      outdoors: true,
      name: 'Saltmarrow Village', isle: 'crown', scale: [160, 0.9, 194, 1.04],
      walk: [12, 160, 250, 194],
      block: [[166, 150, 76, 20]],
      enter: s => once(s, 'seen_square', ['The village of Saltmarrow huddles under the castle walls. Bunting hangs everywhere, but nobody looks very festive.']),
      spots: [
        { id: 'west', name: 'path to the beach', rect: [0, 150, 12, 50], at: [14, 176], exit: { to: 'beach', x: 294, y: 170 } },
        { id: 'south', name: 'road to the docks', rect: [60, 194, 180, 6], at: [120, 192], exit: { to: 'docks', x: 30, y: 168 } },
        { id: 'inn', name: 'the Drowned Sailor inn', rect: [112, 122, 26, 40], at: [125, 168], exit: { to: 'inn', x: 30, y: 178 }, look: () => say('A crooked door under a sign of a sailor waving cheerfully from inside a shark.') },
        { id: 'shop', name: 'curio shop', rect: [46, 116, 32, 52], at: [62, 170], exit: { to: 'shop', x: 40, y: 178 },
          look: () => say('A crooked little shop. The sign reads "BRAM\'S CURIOS — Treasures of the Tide."') },
        {
          id: 'board', name: 'notice board', rect: [152, 118, 28, 22], at: [150, 174],
          look: s => { pts(s, 'board', 2); return say('A freshly nailed decree: "BY ORDER OF THE GRAND STEWARD. Princess Elowen will wed Grand Steward Varrick at sundown. All rejoice. Rejoicing is mandatory."', 'Below it, an older notice, half torn: "...the King\'s sudden illness... no visitors..."'); },
          hand: () => say('Tearing down royal decrees is the sort of thing that gets you noticed by guards.')
        },
        {
          id: 'fountain', name: 'fountain', rect: [164, 115, 80, 55], at: [205, 178],
          look: () => say('A fountain of a leaping dolphin. Its basin is full of coins tossed in for luck.'),
          item: (s, i) => { if (i !== 'coin') return null; lose(s, 'coin'); pts(s, 'wish', 2); return say('You flip the smuggler\'s coin into the fountain and make a wish. You won\'t say what it was, but it has copper hair.'); },
          hand: s => brink(s, 'fountain', 'Your fingers close on the wet coins. Across the square, a guard stops mid-yawn and stares straight at you.\n\nYou let the coins go. Those are other people\'s wishes, and the guards plainly take that seriously.', 'You scoop a handful of coins from the fountain. The guards at the gate are on you in seconds.\n\n"Robbing the Wishing Fountain on the princess\'s wedding day? The Steward will love this."\n\nYou spend the rest of your life in the Steward\'s dungeon, wishing.')
        },
        {
          id: 'guards', name: 'castle guards', rect: [252, 110, 68, 58], at: [240, 176],
          look: () => say('Two guards in sea-green armor stand at the castle gate, looking as bored as only gate guards can.'),
          talk: s => !flag(s, 'met_varrick') ? varrickAtTheGate(s, ['guard', 'By order of the Grand Steward, nobody enters the castle until after the wedding. Move along.']) : flag(s, 'lit') ? say(['guard', 'Nobody enters till after the wedding. And no, we don\'t know who lit the lighthouse. The Steward\'s been shouting about it all afternoon.'], ['guard', 'Sundown\'s not far off now. Move along.']) : say(['guard', 'By order of the Grand Steward, nobody enters the castle until after the wedding. Move along.']),
          hand: () => say('The guards have spears. You have hands. You decide against it.'),
          item: (s, i) => {
            if (i === 'ring' && !flag(s, 'met_varrick')) return varrickAtTheGate(s, ['guard', 'A Thornmere signet? Lad, rings wash up on this beach every week. Move along.']);
            if (i === 'ring') return say(['guard', 'A Thornmere signet? Lad, rings wash up on this beach every week. Move along.'], 'They don\'t even look at it properly.');
            if (i === 'letter') return say(['guard', 'Letters go through the Steward\'s office.'], 'Handing proof of the Steward\'s treachery to the Steward\'s office seems unwise.');
            return say(['guard', 'Not interested.']);
          }
        },
        { id: 'castle', name: 'castle', rect: [220, 0, 100, 95], look: () => say('Tidewater Castle rises above the village, all white towers and sea-green banners. The tallest tower has no windows lit at all.') }
      ]
    },

    shop: {
      name: "Bram's Curios", isle: 'crown',
      walk: [20, 160, 176, 194],
      enter: s => once(s, 'seen_shop', ['The shop is crammed with nets, shells, ship\'s wheels and a stuffed fish that seems to be judging you. An old man peers over the counter.']),
      spots: [
        { id: 'door', name: 'door', rect: [18, 30, 40, 130], at: [36, 176], exit: { to: 'square', x: 36, y: 156 } },
        {
          id: 'bram', name: 'Old Bram', rect: [234, 66, 34, 52], at: [170, 180],
          look: () => say('Old Bram has a beard like a sea-sponge and the squint of a man who has been appraising junk for sixty years.'),
          talk: s => openTalk(s, 'bram', flag(s, 'met_bram') ? null : (set(s, 'met_bram'), L('bram', 'Welcome, welcome! Bram\'s Curios. Bram buys what the sea brings, and trades it for what you need.'))),
          hand: () => say('Bram is not for sale.'),
          item: (s, i) => {
            if (i === 'bottle') {
              lose(s, 'bottle'); gain(s, 'compass'); set(s, 'compass'); set(s, 'traded'); pts(s, 'token', 6); pts(s, 'paid', 4);
              return say('Bram\'s eyes light up. He works the cork out with his teeth and reads the note aloud.', ['bram', '"Dear Mum, the voyage is going fine, no need to worry. P.S. Please feed my goat." Beautiful!'], ['bram', 'A bargain\'s a bargain. Take the map, lad. Had it off a sea-witch who owed me for a kettle. No boat will carry you while the lighthouse is dark, but this will.'], ['bram', 'Stand under open sky, touch an isle, and hold on to your hat. It won\'t work indoors. The ink sulks.'], 'You can now use the magic map from any outdoor screen. Look for the map button on your icon bar.');
            }
            if (i === 'seaglass') { lose(s, 'seaglass'); gain(s, 'parchment'); set(s, 'traded_glass'); pts(s, 'glass', 2); return say(['bram', 'Coral Strand sea glass! Lovely. A fair trade, lad: parchment and a stick of charcoal.'], ['bram', 'Writing to someone? Hester at the lighthouse keeps a gull that used to carry notes up to the castle. Just saying.']); }
            return say(['bram', APPRAISE[i] || 'Not much call for that, I\'m afraid.']);
          }
        },
        { id: 'book', name: 'guidebook', rect: [190, 106, 22, 12], at: [170, 180], look: () => say('A battered pamphlet on the counter: "A TRAVELLER\'S GUIDE TO THE TIDEWATER ISLES."', '"The Isle of Mists: home of the Oracle. Do not follow the lights. The Isle of Clocks: home of the Clockmakers, whose forge-fire never dies. Sentinel Isle: two stone guardians, one of whom always lies. The Coral Strand: where the mer-folk answer only to music."', 'On the back, in faded ink: "SMUGGLERS\' SIGNS. Every isle has its mark, cut wherever smugglers have been: a crown for the Crown, a curl of mist for the Mists, a gear for the Clocks, a spire for the Sentinels, a shell for the Strand."'), hand: s => { if (has(s, 'guide')) return say(['bram', 'One each, lad. I\'m not made of pamphlets.']); gain(s, 'guide'); return say(['bram', 'Go on, take one. I\'ve a crate of them in the back and nobody on this island can read a map.'], 'You pocket a copy of the Traveller\'s Guide.'); } },
        { id: 'shelf', name: 'shelves', rect: [80, 20, 140, 100], look: () => say('Ship in a bottle. Shrunken coconut. A mermaid\'s comb, price on request. A sign: "YOU BREAK IT, YOU SWIM FOR IT."'), hand: () => say('Bram clears his throat meaningfully.') },
        { id: 'fish', name: 'stuffed fish', rect: [240, 20, 72, 32], look: () => say('It stares at you with glassy disapproval. You stare back. You lose.') }
      ]
    },

    docks: {
      outdoors: true,
      name: 'Saltmarrow Docks', isle: 'crown', scale: [148, 0.85, 194, 1.04],
      walk: [20, 148, 300, 194],
      spots: [
        sea([0, 78, 320, 62]),
        { id: 'west', name: 'road to the village', rect: [0, 140, 14, 60], at: [22, 170], exit: { to: 'square', x: 160, y: 186 } },
        { id: 'shore', name: 'path to the lighthouse', rect: [0, 194, 200, 6], at: [100, 192], exit: { to: 'lighthouse', x: 40, y: 176 } },
        {
          id: 'nell', name: 'ferrywoman', rect: [188, 100, 26, 50], at: [184, 162],
          look: () => say('A weathered ferrywoman in an oilskin coat, chewing on an unlit pipe.'),
          talk: s => openTalk(s, 'nell', flag(s, 'met_nell') ? null : (set(s, 'met_nell'), L('nell', 'Ferry\'s not running. Not for tokens, not for gold, not even for handsome shipwrecked fellows. Not till that lighthouse is lit.'))),
          item: (s, i) => {
            if (i === 'ring') return say(['nell', 'Pretty. Won\'t relight a lighthouse, though.']);
            return say(['nell', 'Don\'t want it.']);
          }
        },
        { id: 'boat', name: 'ferry boat', rect: [205, 40, 60, 105], at: [214, 156], look: s => say(flag(s, 'lit') ? 'A sturdy little ferry with a patched sail, being caulked for the first time in six weeks.' : 'A sturdy little ferry with a patched sail, tied up with more knots than strictly necessary. It is not going anywhere.'), hand: boatFrom('docks'), walk: boatFrom('docks') },
        { id: 'sea', name: 'sea', rect: [0, 60, 320, 40], look: () => say('Islands scattered to the horizon. Off to the south, a lighthouse stands dark against the sky.') }
      ]
    },

    lighthouse: {
      name: 'The Lighthouse', isle: 'crown',
      walk: [50, 150, 300, 194],
      block: [[136, 152, 44, 40]],
      enter: s => (flag(s, 'note_sent') && flag(s, 'note_away') && !flag(s, 'got_reply')) ? (set(s, 'got_reply'), gain(s, 'reply'), gain(s, 'ribbon'), pts(s, 'reply', 4), ['As you reach the top of the stairs, a grey gull swoops in through the window and drops a folded letter and a sea-green ribbon at your feet.', ['hester', 'Pip\'s back! And he\'s brought you an answer, by the look of it.'], 'The letter is from Elowen. Read it in your bag.']) : once(s, 'seen_lh', ['You climb a hundred and twelve steps. You count them, twice, out of spite. At the top is the great lamp, cold and dark, and a woman with a telescope.']),
      spots: [
        { id: 'down', name: 'stairs down', rect: [8, 40, 40, 150], at: [56, 176], exit: { to: 'docks', x: 100, y: 186 } },
        {
          id: 'hester', name: 'Hester', rect: [202, 120, 28, 52], at: [196, 182],
          look: () => say('Hester the lighthouse keeper: brass buttons, a wind-burned face, and a scowl aimed at the dark lamp.'),
          talk: s => flag(s, 'lit')
            ? openTalk(s, 'hester')
            : say(['hester', 'Six weeks ago the Steward ordered my light put out. Said it "confused the fish." Since then, three ships have hit the rocks.'], ['hester', 'Yours makes four, by the look of you.'], ['hester', 'And the flame won\'t catch from any common fire now. It needs true fire, from the Clockmakers\' forge. Bring me that and I\'ll give you anything I own.']),
          hand: () => say('Hester gives you a look that could relight the lamp on its own.'),
          item: (s, i) => i === 'lantern' ? lightLamp(s) : i === 'emptylantern' ? say(['hester', 'An empty lantern won\'t light anything, lad. It needs true fire in it.']) : i === 'ring' ? say(['hester', 'Thornmere! So you\'re the prince from the wreck. Shame about your ship. Shame about my light.']) : say(['hester', 'What would I want with that?'])
        },
        {
          id: 'lamp', name: 'great lamp', rect: [125, 5, 70, 110], at: [122, 172],
          look: s => say(flag(s, 'lit') ? 'The great lamp blazes, throwing its beam across the sea.' : 'A huge glass lens around an empty wick. Cold as a fish.'),
          hand: () => say('You poke the wick. It remains a wick.'),
          item: (s, i) => i === 'lantern' ? lightLamp(s) : i === 'glowcap' ? say('The glowcap gives a cosy green glow. Ships would think the lighthouse had a cold.') : null
        },
        { id: 'window', name: 'window', rect: [80, 35, 220, 85], look: () => say('Through the window: the whole archipelago, laid out like a map.') }
      ]
    },

    // ================= ISLE OF MISTS =================
    mistshore: {
      outdoors: true,
      name: 'Isle of Mists', isle: 'mists', scale: [145, 0.85, 194, 1.04],
      walk: [12, 145, 300, 194],
      block: [[228, 172, 92, 28]],
      enter: s => once(s, 'seen_mist', ['The mist is so thick you could spread it on bread. Strange lights drift between the trees.']),
      spots: [
        { id: 'boat', name: 'old boat', rect: [232, 168, 88, 32], at: [222, 180], look: () => say('An old rowing boat, pulled up above the tide line and half full of mist. Nobody has rowed it in years.'), hand: boatFrom('mists'), walk: boatFrom('mists') },
        { id: 'west', name: 'path into the Mistwood', rect: [0, 120, 12, 80], at: [14, 168], exit: { to: 'mistwood', x: 294, y: 170 } },
        { id: 'cave', name: 'grotto', rect: [140, 82, 52, 52], at: [165, 148], exit: { to: 'oracle', x: 160, y: 188 }, look: () => say('A grotto mouth, its stones carved with eyes. Very welcoming.') },
        {
          id: 'glowcaps', name: 'glowing mushrooms', rect: [8, 130, 40, 34], at: [36, 172],
          look: s => say(has(s, 'glowcap') ? 'Glowcaps. You\'ve already picked one; that\'s plenty.' : 'A clump of mushrooms glowing a soft green. Handy in the dark.'),
          hand: s => { if (has(s, 'glowcap')) return say('One glowcap is plenty. Leave some for the fairies.'); gain(s, 'glowcap'); pts(s, 'glowcap', 3); return say('You pick a plump glowcap. It keeps glowing in your hand.'); }
        },
        {
          id: 'wisp', name: 'floating light', rect: [228, 86, 40, 40],
          look: () => say('A bobbing blue light drifts just out of reach, beckoning. It seems very friendly. Suspiciously friendly.'),
          talk: () => say('The light giggles. Lights should not giggle.'),
          hand: s => brink(s, 'wisp', 'You take a step after the pretty glow. Your boot sinks to the ankle in cold black mud, and the glow bobs a little further off, waiting.\n\nYou pull your foot free. Following it any further would be a mistake.', 'You follow the pretty light deeper into the mist. It leads you, giggling, straight into the bog.\n\nBram did tell you not to follow any lights.'),
          walk: s => brink(s, 'wisp', 'You take a step after the pretty glow. Your boot sinks to the ankle in cold black mud, and the glow bobs a little further off, waiting.\n\nYou pull your foot free. Following it any further would be a mistake.', 'You follow the pretty light deeper into the mist. It leads you, giggling, straight into the bog.\n\nBram did tell you not to follow any lights.')
        }
      ]
    },

    oracle: {
      name: "The Oracle's Grotto", isle: 'mists',
      walk: [30, 158, 290, 194],
      spots: [
        { id: 'out', name: 'way out', rect: [0, 194, 320, 6], at: [160, 192], exit: { to: 'mistshore', x: 160, y: 154 } },
        {
          id: 'sibyl', name: 'Oracle', rect: [140, 70, 40, 48], at: [160, 164],
          look: () => say('An old woman sits cross-legged beside a glowing pool, her eyes milky white. She is looking right at you anyway.'),
          talk: s => {
            if (flag(s, 'pts_oracle')) return openTalk(s, 'oracle', flag(s, 'got_whistle') ? L('oracle', 'Gather what you need: true fire for the dark, dawn for the sleeper, a mirror for the sorcerer. The sun does not wait.') : L('oracle', 'Bring me the voice of the sea, Prince.'));
            pts(s, 'oracle', 3);
            return say(
              ['oracle', 'Rowan of Thornmere. The sea told me you would come.'],
              ['oracle', 'Hear the truth. The old king is not dead. He sleeps under a spell in the tallest tower, and Varrick is no mere steward. He is a sorcerer, and his power lives in a stolen black pearl.'],
              ['oracle', 'The gates are shut to you, but the old smugglers\' way runs beneath the Singing Cliffs. Its door opens only to a song.'],
              ['oracle', 'Bring me the voice of the sea, and I will give you the song.']
            );
          },
          hand: () => say('You don\'t poke oracles.'),
          item: (s, i) => {
            if (i === 'conch') {
              lose(s, 'conch'); gain(s, 'whistle'); set(s, 'got_whistle'); pts(s, 'whistle', 8);
              return say('The Oracle holds the conch to her ear and smiles.', ['oracle', 'Ah. The sea has been worried about you.'], 'She hands you a slender silver whistle.', ['oracle', 'Play its three notes at the Singing Cliffs. The mer-folk know the tune too.']);
            }
            if (i === 'ring') return say(['oracle', 'I know who you are, child. It is the princess who must see that.']);
            if (i === 'letter') return say(['oracle', 'Do not show it to me. Show it to someone who can arrest a Steward.']);
            return say(['oracle', 'That is not the voice of the sea.']);
          }
        },
        { id: 'pool', name: 'glowing pool', rect: [95, 120, 130, 30], look: () => say('In the pool you see a castle hall, a veiled bride, and a man in black smiling too widely. Behind them, a king asleep in a tower. The sun outside is low.'), hand: () => say('The water is ice cold. The vision shivers and fades, then returns.') }
      ]
    },

    // ================= ISLE OF CLOCKS =================
    clockharbor: {
      outdoors: true,
      name: 'Isle of Clocks', isle: 'clocks', scale: [150, 0.86, 194, 1.03],
      walk: [14, 150, 250, 194],
      enter: s => { pts(s, 'clocks', 2); return once(s, 'seen_clocks', ['A town of brass and copper, all gears and chimneys. Everyone in it is frozen in place: a baker mid-knead, a fishmonger mid-shout. Above it all, the great tower clock reads one minute to noon. It has, you suspect, for some time.']); },
      spots: [
        sea([292, 118, 28, 30]),
        { id: 'boat', name: 'harbor boat', rect: [262, 90, 52, 68], at: [246, 168], look: () => say('A harbor boat with a brass propeller and no wind in it. The map is quicker.'), hand: boatFrom('clocks'), walk: boatFrom('clocks') },
        { id: 'tower', name: 'clock tower', rect: [124, 104, 30, 46], at: [140, 156], exit: { to: 'clocktower', x: 160, y: 188 }, look: s => say(flag(s, 'clock') ? 'The great clock ticks happily along.' : 'The tower door stands ajar. The great clock above it is stuck at one minute to noon.') },
        { id: 'clockface', name: 'clock face', rect: [122, 24, 32, 32], look: s => say(flag(s, 'clock') ? 'Tick, tock. Time is moving again.' : 'Eleven fifty-nine. Forever, apparently.') },
        { id: 'workshop', name: 'workshop', rect: [42, 108, 36, 42], at: [60, 156], exit: { to: 'workshop', x: 40, y: 178 }, look: () => say('A round door with a sign: "PIM — TINKER — KNOCK LOUDLY, I AM USUALLY UNDER SOMETHING."') },
        {
          id: 'fishmonger', name: 'fishmonger', rect: [188, 108, 26, 46], at: [196, 166],
          look: s => say(flag(s, 'clock') ? 'A cheerful fishmonger, back in business.' : 'A fishmonger, frozen mid-shout, holding up a silver fish.'),
          talk: s => {
            if (!flag(s, 'clock')) return say('He doesn\'t answer. He is very, very still.');
            if (has(s, 'fish') || flag(s, 'got_fish')) return say(['fishmonger', 'Enjoy the fish, hero!']);
            set(s, 'got_fish'); gain(s, 'fish'); pts(s, 'fish', 3);
            return say(['fishmonger', '...FRESH FISH! Oh! Was I stuck? You fixed the clock? Here, lad, take the best one. On the house!'], 'He hands you a plump silver fish.');
          },
          hand: s => say(flag(s, 'clock') ? 'Better to ask than grab.' : 'Taking a fish from a frozen man feels like stealing. Because it is.')
        },
        { id: 'folk', name: 'frozen townsfolk', rect: [82, 112, 22, 44], look: s => say(flag(s, 'clock') ? 'The baker is kneading dough as if nothing happened.' : 'A baker, frozen mid-knead. Flour hangs in the air around her like snow that forgot to fall.') }
      ]
    },

    workshop: {
      name: "Pim's Workshop", isle: 'clocks',
      walk: [20, 160, 300, 194],
      spots: [
        { id: 'door', name: 'door', rect: [8, 55, 40, 115], at: [36, 176], exit: { to: 'clockharbor', x: 48, y: 158 } },
        { id: 'back', name: 'back door to the Great Forge', rect: [292, 44, 28, 126], at: [298, 176], exit: { to: 'gearworks', x: 26, y: 176 } },
        {
          id: 'pim', name: 'Pim', rect: [188, 128, 26, 40], at: [180, 176],
          look: () => say('Pim the tinker: a gnome in goggles, two feet tall and nine-tenths beard.'),
          talk: s => {
            if (flag(s, 'clock') && !flag(s, 'got_lantern')) {
              set(s, 'got_lantern'); gain(s, 'emptylantern'); pts(s, 'lantern', 3);
              return say(['pim', 'You did it! I heard the tower start up. Everyone\'s moving again!'], ['pim', 'You\'ll want a reward. Here, my best lantern. Take it through my back door to the Great Forge and old Anvil will give it a living ember. True fire never goes out. Very good for dark tunnels. Also for lighthouses, if you know any lighthouse keepers.']);
            }
            if (flag(s, 'got_lantern')) return say(['pim', 'Off you go, off you go! I\'ve got forty-one clocks to reset.']);
            if (has(s, 'oilcan')) return say(['pim', 'The great gear, at the top of the tower! Oil it, and mind your fingers once it starts moving!']);
            gain(s, 'oilcan'); pts(s, 'oilcan', 4);
            return say(['pim', 'A visitor! A moving one! Most people stopped moving when the tower did.'], ['pim', 'The Steward\'s men came and poured sand in the great gear, and everything stopped. Everything except me. I keep my own clocks.'], ['pim', 'My knees won\'t manage the tower stairs. Take this oil can and oil the great gear for me, would you?']);
          },
          hand: () => say(['pim', 'Hands off the beard!']),
          item: (s, i) => i === 'ring' ? say(['pim', 'Lovely engraving. Shoddy clasp, though. I could fix that.']) : say(['pim', 'Fascinating. No.'])
        },
        {
          id: 'bench', name: 'workbench', rect: [60, 90, 120, 60], at: [110, 170],
          look: s => say(has(s, 'rattler') || flag(s, 'got_rattler') ? 'A clockwork bird with no head and a teapot with legs. The "DO NOT WIND" thing is gone, because you have it.' : 'A clockwork bird with no head. A teapot with legs. Something labelled "DO NOT WIND."'),
          hand: s => {
            if (flag(s, 'got_rattler')) return say(['pim', 'Don\'t touch the teapot. It bites.']);
            if (!flag(s, 'clock')) return say(['pim', 'Don\'t touch that! Or that! Especially not that!']);
            set(s, 'got_rattler'); gain(s, 'rattler');
            return say(['pim', 'Oh, you want the rattler? Take it, take it! It was supposed to be an alarm clock, but it\'s so loud it woke the dead in three villages. They complained.'], ['pim', 'Wind it if you ever need to deafen something. Not near me.']);
          }
        }
      ]
    },

    clocktower: {
      name: 'Inside the Clock Tower', isle: 'clocks',
      walk: [20, 158, 300, 194],
      spots: [
        { id: 'out', name: 'way out', rect: [0, 194, 320, 6], at: [160, 192], exit: { to: 'clockharbor', x: 140, y: 158 } },
        {
          id: 'gear', name: 'great gear', rect: [100, 40, 115, 110], at: [158, 168],
          look: s => say(flag(s, 'clock') ? 'The great gear turns smoothly, teeth whirling past. Probably best not to touch it.' : 'An enormous brass gear, gritty with sand and seized solid.'),
          hand: s => flag(s, 'clock') ? brink(s, 'gear', 'You reach toward the turning gear. Its teeth are as long as your arm, and they snatch a thread from your sleeve as they go by.\n\nTouch that and it will take the rest of you with it.', 'You reach out to touch the turning gear.\n\nThe gear reaches back.\n\nThe Isle of Clocks will be hearing about this for years.') : say('You heave at it. It does not heave back.'),
          item: (s, i) => {
            if (i !== 'oilcan') return null;
            if (flag(s, 'clock')) return say('It\'s running beautifully already.');
            set(s, 'clock'); lose(s, 'oilcan'); pts(s, 'clock', 8);
            return say('You oil every tooth of the great gear. Sand grinds, metal groans, and then, with a CLUNK you feel in your boots, the gear begins to turn.', 'Far above, the great clock strikes noon. Twelve booming notes roll across the island, and outside, the whole town starts moving again.', ['rowan', 'One island unfrozen. If only weddings could be stopped with an oil can.']);
          }
        },
        { id: 'gears', name: 'gears', rect: [200, 5, 95, 70], look: () => say('Gears driving gears driving gears. Somewhere in here, presumably, is the reason for all of it.') },
        { id: 'pendulum', name: 'pendulum', rect: [80, 15, 25, 120], look: s => say(flag(s, 'clock') ? 'The pendulum swings, steady as a heartbeat.' : 'A huge pendulum, hanging motionless.') }
      ]
    },

    // ================= SENTINEL ISLE =================
    sentbase: {
      outdoors: true,
      name: 'Sentinel Isle', isle: 'sentinels', scale: [150, 0.86, 194, 1.03],
      walk: [14, 150, 306, 194],
      enter: s => { delete s.flags.asked; return once(s, 'seen_sent', ['A single great spire of rock rises from the sea. Two stairways are cut into it, side by side, and at the foot of each stands a stone sentinel.', 'A plaque reads: "ONE OF US SPEAKS ONLY TRUTH. ONE OF US ONLY LIES. ONE STAIR IS SAFE. YOU MAY ASK ONE QUESTION."']); },
      spots: [
        sea([0, 128, 320, 20]),
        { id: 'boat', name: 'boat', rect: [16, 120, 60, 28], at: [60, 156], look: () => say('Your boat, waiting at the rocks.'), hand: boatFrom('sentinels'), walk: boatFrom('sentinels') },
        { id: 'granite', name: 'Granite, the left sentinel', rect: [96, 72, 30, 70], at: [110, 160], look: () => say('A sentinel of grey granite with a stern stone face. It guards the left stair.'), talk: s => sentinelAsk(s, 'granite'), hand: () => say('It\'s rock. You\'re not.') },
        { id: 'basalt', name: 'Basalt, the right sentinel', rect: [198, 76, 28, 62], at: [212, 160], look: () => say('A sentinel of black basalt with a sly stone smile. It guards the right stair.'), talk: s => sentinelAsk(s, 'basalt'), hand: () => say('It\'s rock. You\'re not.') },
        { id: 'left', name: 'left stair', rect: [124, 40, 36, 100], at: [138, 152], look: () => say('A stair cut into the rock, winding up to the left.'), walk: s => climb(s, 'left'), hand: s => climb(s, 'left') },
        { id: 'right', name: 'right stair', rect: [162, 40, 36, 100], at: [182, 152], look: () => say('A stair cut into the rock, winding up to the right.'), walk: s => climb(s, 'right'), hand: s => climb(s, 'right') },
        {
          id: 'kelp', name: 'kelp', rect: [262, 118, 56, 50], at: [246, 170],
          look: () => say('Long ropes of kelp draped over the rocks, cold and slick from the deep water.'),
          hand: s => { if (flag(s, 'got_kelp')) return say('You have plenty of kelp. Too much, some would say.'); set(s, 'got_kelp'); gain(s, 'kelp'); return say('You peel off a strip of kelp. It is shockingly cold, and clammy in a way that feels personal.'); }
        },
        { id: 'plaque', name: 'plaque', rect: [150, 126, 20, 14], at: [160, 154], look: () => say('"ONE OF US SPEAKS ONLY TRUTH. ONE OF US ONLY LIES. ONE STAIR IS SAFE. YOU MAY ASK ONE QUESTION."') }
      ]
    },

    aerie: {
      outdoors: true,
      name: "The Roc's Aerie", isle: 'sentinels', scale: [150, 0.85, 194, 1.03],
      walk: [20, 150, 300, 194],
      enter: s => { pts(s, 'aerie', 6); return once(s, 'seen_aerie', ['You reach the summit, wind howling. A nest the size of a cottage sits on the peak, and in it a fluffy chick as tall as you are, screeching for food.', 'High above, a vast golden bird circles. Its mother, presumably. She has noticed you.']); },
      spots: [
        { id: 'down', name: 'stairs down', rect: [0, 120, 18, 80], at: [22, 172], exit: { to: 'ledge', x: 272, y: 170 } },
        { id: 'nest', name: 'nest', rect: [130, 60, 180, 80], look: () => say('Woven from whole trees. Bones, shells, and a few golden feathers are tangled in it.') },
        {
          id: 'chick', name: 'roc chick', rect: [205, 70, 40, 34], at: [205, 160],
          look: s => say(flag(s, 'fed') ? 'The chick is full and drowsy, a happy ball of fluff.' : 'The chick is enormous, fluffy, and very, very hungry. It eyes you as though you might be lunch.'),
          talk: () => say('"PEEP," says the chick, at a volume that rattles your teeth.'),
          hand: s => flag(s, 'fed') ? say('You pat the chick. It purrs, which you didn\'t know birds could do.') : brink(s, 'chick', 'You reach out to the chick. It snaps at your fingers with a beak the size of a wheelbarrow and misses by a whisker.\n\nIt is hungry, and you look like food.', 'You reach out to pat the chick.\n\nThe chick decides you are food.\n\nIn fairness, you did walk right up to its plate.'),
          item: (s, i) => {
            if (i !== 'fish') return say('The chick sniffs it and screeches louder.');
            lose(s, 'fish'); set(s, 'fed'); pts(s, 'feed', 4);
            return say('You toss the fish. The chick snaps it out of the air and swallows it whole, then gives a contented burp.', 'With a rush of wind, the mother roc lands on the rocks beside the nest. She studies you with an eye the size of a cartwheel, then dips her head.');
          }
        },
        {
          id: 'feathers', name: 'golden feathers', rect: [256, 78, 30, 20], at: [250, 165], gone: s => has(s, 'feather'),
          look: () => say('Golden feathers tangled in the nest, glowing faintly like morning light.'),
          hand: s => {
            if (!flag(s, 'fed')) return brink(s, 'feather', 'You reach for a golden feather. The chick puffs up and squawks a warning, and far overhead a huge shadow wheels around.\n\nYou pull your hand back. Rob a hungry chick and its mother will come for you.', 'You reach for a golden feather. The chick shrieks, "THIEF!" in bird.\n\nThe mother roc drops out of the sky like a thunderbolt and carries you off to a much smaller island, which is mostly beak.');
            gain(s, 'feather'); pts(s, 'feather', 7);
            return say('The mother roc watches as you take a single golden feather. She doesn\'t object. A gift, for feeding her child.', 'It\'s warm, and glows like the first light of morning.');
          }
        },
        {
          id: 'roc', name: 'mother roc', rect: [30, 30, 120, 90],
          look: s => say(flag(s, 'fed') ? 'The mother roc rests on the rocks, golden and enormous, watching you with something like approval.' : 'A gigantic golden bird, circling. She hasn\'t decided about you yet.'),
          talk: s => say(flag(s, 'fed') ? 'She ruffles her feathers at you, almost politely.' : 'She screams. You take that as a no.')
        }
      ]
    },

    // ================= CORAL STRAND =================
    reef: {
      outdoors: true,
      name: 'The Coral Strand', isle: 'reef', scale: [145, 0.86, 194, 1.03],
      walk: [14, 145, 262, 194],
      block: [[14, 140, 90, 12]],
      enter: s => once(s, 'seen_reef', ['A beach of pink coral sand. Rocks curl out into a turquoise lagoon. It is beautiful, and completely deserted.', 'Then the sand erupts. Five knee-high creatures with fins for ears and seaweed for hair pop up in a line between you and the water.', ['goggle', 'HALT! We are the Tide Wardens! No land-folk may pass to the queen\'s lagoon!'], ['lugs', 'We\'d hear you!'], ['snoot', 'We\'d smell you!'], ['lick', 'We\'d taste you!'], ['grabby', 'We\'d FEEL you!'], 'Each one has one enormous feature: an eye, a pair of ears, a nose, a tongue, a pair of grabbing hands. Getting past all five is going to take some cunning.']),
      spots: [
        sea([0, 115, 320, 28], LAGOON_DEATH, LAGOON_WARN),
        { id: 'west', name: 'path to the tide pools', rect: [0, 150, 14, 50], at: [16, 170], walk: s => wardensLeft(s) ? say(['goggle', 'Oh no you don\'t!'], 'The wardens link arms and block the path.') : { go: { to: 'tidepools', x: 294, y: 172 } } },
        ...WARDENS,
        { id: 'boat', name: 'boat', rect: [268, 50, 52, 92], at: [250, 160], look: () => say('Your boat, waiting in the shallows.'), hand: boatFrom('reef'), walk: boatFrom('reef') },
        {
          id: 'lagoon', name: 'lagoon', rect: [0, 70, 320, 45], at: [140, 150],
          walk: s => brink(s, 'sea', LAGOON_WARN, LAGOON_DEATH),
          look: s => say(flag(s, 'summoned') ? 'The lagoon glitters around the mer-queen\'s rock.' : 'Clear turquoise water. Far below, you think you see towers made of coral.'),
          talk: s => flag(s, 'summoned') ? null : say(['rowan', 'Hello?'], 'The lagoon is unmoved. The guidebook said the mer-folk answer only to music.'),
          item: (s, i) => {
            if (i !== 'whistle') return null;
            if (wardensLeft(s)) return say('You raise the whistle, and five wardens scream "LAND-FOLK!" so loudly you can\'t hear yourself play. You\'ll have to deal with them first.');
            if (flag(s, 'summoned')) return say('Nerissa is already here.');
            set(s, 'summoned'); pts(s, 'summon', 4);
            return say('You play the three notes across the water. The lagoon goes still, then bubbles, and a woman with a crown of coral and a long silver tail rises and settles onto the rock.', ['nerissa', 'That song has not been played in a hundred years. Who are you, to know it?']);
          }
        },
        {
          id: 'nerissa', name: 'Queen Nerissa', rect: [150, 58, 50, 40], at: [170, 152], gone: s => !flag(s, 'summoned'),
          look: () => say('Nerissa, queen of the mer-folk. Her eyes are the deep green of the sea far from land.'),
          talk: s => flag(s, 'got_mirror') ? openTalk(s, 'nerissa', L('nerissa', 'What is cast at you, send home.'))
            : say(['nerissa', 'The Steward stole my black pearl, the heart of the sea\'s magic. With it he put the king to sleep and bent the princess to his will.'], ['nerissa', 'I will help you break him. But how do I know you are not one of his creatures?']),
          hand: () => say('You do not touch the queen of the sea uninvited.'),
          item: (s, i) => {
            if (i === 'ring') {
              if (flag(s, 'got_mirror')) return say(['nerissa', 'Yes, yes, a stag. I remember.']);
              set(s, 'got_mirror'); gain(s, 'mirror'); pts(s, 'mirror', 7);
              return say(['nerissa', 'The stag of Thornmere. An honest house.'], 'She dives, and returns with a shell polished to a perfect mirror.', ['nerissa', 'The pearl\'s magic cannot touch a true reflection. When Varrick casts at you, hold this up. What is cast at you, send home.']);
            }
            if (i === 'fish') return say(['nerissa', 'Those are my subjects.'], 'You put the fish away, embarrassed.');
            return say(['nerissa', 'I have no need of that.']);
          }
        },
        { id: 'pool', name: 'tide pool', rect: [14, 124, 90, 28], look: () => say('Tiny crabs, glowing anemones, and a starfish who seems to be having a better day than you.') }
      ]
    },

    // ================= NEW SCREENS =================
    inn: {
      name: 'The Drowned Sailor', isle: 'crown',
      walk: [20, 160, 180, 194],
      block: [[104, 158, 76, 18]],
      enter: s => once(s, 'seen_inn', ['The Drowned Sailor is warm, smoky and nearly empty. Everyone else is pretending to rejoice at the castle. A bard slumps by the fire, glaring at his lute.']),
      spots: [
        { id: 'out', name: 'door to the square', rect: [8, 40, 40, 140], at: [24, 176], exit: { to: 'square', x: 107, y: 158 } },
        {
          id: 'marla', name: 'Marla', rect: [236, 70, 30, 50], at: [178, 186],
          look: () => say('Marla the innkeeper: arms like a dockhand, apron like a battlefield.'),
          talk: s => {
            if (flag(s, 'got_bun')) return openTalk(s, 'marla');
            set(s, 'got_bun'); gain(s, 'bun'); pts(s, 'bun', 2);
            return say(['marla', 'A shipwreck survivor! You look half drowned. Here, a sweet bun, on the house.'], ['marla', 'Rejoice at the wedding? I\'d sooner rejoice at a funeral. The old king was good to this town, and now Varrick says he\'s too ill for visitors. Ill, my foot.']);
          },
          hand: () => say(['marla', 'Hands where I can see them, sailor.']),
          item: (s, i) => i === 'ring' ? say(['marla', 'Thornmere! The princess used to talk about a mirror and a prince. We all thought she was daydreaming.']) : i === 'coin' ? say(['marla', 'Keep your coin. Spend it on luck. The fountain likes coins.']) : say(['marla', 'I run an inn, not a pawnshop.'])
        },
        {
          id: 'fennick', name: 'Fennick the bard', rect: [52, 124, 26, 46], at: [80, 178],
          look: s => say(flag(s, 'strung') ? 'Fennick, happily tuning his newly strung lute.' : 'Fennick the bard, gloomy in a feathered cap. His lute is missing its highest string.'),
          talk: s => openTalk(s, 'fennick', flag(s, 'met_fennick') ? null : (set(s, 'met_fennick'), L('fennick', 'Snapped my silver string on a high note. The only thread fine enough to replace it is spider silk from the Mistwood.', 'Bring me some and I\'ll teach you a song worth knowing.'))),
          hand: () => say(['fennick', 'Careful! The lute is the only thing I own that\'s in tune.']),
          item: (s, i) => {
            if (i === 'thread') {
              lose(s, 'thread'); gain(s, 'songsheet'); set(s, 'strung'); pts(s, 'song', 5);
              return say('Fennick strings his lute with the spider silk. It shines like moonlight.', ['fennick', 'Perfect pitch! Listen to this.'], 'He plays the gentlest lullaby you have ever heard. Marla yawns. You yawn. A cat by the fire falls asleep mid-stretch.', ['fennick', 'The Lullaby of the Isles. My grandmother sang it to sea-serpents. Here, I\'ve written it out for you.']);
            }
            if (i === 'coin') return say(['fennick', 'A tip! Wonderful. But I\'d rather have a string.']);
            return say(['fennick', 'That won\'t fix a lute.']);
          }
        },
        {
          id: 'jar', name: 'pickle jar', rect: [278, 96, 24, 32], at: [178, 180],
          look: () => say('A big jar on the bar: "MARLA\'S FIRE PICKLES. EAT ONE, DRINK FREE. NOBODY HAS EVER DRUNK FREE."'),
          hand: s => { if (has(s, 'pickle') || flag(s, 'got_pickle')) return say(['marla', 'One per customer. For your own safety.']); set(s, 'got_pickle'); gain(s, 'pickle'); return say(['marla', 'Help yourself, love. Just don\'t eat it near the fire. Or near anything.'], 'You fish out a fire pickle. The jar seems relieved.'); }
        },
        { id: 'fire', name: 'fireplace', rect: [75, 25, 60, 115], look: () => say('A crackling fire. Above it hangs a painting of a very large fish that, according to the brass plaque, "GOT AWAY."') },
        { id: 'patrons', name: 'patrons', rect: [105, 115, 75, 60], look: () => say('An old sailor snores into his mug. Another is building a ship out of breadsticks. Neither looks like they\'ll be rejoicing today.') }
      ]
    },

    mistwood: {
      outdoors: true,
      name: 'The Mistwood', isle: 'mists', scale: [150, 0.86, 194, 1.03],
      walk: [12, 150, 306, 194],
      enter: s => once(s, 'seen_wood', ['Twisted trees crowd close, dripping with moss. Between two of them hangs an enormous web, shining with dew. Something large and many-legged sits at its center.']),
      spots: [
        { id: 'east', name: 'path to the shore', rect: [306, 120, 14, 80], at: [304, 170], exit: { to: 'mistshore', x: 20, y: 170 } },
        {
          id: 'weft', name: 'Madame Weft', rect: [144, 48, 34, 32],
          look: () => say('A spider the size of a carriage wheel, with a dozen glittering eyes and, somehow, a lace collar.'),
          talk: s => flag(s, 'got_thread')
            ? say(['weft', 'Run along, little fly. And mind my web.'])
            : say(['weft', 'Well, well. A fly that talks. How refreshing.'], ['weft', 'Silk, you say? I might spare a strand. My nights are so terribly dark in this wood. Bring me a little light and we shall bargain.']),
          item: (s, i) => {
            if (i === 'glowcap') {
              lose(s, 'glowcap'); gain(s, 'thread'); set(s, 'got_thread'); pts(s, 'thread', 6);
              return say('Madame Weft takes the glowcap delicately and sets it in the middle of her web like a lamp.', ['weft', 'Charming. A bargain is a bargain.'], 'She spins a single strand of silver silk and drops it into your hand. It is finer than hair and stronger than rope.');
            }
            if (i === 'lantern') return say(['weft', 'Fire? In a web? Are you mad?']);
            return say(['weft', 'That is not light, little fly.']);
          },
          hand: s => brink(s, 'spider', 'You reach up toward the spider. Madame Weft watches your hand come closer with all eight eyes, and politely licks her fangs.\n\nPerhaps hands off.', 'You reach up to touch the spider.\n\nMadame Weft is delighted. It isn\'t often lunch introduces itself.')
        },
        {
          id: 'web', name: 'web', rect: [112, 26, 106, 100], at: [162, 160],
          look: () => say('Dew-pearled silk, strand after strand, each one shining like silver thread.'),
          hand: s => brink(s, 'web', 'Your finger brushes a strand of the web and sticks fast. It takes all your strength to pull it free.\n\nGrab hold properly and you will not get loose at all.', 'You reach out to pluck a strand of the web.\n\nThe web plucks back. You are now part of Madame Weft\'s collection, wrapped up snug for later.\n\nPerhaps she would have simply traded.')
        },
        { id: 'trees', name: 'trees', rect: [0, 0, 100, 140], look: () => say('The trees are twisted into shapes that look almost like faces. Almost.') },
        {
          id: 'stinkhorn', name: 'stinkhorn mushroom', rect: [14, 112, 38, 68], at: [58, 176],
          look: () => say('A tall, slimy mushroom. Even from here it smells like a fish that died of embarrassment inside an old boot. Flies are fainting around it.'),
          hand: s => { if (flag(s, 'got_stink')) return say('One stinkhorn is more than enough for anybody.'); set(s, 'got_stink'); gain(s, 'stinkhorn'); return say('Holding your breath, you pick the stinkhorn. Your eyes water. Somewhere, a skunk is jealous.'); }
        }
      ]
    },

    gearworks: {
      name: 'The Great Forge', isle: 'clocks',
      walk: [16, 152, 304, 194],
      enter: s => once(s, 'seen_forge', [flag(s, 'clock') ? 'The Great Forge roars. A huge brass automaton works the bellows, humming to itself.' : 'An enormous furnace, cold and silent. A brass automaton the size of a wardrobe stands frozen beside it, one hand on the bellows.']),
      spots: [
        { id: 'west', name: 'back to the workshop', rect: [0, 120, 14, 80], at: [20, 176], exit: { to: 'workshop', x: 290, y: 178 } },
        {
          id: 'anvil', name: 'Anvil', rect: [198, 94, 36, 64], at: [196, 170],
          look: s => say(flag(s, 'clock') ? 'Anvil, the forge automaton, pumping the bellows in perfect time.' : 'A brass automaton, frozen mid-pump. A plate on its chest reads "ANVIL."'),
          talk: s => flag(s, 'clock')
            ? say(['anvil', 'GREETINGS. THE FORGE BURNS AGAIN. IF YOU REQUIRE TRUE FIRE, OFFER A VESSEL TO THE FLAMES.'])
            : say('Anvil is frozen solid, like everything else on this island.'),
          hand: s => flag(s, 'clock') ? say(['anvil', 'PLEASE DO NOT POLISH THE AUTOMATON DURING WORKING HOURS.']) : say('Cold brass.')
        },
        {
          id: 'forge', name: 'great forge', rect: [110, 40, 95, 110], at: [152, 160],
          look: s => say(flag(s, 'clock') ? 'The forge blazes white-gold. This is the true fire the stories talk about: it never goes out, and it burns only what it\'s told to.' : 'The furnace is cold. Ashes, but no ember.'),
          hand: s => flag(s, 'clock') ? brink(s, 'forge', 'You stretch a hand toward the Great Forge. The heat singes the hair off your knuckles before you get within a foot.\n\nReach in there and you will not be getting your hand back.', 'You reach into the Great Forge.\n\nIt was very clear about burning only what it\'s told to. Nobody told it not to burn you.') : say('Cold ash. It gets all over your sleeve.'),
          item: (s, i) => {
            if (i !== 'emptylantern') return i === 'lantern' ? say('Your lantern already holds an ember.') : null;
            if (!flag(s, 'clock')) return say('The forge is cold. There\'s nothing to light it with.');
            lose(s, 'emptylantern'); gain(s, 'lantern'); pts(s, 'forge', 6);
            return say('You hold the empty lantern out to the forge.', ['anvil', 'VESSEL ACCEPTED.'], 'Anvil lifts a single living ember from the heart of the fire with brass tongs and drops it into your lantern. It burns steady and gold, and the brass stays cool in your hand.');
          }
        },
        { id: 'bellows', name: 'bellows', rect: [228, 95, 75, 55], look: () => say('Bellows the size of a rowboat. Anvil works them without ever getting tired, which seems unfair.') }
      ]
    },

    ledge: {
      outdoors: true,
      name: 'The Goat Ledge', isle: 'sentinels', scale: [144, 0.9, 152, 0.92],
      walk: [30, 144, 284, 152],
      enter: s => once(s, 'seen_ledge', ['Halfway up the spire, the stair narrows to a ledge barely wider than your boots. The sea is a very long way down. And blocking the ledge is a mountain goat, chewing thoughtfully and staring at you.']),
      spots: [
        { id: 'down', name: 'stair down', rect: [0, 145, 30, 55], at: [32, 150], exit: { to: 'sentbase', x: 120, y: 170 } },
        {
          id: 'up', name: 'stair up', rect: [268, 96, 52, 50], at: [282, 146],
          look: () => say('The stair continues up toward the summit.'),
          walk: s => flag(s, 'goat') ? { go: { to: 'aerie', x: 40, y: 172 } } : say('The goat is in the way. There is no way around a goat on a ledge this narrow.')
        },
        {
          id: 'goat', name: 'mountain goat', rect: [185, 118, 40, 34], at: [175, 148], gone: s => flag(s, 'goat'),
          look: () => say('A shaggy white goat with impressive horns and the expression of someone who has never once moved for anybody.'),
          talk: () => say(['rowan', 'Excuse me. Could I just squeeze past?'], 'The goat chews. The goat stares. The goat does not move.'),
          hand: s => brink(s, 'goat', 'You put a hand on the goat to push it aside. The goat lowers its horns, paws the ledge, and looks from you to the long drop beside you.\n\nShove it and you will lose.', 'You try to shove the goat out of the way.\n\nThe goat tries to shove you out of the way.\n\nThe goat is better at it.'),
          item: (s, i) => {
            if (i === 'bun') { lose(s, 'bun'); set(s, 'goat'); pts(s, 'goat', 5); return say('You hold out Marla\'s sweet bun. The goat sniffs it, snatches it, and trots happily up onto a rock above the ledge to eat it in peace.', 'The way is clear.', ['rowan', 'Bested by a bun. Father must never hear of this.']); }
            if (i === 'fish') return say('The goat looks deeply offended.');
            return say('The goat isn\'t interested. The goat has standards, and they involve pastry.');
          }
        },
        { id: 'goatrock', name: 'goat', rect: [185, 84, 40, 30], gone: s => !flag(s, 'goat'), look: () => say('The goat, perched on a rock, enjoying the bun far more than you did.') },
        { id: 'drop', name: 'drop', rect: [30, 155, 240, 45], look: () => say('Don\'t look down. You looked down. Why did you look down?') }
      ]
    },

    tidepools: {
      outdoors: true,
      name: 'The Tide Pools', isle: 'reef', scale: [150, 0.86, 194, 1.03],
      walk: [14, 150, 306, 194],
      block: [[50, 140, 130, 46], [14, 134, 82, 18]],
      spots: [
        sea([0, 86, 320, 60]),
        { id: 'east', name: 'back to the strand', rect: [306, 120, 14, 80], at: [304, 170], exit: { to: 'reef', x: 24, y: 172 } },
        {
          id: 'octopus', name: 'baby octopus', rect: [196, 166, 28, 18], at: [228, 180], gone: s => flag(s, 'octo'),
          look: () => say('A tiny purple octopus, stranded on the sand by the tide. It\'s drying out fast and looks very sorry for itself.'),
          talk: () => say(['rowan', 'Hang on, little fellow.'], 'It waves one tentacle feebly.'),
          hand: s => { set(s, 'octo'); pts(s, 'octo', 3); return say('You scoop up the little octopus and carry it to the nearest pool. It turns a happy shade of pink, squirts you in the face, and vanishes under a rock.', 'Ungrateful, but alive.'); }
        },
        {
          id: 'seaglass', name: 'sea glass', rect: [100, 182, 16, 10], at: [108, 190], gone: s => flag(s, 'got_glass'),
          look: () => say('Something glints green in the sand: a piece of sea glass, smooth as a sweet.'),
          hand: s => { set(s, 'got_glass'); gain(s, 'seaglass'); return say('You pick up a lovely piece of green sea glass. Bram would probably like this.'); }
        },
        { id: 'pools', name: 'tide pools', rect: [14, 132, 166, 54], look: () => say('Pools full of anemones, starfish and darting fish, all glowing faintly.') },
        { id: 'arch', name: 'rock arch', rect: [160, 14, 160, 100], look: () => say('A great arch of coral rock. Waves boom through it every few seconds.') }
      ]
    },

    corridor: {
      name: 'Servants\' Hall', isle: 'crown',
      walk: [16, 152, 304, 194],
      enter: s => once(s, 'seen_corr', flag(s, 'hound') ? null : ['A long stone hallway lit by torches. Doors lead off it, and at the far end an archway glows with light. In the middle of the floor lies a hound the size of a pony. It lifts its head and growls, low and long.']),
      spots: [
        { id: 'down', name: 'cellar stairs', rect: [0, 194, 140, 6], at: [60, 192], exit: { to: 'cellar', x: 266, y: 164 } },
        { id: 'kitchen', name: 'kitchen door', rect: [22, 44, 36, 108], at: [40, 160], walk: s => houndCheck(s, { to: 'kitchen', x: 30, y: 178 }), look: () => say('A door that smells of baking. Clattering pans behind it.') },
        { id: 'study', name: 'study door', rect: [178, 54, 48, 88], at: [200, 158], walk: s => houndCheck(s, flag(s, 'unlocked') ? { to: 'study', x: 30, y: 178 } : null), look: s => say(flag(s, 'unlocked') ? 'The door to Varrick\'s study, unlocked.' : 'A black door with a silver lock. A brass plate reads: "THE GRAND STEWARD. KNOCK AND REGRET IT."'),
          item: (s, i) => { if (i !== 'keys') return null; if (!flag(s, 'hound')) return houndCheck(s, null); if (flag(s, 'unlocked')) return say('It\'s already unlocked.'); set(s, 'unlocked'); return say('The third key you try turns with a satisfying click. The study door swings open.'); } },
        { id: 'arch', name: 'archway to the gallery', rect: [278, 36, 36, 126], at: [296, 166], walk: s => houndCheck(s, { to: 'gallery', x: 26, y: 178 }) },
        {
          id: 'hound', name: 'hound', rect: [124, 154, 56, 26],
          look: s => say(flag(s, 'hound') ? 'Varrick\'s hound, snoring like a landslide.' : 'A huge black hound with a spiked collar, watching your every move. Its growl never quite stops.'),
          talk: s => flag(s, 'hound') ? say('You whisper "good boy." It snores contentedly.') : say(['rowan', 'Good boy?'], 'The hound\'s growl gets louder. Not a good boy, apparently.'),
          hand: s => flag(s, 'hound') ? say('You don\'t pat sleeping hounds. Especially this one.') : brink(s, 'houndpat', 'You stretch a hand toward the hound. Its lip curls back from teeth like tent pegs, and its growl rattles the doors.\n\nThis is not a patting sort of dog. Not while it is awake.', 'You reach out to pat the hound.\n\nThe hound reaches out to pat you, with its teeth.\n\nMarla did warn you.'),
          item: (s, i) => {
            if (i === 'songsheet') {
              if (flag(s, 'hound')) return say('It\'s already asleep.');
              set(s, 'hound'); pts(s, 'hound', 5);
              return say('You unfold Fennick\'s song sheet and, very quietly, sing the Lullaby of the Isles.', 'The hound\'s ears droop. Its eyes droop. Its whole enormous body droops. By the second verse it is flat on its side, snoring like a landslide.');
            }
            if (i === 'fish' || i === 'bun') return say('The hound isn\'t hungry. It\'s guarding. Big difference.');
            return brink(s, 'houndwave', 'You hold it out toward the hound. It sniffs once and snarls, hackles up.\n\nIt does not like that at all. Try it again and you will lose the arm.', 'You wave it at the hound.\n\nThe hound takes this personally.');
          }
        }
      ]
    },

    kitchen: {
      name: 'Castle Kitchen', isle: 'crown',
      walk: [20, 165, 300, 194],
      enter: s => once(s, 'seen_kitchen', ['The castle kitchen is chaos: copper pots, steaming cauldrons, and one red-faced cook shouting at a pudding.']),
      spots: [
        { id: 'out', name: 'door to the hall', rect: [8, 48, 48, 104], at: [26, 176], exit: { to: 'corridor', x: 86, y: 166 } },
        {
          id: 'bertha', name: 'Bertha the cook', rect: [205, 120, 30, 52], at: [196, 180],
          look: () => say('Bertha the cook: flour to the elbows and a wooden spoon held like a sword.'),
          talk: s => flag(s, 'got_tabard')
            ? openTalk(s, 'bertha', L('bertha', 'Go on, then! Stand up straight. Servants slouch, but not that much.'))
            : say(['bertha', 'Out! Out of my kitchen! I\'ve a wedding cake to finish for a wedding I want no part of.'], ['bertha', 'Wait. You\'re not one of Varrick\'s lot. Who are you, then?']),
          hand: () => say(['bertha', 'Touch me and you\'ll be wearing this spoon.']),
          item: (s, i) => {
            if (i === 'ring' || i === 'ribbon') {
              if (flag(s, 'got_tabard')) return say(['bertha', 'Yes, yes. Go!']);
              if (i === 'ribbon') { set(s, 'got_tabard'); gain(s, 'tabard'); pts(s, 'tabard', 6); return say(['bertha', 'That\'s my girl\'s ribbon! She sent you? Then you\'re the prince from the mirror.'], ['bertha', 'You\'ll never get past the guards at the Great Hall like that. Here, a servant\'s tabard. Head down, shoulders round, look miserable. You\'ll fit right in.']); }
              set(s, 'got_tabard'); gain(s, 'tabard'); pts(s, 'tabard', 6);
              return say(['bertha', 'The stag of Thornmere! The princess talked of nothing else for a week. The prince in the mirror!'], ['bertha', 'If you mean to stop this wedding, you\'ll never get past the guards at the Great Hall dressed like a drowned rat. Here, a servant\'s tabard. Put it on and keep your head down.']);
            }
            if (i === 'fish') return say(['bertha', 'Fish? At a wedding? Over my dead body. Well. Over Varrick\'s, preferably.']);
            return say(['bertha', 'I\'ve no use for that.']);
          }
        },
        { id: 'cake', name: 'wedding cake', rect: [118, 40, 44, 82], look: () => say('Seven tiers of sea-green icing, topped with tiny sugar figures of Varrick and Elowen. Someone has bitten the head off the sugar Varrick.'), hand: () => say(['bertha', 'Touch that cake and I\'ll bake you into the next one.']) },
        { id: 'hearth', name: 'hearth', rect: [200, 55, 100, 95], look: () => say('A huge hearth with a whole boar turning on a spit. It smells wonderful. You haven\'t eaten since the shipwreck.') },
        { id: 'pots', name: 'pots', rect: [10, 25, 180, 30], look: () => say('Copper pots, enough to cook for an army. Or for a wedding nobody wants.') }
      ]
    },

    study: {
      name: 'Varrick\'s Study', isle: 'crown',
      walk: [20, 165, 300, 194],
      block: [[118, 165, 130, 16]],
      enter: s => once(s, 'seen_study', ['Varrick\'s study: black curtains, a desk piled with papers, and shelves of books with titles like "On Persuasion" and "Sleep, Eternal." A raven watches you from a perch.']),
      spots: [
        { id: 'out', name: 'door', rect: [0, 120, 18, 80], at: [22, 178], exit: { to: 'corridor', x: 196, y: 166 } },
        {
          id: 'desk', name: 'desk', rect: [120, 108, 126, 72], at: [182, 186],
          look: s => say(flag(s, 'letter_found') ? 'The desk, its drawer hanging open where you found the letter.' : 'A heavy desk with one drawer. The papers on top are all decrees for Varrick to sign.'),
          hand: s => {
            if (flag(s, 'letter_found')) return say('The drawer is empty now.');
            set(s, 'letter_found'); gain(s, 'letter'); pts(s, 'letter', 6);
            return say('You slide open the drawer. Under a stack of blank decrees is a folded letter in Varrick\'s own hand. You read it, and your jaw tightens.', 'The king isn\'t dead. And here is the proof.', ['rowan', 'Elowen was right. Now to get this to someone who can use it.']);
          }
        },
        { id: 'raven', name: 'raven', rect: [56, 48, 28, 30], look: () => say('A glossy black raven with a silver ring on one leg. It watches you with one eye, then the other.'), talk: () => say('"STEWARD," croaks the raven. "STEWARD. STEWARD. SNACK?"'), hand: () => say('The raven pecks your knuckles. Fair enough.') },
        { id: 'books', name: 'bookshelves', rect: [245, 0, 75, 150], look: () => say('"On Persuasion." "Sleep, Eternal." "Pearls of the Deep, and How to Steal Them." Varrick\'s reading list explains a lot.') },
        { id: 'portrait', name: 'portrait', rect: [168, 28, 40, 50], look: () => say('A portrait of Varrick in a crown he has not got. Yet. The painter seems to have been nervous.') }
      ]
    },

    gallery: {
      name: 'The Long Gallery', isle: 'crown',
      walk: [16, 150, 304, 194],
      enter: s => once(s, 'seen_gallery', ['A long gallery hung with portraits of kings and queens. At the far end, two guards flank the great double doors of the Great Hall. Music drifts through them.']),
      spots: [
        { id: 'back', name: 'archway', rect: [0, 140, 14, 60], at: [20, 170], exit: { to: 'corridor', x: 296, y: 176 } },
        {
          id: 'doors', name: 'doors to the Great Hall', rect: [218, 14, 62, 112], at: [250, 156],
          look: () => say('Great carved doors, slightly ajar. Wedding music seeps through.'),
          walk: s => {
            if (!has(s, 'tabard')) return brink(s, 'doors', 'You take a step toward the great doors. The guards look you up and down: salt-stained clothes, no castle livery. A hand drifts to a sword hilt.\n\nYou step back. Walk up to them dressed like this and you will not be walking away.', 'You stroll toward the doors of the Great Hall.\n\n"Halt! Who are you?" The guards take one look at your salt-stained clothes and drag you to the dungeon.\n\nPerhaps you should have dressed for the occasion.');
            pts(s, 'gallery', 4);
            return { say: ['You straighten your servant\'s tabard, lower your eyes and stride toward the doors like you belong there. The guards barely glance at you.'], go: { to: 'hall', x: 30, y: 180 } };
          }
        },
        { id: 'guards', name: 'guards', rect: [195, 90, 110, 55], look: s => say(has(s, 'tabard') ? 'Two bored guards. In your tabard, you\'re just another servant to them.' : 'Two guards, eyeing you suspiciously.'), talk: () => say(['guard', 'Move along. Ceremony\'s started.']) },
        { id: 'kings', name: 'portraits', rect: [0, 0, 200, 100], look: () => say('Kings and queens of the Tidewater Isles. The last portrait shows King Aldous: white-bearded, smiling, holding a little copper-haired girl on his knee.') }
      ]
    },

    // ================= THE CASTLE =================
    tunnel: {
      name: "Smugglers' Tunnel", isle: 'crown',
      walk: [16, 160, 300, 194],
      block: [[138, 150, 64, 30]],
      enter: s => { pts(s, 'tunnel', 3); return once(s, 'seen_tunnel', ['Your light shows a narrow tunnel. Just ahead, a crack in the floor drops into nothing at all. Good thing you brought a light.', 'Beyond the crack, worn steps climb into the dark. Something is scratched on the wall beside you.']); },
      spots: [
        { id: 'back', name: 'way out to the cliffs', rect: [0, 120, 16, 80], at: [20, 176], exit: { to: 'cliffs', x: 225, y: 152 } },
        { id: 'stairs', name: 'stairs up', rect: [200, 30, 100, 120], at: [230, 166], exit: { to: 'cellar', x: 30, y: 176 }, walk: s => flag(s, 'warren') ? null : enterWarren(s) },
        { id: 'scrawl', name: 'scratched writing', rect: [10, 30, 80, 70], look: s => say('Old smugglers\' graffiti: "GRUMBO WOZ ERE." And below: "NO HE WOZNT. — GRUMBO\'S MUM."', 'Under that, cut deeper and with more care, a rhyme: ' + rhyme(s)) },
        { id: 'chasm', name: 'chasm', rect: [138, 128, 64, 52], look: () => say('A crack in the floor, black and bottomless. You keep well clear.'), hand: s => brink(s, 'chasm', 'You kneel and reach into the crack. Cold air breathes up from below, and the edge crumbles under your knee.\n\nYou scramble back. It would be a very long way down.', 'You reach down into the chasm to see how deep it goes. You find out personally.') }
      ]
    },

    cellar: {
      name: 'Castle Cellar', isle: 'crown',
      walk: [20, 150, 300, 194],
      block: [[0, 150, 108, 26], [262, 160, 40, 22]],
      spots: [
        { id: 'back', name: 'tunnel', rect: [0, 176, 16, 24], at: [22, 188], exit: { to: 'tunnel', x: 248, y: 162 } },
        { id: 'stairs', name: 'stairs up', rect: [225, 40, 70, 100], at: [240, 156], exit: { to: 'corridor', x: 30, y: 176 } },
        { id: 'barrels', name: 'wine barrels', rect: [0, 55, 115, 120], look: () => say('Barrels of wedding wine. The Steward has spared no expense, mostly because it isn\'t his money.'), hand: () => say('Now is not the time to get drunk. Probably.') },
        {
          id: 'stone', name: 'loose stone', rect: [186, 66, 24, 16], at: [196, 156],
          look: s => say(flag(s, 'coin_found') ? 'An empty hole where the loose stone was.' : 'One stone in the wall sits a little crooked. Smugglers used to hide things in walls like this.'),
          hand: s => { if (flag(s, 'coin_found')) return say('The hiding place is empty now.'); set(s, 'coin_found'); gain(s, 'coin'); return say('You wiggle the stone loose. Behind it, some long-gone smuggler left a single gold coin. Finders keepers.'); }
        },
        {
          id: 'keys', name: 'key ring', rect: [278, 140, 14, 12], at: [256, 184], gone: s => flag(s, 'got_keys'),
          look: () => say('A big ring of keys hanging from the sleeping guard\'s belt.'),
          hand: s => { set(s, 'got_keys'); gain(s, 'keys'); pts(s, 'keys', 6); return say('Holding your breath, you ease the key ring off the guard\'s belt, one jingle-free inch at a time.', 'He snorts, mutters "more cake," and goes on snoring.'); }
        },
        {
          id: 'guard', name: 'sleeping guard', rect: [266, 120, 34, 52],
          look: () => say('A guard snoring on a stool, a half-empty mug of wedding wine at his feet.'),
          talk: s => brink(s, 'guard', 'The sleeping guard snorts and shifts as you come close, and his hand tightens on his spear.\n\nWake him and he will have the whole castle down here. Best let him sleep.', '"Excuse me," you say politely.\n\nThe guard wakes up, sees a stranger in the cellar, and shouts. Half the castle guard comes running.\n\nSome sleeping guards are best left lying.'),
          hand: s => brink(s, 'guard', 'The sleeping guard snorts and shifts as you come close, and his hand tightens on his spear.\n\nWake him and he will have the whole castle down here. Best let him sleep.', 'You give the guard a friendly shake. He wakes up, takes one look at you, and bellows for help.\n\nSome sleeping guards are best left lying.')
        }
      ]
    },

    hall: {
      name: 'The Great Hall', isle: 'crown', scale: [162, 0.9, 194, 1.03],
      walk: [60, 150, 262, 194],
      enter: s => once(s, 'seen_hall', [
        'You slip into the back of the Great Hall. The wedding is under way. A veiled princess stands at the altar beside a thin man in black: Grand Steward Varrick. A black pearl glints at his throat.',
        'Nobody has noticed you yet. You won\'t get long once they do.'
      ]),
      spots: [
        { id: 'down', name: 'doors to the gallery', rect: [0, 194, 320, 6], at: [160, 192], exit: { to: 'gallery', x: 200, y: 178 } },
        {
          id: 'varrick', name: 'Grand Steward Varrick', rect: [126, 92, 26, 60], at: [138, 170],
          look: () => say('Varrick: tall, thin, dressed in black on his own wedding day, with a smile like a crack in ice. The black pearl at his throat seems to drink the candlelight.'),
          talk: s => brink(s, 'object', 'You draw breath to speak. Varrick\'s eyes find you across the hall, cold as a fish on ice, and two guards step closer.\n\nOne word out of place and you are finished. You need proof, not speeches.', '"I object!" you announce to Varrick.\n\n"Noted," says Varrick. "Guards, throw this objection into the sea."\n\nThey do. You have now been shipwrecked twice in one day.'),
          hand: s => brink(s, 'punch', 'Your hand curls into a fist. The guards on either side of Varrick notice, and their spears tip toward you.\n\nHit him and you will not get a second swing.', 'You punch the groom. It is very satisfying for about two seconds.\n\nThe guards drag you off, and the Steward\'s smile is the last thing you see.'),
          item: (s, i) => i === 'letter'
            ? brink(s, 'letter', 'You start to pull out the letter. Varrick\'s gaze drops to your hand and he smiles a thin smile, standing very close to a candle.\n\nShow it to him and it is ash. Someone else needs to read this.', 'You wave the letter at Varrick. He plucks it from your hand, holds it to a candle, and smiles as it burns.\n\n"What letter?" he says, as the guards close in.')
            : say('Varrick looks at it, and you, with polite contempt.')
        },
        {
          id: 'elowen', name: 'Princess Elowen', rect: [166, 92, 26, 60], at: [178, 170],
          look: s => say(flag(s, 'trust') ? 'Elowen has pushed back her veil. She is looking at you as if you were the only door out of a burning house.' : 'Princess Elowen, veiled in sea-green silk. She moves stiffly, like someone sleepwalking.'),
          talk: s => flag(s, 'trust') ? say(['elowen', 'Captain Orla commands the guard. If you have proof, give it to her.']) : say('You whisper her name. She turns slightly, but who would trust a soggy stranger at her own wedding?'),
          hand: () => say('Grabbing the bride in front of fifty guards is not the romantic gesture it sounds like.'),
          item: (s, i) => {
            if (i === 'ribbon' && !flag(s, 'trust')) { set(s, 'trust'); pts(s, 'trust', 8); return say('You hold up her own sea-green ribbon. Elowen\'s eyes widen, and for a moment the dull fog in them clears.', ['elowen', 'Pip found you. You came. You\'re real.'], ['elowen', 'He\'s done something to me. I can\'t think straight. Captain Orla commands the guard. If you have proof, give it to her.']); }
            if (i === 'ring') { set(s, 'trust'); pts(s, 'trust', 8); return say('You hold up your signet ring. Elowen catches her breath and lifts her veil. For a moment, the dull look in her eyes clears.', ['elowen', 'The leaping stag... I saw you. In the mirror, a month ago. You\'re real.'], ['elowen', 'He\'s done something to me. I can\'t think straight. Captain Orla commands the guard. If you have proof, give it to her.']); }
            if (i === 'letter') return say(['elowen', 'Give it to Orla. The guard obeys her, not me. Not today.']);
            return say('Elowen gives you a puzzled look.');
          }
        },
        {
          id: 'orla', name: 'Captain Orla', rect: [228, 100, 26, 62], at: [230, 174],
          look: () => say('Captain Orla of the guard: grey-haired, armored, and frowning at the ceremony as if it smells bad.'),
          talk: s => flag(s, 'trust') ? say(['orla', 'The princess vouches for you. That buys you one minute. What have you got?']) : say(['orla', 'Who let you in? Speak quickly, stranger, before I decide you\'re a threat.']),
          item: (s, i) => {
            if (i === 'letter') {
              if (!flag(s, 'trust')) return say(['orla', 'A forged scrap from a stranger who sneaked into the castle? Nice try.'], 'She doesn\'t even read it. You need someone she trusts to vouch for you.');
              lose(s, 'letter'); set(s, 'unmasked'); pts(s, 'unmask', 5);
              return {
                say: [
                  'Orla reads the letter. Her face goes from grey to red to a very dangerous white.',
                  ['orla', 'The king... alive? Varrick! Guards, seize the Steward!'],
                  ['varrick', 'Oh, I think not.'],
                  'The black pearl at Varrick\'s throat blazes. Thunder cracks inside the hall. When the smoke clears, Varrick and Elowen are gone, and the door to the tower stair is swinging open.',
                  ['orla', 'The tower! Go, Thornmere! My guards will hold the stair behind you!']
                ],
                go: { to: 'tower', x: 40, y: 178 }
              };
            }
            if (i === 'ring') return say(['orla', 'Fine ring. Means nothing to me. Means something to the princess, maybe.']);
            return say(['orla', 'Not now.']);
          }
        },
        { id: 'altar', name: 'altar', rect: [130, 85, 60, 40], look: () => say('Sea-green banners, piles of lilies, and a huge cake shaped like the castle. Somebody worked hard on this wedding. Shame about the groom.') }
      ]
    },

    tower: {
      name: 'The Sorcerer\'s Tower', isle: 'crown', scale: [160, 0.9, 194, 1.03],
      walk: [20, 160, 300, 194],
      enter: s => once(s, 'seen_tower', [
        'You burst into the top of the tower. Storm clouds boil past the windows. On a stone bier lies an old man in a crown, sleeping. Elowen stands frozen in a cage of black light.',
        ['varrick', 'The Thornmere boy. You came all this way to die in a tower. How romantic.'],
        'The black pearl at his throat begins to glow. He raises his hands. You have one heartbeat to act.'
      ]),
      spots: [
        { id: 'down', name: 'stairs down', rect: [0, 25, 26, 140], at: [28, 176], walk: s => flag(s, 'beaten') ? { choose: leaveChoice } : say('Varrick\'s magic has sealed the door behind you.') },
        {
          id: 'varrick', name: 'Varrick', rect: [222, 92, 34, 72], at: [214, 180], gone: s => flag(s, 'beaten'),
          look: () => say('Varrick, crackling with dark lightning. The black pearl blazes at his throat.'),
          talk: s => brink(s, 'vtalk', 'You start to speak. Varrick raises his hand, and black lightning crackles between his fingers.\n\nWords will not stop that.', '"Let\'s talk about this," you begin.\n\nVarrick doesn\'t. The bolt of black lightning is the last thing you see.\n\nWhat is cast at you, someone once said, send home.'),
          hand: s => brink(s, 'vcharge', 'You tense to charge. Varrick lazily lifts one finger, and the air around you tastes of storms.\n\nRush him and he will finish it.', 'You charge Varrick. He flicks a finger, and you become a very surprised-looking sea urchin.\n\nWhat is cast at you, someone once said, send home.'),
          item: (s, i) => {
            if (i === 'mirror') {
              set(s, 'beaten'); pts(s, 'defeat', 12);
              return say('Varrick hurls a bolt of black lightning. You raise the mirror shell.', 'The bolt strikes the shell, rebounds, and slams into the black pearl at Varrick\'s throat. The pearl cracks, then shatters with a sound like breaking ice.', ['varrick', 'No... NO!'], 'Varrick shrinks, and shrinks, and when the light fades there is nothing on the floor but a small, furious crab, clicking at you.', 'The black cage around Elowen dissolves. She stumbles into your arms.');
            }
            return brink(s, 'vitem', 'You start to raise it. Varrick laughs, and lightning gathers in his palm.\n\nThat will not save you.', 'You hold it up at Varrick. He seems unimpressed. The bolt of black lightning is the last thing you see.\n\nWhat is cast at you, someone once said, send home.');
          }
        },
        { id: 'crab', name: 'crab', rect: [222, 172, 24, 14], gone: s => !flag(s, 'beaten'), look: () => say('Formerly the Grand Steward. Currently a crab. He clicks at you menacingly, which is less menacing than it used to be.'), hand: () => say('You scoop up the crab and drop it out the window into the sea. It seems the kindest thing for everyone, especially you.') },
        {
          id: 'elowen', name: 'Elowen', rect: [270, 96, 28, 66], at: [262, 182],
          look: s => say(flag(s, 'beaten') ? 'Elowen, free and fierce, with storm-tangled hair. Her eyes are clear now.' : 'Elowen, frozen in a cage of crackling black light.'),
          talk: s => flag(s, 'beaten')
            ? say(['elowen', 'Rowan. You came.'], ['elowen', 'My father... Varrick told everyone he was dying. He\'s only sleeping. Please, is there anything that can wake him?'])
            : say('She can\'t hear you through the spell.'),
          hand: s => flag(s, 'beaten') ? say('You take her hand. It\'s cold, but it squeezes back.') : say('The black light stings your fingers.')
        },
        {
          id: 'king', name: 'sleeping king', rect: [45, 95, 105, 60], at: [100, 170],
          look: () => say('King Aldous of the Tidewater Isles, white-bearded and pale, sleeping a spell-sleep. Dark threads of magic wind around him.'),
          talk: () => say(['rowan', 'Your Majesty?'], 'He doesn\'t stir. This sleep is not the ordinary kind.'),
          hand: () => say('You shake his shoulder gently. Nothing.'),
          item: (s, i) => {
            if (i !== 'feather') return null;
            if (!flag(s, 'beaten')) return say('Varrick\'s magic crackles between you and the bier. Deal with the sorcerer first.');
            lose(s, 'feather'); s.won = 'long'; pts(s, 'king', 12);
            return { say: [
              'You lay the Feather of Dawn on the sleeping king\'s chest. Golden light spills out of it like sunrise. The dark threads around him burn away.',
              'Outside, the storm clouds tear open, and real sunlight floods the tower.',
              'King Aldous opens his eyes.',
              ['king', 'Elowen? Who is... why is there a soggy young man holding my daughter\'s hand?'],
              ['elowen', 'Father, this is Rowan of Thornmere. He saved us both.'],
              ['king', 'Did he, now. Well. It seems there\'s a wedding already decorated downstairs. Shame to waste the cake.']
            ], win: 'long' };
          }
        },
        { id: 'book', name: 'spellbook', rect: [170, 88, 46, 24], look: () => say('Varrick\'s spellbook, open to a page titled "SLEEP ETERNAL, AND HOW TO PROFIT FROM IT."'), hand: () => say('Best not. Whatever is in that book is the reason for everything.') }
      ]
    }
  };

  function lightLamp(s) {
    if (flag(s, 'lit')) return say('The lamp is already blazing.');
    set(s, 'lit'); gain(s, 'prism'); pts(s, 'lit', 6); pts(s, 'compass', 4);
    return say('You hand Hester the forge lantern. She opens the great lamp, touches the ember to the wick, and with a WHUMP the lighthouse blazes back to life, throwing its beam across the sea.', ['hester', 'True fire. Ha! Let the Steward complain about the fish now.'], 'She hands the lantern back. A spark was all the great lamp needed.', ['hester', 'I promised anything I own, and I own precious little. Take this old prism. It cracked years ago, so I swapped it out, but it still throws a flash that could blind a gull.'], ['hester', 'And if you ever need a word carried somewhere a prince can\'t walk, come and ask me. Pip knows every window in that castle.']);
  }

  function houndCheck(s, go) {
    if (!flag(s, 'hound')) return brink(s, 'hound', 'You edge toward the door. The hound lifts its great head and growls, low and long, and its eyes follow your ankles.\n\nYou stop. One more step and you are supper.', 'You try to slip past the hound.\n\nYou do not slip past the hound.\n\nSomewhere, Marla is shaking her head.');
    return go ? { go } : say('The study door is locked tight.');
  }

  function sentinelAsk(s, who) {
    if (flag(s, 'asked')) return say([who, 'YOU HAVE ASKED YOUR QUESTION. CHOOSE YOUR STAIR.']);
    return { choose: { id: 'ask_' + who, prompt: `What do you ask ${who === 'granite' ? 'Granite' : 'Basalt'}?`, options: [['safe', '"Which stair is safe?"'], ['other', '"If I asked the other sentinel which stair is safe, what would it say?"'], ['liar', '"Which of you is the liar?"'], ['none', 'Ask nothing for now']] } };
  }

  function climb(s, side) {
    // Nothing asked yet: either stair stops you once, so the only death here with no warning gets one without giving the answer away.
    if (!flag(s, 'asked') && !flag(s, 'pts_sentq') && !flag(s, 'land1') && !flag(s, 'warn_stairs')) { set(s, 'warn_stairs'); return say('You set one foot on the stair and stop. The two stairs look exactly alike, and you have a strong feeling that one of them is a lie.\n\nThe stone sentinels are watching. Perhaps TALK to one of them before you trust your weight to either.'); }
    if (side === s.flags.safe) {
      if (flag(s, 'land3')) return { say: ['You climb the ' + side + ' stair, past the three landings you have already beaten, and try not to look smug about it.'], go: LEDGE };
      return { say: ['You climb the ' + side + ' stair. It winds up around the spire, solid as the island itself, as far as a landing.', 'There the builders stopped being helpful.'], go: STAIR };
    }
    return { die: 'You climb the ' + side + ' stair. Halfway up, the step under your foot crumbles to dust, and then the next, and then all of them.\n\nFrom below, faintly, you hear one of the sentinels laughing.' };
  }

  // ---- the Riddle Stair: three landings above the sentinels; every game draws its own puzzles ----
  const LEDGE = { to: 'ledge', x: 44, y: 172 }, STAIR = { to: 'stair', x: 72, y: 146 };
  const DOWN = ['down', 'Climb back down'];
  // Landing one is answered from the smugglers' signs in Bram's guidebook.
  const LORE = [['gear', 'STEP WHERE THE FIRE NEVER DIES.'], ['mist', 'STEP WHERE THE LIGHTS MUST NOT BE FOLLOWED.'], ['shell', 'STEP WHERE ONLY MUSIC IS ANSWERED.']];
  const SIGNS = [['crown', 'The step with a crown'], ['mist', 'The step with a curl of mist'], ['gear', 'The step with a gear'], ['shell', 'The step with a shell']];
  // Landing two: only one carving tells the truth. BEASTS[v] boasts, the next one is honest, the third accuses.
  const BEASTS = ['gull', 'crab', 'fish'];
  // Landing three: the gaps between the numbers grow by one each time.
  const COUNTS = [[[1, 2, 4, 7, 11], 16, [14, 15, 16, 18]], [[2, 3, 5, 8, 12], 17, [15, 16, 17, 20]], [[1, 3, 6, 10, 15], 21, [18, 20, 21, 25]]];
  // The Warren under the cliffs: three forks, and the smugglers' rhyme gives the order.
  const MARKS = { skull: 'a skull', anchor: 'an anchor', gull: 'a gull', crab: 'a crab' };
  const ROUTES = [['skull', 'anchor', 'gull'], ['gull', 'crab', 'skull'], ['anchor', 'gull', 'crab'], ['crab', 'skull', 'anchor'], ['gull', 'skull', 'crab'], ['anchor', 'crab', 'skull']];
  const pickOf = (a, i) => a[(i || 0) % a.length];
  const route = s => pickOf(ROUTES, s.flags.route);
  const rhyme = s => { const [a, b, c] = route(s).map(m => MARKS[m].toUpperCase()); return `"FIRST ${a}, THEN ${b}, LAST ${c}. ALL ELSE IS A LONG WALK. THE BARE ROCK IS A SHORT DROP."`; };
  // The right answer to a puzzle in this game (the hint book and the tests use it).
  function answer(s, id) {
    if (id === 'land1') return pickOf(LORE, s.flags.lore)[0];
    if (id === 'land2') return BEASTS[((s.flags.steps || 0) + 1) % 3];
    if (id === 'land3') return String(pickOf(COUNTS, s.flags.count)[1]);
    if (id === 'warren') return route(s)[s.flags.wstep || 0];
    return null;
  }
  function landing(s) {
    if (!flag(s, 'land1')) return { id: 'land1', prompt: 'THE FIRST LANDING\n\nThe stair ends at a gap. Four stepping stones cross it, each cut with a smugglers\' sign. On the tablet above them is carved:\n\n“' + pickOf(LORE, s.flags.lore)[1] + '”', options: SIGNS.concat([DOWN]) };
    if (!flag(s, 'land2')) {
      const v = (s.flags.steps || 0) % 3, [x, y, z] = [BEASTS[v], BEASTS[(v + 1) % 3], BEASTS[(v + 2) % 3]].map(b => b.toUpperCase());
      return { id: 'land2', prompt: `THE SECOND LANDING\n\nThree of the stepping stones are carved: a gull, a crab and a fish. The fourth is bare. The tablet reads: “ONLY ONE OF US TELLS THE TRUTH. ONLY ONE OF US WILL HOLD YOU.”\n\nThe ${x} step says: “I WILL HOLD YOU.”\nThe ${y} step says: “I WILL NOT HOLD YOU.”\nThe ${z} step says: “THE ${x} WILL NOT HOLD YOU.”`, options: BEASTS.map(b => [b, 'The ' + b + ' step']).concat([DOWN]) };
    }
    const [seq, , opts] = pickOf(COUNTS, s.flags.count);
    return { id: 'land3', prompt: `THE THIRD LANDING\n\nThe steps behind you were numbered in a mason\'s neat hand: ${seq.join(', ')}. The four stepping stones ahead each carry a different number. Three of them are painted plaster.`, options: opts.map(n => [String(n), 'The step marked ' + n]).concat([DOWN]) };
  }
  const LAND_WIN = {
    land1: 'You think of the pamphlet on Bram\'s counter, and step onto the stone with the right sign. It holds like bedrock. The other three, you now notice, are floating.',
    land2: 'Only one of them can be honest. If the boaster held, the modest one would be honest as well. So the modest step is the liar, and a step that lies about dropping you will hold. It does not so much as creak.',
    land3: 'One more than the last gap, every time. You step on the number that keeps the count, and the spire lets you pass.'
  };
  function landingChoice(id) {
    return (s, o) => {
      if (o === 'down') return say('You climb back down to the sentinels. They watch you come. One of them is certainly smirking.');
      if (o !== answer(s, id)) {
        const r = brink(s, 'landing', 'You put a foot on it. The step shivers, and a crack runs across it from edge to edge.\n\nYou snatch your foot back onto the landing. That was not the one. You had better be sure of the next.', 'You step out boldly. The step was painted plaster over nothing at all, and the sea is a very long way down.\n\nThe builders did say to think first.');
        if (!r.die) r.choose = landing(s);
        return r;
      }
      set(s, id); pts(s, id, 3); delete s.flags.warn_landing;   // each landing gets its own warning
      if (id === 'land3') return { say: [LAND_WIN[id], 'Above you the stair narrows to a ledge. Something up there is chewing.'], go: LEDGE };
      return { say: [LAND_WIN[id]], choose: landing(s) };
    };
  }
  function fork(s) {
    const n = s.flags.wstep || 0;
    return { id: 'warren', prompt: ['The stairs do not go up. They go into the Warren: smugglers\' diggings, forking and forking again.\n\nFive openings face you. Four have a mark scratched over them. The fifth is bare rock.', 'A second fork, exactly like the first. That is the idea.\n\nFour marks and a bare opening.', 'A third fork. Somewhere close, you can smell wine.\n\nFour marks and a bare opening.'][n],
      options: Object.keys(MARKS).map(m => [m, 'The passage marked with ' + MARKS[m]]).concat([['bare', 'The unmarked passage'], ['back', 'Turn back']]) };
  }
  function enterWarren(s) { s.flags.wstep = 0; return { choose: fork(s) }; }
  function warrenChoice(s, o) {
    if (o === 'back') return say('You follow your own footprints back to the scratched writing. No shame in it.');
    if (o === 'bare') {
      const r = brink(s, 'warren', 'You take two steps into the unmarked passage. Your light finds no floor ahead, only the edge of one.\n\nYou back out. The smugglers left that one unmarked for a reason.', 'You stride into the unmarked passage. It is unmarked because nobody who went down it ever came back to scratch anything.\n\nA short drop, as promised.');
      if (!r.die) r.choose = fork(s);
      return r;
    }
    if (o !== answer(s, 'warren') && s.flags.wstep > 0) { s.flags.wstep = 0; return { say: ['You are sure of this turning, right up to the moment the floor of it folds under you like a card table. A trapdoor: old planks, older hinges.', 'You land on your back in a foot of black water. You are in the Sump, the level below the Warren, where everything the smugglers dropped has been collecting for a hundred years.'], choose: sumpChoice() }; }
    if (o !== answer(s, 'warren')) { s.flags.wstep = 0; return say('The passage winds, forks, doubles back on itself and, a good while later, delivers you to the scratched writing where you started.', 'A long walk, as promised. The smugglers must have had a way of remembering.'); }
    s.flags.wstep = (s.flags.wstep || 0) + 1;
    if (s.flags.wstep < 3) return { say: ['The passage runs straight and dry, and the marks of old lanterns stain the roof. This is the way they came.'], choose: fork(s) };
    set(s, 'warren'); pts(s, 'warren', 5);
    return { say: ['The last passage climbs, turns once, and opens into torchlight. You have come through the Warren.', 'With a stub of chalk from the floor you mark the three turnings on your way. You will not need the rhyme again.'], go: { to: 'bullhall', x: 36, y: 180 } };
  }

  // ---- the Riddle Stair as a place: one landing, four stepping stones, a tablet. Each solved landing leads to the next. ----
  const landingId = s => !flag(s, 'land1') ? 'land1' : !flag(s, 'land2') ? 'land2' : 'land3';
  // What is carved on each of the four stones of the landing you are standing on (null = bare).
  function stairView(s) {
    const id = landingId(s);
    if (id === 'land1') return { id, stones: SIGNS.map(x => x[0]) };
    if (id === 'land2') return { id, stones: BEASTS.concat([null]) };
    return { id, stones: pickOf(COUNTS, s.flags.count)[2].map(String) };
  }
  const CARVED = { crown: 'a crown', mist: 'a curl of mist', gear: 'a gear', shell: 'a shell', gull: 'a gull', crab: 'a crab', fish: 'a fish' };
  const stoneFor = s => 'stone' + (stairView(s).stones.indexOf(answer(s, landingId(s))) + 1);
  function stepOn(s, i) {
    const v = stairView(s), opt = v.stones[i] || 'bare';
    const r = CHOICES[v.id](s, opt);
    delete r.choose;
    if (flag(s, v.id) && v.id !== 'land3') { r.say.push('You cross, stone by stone, and do not look down. The stair climbs on to another landing, and another gap.'); r.go = STAIR; }
    return r;
  }
  const STONE = (i, rect) => ({
    id: 'stone' + (i + 1), name: ['first', 'second', 'third', 'fourth'][i] + ' stone', rect, at: [108, 138],
    look: s => { const c = stairView(s).stones[i]; return say(c ? 'A stepping stone over the gap, carved with ' + (CARVED[c] || 'the number ' + c) + '.' : 'A stepping stone with nothing carved on it at all. The inscription does not mention it. That is not reassuring.'); },
    hand: s => stepOn(s, i), walk: s => stepOn(s, i),
    talk: () => say('You ask the stone whether it will hold. Stones on this stair know the answer and enjoy not telling.')
  });
  ROOMS.stair = {
    outdoors: true, name: 'The Riddle Stair', isle: 'sentinels', scale: [134, 0.8, 150, 0.86],
    walk: [50, 134, 112, 150],
    enter: s => once(s, 'seen_' + landingId(s), [landing(s).prompt.replace(/^THE (\w+) LANDING\n\n/, (m, n) => 'The ' + n.toLowerCase() + ' landing. ')]),
    spots: [
      { id: 'down', name: 'stair down', rect: [0, 152, 78, 48], at: [56, 148], exit: { to: 'sentbase', x: 160, y: 170 }, look: () => say('The stair back down to the sentinels. One of them will be smirking.'), hand: () => say('You grip the rock. Going down is easy. It is the other direction that needs thinking.'), talk: () => say('You call down the stair. A stone voice calls back, "GIVEN UP?" You do not dignify that.') },
      { id: 'tablet', name: 'carved tablet', rect: [160, 26, 52, 58], look: s => say(landing(s).prompt.replace(/^THE \w+ LANDING\n\n/, '')), hand: () => say('The tablet is out of reach across the gap, which is probably deliberate.'), talk: s => say('You read the inscription aloud. It sounds no kinder out loud.') },
      { id: 'gap', name: 'the gap', rect: [118, 140, 80, 60], look: () => say('A gap in the stair, straight down to white water. Gulls are flying below you. You count four stepping stones and one right answer.'), hand: () => say('You drop a pebble. You stop listening for it after a while.'), talk: () => say('You shout into the gap. The sea shouts back, from a long way down.') },
      { id: 'up', name: 'stair up', rect: [250, 30, 70, 80], look: () => say('Beyond the gap the stair climbs on toward the summit. So near. Four stones away.'), hand: () => say('It is on the far side of the gap. Everything you want is on the far side of the gap.'), talk: () => say('You promise the upper stair you will be there shortly. It has heard that before.') },
      sea([0, 60, 80, 50]),
      STONE(0, [108, 120, 28, 22]), STONE(1, [141, 116, 28, 22]), STONE(2, [172, 111, 28, 22]), STONE(3, [201, 106, 28, 22])
    ]
  };

  const leaveChoice = { id: 'leave', prompt: 'Leave the tower with Elowen, and the king still asleep?', options: [['go', 'Yes, it\'s over'], ['stay', 'No, not yet']] };

  const CHOICES = {
    land1: landingChoice('land1'), land2: landingChoice('land2'), land3: landingChoice('land3'), warren: warrenChoice,
    leave: (s, o) => {
      if (o !== 'go') return say('You look back at the sleeping king.');
      s.won = 'short';
      return { say: ['You lead Elowen down the stair. Orla\'s guards cheer. Varrick\'s schemes are finished, and the princess is free.', 'But in the tower above, the old king sleeps on, and nobody knows how to wake him.'], win: 'short' };
    }
  };
  for (const who of ['granite', 'basalt']) {
    CHOICES['ask_' + who] = (s, o) => {
      if (o === 'none') return say('You decide to think about it some more.');
      set(s, 'asked');
      const liar = s.flags.liar === who, safe = s.flags.safe, unsafe = safe === 'left' ? 'right' : 'left', other = who === 'granite' ? 'BASALT' : 'GRANITE';
      if (o === 'safe') return say([who, `THE ${liar ? unsafe.toUpperCase() : safe.toUpperCase()} STAIR IS SAFE.`]);
      if (o === 'liar') return say([who, `${other} IS THE LIAR.`], 'Well, that was a waste of a question.');
      pts(s, 'sentq', 4);
      return say([who, `${other} WOULD SAY THE ${unsafe.toUpperCase()} STAIR.`], 'A clever question. Whichever one is lying, the answer points at the wrong stair.');
    };
  }


  // ---- things you can do with items in the bag ----
  const ITEM_ACTS = {
    ring: { hand: () => say('You polish the ring on your sleeve. The stag gleams. Very princely.'), talk: () => say(['rowan', 'Don\'t worry, Father. I haven\'t lost it.']) },
    bottle: { hand: () => say('You tug at the cork until your fingers ache. It\'s stuck fast. Someone with stronger teeth, maybe.'), talk: () => say('You shout into the bottle. It doesn\'t help.') },
    conch: { hand: () => say('You hold the conch to your ear. Under the hush of the sea, a voice whispers: "...the Oracle... bring me to the Oracle..."'), talk: () => say(['rowan', 'Hello?'], 'The conch hushes back at you. Somebody out there listens to shells.') },
    glowcap: { hand: () => say('It\'s soft and slightly warm. You resist the urge to eat it. Mostly.'), talk: () => say('The glowcap brightens a little, as if pleased to be noticed.') },
    whistle: { hand: () => ({ say: ['You play the three etched notes. They ring out sweetly, and somewhere far off, something seems to listen.'], sound: 'whistle' }), talk: () => say('You can\'t talk and whistle at the same time. Nobody can.') },
    oilcan: { hand: () => say('A drop of oil lands on your boot. Now your boot squeaks less. Your boot didn\'t squeak before.') },
    lantern: { hand: () => say('The ember is warm but never hot. You could hold it all day.'), talk: () => say('The ember crackles, which you choose to take as friendly.') },
    fish: { hand: () => say('It\'s slippery, silver and definitely a fish. Something hungry would love it.'), talk: () => say('The fish has no comment.') },
    compass: { hand: () => ({ map: true }), talk: () => say('The ink on the map ripples, as if waiting for you to choose.') },
    feather: { hand: () => say('The feather is warm as sunlight. Holding it, you feel like getting up early, which is a first.'), talk: () => say('It glows a little brighter. Dawn breaks spells cast in the dark, the stories say.') },
    mirror: { hand: () => say('You look into the mirror shell. You look terrible. Shipwrecks will do that.'), talk: () => say(['rowan', 'What is cast at you, send home.'], 'The mirror shell seems to hum.') },
    letter: { hand: () => say(ITEMS.letter.desc) },
    emptylantern: { hand: () => say('Cold, empty and brass. It wants fire.') },
    bun: { hand: () => say('It\'s sticky. You lick your fingers. You do not eat the bun. Willpower!'), talk: () => say('You promise the bun you\'ll find it a good home.') },
    thread: { hand: () => say('You tug it. It doesn\'t break. You tug harder. It still doesn\'t break. Your finger, on the other hand, is not happy.') },
    songsheet: { hand: () => say('You hum the lullaby under your breath, very quietly. Even that makes your eyelids heavy.'), talk: () => say('You\'d better save the singing for something with teeth.') },
    keys: { hand: () => say('A dozen keys. Pantry, armory, privy... and one black key with a silver bow. That one looks important.') },
    coin: { hand: () => say('You flip it. Skulls. Of course it\'s skulls.') },
    tabard: { hand: () => say('You smooth down the tabard. You look exactly like a servant. Your father would be horrified.') },
    prism: { hand: () => say('You tilt the prism. Rainbows skitter across everything. It\'s bright enough to make you see spots.') },
    rattler: { hand: () => say('You are NOT winding that thing in your own hands. Pim was very clear.'), talk: () => say('It ticks at you menacingly.') },
    stinkhorn: { hand: () => say('You sniff it, against your better judgment. Your better judgment was right.'), talk: () => say('Even talking near it makes your eyes water.') },
    pickle: { hand: () => say('You lick it. Just once. Your tongue goes numb and your ears ring. You decide to save the rest for someone you dislike.') },
    kelp: { hand: () => say('Cold. Slimy. Clammy. Holding it, your hand feels like it belongs to a fish.') }
  };
  // Hand and Talk on the items that have no trick to them.
  const ITEM_LINES = {
    oilcan: { talk: 'You promise the oil can you won\'t drink it. Pim\'s label suggests somebody once did.' },
    emptylantern: { talk: 'You say "let there be light." There isn\'t. It needs fire, not confidence.' },
    thread: { talk: 'You hold the silk to your lips and hum. It sings the note back, very faintly. No wonder Fennick wants it.' },
    keys: { talk: 'You shush the keys. They jingle anyway. Keys cannot keep a secret.' },
    coin: { talk: 'You ask the skull on the coin for luck. It grins. It was going to grin anyway.' },
    tabard: { talk: 'You practise saying "Yes, m\'lord" in a humble voice. It needs work. You have never had to say it before.' },
    prism: { talk: 'You whisper into the prism. Your whisper does not come out as seven smaller whispers, which is a little disappointing.' },
    pickle: { talk: 'You tell the pickle you are not afraid of it. The pickle knows better.' },
    kelp: { talk: 'You have nothing to say to the kelp, and it has nothing to say to you. It is the most honest friendship on the islands.' },
    seaglass: { hand: 'You roll the sea glass between your fingers. Smooth as a river stone, and cool. The sea spent years on this.', talk: 'You tell the sea glass it used to be a bottle. It prefers not to discuss its past.' },
    parchment: { hand: 'You smooth the parchment flat. One sheet. Whatever you write had better be worth it.', talk: 'You try out a first line aloud: "Dear Princess, you don\'t know me." You decide to keep working on it.' },
    reply: { hand: 'You unfold Elowen\'s letter and read it again. The ink is smudged in one corner, as if she wrote it in a hurry, or in the dark.', talk: 'You read her letter under your breath. "Girls in towers notice things," Hester said. This one noticed a great deal.' },
    ribbon: { hand: 'You wind the ribbon round your fingers. Sea-green silk, and a trace of roses. You put it away carefully.', talk: ['rowan', 'Hold on a little longer. I\'m coming.'] },
    guide: { hand: 'You flip through the guide. It is short on maps and long on warnings. The back page has the smugglers\' signs.', talk: 'You read the guide aloud in a tour leader\'s voice. "And on your left, certain death." It is that sort of archipelago.' },
    letter: { talk: 'You read Varrick\'s letter in a villain\'s voice. It needs no help. "Burn this," it ends. He really should have.' }
  };
  const COMBOS = {
    'oilcan+ring': 'Now your ring is shiny AND slippery. That seems like a mistake.',
    'glowcap+lantern': 'The glowcap and the ember glow at each other. It\'s oddly sweet.',
    'feather+mirror': 'The feather\'s reflection glows twice as bright. Pretty, but it doesn\'t change anything.',
    'fish+lantern': 'You are not cooking the roc\'s lunch.',
    'bottle+oilcan': 'You oil the cork. It\'s still stuck, just slicker.',
    'conch+whistle': 'You whistle into the conch. It whistles back, sort of.',
    'bun+fish': 'Fish bun. No. Absolutely not.',
    'songsheet+whistle': 'The lullaby doesn\'t fit in three notes. Fennick would be appalled.',
    'emptylantern+glowcap': 'The glowcap won\'t fit in the lantern, and it\'s not true fire anyway.',
    'bun+pickle': 'A fire pickle in a honey bun. You would be the first person to try it, and probably the last.',
    'fish+pickle': 'Pickled fish is a delicacy. This would be an incident.',
    'fish+stinkhorn': 'You hold them side by side. The fish wins on looks. Nobody wins on smell.',
    'fish+kelp': 'You wrap the fish in kelp. Very neat. You unwrap it; you need both.',
    'lantern+prism': 'The ember\'s light pours through the prism and paints a small sunrise on your hand.',
    'glowcap+prism': 'Green light goes in, seven shades of green come out. The prism is doing its best.',
    'mirror+prism': 'Rainbows bounce between glass and shell until you have to squint. You could do this all day. You have a wedding to stop.',
    'mirror+ring': 'The stag of Thornmere looks back at you from the mirror shell, the right way round for once.',
    'ribbon+ring': 'You thread the ribbon through the ring and hold them together a moment. Then you put them away separately. Not yet.',
    'reply+ribbon': 'You wrap her letter in her ribbon. It is the nearest thing to her you have.',
    'keys+oilcan': 'You oil the keys. Now they jingle more smoothly. That is not better.',
    'oilcan+rattler': 'You oil the rattler. If you ever wind it, it will now be horrible AND well maintained.',
    'rattler+whistle': 'A duet. No. The islands have suffered enough.',
    'thread+whistle': 'You tie the silk to the whistle, then untie it. Fennick needs the string more than you need a necklace.',
    'keys+thread': 'You could tie the keys together to stop the jingle, but the bard needs every inch of that silk.',
    'feather+lantern': 'First light and true fire, side by side. Your pockets have never been so well lit.',
    'letter+reply': 'His hand is all sharp corners. Hers leans forward as if running. You know which you would rather read.',
    'parchment+seaglass': 'You look at the parchment through the sea glass. It turns green. So does everything.',
    'bottle+conch': 'You hold the conch to the bottle. Neither will tell you what the other is saying.',
    'ring+tabard': 'A servant wearing a royal signet. You tuck the ring out of sight; the disguise works better that way.',
    'bun+stinkhorn': 'You move the bun to a different pocket at once.',
    'glowcap+stinkhorn': 'One mushroom smells of mint, the other of regret. You keep them well apart.'
  };
  function invAct(s, id, verb, other) {
    if (!has(s, id)) return {};
    if (verb === 'look') return say(ITEMS[id].desc);
    if (verb === 'item') {
      if (!other || other === id) return say('You can\'t use something on itself.');
      const key = [id, other].sort().join('+');
      return say(COMBOS[key] || MISUSE[id] || 'Those two don\'t go together.');
    }
    const h = ITEM_ACTS[id] && ITEM_ACTS[id][verb];
    if (!h && ITEM_LINES[id] && ITEM_LINES[id][verb]) return say(ITEM_LINES[id][verb]);
    return h ? h(s) : say(verb === 'talk' ? 'Talking to your belongings. It\'s been a long day.' : 'You turn it over in your hands. Nothing happens.');
  }

  // ---- hint book: a nudge, then the answer, for whatever comes next ----
  function hints(s) {
    const H = (q, nudge, answer) => ({ q, nudge, answer });
    const f = k => flag(s, k), h = i => has(s, i);
    if (!f('ring_taken') || !f('bottle_taken') || !f('conch_taken')) return H('What should I do on the beach?', 'Shipwrecks leave things behind. So does the tide.', 'Use the Hand on the wreckage, the bottle and the conch shell to pick them all up.');
    if (!f('traded')) return H('How do I get off this island?', 'Someone in the village buys what the sea brings, especially secrets.', 'Give the corked bottle to Old Bram in the curio shop. He\'ll trade you his magic map. Then open the map anywhere outdoors and touch an island.');
    if (!f('got_bun')) return H('Is there anywhere else to visit in the village?', 'Every village has an inn.', 'Visit the Drowned Sailor in the square and talk to Marla. Talk to Fennick the bard too.');
    if (!f('got_whistle')) return H('What do I do on the Isle of Mists?', 'The conch keeps whispering about someone. Also: don\'t follow strange lights.', 'Go into the grotto and give the conch shell to the Oracle. Pick a glowcap on the shore while you\'re there.');
    if (!f('got_thread')) return H('Fennick needs spider silk. Where do I find it?', 'The Mistwood is west of the Isle of Mists shore. Spiders like light in a dark wood.', 'Give a glowcap from the Mists shore to Madame Weft in the Mistwood. Don\'t touch her or her web.');
    if (!f('strung')) return H('What do I do with the spider silk?', 'A bard with a broken string.', 'Give the spider silk to Fennick at the Drowned Sailor. He\'ll give you a song sheet.');
    if (!h('oilcan') && !f('clock')) return H('Why is everyone frozen on the Isle of Clocks?', 'One person in town is still moving. He keeps his own clocks.', 'Talk to Pim in his workshop. He\'ll give you an oil can.');
    if (!f('clock')) return H('How do I fix the clock?', 'The great gear is stuck.', 'Go into the clock tower and use the oil can on the great gear.');
    if (!f('got_lantern')) return H('The clock is running. Now what?', 'Pim will want to thank you.', 'Go back to Pim and talk to him.');
    if (h('emptylantern')) return H('What is the empty lantern for?', 'True fire comes from the Great Forge, through Pim\'s back door.', 'Go through Pim\'s back door to the Great Forge and use the empty lantern on the forge.');
    if (!f('got_fish')) return H('Is there anything else on the Isle of Clocks?', 'The town is moving again. Someone has fish to give away.', 'Talk to the fishmonger in the harbor. He\'ll give you a fish.');
    if (!f('lit')) return H('What is the forge lantern for?', 'Who has been asking for true fire?', 'Take the docks path south to the lighthouse and give the lantern to Hester. She\'ll relight the lamp and give you her old prism.');
    if (f('compass') && !f('got_reply') && f('pts_aerie') && f('got_mirror') && !f('door_open')) {
      if (!f('got_glass') && !f('traded_glass')) return H('Is there a way to reach Elowen before the wedding?', 'Bram trades parchment for something pretty from the tide pools past the Coral Strand.', 'Pick up the sea glass at the tide pools, trade it to Bram for parchment, then ask Hester about getting a message into the castle.');
      if (has(s, 'seaglass')) return H('What is the sea glass for?', 'Bram loves pretty things from the sea.', 'Give the sea glass to Bram. He\'ll trade you parchment.');
      if (has(s, 'parchment')) return H('What do I write on the parchment?', 'Hester keeps a gull that knows the way to the princess\'s tower.', 'Talk to Hester at the lighthouse and ask about getting a message into the castle.');
      if (f('note_sent')) return H('Where is Elowen\'s answer?', 'Gulls hate being watched.', 'Visit another island, then come back up to the lighthouse.');
    }
    if (!f('pts_aerie')) {
      if (!f('pts_sentq') && !f('land1') && !f('warn_landing') && s.room !== 'ledge') return H('How do I get past the sentinels?', 'Ask a question whose answer is a lie either way.', 'Ask either sentinel what the OTHER one would say. Then climb the opposite stair.');
      if (!f('land1') && s.room !== 'ledge') return H('What is the first landing asking?', 'Every isle has a smugglers\' sign. There is a pamphlet on Bram\'s counter; read the back of it.', (h('guide') ? '' : 'Bram will give you a copy of his guide if you use the Hand on it. ') + 'Pick the stepping stone with ' + { gear: 'a gear (the Isle of Clocks, where the forge-fire never dies)', mist: 'a curl of mist (the Isle of Mists, where you must not follow the lights)', shell: 'a shell (the Coral Strand, where the mer-folk answer only to music)' }[answer(s, 'land1')] + '.');
      if (!f('land2') && s.room !== 'ledge') return H('Which step on the second landing?', 'Only one carving tells the truth. Try each step as the safe one and count how many are telling the truth.', 'Take the ' + answer(s, 'land2') + ' step. It says it will NOT hold you, and it is lying, so it will.');
      if (!f('land3') && s.room !== 'ledge') return H('Which number on the third landing?', 'Look at how much bigger each number is than the one before.', 'The gaps grow by one each time. Step on ' + answer(s, 'land3') + '.');
      if (!f('goat')) return H('How do I get past the goat?', 'The goat has standards, and they involve pastry.', 'Give Marla\'s sweet bun to the goat.');
    }
    if (!f('fed')) return H('How do I deal with the roc?', 'Hungry babies make angry mothers.', 'Give the silver fish to the roc chick.');
    if (!h('feather') && !f('pts_feather')) return H('Now what at the aerie?', 'The mother roc approves of you now.', 'Use the Hand on the golden feathers in the nest.');
    if (f('compass') && wardensLeft(s)) {
      const need = { goggle: ['How do I get past Goggle, the sight warden?', 'Dazzle that great eye. Hester gave you something that throws light.', 'Use the lamp prism on Goggle.'], lugs: ['How do I get past Lugs, the hearing warden?', 'Something so loud it hurts. Pim made one by accident.', 'Take the "DO NOT WIND" rattler from Pim\'s workbench (after the clock runs), then use it on Lugs.'], snoot: ['How do I get past Snoot, the smell warden?', 'Overwhelm that nose. Something in the Mistwood stinks.', 'Pick the stinkhorn mushroom in the Mistwood and use it on Snoot.'], lick: ['How do I get past Lick, the taste warden?', 'Give him a taste he\'ll never forget. Marla keeps a dare on the bar.', 'Take a fire pickle from the jar at the Drowned Sailor and give it to Lick.'], grabby: ['How do I get past Grabby, the touch warden?', 'Warm hands mean land-folk. Find something cold and clammy.', 'Peel some cold kelp off the rocks on Sentinel Isle and use it on Grabby.'] };
      const w = WARDENS.find(x => !f('w_' + x.id)); return H(...need[w.id]);
    }
    if (!f('got_mirror')) return H('What do I do on the Coral Strand?', 'The guidebook says the mer-folk answer only to music.', 'Use the silver whistle on the lagoon. Then show Queen Nerissa your signet ring.');
    if (!f('door_open')) return H('How do I get into the castle?', 'The Oracle mentioned a door that opens to a song.', 'Use the silver whistle on the carved door at the Singing Cliffs. You\'ll need a light inside.');
    if (!f('warren') && !f('got_keys')) return H('How do I get through the Warren under the cliffs?', 'The smugglers left themselves a reminder, scratched on the tunnel wall.', 'Look at the scratched writing in the tunnel. In this game the way is: ' + route(s).map(m => MARKS[m]).join(', then ') + '. Never take the unmarked passage.');
    if (!f('got_keys')) return H('What should I do in the cellar?', 'The guard is asleep. His belt isn\'t guarded.', 'Use the Hand on the key ring at the sleeping guard\'s belt. Don\'t touch or talk to the guard himself.');
    if (!f('hound')) return H('How do I get past the hound?', 'Fennick said to sing it to anything with teeth.', 'Use the song sheet on the hound.');
    if (!f('letter_found')) return H('Where is the proof of Varrick\'s plot?', 'A steward keeps his secrets in his study. You have his guard\'s keys.', 'Use the key ring on the study door, go in, and use the Hand on the desk.');
    if (!h('tabard') && !f('pts_gallery')) return H('How do I get into the Great Hall?', 'The guards won\'t let a drowned rat through. Someone in the kitchen hates this wedding.', 'Show your signet ring to Bertha in the kitchen. She\'ll give you a servant\'s tabard.');
    if (!f('trust')) return H('Nobody believes me in the Great Hall!', 'Elowen saw you once, in a mirror. Remind her.', 'Show your signet ring to Elowen.');
    if (!f('unmasked')) return H('How do I stop the wedding?', 'The guard obeys its captain.', 'Give Varrick\'s letter to Captain Orla.');
    if (!f('beaten')) return H('How do I beat Varrick?', 'What is cast at you, send home.', 'Use the mirror shell on Varrick.');
    return H('How do I wake the king?', 'Dawn breaks spells cast in the dark.', 'Use the Feather of Dawn on the sleeping king.');
  }

  // ---- pathfinding: A* on a 4px grid inside the walk box, around blocked rects ----
  const CELL = 4;
  function freeAt(room, x, y) {
    const r = ROOMS[room], [x0, y0, x1, y1] = r.walk;
    if (x < x0 || x > x1 || y < y0 || y > y1) return false;
    return !(r.block || []).some(([bx, by, bw, bh]) => x >= bx && x < bx + bw && y >= by && y < by + bh);
  }
  function nearestFree(room, x, y) {
    const [x0, y0, x1, y1] = ROOMS[room].walk;
    x = Math.max(x0, Math.min(x1, x)); y = Math.max(y0, Math.min(y1, y));
    if (freeAt(room, x, y)) return [x, y];
    for (let d = CELL; d < 200; d += CELL) for (let a = 0; a < 16; a++) {
      const nx = x + Math.cos(a * Math.PI / 8) * d, ny = y + Math.sin(a * Math.PI / 8) * d;
      if (freeAt(room, nx, ny)) return [nx, ny];
    }
    return [x, y];
  }
  // Returns waypoints from (fx,fy) to the nearest free point to (tx,ty).
  function path(room, fx, fy, tx, ty) {
    [tx, ty] = nearestFree(room, tx, ty);
    if (!(ROOMS[room].block || []).length) return [[tx, ty]];
    const [x0, y0, x1, y1] = ROOMS[room].walk, W = Math.floor((x1 - x0) / CELL) + 1, Hh = Math.floor((y1 - y0) / CELL) + 1;
    const cell = (x, y) => [Math.round((x - x0) / CELL), Math.round((y - y0) / CELL)];
    const pt = (i, j) => [x0 + i * CELL, y0 + j * CELL];
    const ok = (i, j) => i >= 0 && j >= 0 && i < W && j < Hh && freeAt(room, ...pt(i, j));
    let [si, sj] = cell(fx, fy); const [ti, tj] = cell(tx, ty);
    if (!ok(si, sj)) { const n = nearestFree(room, fx, fy); [si, sj] = cell(n[0], n[1]); }
    const key = (i, j) => j * W + i, open = [[si, sj]], g = { [key(si, sj)]: 0 }, from = {}, closed = new Set();
    const hfn = (i, j) => Math.hypot(i - ti, j - tj);
    while (open.length) {
      let bi = 0; for (let k = 1; k < open.length; k++) if (g[key(...open[k])] + hfn(...open[k]) < g[key(...open[bi])] + hfn(...open[bi])) bi = k;
      const [ci, cj] = open.splice(bi, 1)[0], ck = key(ci, cj);
      if (ci === ti && cj === tj) {
        const out = [[tx, ty]]; let k = ck;
        while (from[k] !== undefined) { k = from[k]; const i = k % W, j = Math.floor(k / W); out.unshift(pt(i, j)); }
        return smooth(room, fx, fy, out);
      }
      closed.add(ck);
      for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
        const ni = ci + di, nj = cj + dj, nk = key(ni, nj);
        if (!ok(ni, nj) || closed.has(nk)) continue;
        if (di && dj && (!ok(ci + di, cj) || !ok(ci, cj + dj))) continue; // no cutting corners
        const ng = g[ck] + Math.hypot(di, dj);
        if (g[nk] === undefined || ng < g[nk]) { if (g[nk] === undefined) open.push([ni, nj]); g[nk] = ng; from[nk] = ck; }
      }
    }
    return [[tx, ty]];
  }
  // Drop waypoints you can see past, so the walk looks natural.
  function smooth(room, fx, fy, pts) {
    const clear = (ax, ay, bx, by) => { const n = Math.ceil(Math.hypot(bx - ax, by - ay) / 2); for (let i = 1; i <= n; i++) if (!freeAt(room, ax + (bx - ax) * i / n, ay + (by - ay) * i / n)) return false; return true; };
    const out = []; let cx = fx, cy = fy, i = 0;
    while (i < pts.length) {
      let j = pts.length - 1;
      while (j > i && !clear(cx, cy, pts[j][0], pts[j][1])) j--;
      out.push(pts[j]); [cx, cy] = pts[j]; i = j + 1;
    }
    return out;
  }

  // ---- the narrator's answer to every click that has no puzzle behind it ----
  // room.spot -> { look, hand, talk }. A spot's own handler always wins; this fills the rest.
  const LINES = {
    'beach.west': { look: 'A goat track climbs west toward the cliffs. The goats clearly had more confidence than sense.', hand: 'You can\'t pick up a path. Walk on it, like everyone else.', talk: 'You ask the path where it goes. It goes west. It has always gone west.' },
    'beach.east': { look: 'A sandy path winds east between the dunes. Chimney smoke rises beyond them. Breakfast, possibly.', hand: 'The path is firmly attached to the island.', talk: '"Lead on," you tell the path. It waits for you to do the walking.' },
    'beach.wreck': { talk: ['rowan', 'I\'m sorry, old girl. You deserved a better captain. Or a lit lighthouse.'] },
    'beach.bottle': { talk: 'You say hello to the bottle. The note inside stays rolled up. It is not that kind of message.' },
    'beach.conch': { talk: 'You murmur into the conch. Something murmurs back, just under the sound of the sea. That is not usual for shells.' },
    'beach.sea': { talk: 'You give the sea a piece of your mind. It gives you a wet boot.' },
    'cliffs.east': { look: 'The track winds back down to the beach. Going down is quicker. Sometimes much quicker.', hand: 'You pat the path. Good path. It stays put.', talk: 'The path has heard it all before, mostly from goats.' },
    'cliffs.edge': { talk: 'You shout "HELLO!" over the edge. A second later the cliffs shout "...LO!" back. Nice to be noticed.' },
    'cliffs.sea': { hand: 'The sea is a very long way down. You can reach it from here exactly once.', talk: 'You call out to the far islands. They are too far away to be rude back.' },
    'square.west': { look: 'The lane runs west out of the village, back to the beach and what is left of your ship.', hand: 'The lane is not for sale and would not fit in your pocket.', talk: 'You ask the lane for directions. Lanes are directions. It finds the question odd.' },
    'square.south': { look: 'A cobbled road slopes south to the docks. You can smell tar, rope and yesterday\'s fish.', hand: 'The cobbles have been here three hundred years. They are not leaving with you.', talk: '"To the docks?" The road slopes on, which you take as a yes.' },
    'square.inn': { hand: 'You rap on the inn door. From inside, a woman yells that it\'s OPEN, it\'s ALWAYS open, just WALK in.', talk: 'You compliment the painted sailor on the sign. He keeps waving from inside the shark. Brave little chap.' },
    'square.shop': { hand: 'You try the latch. It works. Most shops are like that. Walk in.', talk: 'You call "Anyone home?" A voice from inside calls back, "Depends what you\'re selling!"' },
    'square.board': { talk: 'You read the decree out loud in a pompous voice. A passing villager almost smiles, then remembers who is in charge.' },
    'square.fountain': { talk: 'You ask the stone dolphin how the water is. It spits. That is a dolphin\'s whole job here.' },
    'square.castle': { hand: 'The castle is half a mile off and made of stone. Your arms are neither that long nor that strong.', talk: 'You shout up at the towers. Somewhere a guard shouts, "NO VISITORS!" He has had practice.' },
    'shop.door': { look: 'The shop door, with a little brass bell that has seen better centuries.', hand: 'You jiggle the handle. The bell goes ting. Bram doesn\'t look up; it does that all day.', talk: 'You bid the door good day. Bram raises one eyebrow. He has seen stranger customers, though not this week.' },
    'shop.book': { talk: 'You read a line aloud. Bram says, "It\'s a pamphlet, lad, not a hymn."' },
    'shop.shelf': { talk: 'You greet the shrunken coconut. It keeps its opinions to itself.' },
    'shop.fish': { hand: 'You reach for the stuffed fish. Bram clears his throat. The sign about breaking and buying was written for people like you.', talk: 'You ask the stuffed fish how it ended up here. Its expression says: slowly, and against its will.' },
    'docks.west': { look: 'The cobbled road climbs west back to the village square.', hand: 'You can\'t take the road. You can only take it somewhere.', talk: 'The road is busy being a road.' },
    'docks.shore': { look: s => flag(s, 'lit') ? 'A shore path runs south over the rocks to the lighthouse. Its beam sweeps the water again, and the gulls are furious about it.' : 'A shore path runs south over the rocks to the lighthouse. It stands dark, which is the whole trouble.', hand: 'The rocks are wet and uninterested in being held.', talk: 'You ask the path if the lighthouse keeper is in. Paths don\'t gossip.' },
    'docks.nell': { hand: ['nell', 'Hands to yourself, sailor. I\'ve thrown bigger men than you off this pier.'] },
    'docks.boat': { talk: 'You wish the ferry a good morning. It creaks at its moorings. It would like to be asked somewhere.' },
    'docks.sea': { hand: 'You trail your fingers in the harbor. Cold, oily and full of fish heads. You dry your hand on your cloak.', talk: 'You ask the sea for your ship back. It laps at the pilings and says nothing. Guilty.' },
    'lighthouse.down': { look: 'One hundred and twelve steps down. You counted on the way up, between gasps.', hand: 'The stairs can\'t come with you. Hester would notice.', talk: 'You curse the stairs under your breath. Hester says, "They can\'t hear you. I can."' },
    'lighthouse.lamp': { talk: s => flag(s, 'lit') ? 'You tell the lamp it looks magnificent. You have to say it with your eyes shut.' : 'You whisper encouragement to the lamp. It stays cold. Lamps want fire, not kind words.' },
    'lighthouse.window': { hand: 'You wipe a patch of salt off the glass with your sleeve. The view improves. Your sleeve does not.', talk: 'You fog the glass with your breath and draw a small stag in it. Hester pretends not to see.' },
    'mistshore.boat': { talk: 'You tell the boat you\'ll be right back. On this island, that sounds less sure than you meant it to.' },
    'mistshore.west': { look: 'A path slips west between dripping trees and is swallowed by the mist. It does not look lonely. It looks occupied.', hand: 'You reach into the mist. Something cold brushes your fingers. You take your hand back and count them.', talk: 'You call "Hello?" into the wood. A long way in, something calls "Hello?" back. Not in your voice.' },
    'mistshore.cave': { hand: 'You run a hand over the carved eyes. One of them is warm. You decide not to wonder why.', talk: 'You call into the grotto. Your echo comes back sounding older and better informed.' },
    'mistshore.glowcaps': { talk: 'You ask the mushrooms to glow a bit brighter. They are already doing their best.' },
    'oracle.out': { look: 'Grey daylight at the grotto mouth, and the sound of the sea being patient.', hand: 'Daylight can\'t be carried. That\'s what lanterns are for.', talk: 'You announce that you\'re leaving. The Oracle already knew.' },
    'oracle.pool': { talk: 'You ask the pool a question. It shows you your own face, looking foolish. An honest answer, if not a kind one.' },
    'clockharbor.boat': { talk: s => flag(s, 'clock') ? 'You tell your boat the time. For once on this island, you are right.' : 'You tell your boat the time. It is still wrong; nothing here has ticked in weeks.' },
    'clockharbor.tower': { hand: 'You push the tower door. It swings a little further. It was already open. Walk in.', talk: s => flag(s, 'clock') ? 'You call a thank-you up at the clock. It chimes. It was going to chime anyway, but you take it personally.' : 'You shout the time up at the clock, to be helpful. It stays at one minute to noon. Stubborn.' },
    'clockharbor.clockface': { hand: 'The clock face is forty feet up. You\'d need longer arms or a shorter tower.', talk: s => flag(s, 'clock') ? 'You ask the clock the time. It tells you, loudly, on the quarter hour, whether you ask or not.' : '"Tick," you suggest. Nothing. "Tock?" Still nothing.' },
    'clockharbor.workshop': { hand: 'You knock loudly, as instructed. From somewhere under something, a voice calls, "It\'s OPEN!"', talk: 'You shout through the keyhole. Something inside falls over.' },
    'clockharbor.folk': { hand: s => flag(s, 'clock') ? 'You offer the baker a hand with the dough. She slaps it away, cheerfully. She is six weeks behind on bread.' : 'You give the baker a gentle poke. She is as solid as a statue and slightly floury. You feel rude.', talk: s => flag(s, 'clock') ? 'You say good morning. The baker says it back at last, and adds that it is nearly afternoon.' : 'You say good morning to the baker. She has been about to answer for six weeks.' },
    'workshop.door': { look: 'The round front door, hung on a hinge Pim invented. It opens in three directions.', hand: 'You try the clever hinge. It opens the wrong way first. Pim says that\'s a feature.', talk: 'You thank the door. Pim looks pleased; he thinks his inventions deserve it.' },
    'workshop.back': { look: 'A back door, warm to the touch. Beyond it you hear a slow, heavy clanking.', hand: 'The door is warm and unlocked. Walk through; it won\'t carry you.', talk: 'You call through the door. A deep clank answers. It might be a hello.' },
    'workshop.bench': { talk: 'You greet the teapot with legs. It takes one step away from you. Sensible teapot.' },
    'clocktower.out': { look: 'The tower door, and the frozen harbor beyond it.', hand: 'The door is fine where it is.', talk: 'Your voice rings off every gear in the tower. Impressive. Pointless, but impressive.' },
    'clocktower.gear': { talk: s => flag(s, 'clock') ? 'You congratulate the great gear. It turns on, smooth and smug.' : 'You ask the great gear, very politely, to turn. Politeness has never once freed a seized gear.' },
    'clocktower.gears': { hand: 'You put a hand on a small gear and push. It pushes back with the weight of the whole tower behind it. You lose.', talk: 'You count the gears aloud and give up at sixty. They don\'t mind.' },
    'clocktower.pendulum': { hand: s => flag(s, 'clock') ? 'You hold a hand near the pendulum. It swings past with a deep whoosh, the weight of a cart behind it. You keep the hand.' : 'You give the pendulum a shove. It swings once, sighs and hangs still again. The trouble is higher up.', talk: s => flag(s, 'clock') ? 'You say "tick" in time with it. It says "TOCK". You are a duet.' : 'You say "tick" for it. It appreciates the gesture and does nothing.' },
    'sentbase.boat': { talk: 'You tell the boat to wait here. It was going to anyway.' },
    'sentbase.left': { talk: 'You ask the left stair if it is safe. Stairs don\'t answer. The statues do, and one of them lies.' },
    'sentbase.right': { talk: 'You ask the right stair if it is safe. Wrong thing to ask. Try something with a face.' },
    'sentbase.kelp': { talk: 'You address the kelp. It lies there, cold and wet, like a handshake you regret.' },
    'sentbase.plaque': { hand: 'You trace the carved letters. Whoever cut them wanted them read for a thousand years.', talk: 'You read the plaque aloud. Both statues listen as if they had not heard it ten thousand times.' },
    'aerie.down': { look: 'The stair winds back down into the cloud. You can\'t see the bottom, which is a small mercy.', hand: 'You grip the rock beside the stair. Good. Keep doing that on the way down.', talk: 'You tell the stair you\'ll be careful. The wind laughs at you.' },
    'aerie.nest': { hand: 'You test a branch of the nest. It is a whole tree, and it belongs to someone much larger than you.', talk: 'You say "nice place" to the nest. Above you, a shadow the size of a barn turns to listen.' },
    'aerie.feathers': { talk: 'You admire the feathers out loud. Flattery gets you nowhere with feathers. Try the owner.' },
    'aerie.roc': { hand: 'You reach a hand toward a bird with a beak the size of a rowboat. She tilts her head. You put the hand back where it is safe.' },
    'reef.west': { look: 'Pink sand curves west toward a great coral arch and the tide pools under it.', hand: 'You scoop a handful of pink sand. It runs through your fingers like an hourglass in a hurry.', talk: 'Your voice carries a long way over the flat sand. Nobody answers. Nobody dry, anyway.' },
    'reef.boat': { talk: 'You tell the boat it has done well. It rocks in the shallows, pleased with itself.' },
    'reef.lagoon': { hand: 'You dabble your fingers in the lagoon. A shadow turns toward them, quickly. You stop dabbling.' },
    'reef.pool': { hand: 'You offer the starfish a finger. It ignores you, slowly, the way starfish do everything.', talk: 'You wish the starfish a good day. It is already having one.' },
    'inn.out': { look: 'The inn door, and beyond it the square in the grey light.', hand: 'You put a hand on the latch. Marla calls, "Mind the step!" There is no step. She says it to everyone.', talk: 'You say your goodbyes to the door. Marla says, "It\'s a door, love."' },
    'inn.jar': { talk: 'You ask the pickles how hot they really are. One of them seems to be glowing. That is your answer.' },
    'inn.fire': { hand: 'You warm your hands at the fire. For a moment you are not a shipwrecked prince, only a warm one.', talk: 'You tell the painted fish it looks very large. The old sailor mutters, "It was bigger."' },
    'inn.patrons': { hand: 'You straighten a breadstick mast for the shipbuilder. He moves it back without looking at you.', talk: 'You wish the old sailor good health. He snores at you, cordially.' },
    'mistwood.east': { look: 'The path back east, toward grey light and the sound of surf. It looks wonderful.', hand: 'The mist slides between your fingers. It feels like wet wool.', talk: 'You say "I\'m going now," loudly, for the benefit of anything listening.' },
    'mistwood.web': { talk: 'You compliment the web. From behind it comes a soft, dry voice: "One does one\'s best, dear."' },
    'mistwood.trees': { hand: 'You touch the bark. It is damp and cold, and for a moment you could swear it leaned toward your hand.', talk: 'You ask the trees the way out. One of them creaks. You choose to believe that was the wind.' },
    'mistwood.stinkhorn': { talk: 'You open your mouth to speak to the stinkhorn and regret breathing in.' },
    'gearworks.west': { look: 'The door back to Pim\'s workshop. It looks cool and quiet in there.', hand: 'The latch is warm. Everything in here is warm.', talk: 'You shout to Pim through the door. He shouts back something about sprockets.' },
    'gearworks.forge': { talk: s => flag(s, 'clock') ? 'You thank the forge. It roars. Anvil nods, as if the two of them had discussed you.' : 'You ask the forge to light itself. It has been asked before, by better tinkers than you.' },
    'gearworks.bellows': { hand: 'You lean on the bellows handle with all your weight. It moves an inch. Anvil does this all day with one hand.', talk: 'You say "puff" to the bellows. Anvil turns his great head and looks at you for a long moment.' },
    'ledge.down': { look: 'The stair down to the foot of the spire. It looks longer than it did coming up.', hand: 'You hold the rock wall. Wise. The other side of the stair is sky.', talk: 'You tell the stair it is very steep. It knows.' },
    'ledge.up': { hand: 'You test the first step with your hand. Solid. The steps are fine; the trouble is whatever is standing on them.', talk: 'You call up the stair. A long way above, something large shifts in its nest.' },
    'ledge.goatrock': { hand: 'You scratch the goat between the horns. He allows it, because of the bun.', talk: 'You say "Maa" to the goat. He says "Maa" back. You have no idea what the two of you just agreed to.' },
    'ledge.drop': { hand: 'You hold a hand out over the drop. The wind tries to take it. You keep the hand.', talk: 'You shout into the drop. You never hear it land.' },
    'tidepools.east': { look: 'The pink sand of the Coral Strand lies back to the east.', hand: 'Wet sand. It does what wet sand does.', talk: 'You hum a little as you look east. An anemone closes. Everyone\'s a critic.' },
    'tidepools.seaglass': { talk: 'You tell the sea glass it is pretty. It is. It was a bottle once, so it has come up in the world.' },
    'tidepools.pools': { hand: 'You dip a finger in. A tiny crab pinches it, raises both claws in triumph and retires undefeated.', talk: 'You greet the fish. They scatter, regroup and stare. You are the most interesting thing to happen here all year.' },
    'tidepools.arch': { hand: 'You lay a palm on the arch as a wave booms through. You feel it in your teeth.', talk: 'You shout under the arch. The echo is so good you do it twice more.' },
    'corridor.down': { look: 'The stairs back down to the cellar, and the guard who is so good at sleeping.', hand: 'The stairs are part of the castle. Stealing a castle takes more planning.', talk: 'You whisper down the stairs. A snore whispers back.' },
    'corridor.kitchen': { hand: 'You push the kitchen door. It swings easily on greased hinges; cooks have their hands full.', talk: 'You call "Hello?" at the door. Inside, someone yells, "If that\'s the pastry boy, you\'re LATE!"' },
    'corridor.study': { hand: s => flag(s, 'hound') ? 'You try the silver lock. It is a good lock. It wants its own key, and the hound is past caring who has it.' : 'You rattle the silver lock. It doesn\'t give. Behind you, something large stops breathing in order to listen.', talk: 'You knock. As promised on the brass plate, you regret it at once, though nothing happens.' },
    'corridor.arch': { look: 'An archway into a long gallery. Portraits of dead kings line it, all looking down their noses.', hand: 'The arch is holding up the ceiling. Leave it to its work.', talk: 'Your whisper runs down the gallery and comes back sounding guilty.' },
    'kitchen.out': { look: 'The door back to the servants\' hall.', hand: 'The door swings both ways, so that cooks can kick it open. Walk through.', talk: 'You say "Coming through!" the way servants do. Nobody looks up. Perfect.' },
    'kitchen.cake': { talk: 'You tell the little sugar Varrick what you think of him. Bertha, behind you, says, "Hear, hear."' },
    'kitchen.hearth': { hand: 'You reach for a bit of crackling. The spit-boy raps your knuckles with a ladle without turning round.', talk: 'You tell the boar it smells magnificent. It is past caring, but it\'s true.' },
    'kitchen.pots': { hand: 'You lift a lid. Soup. You put the lid back. Bertha is watching you over her shoulder.', talk: 'You say "Looks delicious" to a pot. A kitchen maid giggles and is glared at.' },
    'study.out': { look: 'The black door, from the inside. It is no friendlier.', hand: 'The door opens from this side without a key. Varrick only worries about people getting in.', talk: 'You listen at the door instead of talking to it. Wise. The hall outside is quiet.' },
    'study.desk': { talk: 'You ask the desk what it knows. Desks keep secrets until somebody opens their drawers.' },
    'study.books': { hand: 'You pull out "On Persuasion." It purrs. You push it back and wipe your hand on your cloak.', talk: 'You read a title aloud and the candles dip. You stop reading titles aloud.' },
    'study.portrait': { hand: 'You straighten the portrait. It was already straight. You only wanted to check he wasn\'t behind it.', talk: 'You tell the portrait it will never wear that crown. The painted eyes follow you. Probably the light.' },
    'gallery.back': { look: 'The archway back to the servants\' hall.', hand: 'The arch has stood for five hundred years without your help.', talk: 'Your voice carries horribly in here. You say nothing further.' },
    'gallery.doors': { hand: 'You ease a door open an inch. Wedding music, lilies, and a great many guards. You ease it shut.', talk: 'You clear your throat at the doors. On the far side, a herald clears his, louder.' },
    'gallery.guards': { hand: 'You raise a friendly hand toward the guards. Two halberds lower themselves an inch. You scratch your ear instead.' },
    'gallery.kings': { hand: 'You touch the frame of King Aldous\'s portrait. Fresh dust. Nobody has cleaned in here since he took to his bed.', talk: ['rowan', 'Your Majesty. I mean to wake you, if I can. And then, with your leave, to ask you something.'] },
    'tunnel.back': { look: 'The way back out to the cliffs. You can smell the sea from here.', hand: 'The rock is wet and cold. So are you.', talk: 'You call back down the tunnel. Your own voice returns, sounding as if it wants to leave.' },
    'tunnel.stairs': { look: 'Steps cut into the rock, worn hollow by generations of smugglers carrying things that weren\'t theirs.', hand: 'The steps are slick. You\'ll want both feet on them, not a hand.', talk: 'You whisper up the stairs. Somewhere above, a barrel drips.' },
    'tunnel.scrawl': { hand: 'You rub at the scratches. They are a hundred years deep. Grumbo\'s mum meant it.', talk: 'You read it aloud in two voices. It is funnier that way, and nobody is here to judge.' },
    'tunnel.chasm': { talk: 'You say "hello" into the chasm. It keeps the word. No echo comes back at all.' },
    'cellar.back': { look: 'The low mouth of the smugglers\' tunnel, hidden behind the barrels.', hand: 'You run a hand round the opening. Well made. Smugglers take pride in their doors.', talk: 'You say nothing, very quietly. The guard snores on.' },
    'cellar.stairs': { look: 'Stone stairs up into the castle proper. Torchlight flickers at the top.', hand: 'The stairs stay where they are.', talk: 'You whisper "up we go." The guard mumbles, "five more minutes."' },
    'cellar.barrels': { talk: 'You ask a barrel what vintage it is. It gurgles. A good year, then.' },
    'cellar.stone': { talk: 'You whisper a few friendly words to the stone. Stones are patient listeners. This one wants fingers, though.' },
    'cellar.keys': { talk: 'You ask the keys, in a whisper, to come quietly. Keys never come quietly. That is the whole difficulty.' },
    'hall.down': { look: 'The great doors back to the gallery. A long way to run, if it comes to running.', hand: 'You keep a hand near the door. It is good to know where the door is.', talk: 'You mutter "steady now" to yourself. A guest in a feathered hat says "Quite."' },
    'hall.orla': { hand: 'You reach for the captain\'s arm. Her hand is on her sword hilt before yours has moved an inch. You bow instead.' },
    'hall.altar': { hand: 'You straighten a lily. Somebody ought to enjoy this wedding, and it may as well be the flowers.', talk: 'You say "I object" under your breath, to practise. It sounds better than you expected.' },
    'tower.down': { look: 'The stair spirals down and down. Every step of it felt like ten on the way up.', hand: 'You grip the cold iron rail. The tower hums under your hand like a struck bell.', talk: 'Your voice goes down the stairwell and does not seem keen to come back.' },
    'tower.crab': { talk: 'You ask the crab how it feels. He clicks both claws. It is the rudest thing a crab can say, and you still enjoy it.' },
    'tower.book': { talk: 'You read half a line of the spellbook aloud and your tongue goes numb. You close your mouth. Then, to be safe, the book.' }
  };
  // People and creatures are never "it": a wrong item offered to one of them gets a polite refusal instead.
  const PEOPLE = new Set(['bram', 'marla', 'fennick', 'nell', 'sibyl', 'oracle', 'hester', 'nerissa', 'bertha', 'pim', 'fishmonger', 'guards', 'guard', 'roc', 'chick', 'anvil', 'raven', 'elowen', 'varrick', 'king', 'orla', 'goat', 'goatrock', 'hound', 'weft', 'octopus', 'granite', 'basalt', 'goggle', 'lugs', 'snoot', 'lick', 'grabby', 'crab', 'folk', 'patrons']);
  const cap = x => x[0].toUpperCase() + x.slice(1);
  const NOPE = [(w, i) => `You hold out the ${i}. ${cap(w)} looks at it, then at you, and waits for an explanation you don't have.`, (w, i) => `You offer the ${i}. ${cap(w)} has no use for it, and makes that clear without a word.`, (w, i) => `The ${i} does not impress ${w}. You put it away with what dignity you can.`, (w, i) => `You show ${w} the ${i}. Wrong gift, wrong moment, possibly both.`];
  const notForYou = (sp, item) => { const w = /^[A-Z]/.test(sp.name) ? sp.name : 'the ' + sp.name.replace(/^the /, ''); return NOPE[(sp.id.length + item.length) % NOPE.length](w, ITEMS[item].name.toLowerCase()); };
  // Clicking an item on the wrong thing: each item refuses in its own way.
  const MISUSE = {
    ring: 'You show off your signet ring. It is admired by nobody.',
    bottle: 'You wave the bottle about. The note inside rattles. Nothing else happens.',
    conch: 'You hold the conch up to it. The conch whispers about someone else entirely.',
    glowcap: 'You light it up a soft green. It looks much the same, only greener.',
    whistle: 'You raise the whistle, then lower it. The tune doesn\'t belong here.',
    oilcan: 'You offer a drop of oil. It doesn\'t squeak, so it doesn\'t need any.',
    emptylantern: 'An empty lantern lights nothing and impresses no one.',
    bun: 'You are not wasting one of Marla\'s buns on that.',
    thread: 'The silk is far too fine to waste on that.',
    songsheet: 'You hum a bar of the lullaby at it. It has no teeth, and it does not get sleepy.',
    keys: 'You try each key in turn. None of them fits, since there is no lock.',
    coin: 'You offer the coin. It can\'t be bought. Few things worth having can.',
    tabard: 'You flap the tabard at it. A disguise only works on things with eyes and a short memory.',
    prism: 'A rainbow skitters across it. Pretty. Useless, but pretty.',
    rattler: 'You are NOT winding that here. You value your ears.',
    stinkhorn: 'You wave the stinkhorn at it. Only you suffer.',
    pickle: 'The pickle is wasted on that. It wants a mouth, and a brave one.',
    kelp: 'You drape the kelp over it. Now it is wet. You take the kelp back.',
    seaglass: 'The sea glass glints at it. Neither of them is moved.',
    parchment: 'You could write it a letter, but it can\'t read.',
    reply: 'Elowen\'s letter is for your eyes, and perhaps one honest captain\'s. Not for that.',
    ribbon: 'You are not tying Elowen\'s ribbon on that.',
    lantern: 'The ember\'s light falls on it. It looks warmer and is otherwise unchanged.',
    fish: 'You offer the fish. It is not hungry, or not for fish.',
    feather: 'The feather glows on, unbothered. Whatever that is, it isn\'t under a spell.',
    mirror: 'The mirror shell shows it its own reflection. It had no idea. It has no opinion either.',
    guide: 'You look it up in the guide. The guide has nothing to say about that.',
    letter: 'You keep Varrick\'s letter folded. It is evidence, and you only get to show it once.'
  };
  const DEFAULTS = {
    look: 'Nothing special about it.',
    hand: 'You can\'t do anything with that.',
    talk: 'It doesn\'t have much to say.',
    item: 'That doesn\'t do anything.'
  };

  const spotsIn = (s, room) => ROOMS[room].spots.filter(sp => !(sp.gone && sp.gone(s)));
  const findSpot = (s, id) => spotsIn(s, s.room).find(sp => sp.id === id);
  // Smallest spot under the point wins, so small objects beat big backgrounds.
  const hitSpot = (s, x, y, slop) => {
    const hits = spotsIn(s, s.room).filter(sp => x >= sp.rect[0] && x < sp.rect[0] + sp.rect[2] && y >= sp.rect[1] && y < sp.rect[1] + sp.rect[3]);
    hits.sort((a, b) => a.rect[2] * a.rect[3] - b.rect[2] * b.rect[3]);
    if (hits[0] || !slop) return hits[0] || null;
    // A fingertip covers small things: with slop, the nearest small hotspot within reach counts. Never the sea.
    const gap = sp => Math.hypot(Math.max(sp.rect[0] - x, 0, x - sp.rect[0] - sp.rect[2]), Math.max(sp.rect[1] - y, 0, y - sp.rect[1] - sp.rect[3]));
    const near = spotsIn(s, s.room).filter(sp => sp.id !== 'sea' && Math.min(sp.rect[2], sp.rect[3]) < 40 && gap(sp) <= slop).sort((a, b) => gap(a) - gap(b));
    return near[0] || null;
  };

  // Apply a verb to a hotspot. Mutates s.
  // Every way to die, with a title for the death album. Matched on a phrase from the death text.
  const DEATHS = [
    ['refreshing swim', 'Lost at Sea'], ['turquoise lagoon', 'Lagoon Lunch'], ['Tide Wardens are small', 'Five Against One'],
    ['pitch-black tunnel', 'Mind the Gap'], ['climb down the cliff', 'A Better Look'], ['coins from the fountain', 'Wishing Well Robber'],
    ['pretty light', 'Follow the Light'], ['touch the turning gear', 'Gear Trouble'], ['pat the chick', 'Bird Food'],
    ['The chick shrieks', 'Feather Thief'], ['touch the spider', 'Lunch Introduces Itself'], ['pluck a strand', 'Stuck on You'],
    ['reach into the Great Forge', 'Hot Hands'], ['shove the goat', 'Goat 1, You 0'], ['pat the hound', 'Bad Dog'],
    ['wave it at the hound', 'Hound Offended'], ['doors of the Great Hall', 'Uninvited Guest'], ['how deep it goes', 'Deep Thoughts'],
    ['you say politely', 'Polite to a Fault'], ['friendly shake', 'Wakey Wakey'], ['I object!', 'Objection Overruled'],
    ['punch the groom', 'Wedding Crasher'], ['wave the letter at Varrick', 'What Letter?'], ['talk about this', 'Negotiations Fail'],
    ['charge Varrick', 'Sea Urchin'], ['hold it up at Varrick', 'Wrong Prop'], ['slip past the hound', 'Tiptoe Fail'],
    ['stair. Halfway up', 'The Wrong Stair'], ['painted plaster over nothing', 'Leap of Logic'], ['stride into the unmarked passage', 'A Short Drop']
  ];
  const deathTitle = text => { const d = DEATHS.find(([k]) => text.includes(k)); return d ? d[1] : null; };

  function act(s, spotId, verb, item) {
    const sp = findSpot(s, spotId);
    if (!sp) return say(DEFAULTS[verb] || '');
    if (verb === 'item' && !has(s, item)) return say(DEFAULTS.item);
    if (verb === 'item' && item === 'compass') return { map: true };
    let r = null;
    const h = sp[verb];
    if (typeof h === 'function') r = h(s, item);
    if (!r && verb === 'walk' && sp.exit) r = { go: sp.exit };
    if (!r && verb === 'item') r = say(PEOPLE.has(sp.id) ? notForYou(sp, item) : MISUSE[item] || DEFAULTS.item);
    if (!r && verb !== 'walk') { const l = (LINES[s.room + '.' + sp.id] || {})[verb]; r = say((typeof l === 'function' ? l(s) : l) || DEFAULTS[verb]); }
    return r || {};
  }

  // One tap: what a plain tap on a thing should do. Walking keeps its meaning wherever it has one (doors, paths, the sea).
  // Where it has none, take the first of Talk and Hand that gets something done, never one that warns or kills; failing that, Look.
  const copy = s => JSON.parse(JSON.stringify(s));
  const useful = (s, id, v) => {
    const c = copy(s), r = act(c, id, v);
    if (r.die || Object.keys(c.flags).some(k => k.startsWith('warn_') && !s.flags[k])) return false;
    return !!(r.go || r.choose || r.win || r.map) || JSON.stringify(c) !== JSON.stringify(s);
  };
  function smartVerb(s, id) {
    if (Object.keys(act(copy(s), id, 'walk')).length) return 'walk';
    return (PEOPLE.has(id) ? ['talk', 'hand'] : ['hand', 'talk']).find(v => useful(s, id, v)) || 'look';
  }

  function choose(s, id, opt) {
    if (id.startsWith('talk_')) {
      const who = id.slice(5);
      if (opt === 'bye') return {};
      const topic = TALKS[who].topics(s).filter(Boolean).find(x => x[0] === opt);
      if (!topic) return {};
      let r = topic[2](s); if (Array.isArray(r)) r = { say: r };
      if (!r.go && !r.die && !r.win) r.choose = openTalk(s, who).choose;
      return r;
    }
    return CHOICES[id] ? CHOICES[id](s, opt) : {};
  }

  // The magic map works from any outdoor screen.
  function canSail(s) { return flag(s, 'compass') && !!ROOMS[s.room].outdoors; }
  function travel(s, isle, stop) {
    if (!ISLES[isle]) return {};
    const go = isle === 'crown' && STOPS[stop] || ISLES[isle];
    if (!canSail(s)) return say(flag(s, 'compass') ? 'The map\'s ink won\'t move indoors. It needs open sky.' : 'You don\'t have a map.');
    if (s.room === go.to) return say('You\'re already here.');
    return { say: ['You touch ' + ISLES[isle].name + ' on the magic map. The ink swirls like a whirlpool, the world tilts, and...'], go };
  }
  // Points found and points there are, isle by isle, for the sea chart and the ending.
  const tally = s => Object.fromEntries(Object.entries(PTS_AT).map(([isle, keys]) => [isle, Object.entries(keys).reduce((a, [k, n]) => [a[0] + (flag(s, 'pts_' + k) ? n : 0), a[1] + n], [0, 0])]));

  // Games saved before the ferry was retired: if Bram already has your bottle, you have his map.
  function migrate(s) { if (flag(s, 'traded') && !has(s, 'compass')) { lose(s, 'token'); gain(s, 'compass'); set(s, 'compass'); } s.inv = s.inv.filter(i => ITEMS[i]); return s; }
  function enter(s, go) {
    migrate(s);
    s.room = go.to; [s.x, s.y] = nearestFree(go.to, go.x, go.y);
    for (const k of Object.keys(s.flags)) if (k.startsWith('warn_')) delete s.flags[k];
    if (flag(s, 'note_sent') && ROOMS[go.to].isle !== 'crown') set(s, 'note_away');
    set(s, 'visited_' + ROOMS[go.to].isle);
    const e = ROOMS[go.to].enter;
    return e ? e(s) : null;
  }


  // =====================================================================================
  // THE CHECKERED ISLE and THE ISLE OF THORNS: two optional isles and the champion's story.
  // Chalk and a poppy settle two queens; their pawn gives up his shield; the shield passes the stone
  // archer; Bram's shears cut one winter rose; the rose brings Wren; Wren breaks the curse on Lord Briar.
  // =====================================================================================
  Object.assign(ITEMS, {
    poppy: { name: 'Red poppy', desc: 'A poppy from the Checkered Isle, as red as a thing can be. On that island, red is a matter of state.' },
    chalk: { name: 'Chalk stone', desc: 'A lump of chalk from the Checkered Isle, white all the way through. It leaves your fingers dusty.' },
    lace: { name: 'Queen\'s lace', desc: 'A collar of lace from the White Queen, fine as frost on a window. She called it "a trifle." It is the finest thing you have ever held.' },
    shield: { name: 'Pawn\'s buckler', desc: 'A small round shield, dented by forty years of standing in the front rank. It has stopped worse than you are likely to meet. Probably.' },
    shears: { name: 'Garden shears', desc: 'Bram\'s garden shears, sharp enough to cut a thought in half. He wants them back, eventually, in the way Bram wants everything back.' },
    rose: { name: 'Winter rose', desc: 'A white rose from the walled garden on the Isle of Thorns, with frost on its petals that does not melt. Roses like this grew in one garden only.' },
    crest: { name: 'Champion\'s crest', desc: 'A silver badge with a briar rose on it: the crest of the King\'s Champion. Every guard in Tidewater Castle swore an oath to the man who wore it.' }
  });
  Object.assign(ISLES, {
    checker: { name: 'The Checkered Isle', to: 'checker', x: 160, y: 184 },
    thorns: { name: 'Isle of Thorns', to: 'thorngate', x: 36, y: 182 }
  });
  const queensLeft = s => !(flag(s, 'q_red') && flag(s, 'q_white'));
  const QUEEN_DONE = ['The two queens look at one another across the board for a long moment.', ['redqueen', 'I believe, madam, it is my move.'], ['whitequeen', 'I believe, madam, it has been for some time. Do get on with it.'], 'A red knight slides forward with a sound like a millstone. After forty years, the game is on again. At the back of the board, a small pawn gives a cheer.'];

  TALKS.redqueen = { prompt: 'Ask the Red Queen about...', topics: s => [
    ['game', 'Whose move is it?', s => flag(s, 'q_red') ? L('redqueen', 'Mine, and I have taken it. Kindly do not distract me. I am three moves from something devastating.') : L('redqueen', 'MINE. It has been mine for forty years. I shall move when I am in the mood, and I am never in the mood, because of all this RED.')],
    ['red', 'You don\'t care for red?', s => flag(s, 'q_red') ? L('redqueen', 'I keep your stone on the arm of my throne. When the red becomes too much, I look at it and breathe.') : L('redqueen', 'Red throne. Red gown. Red squares. Red herrings for supper. If one more red thing is put in front of me I shall not answer for my knights.', 'What I would give for something plain. Something pale. Something with no opinion.')],
    ['white', 'And the White Queen?', () => L('redqueen', 'A draught in a dress. She has all the white in the world and does nothing with it but complain.')]
  ] };
  TALKS.whitequeen = { prompt: 'Ask the White Queen about...', topics: s => [
    ['game', 'Whose move is it?', s => flag(s, 'q_white') ? L('whitequeen', 'Hers, then mine, then hers. It is all coming back to me. I had forgotten how much I enjoy winning.') : L('whitequeen', 'Hers. It has been hers since before my rooks were clipped. I gave up waiting and took up sighing instead.')],
    ['white', 'You don\'t care for white?', s => flag(s, 'q_white') ? L('whitequeen', 'I wear your flower. It is the only thing on my side of the board that looks alive.') : L('whitequeen', 'White throne, white gown, white squares, white bread with no butter. I am fading, young man. I can feel myself fading.', 'One spot of colour. One warm, loud, unmannerly spot of colour. That is all I ask.')],
    ['pawn', 'Who is the pawn at the back?', () => L('whitequeen', 'One of mine. One square from the far rank these forty years, poor thing. He cannot move until she does, and she will not.')]
  ] };
  TALKS.beast = { prompt: 'Ask the Beast about...', topics: s => [
    ['who', 'Who are you?', () => L('beast', 'I was Aldric Briar, Champion to King Aldous. I stood at his right hand for twenty years.', 'Now I am what you see. Keep your distance. I am not always master of it.')],
    ['curse', 'Who did this to you?', () => L('beast', 'The Steward. The day he took his chain of office I told the king what I thought of him. That night I woke here, like this, with a stone archer set to keep the world out.', 'He laughed as he did it. "Until one who knew you as you were knows you as you are," he said. Nobody comes here. That is the joke.')],
    ['wren', 'Did anyone know you well?', s => { set(s, 'beast_trust'); pts(s, 'btrust', 3); return L('beast', 'The gardener\'s girl at the castle. Wren. She was a child when I planted these roses, and I taught her to prune them. White winter roses. They grow nowhere else.', 'If she saw one, she would know where it came from. Take her one. Cut it clean, with a blade, or the bush will take your hand for it.'); }],
    ['king', 'The king is not dying. He is enchanted.', () => L('beast', 'I knew it. Aldous never had a sick day in his life. Find proof, and find Captain Orla. She was my lieutenant. She will listen to the truth if it comes from someone she trusts.')]
  ] };
  TALKS.briar = { prompt: 'Ask Lord Briar about...', topics: s => [
    ['orla', 'Will Captain Orla listen to me?', () => L('briar', 'To a stranger, no. To my crest, yes. Show it to her and she will hear you out. I trained her myself; she has been waiting three years for an order she can believe in.')],
    ['varrick', 'How do I fight Varrick?', () => L('briar', 'Not with a sword. I tried. His power is all in that black pearl, and it does not like to see itself. Whatever he throws at you, give it back to him.')],
    ['wren', 'And Wren?', () => L('briar', 'She says the roses want cutting back and that I have let the place go. She is right on both counts. We have three years of gardening to catch up on.')]
  ] };
  TALKS.wren = { prompt: 'Ask Wren about...', topics: s => [
    ['self', 'Do you work at the castle?', () => L('wren', 'I did. My father kept the castle gardens and I kept them after him. Then the Steward said my roses were "not ordered" and had them dug up. I sell herbs in the square now.')],
    ['roses', 'What roses were they?', () => L('wren', 'White winter roses. They bloom in the frost. Lord Briar brought the first cutting from his own garden on the Isle of Thorns and showed me how to prune it, when I was no taller than the watering can.', 'I would know one anywhere. There are none left now. Not one.')],
    ['briar', 'What became of Lord Briar?', s => flag(s, 'met_beast') ? L('wren', 'You have been to Thorns? Nobody goes there. They say a monster keeps the garden now.', 'If you had one of those roses I would believe anything you told me.') : L('wren', 'Vanished, three years ago, the night after he quarrelled with the Steward. The best man in the kingdom, and nobody even looked for him. Nobody dared.')]
  ] };

  ROOMS.checker = {
    outdoors: true, name: 'The Checkered Isle', isle: 'checker', scale: [128, 0.7, 194, 1.04],
    walk: [14, 128, 306, 194],
    enter: s => once(s, 'seen_checker', ['The map sets you down on a beach that stops being a beach quite suddenly. Beyond the sand lies a chessboard the size of a village green, all red and white marble.', 'Two queens stand by their thrones, glaring at one another across it. Neither of them, by the look of the dust, has moved in years.']),
    spots: [
      { id: 'sea', name: 'the sea', rect: [118, 52, 84, 16], look: () => say('A strip of blue between the hedges. From here even the sea looks as if it is waiting for somebody to move.'), hand: () => say('The sea is on the far side of a chessboard, two queens and forty years of bad feeling.'), talk: () => say('You wish the sea good day. It, at least, keeps moving.') },
      { id: 'topiary', name: 'topiary', rect: [0, 18, 320, 44], look: () => say('Hedges clipped into knights and rooks, each as tall as a house. Somebody loves this game very much, or did once.'), hand: () => say('You rustle a rook. A sparrow flies out, scolds you, and flies back in.'), talk: () => say('You say "check" to a hedge knight. It does not resign.') },
      { id: 'board', name: 'chessboard', rect: [60, 84, 200, 50], look: s => say(queensLeft(s) ? 'Red and white marble squares, each the size of a bed. The dust lies thick on all of them. No piece has crossed this board in a very long time.' : 'The game is under way again. Stone knights grind across the squares, and both queens are leaning forward in their thrones.'), hand: () => say('You polish a square with your sleeve. Underneath the dust it is white. Or red. One of those.'), talk: () => say('You announce "pawn to king four," hopefully. Nothing moves. You are not a queen.') },
      { id: 'redthrone', name: 'red throne', rect: [26, 54, 28, 44], look: () => say('A throne of red velvet and gilt on a red dais. The cushion has been sat in so long it has given up springing back.'), hand: () => say('You are a prince, but not of this board. You leave the throne alone.'), talk: () => say('The throne has heard forty years of royal complaints and is not taking new ones.') },
      { id: 'whitethrone', name: 'white throne', rect: [266, 54, 28, 44], look: () => say('A throne carved of something white and cold, on a white dais. It looks exactly as comfortable as a snowdrift.'), hand: () => say('You touch the arm of the white throne. Cold. You begin to see her point.'), talk: () => say('You murmur something polite to the furniture. It is that sort of island.') },
      {
        id: 'poppies', name: 'poppies', rect: [0, 156, 76, 44], at: [70, 184], gone: s => flag(s, 'got_poppy'),
        look: () => say('A patch of poppies, red as a shout, growing in the sand as if they had every right to.'),
        hand: s => { set(s, 'got_poppy'); gain(s, 'poppy'); return say('You pick the brightest poppy. It is the loudest thing on the island that is not a queen.'); },
        talk: () => say('You say hello to the poppies. They nod. That is the wind, but you take it kindly.')
      },
      {
        id: 'chalk', name: 'chalk stones', rect: [252, 164, 62, 30], at: [246, 186], gone: s => flag(s, 'got_chalk'),
        look: () => say('A tumble of white stones. Chalk, by the look of the dust they leave on the sand.'),
        hand: s => { set(s, 'got_chalk'); gain(s, 'chalk'); return say('You pick up a lump of chalk. It is as white and plain as a stone can be, and it gets on everything.'); },
        talk: () => say('You ask the stones if they are chalk. They leave a white mark on your boot by way of answer.')
      },
      {
        id: 'redqueen', name: 'the Red Queen', rect: [56, 78, 28, 48], at: [92, 134],
        look: s => say(flag(s, 'q_red') ? 'The Red Queen, studying the board with the smile of a woman who has remembered she is good at this.' : 'The Red Queen: crimson from crown to hem, arms folded, chin up, and not moving, on principle.'),
        hand: () => say('One does not touch a queen. One especially does not touch this queen.'),
        talk: s => openTalk(s, 'redqueen', flag(s, 'met_red') ? null : (set(s, 'met_red'), L('redqueen', 'A pawn out of uniform! State your square and your business, and do it without the colour red.'))),
        item: (s, i) => {
          if (i === 'poppy') return brink(s, 'redq', 'You hold out the poppy. The Red Queen goes very still. Behind her, two stone knights turn their heads toward you with a grinding sound.\n\n"Is that," she says quietly, "RED?" You put the poppy behind your back. That was close.', 'You present the Red Queen with a flower. A red flower. More RED.\n\nShe does not scream. She only points. Her knights are stone, and very heavy, and they take the short way across the board, which is over you.');
          if (i !== 'chalk') return null;
          lose(s, 'chalk'); set(s, 'q_red'); pts(s, 'q_red', 4);
          return say('You offer the Red Queen the lump of chalk. She takes it between finger and thumb and holds it up to the light.', ['redqueen', 'White. Plain, dull, honest white, with no opinion about anything. Oh, that is restful. I could look at this all day.'], ...(queensLeft(s) ? [['redqueen', 'I feel almost well enough to move. Almost. If only she would stop sighing.']] : QUEEN_DONE));
        }
      },
      {
        id: 'whitequeen', name: 'the White Queen', rect: [236, 78, 28, 48], at: [228, 134],
        look: s => say(flag(s, 'q_white') ? 'The White Queen, a red poppy pinned at her collar, looking ten years younger and twice as dangerous.' : 'The White Queen: ivory from crown to hem, pale as milk, and sighing at intervals like a kettle going off the boil.'),
        hand: () => say('You offer your arm. She looks at it as if it were a fish. One does not touch a queen.'),
        talk: s => openTalk(s, 'whitequeen', flag(s, 'met_white') ? null : (set(s, 'met_white'), L('whitequeen', 'Oh. A visitor. How nice. You will forgive me if I do not get up; I have not the colour for it.'))),
        item: (s, i) => {
          if (i === 'chalk') return say(['whitequeen', 'White. You have brought me something white. Young man, look around you.'], 'She sighs so long that a rook loses a leaf.');
          if (i !== 'poppy') return null;
          lose(s, 'poppy'); set(s, 'q_white'); pts(s, 'q_white', 4); gain(s, 'lace');
          return say('You offer the White Queen the poppy. For a moment she only stares at it. Then two spots of pink appear in her cheeks.', ['whitequeen', 'Colour! Loud, warm, unmannerly colour! Pin it here. No, here. Oh, I feel positively vulgar.'], ['whitequeen', 'You must have something for it. Take my collar. It is only lace, and it is white, and I never want to see it again.'], ...(queensLeft(s) ? ['You now have a collar of queen\'s lace. Across the board, the Red Queen pretends not to have noticed any of this.'] : QUEEN_DONE));
        }
      },
      {
        id: 'pawn', name: 'pawn', rect: [150, 66, 20, 26], at: [160, 132],
        look: s => say(flag(s, 'got_shield') ? 'Sir Pawn that was, now a knight, standing very straight on the far rank and trying not to grin.' : 'A short, stout pawn in a round helmet, one square from the far rank. He has the look of a man who has been next in line for forty years.'),
        hand: () => say('You give the pawn an encouraging pat on the helmet. It rings like a small bell.'),
        talk: s => {
          if (queensLeft(s)) return say(['pawn', 'One square, sir. One square from the back rank, and a pawn who gets there is made a knight. Forty years I have looked at that square.'], ['pawn', 'But I can\'t move till Her Majesty moves, and Her Majesty won\'t move till the other Her Majesty moves. If someone could only cheer the pair of them up.']);
          if (flag(s, 'got_shield')) return say(['pawn', 'Sir Pawn, they call me now. I keep looking round for whoever they mean.']);
          set(s, 'got_shield'); gain(s, 'shield'); pts(s, 'shield', 4);
          return say('The board shudders. The little pawn takes one step, onto the far rank. Both queens incline their heads, a trumpet sounds from nowhere in particular, and he is a pawn no longer.', ['pawn', 'A knight! Me! Sir, I don\'t know how you did it and I shan\'t ask.'], ['pawn', 'Knights carry lances, so I shan\'t want the old buckler. You have it. It has stopped arrows, swords and one very determined goose.'], 'You now have the pawn\'s buckler.');
        }
      }
    ]
  };

  ROOMS.thorngate = {
    outdoors: true, name: 'The Garden Gate', isle: 'thorns', scale: [142, 0.82, 194, 1.04],
    walk: [8, 142, 250, 194],
    enter: s => once(s, 'seen_thorns', ['A wild, quiet island. A sandy path climbs from the shore to an iron gate in a wall thick with climbing roses.', 'Beside the path stands a statue of an archer, bow drawn. Its stone is old and mossy. The bowstring is not.']),
    spots: [
      sea([0, 78, 50, 34]),
      {
        id: 'archer', name: 'stone archer', rect: [78, 56, 38, 88], at: [70, 170],
        look: s => say(flag(s, 'archer_ok') ? 'The stone archer stands with his bow lowered and his head bowed. He looks relieved, if stone can.' : 'A stone archer on a plinth, arrow nocked, aiming straight across the path at about the height of your heart. The stone is mossy. The arrowhead is bright.'),
        hand: s => say(flag(s, 'archer_ok') ? 'You shake the archer\'s stone hand. He has a firm grip. Obviously.' : 'You reach toward the bow. The stone eyes move, just a little, to follow your hand. You take the hand back.'),
        talk: s => say(flag(s, 'archer_ok') ? 'You thank the archer. He keeps his head bowed. He has had enough of shooting.' : ['rowan', 'I mean no harm here.'], ...(flag(s, 'archer_ok') ? [] : ['The archer has no orders about what you mean. Only about where you walk.'])),
        item: (s, i) => {
          if (i !== 'shield') return null;
          if (flag(s, 'archer_ok')) return say('The archer has already stood down.');
          set(s, 'archer_ok'); pts(s, 'archer', 5);
          return say('You raise the pawn\'s buckler and step onto the path. The bow sings. The arrow strikes the little shield dead centre and bursts into gravel.', 'The archer looks at his empty bow, then at you. Slowly he lowers it and bows his stone head. Whatever spell set him here has been waiting three years for somebody to pass that test.');
        }
      },
      {
        id: 'gate', name: 'garden gate', rect: [172, 30, 62, 104], at: [200, 146],
        look: () => say('A tall gate of wrought iron, rusted to the colour of old blood. Through the bars you can see leaves, a fountain, and something large moving slowly among the roses.'),
        hand: s => say(flag(s, 'archer_ok') ? 'The latch lifts easily. Somebody on the far side keeps it oiled.' : 'You would have to cross the archer\'s line of fire to reach the latch. You look at the arrowhead. You stay where you are.'),
        talk: () => say('You call through the bars. Something heavy stops moving, and listens, and does not answer.'),
        walk: s => flag(s, 'archer_ok') ? { go: { to: 'thorngarden', x: 60, y: 184 } } : brink(s, 'archer', 'You start up the path. The stone archer\'s head turns with a grating sound, and an arrow thuds into the gatepost a hand\'s width from your ear.\n\nYou back away slowly. That was a warning. Statues do not give two.', 'You march up the path to the gate, past the statue with the drawn bow.\n\nIt was only a statue, you tell yourself, a moment before the arrow arrives. A point well made.')
      },
      { id: 'wall', name: 'rose wall', rect: [236, 40, 84, 100], look: () => say('An old stone wall, half swallowed by climbing roses. Pink ones, ordinary and sweet. The famous white ones must be inside.'), hand: () => say('You reach for a pink rose and get a thorn in your thumb for it. Everything on this island is armed.'), talk: () => say('You compliment the roses. A bee gives you a look. This is its wall.') },
      { id: 'trees', name: 'trees', rect: [60, 0, 180, 40], look: () => say('Old oaks leaning over the wall, gone a little wild. Nobody has pruned anything on this island in years. Nobody has dared.'), hand: () => say('The lowest branch is well out of reach, and the archer is watching you consider it.'), talk: () => say('The oaks creak. Old trees are always in the middle of saying something.') }
    ]
  };

  const beastHere = s => !flag(s, 'briar_free');
  ROOMS.thorngarden = {
    outdoors: true, name: 'The Walled Garden', isle: 'thorns', scale: [158, 0.9, 194, 1.05],
    walk: [16, 160, 300, 194],
    enter: s => {
      if (flag(s, 'wren_gone') && !flag(s, 'briar_free')) {
        set(s, 'briar_free'); pts(s, 'briar', 8);
        return ['Wren is here before you, standing by the fountain with the white rose in her hands. The Beast has backed against the hedge, as far from her as he can get.', ['beast', 'Go home, child. There is nothing here you would want to see.'], ['wren', 'You taught me to cut above the third leaf and never in the rain. You gave me my first pair of gloves. They were too big. I know you, my lord. I would know you anywhere.'], 'She crosses the flagstones and puts the rose into his great clawed hand. The frost on its petals catches the light, and the light does not stop.', 'When you can see again, a tall man in a green tunic is standing where the Beast stood, looking at his own hands as if he had never seen anything so fine.', ['briar', 'One who knew me as I was, knowing me as I am. He never thought anyone would come. Varrick has always been a poor judge of people.']];
      }
      return once(s, 'seen_garden', ['Inside the wall is a garden gone to autumn: a cracked fountain, leaves on the flagstones, and a hedge of thorns as high as a house.', 'By the fountain stands the thing you saw through the gate. It is a head taller than you, tusked, bristled, and wearing what was once a very good coat.', ['beast', 'You passed my archer. Few try, and none succeed. Say what you want and go, before I forget I was once a gentleman.']]);
    },
    spots: [
      { id: 'out', name: 'way back to the gate', rect: [0, 150, 14, 50], at: [18, 184], exit: { to: 'thorngate', x: 200, y: 150 }, look: () => say('The path back to the gate, and the archer who no longer minds you.'), hand: () => say('The gate swings on oiled hinges. Somebody here has kept one thing in good repair.'), talk: () => say('You say you will be back. On this island, that seems to matter.') },
      { id: 'manor', name: 'manor door', rect: [8, 44, 36, 84], look: () => say('The door of an old manor, deep in ivy. No light in the windows. Whoever lives here does not sit indoors much.'), hand: s => say(beastHere(s) ? 'You take one step toward the door. A growl from the fountain suggests you take it back.' : 'Lord Briar\'s door. He says the house wants airing and you are welcome in a week, when it smells less of boar.'), talk: () => say('You call hello at the dark doorway. The ivy rustles. Nobody is home but the one in the garden.') },
      { id: 'bench', name: 'stone bench', rect: [62, 90, 50, 34], look: () => say('A mossy stone bench. One end is worn smooth, and deeply dented, by somebody very heavy who sits here every evening.'), hand: () => say('You sit for a moment. It is a good place to watch the roses. Somebody chose it with care.'), talk: () => say('You have nothing to say to a bench, and the bench respects that.') },
      { id: 'fountain', name: 'fountain', rect: [106, 76, 108, 80], look: () => say('A cracked marble fountain, still running. The water is very clear. Something large has been using it as a mirror and not liking what it sees.'), hand: () => say('You trail your fingers in the water. It is as cold as the frost on the roses.'), talk: () => say('You make a wish at the fountain, out of habit. No coin. It probably does not count.') },
      { id: 'hedge', name: 'thorn hedge', rect: [120, 30, 180, 50], look: () => say('A hedge of briars as high as a house, every thorn as long as your finger. It was a rose hedge once. It has had three bad years.'), hand: () => say('You touch one thorn, very carefully, and it draws blood anyway. The hedge is in no mood.'), talk: () => say('You ask the hedge to be reasonable. Hedges are never reasonable. That is what shears are for.') },
      {
        id: 'roses', name: 'white rose bush', rect: [254, 78, 66, 100], at: [262, 190],
        look: () => say('A rose bush covered in white blooms, each one dusted with frost that does not melt in the sun. Winter roses. You have never seen their like.'),
        hand: s => {
          if (flag(s, 'got_rose')) return say('One was enough. These are not roses to be greedy with.');
          if (beastHere(s) && !flag(s, 'beast_trust')) return brink(s, 'roses', 'You reach for a white rose. The Beast is between you and the bush before you see him move, and his growl shakes leaves off the hedge.\n\n"NOT those." You step back. He has not been asked properly, and it shows.', 'You help yourself to a rose from the Beast\'s garden while the Beast is standing in it.\n\nThere is an old story about what happens to people who do that. It turns out to be a true story. Stop and smell the roses, they say; they do not say take.');
          return say('You try to snap a stem. The thorns close on your glove like teeth, and the stem does not so much as bend. "Cut it clean," he said. You need a blade.');
        },
        talk: () => say('You tell the roses they are beautiful. The frost on them glitters. They have heard.'),
        item: (s, i) => {
          if (i !== 'shears') return null;
          if (flag(s, 'got_rose')) return say('One was enough.');
          if (beastHere(s) && !flag(s, 'beast_trust')) return say(['beast', 'Put those away. Nobody cuts my roses without my leave, and you have not earned it.']);
          set(s, 'got_rose'); gain(s, 'rose'); pts(s, 'rose', 4);
          return say('You choose a bloom and cut above the third leaf. The shears go through the stem like water, and the bush lets it go.', 'You now have a winter rose. The frost on it does not melt in your hand.');
        }
      },
      {
        id: 'beast', name: 'the Beast', rect: [208, 112, 40, 62], at: [190, 188], gone: s => !beastHere(s) || flag(s, 'wren_gone'),
        look: () => say('He stands like a man and is built like a boar: tusks, bristles, small sad eyes, and a green coat with the buttons done up wrong because his hands no longer manage buttons.'),
        hand: () => say('You hold out a hand. He looks at it for a long time, and does not take it, and you understand that this is him being kind.'),
        talk: s => { set(s, 'met_beast'); return openTalk(s, 'beast'); }
      },
      {
        id: 'briar', name: 'Lord Briar', rect: [212, 124, 32, 50], at: [190, 188], gone: s => !flag(s, 'briar_free'),
        look: () => say('Lord Aldric Briar, Champion of Tidewater: tall, weathered, and unable to stop smiling at perfectly ordinary things, such as his own thumbs.'),
        hand: () => say('He shakes your hand in both of his, hard enough that you count your fingers afterward. He has three years of handshakes saved up.'),
        talk: s => {
          if (!flag(s, 'got_crest')) { set(s, 'got_crest'); gain(s, 'crest'); return openTalk(s, 'briar', L('briar', 'I owe you more than I can pay, Prince Rowan. Take my crest. Every guard in that castle swore an oath on it, and Captain Orla was my own lieutenant.', 'Show it to her and she will hear whatever you have to say. I will follow as soon as I can stand in a crowd without flinching.')); }
          return openTalk(s, 'briar');
        }
      },
      {
        id: 'wren', name: 'Wren', rect: [80, 126, 26, 46], at: [116, 186], gone: s => !flag(s, 'briar_free'),
        look: () => say('Wren, sleeves rolled, eyeing the hedge the way a general eyes a map. The hedge looks nervous.'),
        hand: () => say('She hands you a rake. You hand it back. You have a wedding to stop.'),
        talk: () => say(['wren', 'Three years of neglect and he calls it a garden. Give me till spring. And thank you. I never thought to say that to a stranger with a flower.'])
      }
    ]
  };

  // Wren sells herbs in the village square until a winter rose calls her away.
  ROOMS.square.spots.push({
    id: 'wren', name: 'herb seller', rect: [122, 138, 26, 44], at: [118, 180], gone: s => flag(s, 'wren_gone'),
    look: () => say('A young woman in a straw hat, selling bundles of herbs from a basket. She has a gardener\'s hands and the look of someone doing the wrong job.'),
    hand: () => say('You pick up a bundle of thyme. She tells you the price. You put down the bundle of thyme. Shipwreck is hard on a purse.'),
    talk: s => openTalk(s, 'wren', flag(s, 'met_wren') ? null : (set(s, 'met_wren'), L('wren', 'Thyme, sage, and rosemary for remembrance. I had a whole garden once. Now I have a basket.'))),
    item: (s, i) => {
      if (i !== 'rose') return null;
      lose(s, 'rose'); set(s, 'wren_gone'); pts(s, 'wren', 5);
      return say('You hold out the winter rose. Wren goes as white as its petals.', ['wren', 'Frost that doesn\'t melt. Cut above the third leaf. There is one garden in the world these grow in, and one man who ever cut them like that.'], ['wren', 'He\'s alive. Don\'t tell me how he looks, I don\'t care how he looks. Mind my basket.'], 'She is across the square and down the dock road before you can answer. A fishing skiff puts out a minute later, rowing hard for the Isle of Thorns.');
    }
  });
  // Bram lends his shears for queen's lace.
  { const bram = ROOMS.shop.spots.find(sp => sp.id === 'bram'), was = bram.item;
    bram.item = (s, i) => {
      if (i !== 'lace') return was(s, i);
      lose(s, 'lace'); gain(s, 'shears'); pts(s, 'shears', 3);
      return say(['bram', 'Queen\'s lace! Real queen\'s lace, off a real queen! Lad, I have waited sixty years for a customer like you.'], ['bram', 'Name it. Shears? You want my GARDEN SHEARS for this? Take them. Take the whetstone. Sharpest blades on the island; they\'d cut a thought in half.'], 'You now have a pair of garden shears. Bram is already holding the lace up to the window and humming.');
    };
    TALKS.bram.topics = (orig => s => orig(s).concat([!has(s, 'shears') && !flag(s, 'got_rose') && ['shears', 'Have you anything with a blade?', () => L('bram', 'Garden shears, sharp as gossip. Not for sale. But I might lend them for something truly fine. Lace, say. Real lace. You don\'t see real lace on these isles, not unless a queen drops it.')]]))(TALKS.bram.topics);
  }
  // The Champion's crest earns Captain Orla's ear as surely as the princess's word.
  { const orla = ROOMS.hall.spots.find(sp => sp.id === 'orla'), was = orla.item;
    orla.item = (s, i) => {
      if (i !== 'crest') return was(s, i);
      if (flag(s, 'trust')) return say(['orla', 'I know that crest, and I am already listening. What have you got?']);
      set(s, 'trust'); lose(s, 'crest');
      return say('You open your hand. The silver briar rose catches the candlelight. Captain Orla\'s face does something complicated.', ['orla', 'The Champion\'s crest. He is alive? Three years I have taken orders from that man in black and hated every one.'], ['orla', 'Whoever carries this speaks with Lord Briar\'s voice. You have one minute, stranger, and my whole attention. What have you got?']);
    };
  }

  Object.assign(ITEM_LINES, {
    poppy: { hand: 'You twirl the poppy. It sheds one petal, which lands on your boot like a drop of sealing wax.', talk: 'You tell the poppy it is very red. It knew. On its island that is practically treason.' },
    chalk: { hand: 'You write your initial on your palm with the chalk. Now you have a white R and a dusty hand.', talk: 'You speak to the chalk. It has no opinion. That is exactly what one queen likes about it.' },
    lace: { hand: 'You run the lace through your fingers. It weighs nothing at all. Somebody went blind making this.', talk: 'You promise the lace a good home. Bram would give his eye teeth for it, and he has few to spare.' },
    shield: { hand: 'You slip the buckler onto your arm and strike a pose. Forty years of dents look back at you. It will do.', talk: 'You ask the buckler what it has stopped. Arrows, swords and a goose, if the pawn is to be believed.' },
    shears: { hand: 'You snip the air. The shears make a sound like a small, satisfied yes.', talk: 'You tell the shears to behave. They are Bram\'s; they have never behaved in their lives.' },
    rose: { hand: 'You touch a petal. The frost is real, and cold, and stays. The scent is like snow with honey in it.', talk: ['rowan', 'I hope she remembers you. I think a great deal depends on it.'] },
    crest: { hand: 'You polish the silver briar rose with your thumb. It is worn smooth at one edge, where a soldier\'s hand rested on it for twenty years.', talk: 'You practise: "I come in the name of Lord Briar." It sounds better than "I come in the name of a shipwreck."' }
  });
  Object.assign(MISUSE, {
    poppy: 'You offer it the poppy. It does not care for flowers, or not for red ones.',
    chalk: 'You chalk a small white X on it. It is now marked, and otherwise the same.',
    lace: 'Queen\'s lace is not for that. It is for somebody who knows what it is worth.',
    shield: 'You raise the buckler against it. It was not attacking you. You lower the buckler.',
    shears: 'You snip at it with the shears. It does not want pruning.',
    rose: 'The winter rose is for one person, and that is not her.',
    crest: 'You show the Champion\'s crest. It commands soldiers, and that is not one.'
  });
  Object.assign(APPRAISE, {
    poppy: 'A poppy off the Checkered Isle? Don\'t show the Red Queen that, lad. The other one, though. The pale one. She\'d go mad for it.',
    chalk: 'Chalk. Plain white chalk. Worth nothing to anybody, unless you know somebody who is sick to death of colour.',
    shield: 'A pawn\'s buckler! Good old-fashioned work. It\'ll stop one arrow, and one is usually the number that matters.',
    shears: 'My shears! Mind you cut clean with them. Some roses bite back if you tear.',
    rose: 'A winter rose. Frost and all. I\'ve not seen one since the castle garden was dug up. There\'s a girl selling herbs in the square who would know it at a glance.',
    crest: 'Put that AWAY. That\'s the Champion\'s crest. Show it to Captain Orla and nobody else, and then stand well back.'
  });
  ['redqueen', 'whitequeen', 'pawn', 'beast', 'briar', 'wren', 'archer'].forEach(p => PEOPLE.add(p));
  DEATHS.push(['A red flower. More RED', 'Seeing Red'], ['A point well made', 'A Point Well Made'], ['they do not say take', 'Stop and Smell the Roses']);

  // Hints for the two optional isles, offered once the main road has nothing more urgent than the castle door.
  const mainHints = hints;
  function allHints(s) {
    const m = mainHints(s), H = (q, nudge, answer) => ({ q, nudge, answer }), f = k => flag(s, k), h = i => has(s, i);
    if (!f('compass') || f('briar_free') || f('door_open') || !(/get into the castle|Warren/.test(m.q) || ['checker', 'thornshore', 'thorngate', 'thorngarden'].includes(s.room))) return m;   // standing on a side isle, the book answers for that isle
    if (!f('q_red') || !f('q_white')) return H('What is there to do on the Checkered Isle?', 'Each queen is sick of her own colour. The beach has one thing of each colour.', 'Pick the poppy and a chalk stone from the beach. Give the chalk to the Red Queen and the poppy to the White Queen. Never show the Red Queen the poppy.');
    if (!f('got_shield')) return H('The queens are playing again. Now what?', 'Somebody at the back of the board has waited forty years for this.', 'Talk to the pawn. He will give you his shield.');
    if (!f('brook_cool')) return H('How do I cross the boiling brook on the Isle of Thorns?', 'It needs something very cold. One queen sits on a throne that frosts over in the sun.', 'Use the Hand on the white throne on the Checkered Isle to break off a splinter of ice, then use the ice on the brook.');
    if (!f('archer_ok')) return H('How do I get past the stone archer on the Isle of Thorns?', 'He only has one arrow nocked. What stops an arrow?', 'Use the pawn\'s buckler on the stone archer, then walk to the gate.');
    if (!f('beast_trust')) return H('What does the Beast want?', 'Ask him who knew him well.', 'Talk to the Beast and ask whether anyone knew him well.');
    if (!h('shears') && !f('got_rose')) return H('How do I cut a winter rose?', 'Bram has shears, and he would lend them for something truly fine. One queen gave you something fine.', 'Give the queen\'s lace to Old Bram in the curio shop. He will lend you his garden shears.');
    if (!f('got_rose')) return H('I have the shears. Now what?', 'Cut it clean.', 'Use the garden shears on the white rose bush in the walled garden.');
    if (!f('wren_gone')) return H('Who is the winter rose for?', 'A gardener\'s daughter sells herbs in the village square.', 'Give the winter rose to Wren, the herb seller in Saltmarrow square.');
    return H('Where did Wren go?', 'She rowed for the Isle of Thorns.', 'Go back to the walled garden on the Isle of Thorns, then talk to Lord Briar.');
  }


  // =====================================================================================
  // THE BULL HALL (heart of the Warren), THE ISLE OF SAYINGS, and THE DROWNED COURT.
  // =====================================================================================
  ITEMS.page = { name: 'A Word to the Wise', desc: 'A page the Bookworm tore out for you, in tiny neat handwriting: "A WORD TO THE WISE. Of all the things a person owns, only one can be given away and still kept, and broken without ever being touched: your word."' };
  ISLES.sayings = { name: 'Isle of Sayings', to: 'sayings', x: 150, y: 186 };

  // ---- the Bull Hall: three floor plates, pressed in the rhyme's order backwards ----
  const PLATES = ['skull', 'anchor', 'gull', 'crab'];
  const bullWant = s => route(s)[2 - (s.flags.bstep || 0)];
  const plateFor = s => 'plate' + (PLATES.indexOf(bullWant(s)) + 1);
  function pressPlate(s, i) {
    if (flag(s, 'bull_done')) return say('The plate sinks a finger\'s width and rises again. The Bull has nothing more to say about it.');
    if (PLATES[i] !== bullWant(s)) {
      s.flags.bstep = 0;
      return brink(s, 'bull', 'The plate sinks under your boot with a click. Across the hall, two red lamps light behind the Brass Bull\'s eyes, and something inside it begins to wind.\n\nYou step off. The lamps fade, slowly. Whatever the order is, that was not it, and you will have to begin again.', 'You stamp on the plate. The Brass Bull\'s eyes blaze, its head comes down, and four hundredweight of clockwork crosses the hall faster than anything that size has a right to.\n\nThe smugglers built it to deal with people who did not know the way. It gets down to brass tacks.');
    }
    s.flags.bstep = (s.flags.bstep || 0) + 1;
    if (s.flags.bstep < 3) return say('The plate sinks with a soft, well-oiled click, and stays down. The Bull does not stir. ' + (s.flags.bstep === 1 ? 'One.' : 'Two.'));
    set(s, 'bull_done'); pts(s, 'bull', 5);
    return say('The third plate sinks. Deep in the Brass Bull something unwinds with a long, falling whirr. Its head droops, its eyes go dark, and it stands as quiet as a statue.', 'The way to the stairs is open.');
  }
  const PLATE = (i, rect) => ({
    id: 'plate' + (i + 1), name: ['first', 'second', 'third', 'fourth'][i] + ' floor plate', rect, at: [rect[0] + 25, 168],
    look: () => say('A square stone plate set in the floor, carved with ' + MARKS[PLATES[i]] + '. It sits a finger\'s width proud of the flags around it. It is meant to be stepped on, by the right person, at the right time.'),
    hand: s => pressPlate(s, i), walk: s => pressPlate(s, i),
    talk: () => say('You address the floor. The floor keeps its counsel. The Bull, you feel, is listening.')
  });
  ROOMS.bullhall = {
    name: 'The Bull Hall', isle: 'crown', scale: [150, 0.92, 194, 1.06],
    walk: [14, 152, 236, 194],
    enter: s => once(s, 'seen_bull', ['The last passage opens into a hall the smugglers cut square and shored with ship\'s timbers. Torches burn in iron brackets. Somebody still tends them.', 'Four stone plates are set in the floor. Beyond them, between you and the stairs, stands a bull made of brass and clockwork, as tall as a hay cart.', 'From an iron cage in the corner, a small voice says: "Prince Rowan? Is that YOU?"']),
    spots: [
      { id: 'back', name: 'way back into the Warren', rect: [0, 100, 16, 100], at: [20, 182], exit: { to: 'tunnel', x: 200, y: 172 }, look: () => say('The passage back into the Warren. You chalked the turnings; it will not lose you twice.'), hand: () => say('The rock is dry here, and scored by a hundred years of barrels.'), talk: () => say('Your voice goes off down the passage and takes three wrong turnings.') },
      { id: 'beam', name: 'carved beam', rect: [60, 26, 130, 12], look: () => say('Cut into the roof beam, in the same careful hand as the rhyme in the tunnel: "WHO CAME IN BY THE RHYME GOES OUT BY IT BACKWARDS. THREE STEPS. THE BULL COUNTS."'), hand: () => say('The beam is ten feet up. You can read it from here, which is all the smugglers wanted.'), talk: () => say('You read the beam aloud. "The Bull counts." You wish it had said how high.') },
      {
        id: 'bull', name: 'the Brass Bull', rect: [238, 72, 76, 64],
        look: s => say(flag(s, 'bull_done') ? 'The Brass Bull, wound down, head lowered. Up close you can see the maker\'s mark on its flank: a small gear, and the words CLOCKHARBOR WORKS.' : 'A bull of brass plate and clockwork on a stone plinth, squarely between you and the stairs. Gears show at every joint. Its horns are polished where everything else is tarnished.'),
        hand: s => flag(s, 'bull_done') ? say('You pat the brass flank. It is still warm. You do not pat it twice.') : brink(s, 'bull', 'You walk toward the Bull. Its head turns to follow you, with the sound of a very large clock deciding something.\n\nYou stop. It stops. You back away to the plates. There is a right way past it, and this is not that.', 'You try to slip past the Brass Bull. It has been standing guard for a hundred years with nobody to practise on.\n\nIt gets down to brass tacks at once.'),
        talk: s => say(flag(s, 'bull_done') ? 'You say "good bull." It ticks once, faintly, like a clock in another room.' : 'You say "easy, now." It does not understand "easy." It was not built for easy.')
      },
      {
        id: 'stairs', name: 'stairs up', rect: [200, 44, 44, 70], at: [226, 156],
        look: () => say('Stone steps climbing behind the Bull. You can smell wine and old barrels from the top of them.'),
        hand: () => say('They are stairs. They want feet, and a clear run at them.'),
        talk: () => say('You whisper up the stairs. A snore whispers back. Somebody up there is very bad at guarding.'),
        walk: s => flag(s, 'bull_done') ? { go: { to: 'cellar', x: 30, y: 176 } } : brink(s, 'bull', 'You make for the stairs. The Brass Bull\'s head swings round and its eyes light red. You stop dead, one foot in the air.\n\nIt holds you there a long moment, then lets its head sink. Not until it is satisfied, then.', 'You run for the stairs. You are quick. The Bull is clockwork, and was wound a hundred years ago for exactly this.\n\nIt gets down to brass tacks.')
      },
      {
        id: 'cage', name: 'iron cage', rect: [44, 50, 34, 48], at: [70, 160],
        look: s => say(flag(s, 'finn_free') ? 'An empty cage, its door hanging open, the cut rope coiled under it.' : 'An iron cage hung from the roof, its door lashed shut with tarred rope as thick as your thumb. Inside, hugging his knees, is Finn, the cabin boy from your ship.'),
        hand: s => say(flag(s, 'finn_free') ? 'The cage swings, empty. Good.' : 'You haul at the rope. It was tied by a sailor who meant it. You will need a blade.'),
        talk: s => say(...(flag(s, 'finn_free') ? ['The cage has nothing to say. Its tenant has gone home.'] : [['finn', 'I swam ashore on a hatch cover, sir! Then some men in sea-green caught me asking after you, and put me down here "till after the wedding."'], ['finn', 'Mind the Bull, sir. The men always trod the plates in a certain order. Backwards from something, they said. And could you cut me out? It\'s not the cage I mind, it\'s the Bull LOOKING at me.']])),
        item: (s, i) => {
          if (i !== 'shears') return null;
          if (flag(s, 'finn_free')) return say('The rope is already cut.');
          set(s, 'finn_free'); pts(s, 'finn', 5);
          return say('Bram\'s shears go through the tarred rope as if it were wet string. The cage door swings open and Finn drops out like a sack of ship\'s biscuit.', ['finn', 'Thank you, sir! I\'ll wait by the wreck. Somebody ought to guard what\'s left of her. And sir? When you marry the princess, can I be an admiral?'], 'He is off down the passage before you can explain how navies work.');
        }
      },
      PLATE(0, [40, 130, 50, 20]), PLATE(1, [92, 130, 50, 20]), PLATE(2, [148, 130, 50, 20]), PLATE(3, [198, 130, 50, 20])
    ]
  };
  // The Warren now comes out in the Bull Hall, and so do the tunnel stairs once you know the way.
  { const st = ROOMS.tunnel.spots.find(sp => sp.id === 'stairs'); st.exit = { to: 'bullhall', x: 36, y: 180 }; }

  // ---- the Isle of Sayings: where figures of speech are simply true ----
  const SPELL = [['bee1', 'LIGHTHOUSE', ['lighthouse', 'litehouse', 'lighthowse']], ['bee2', 'SORCERER', ['sorserer', 'sorcerer', 'sorcerror']], ['bee3', 'TREASURE', ['tresure', 'treazure', 'treasure']]];
  const beeAsk = n => ({ id: SPELL[n][0], prompt: ['"First word," buzzes the Bee. "Where the lamp is lit."', '"Second word. What the Steward is, when nobody is looking."', '"Third and last. What every smuggler digs for."'][n] + '\n\nHow do you spell it?', options: SPELL[n][2].map(w => [w, w.toUpperCase()]).concat([['quit', 'Bow out of the spelling bee']]) });
  SPELL.forEach(([id, right], n) => { CHOICES[id] = (s, o) => {
    if (o === 'quit') return say(['busybee', 'Forfeit! Noted. I note everything.']);
    if (o.toUpperCase() !== right) return say(['busybee', 'Bzzt. That is not how it is spelled, and I shall be telling everyone. Come back when you have looked it up.']);
    if (n < 2) return { say: [['busybee', 'Correct. Annoyingly.']], choose: beeAsk(n + 1) };
    set(s, 'bee_done'); pts(s, 'bee', 4);
    return say(['busybee', 'Three out of three! A clean sweep! I have not had one since the Bookworm, and he cheats; he lives in a dictionary.'], ['busybee', 'Your prize is my business, which is everybody else\'s. Item: the Tide King under the sea has a guest who never drowned. Item: the blue lamps on the Isle of Mists are afraid of true fire, and will lead whoever carries it. Item: never eat at a table you did not set.'], 'You are not sure what you have won, but you write it on your cuff.');
  }; });
  TALKS.bookworm = { prompt: 'Ask the Bookworm about...', topics: s => [
    ['isle', 'What is this island?', () => L('bookworm', 'The Isle of Sayings. Everything anybody ever said without meaning it literally washes up here and has to live with itself. I am a bookworm. He is a wet blanket. You get used to it.')],
    ['bird', 'Why were you hiding?', () => L('bookworm', 'The early bird gets the worm. It is the oldest saying on the island and she takes it VERY seriously. Four o\'clock every morning, for eleven years. I have not finished a chapter in daylight since.')],
    ['word', 'Have you any advice for me?', () => L('bookworm', 'A word to the wise, since you have earned one: when something very old and very grand asks you a riddle, the answer is usually something small that you carry about with you and never think of.')]
  ] };
  ROOMS.sayings = {
    outdoors: true, name: 'Isle of Sayings', isle: 'sayings', scale: [152, 0.9, 194, 1.05],
    walk: [16, 152, 300, 194],
    enter: s => once(s, 'seen_sayings', ['A bright little meadow, with a book lying open in the grass that is very nearly the size of a cottage.', 'On a stump, a bluebird in a nightcap is staring at the book and tapping her foot. By the pond, something grey and soggy is feeling sorry for itself. A bee with a ledger looks you up and down and writes something.']),
    spots: [
      { id: 'book', name: 'giant book', rect: [40, 42, 144, 78], look: s => say(flag(s, 'worm_out') ? 'An enormous book, open at the middle. There is a neat worm-sized hole in the left-hand page, and a bookmark made of a daisy.' : 'An enormous book, open at the middle. The print is too small to read from here. Something inside it is turning pages very, very quietly.'), hand: () => say('You try to turn a page. It weighs as much as a barn door. Whoever reads this does it from the inside.'), talk: s => say(flag(s, 'worm_out') ? 'You wish the book good day. From somewhere in chapter nine, a muffled voice says "Shh. Reading."' : 'You say hello to the book. The page-turning stops. Somebody in there is holding their breath.') },
      { id: 'signpost', name: 'signpost', rect: [184, 104, 32, 48], look: () => say('A signpost with two arms. Neither says anything. On this island that is a mercy: here, what is said is so.'), hand: () => say('You give the signpost a push. It points somewhere else, equally blank.'), talk: () => say('You ask the signpost the way. It is a sign of the times; it has no idea.') },
      { id: 'pond', name: 'pond', rect: [222, 112, 90, 34], look: () => say('A round pond with lily pads. It looks about a foot deep. On this island you would not bet on that.'), hand: () => say('You dip a finger. Cold, clear and perfectly ordinary. It is the still waters you have to watch.'), talk: () => say('You ask the pond how deep it is. Still waters, as they say, run deep. It says nothing, deeply.'), walk: s => brink(s, 'pond', 'You put one foot into the pond to wade across. There is no bottom. There is not even a suggestion of a bottom. You snatch the foot back, wet to the knee.\n\nStill waters run deep. Here, they mean it.', 'You wade into the pond. It looked a foot deep. Still waters run deep, and on the Isle of Sayings a saying is a law of nature.\n\nYou are in over your head, which is another one.') },
      { id: 'line', name: 'clothesline', rect: [236, 68, 68, 32], look: () => say('A clothesline with three bits of washing on it. They have been out since Tuesday. Somebody has hung them out to dry and forgotten them, which here is probably a person.'), hand: () => say('You feel a shirt. Dry as a bone. You check: it is not actually a bone. You can never be sure here.'), talk: () => say('You address the washing. It hangs there. It has been hung out to dry and knows it.') },
      {
        id: 'bird', name: 'the Early Bird', rect: [22, 76, 30, 30], at: [70, 172],
        look: s => say(flag(s, 'blanket_dry') ? 'The Early Bird, fast asleep on her stump under a warm grey blanket, nightcap over one eye, snoring like a very small saw.' : 'A bluebird in a nightcap, clutching an alarm clock, with rings under her eyes you could keep a napkin in. She is watching the book and not blinking.'),
        hand: s => say(flag(s, 'blanket_dry') ? 'You tuck the blanket in. She mutters "worm" and smiles in her sleep.' : 'You reach for the alarm clock. She pecks your knuckle without taking her eyes off the book.'),
        talk: s => say(...(flag(s, 'blanket_dry') ? ['She is asleep. It would be a crime to wake her. On this island it may actually be one.'] : [['earlybird', 'Can\'t talk. Up since four. The early bird gets the worm; that is the saying, and the saying is the law.'], ['earlybird', 'I am SO tired. If I could get warm I would sleep for a week. But there is nothing warm on this island. Only HIM.'], 'She jerks her beak at the soggy thing by the pond.'])),
      },
      {
        id: 'blanket', name: 'the Wet Blanket', rect: [210, 134, 32, 36], at: [192, 182], gone: s => flag(s, 'blanket_dry'),
        look: () => say('A grey blanket standing up by itself, dripping, with two sad eyes and a mouth like a dropped horseshoe. It is, there is no kinder way to put it, a wet blanket.'),
        hand: () => say('You pat him. Your hand comes away soaked. He apologises. Then he apologises for apologising.'),
        talk: () => say(['wetblanket', 'Oh. Hello. You won\'t like it here. Nobody does once I arrive. I went to a picnic once. It rained.'], ['wetblanket', 'I\'d give anything to be dry. A dry blanket is a comfort. People WANT a dry blanket. But the sun never gets round to me.']),
        item: (s, i) => {
          if (i !== 'lantern') return null;
          set(s, 'blanket_dry'); set(s, 'worm_out'); pts(s, 'blanket', 4);
          return say('You hold the forge lantern close. True fire does not go out, and it does not do things by halves. The Wet Blanket steams, sighs, fluffs, and turns a soft, warm dove grey.', ['wetblanket', 'I\'m DRY. I\'m... cosy. I feel like a nap by the fire. I feel like somebody\'s favourite.'], 'He drifts across the meadow and settles over the Early Bird\'s shoulders. Her eyes close in the middle of a blink. The alarm clock slides from her wing, and she begins to snore.', 'In the giant book, a page lifts. Two round spectacles peer over the edge.');
        }
      },
      {
        id: 'bookworm', name: 'the Bookworm', rect: [100, 92, 30, 30], at: [116, 160], gone: s => !flag(s, 'worm_out'),
        look: () => say('A plump green worm in round spectacles, reared up on the edge of the page with a small book of his own. He has the calm of someone who has just got eleven years of his life back.'),
        hand: () => say('You offer a finger. He shakes it, gravely, with the end that has the spectacles.'),
        talk: s => {
          if (!flag(s, 'got_page')) { set(s, 'got_page'); gain(s, 'page'); pts(s, 'worm', 4); return openTalk(s, 'bookworm', L('bookworm', 'She\'s asleep? In DAYLIGHT? Sir, you have done what eleven years of hiding could not.', 'I have nothing to give but words, so you shall have a good one. Here. I tore it out specially, and I do not tear pages lightly.'), ); }
          return openTalk(s, 'bookworm');
        }
      },
      {
        id: 'bee', name: 'the Busy Bee', rect: [188, 78, 28, 26], at: [176, 172],
        look: () => say('A fat bee in a waistcoat, with a ledger and a quill. He is writing down what you are wearing. Now he is writing down that you noticed.'),
        hand: () => say('You wave him away from your ear. He notes it. "Waved. Rude."'),
        talk: s => flag(s, 'bee_done') ? say(['busybee', 'No more prizes. But I hear the pawn on the Checkered Isle has been made a knight. I hear everything.']) : { say: [['busybee', 'Busy, busy. Minding everyone\'s business; somebody has to. Do you spell? I hold a spelling bee. I am one. Three words, a prize at the end.']], choose: beeAsk(0) }
      }
    ]
  };

  // ---- the Drowned Court: down the wisp's stair, with true fire to lead ----
  TALKS.oracle.topics = (orig => s => orig(s).concat([has(s, 'feather') && ['drowned', 'Was Queen Maren truly lost at sea?', s => { set(s, 'knows_court'); pts(s, 'court', 2); return L('oracle', 'Lost. Not drowned. The Steward gave her to the sea the night he came, and the Tide King took her in as he takes everyone. She sits at his table and remembers nothing.', 'The blue lights on my shore are the lamps of his people. Follow one and you drown. But they are afraid of true fire. Show a wisp your forge lantern, and it must lead you down the stair and back again.', 'Three things to remember. Do not touch the river. Do not eat at the table. And the Tide King has not seen the sun in a thousand years.'); }]]))(TALKS.oracle.topics);
  { const wisp = ROOMS.mistshore.spots.find(sp => sp.id === 'wisp');
    wisp.item = (s, i) => {
      if (i !== 'lantern') return null;
      if (!flag(s, 'knows_court')) return say('You hold up the forge lantern. The blue light flinches back from it, then hangs there, waiting. You have the feeling it is waiting to be told where to go, and you do not know what to tell it.');
      pts(s, 'wisp', 4);
      return { say: ['You hold up the forge lantern. The blue light shrinks from the true fire, dips once, like a servant caught out, and drifts away along the shore. Slowly. So that you can keep up.', 'It leads you down. Down past the roots, down a stair of wet black stone, down until the sound overhead is no longer wind but water.'], go: { to: 'drownedshore', x: 120, y: 184 } };
    }; }
  TALKS.tollman = { prompt: 'Ask the Tollman about...', topics: s => [
    ['who', 'Who are you?', () => L('tollman', 'I keep the gate. Before that I kept a ferry. Before that I forget. Everyone here forgets; it is the river.')],
    ['toll', 'What is the toll?', () => L('tollman', 'Not gold. The dead bring gold by the sackful and it buys nothing. I take the one thing you would hate to lose. I only want to see you offer it.')],
    ['queen', 'Is Queen Maren here?', () => L('tollman', 'A lady with copper hair, who came without drowning. She sits at the King\'s table. She asks me sometimes whether she has a daughter. I tell her I do not know. That is true of me about most things.')]
  ] };
  TALKS.tideking = { prompt: 'Ask the Tide King about...', topics: s => [
    ['who', 'You rule here?', () => L('tideking', 'I rule everything the sea has kept. Every ship, every sailor, every ring dropped over a rail. I have ruled it since before your islands had names.')],
    ['maren', 'Queen Maren does not belong here.', s => flag(s, 'maren_free') ? L('tideking', 'She did not. I have said so. Take her home before I recall how quiet my hall was with her in it.') : L('tideking', 'No. She was sent by sorcery, not taken by the sea, and I knew it the night she came. But I have kept her three years, and I do not give back what I keep.', 'I might, for something I have not seen in a thousand years. Everything comes down to me in the end. Everything but one thing. Bring me that, and ask again.')],
    ['sun', 'What have you not seen?', () => L('tideking', 'If I could remember what it looked like, little prince, I would not need you to show me.')]
  ] };
  ROOMS.drownedshore = {
    name: 'The Drowned Shore', isle: 'deep', scale: [158, 0.9, 194, 1.05],
    walk: [16, 160, 280, 194],
    enter: s => once(s, 'seen_dshore', ['You stand on black sand, under a sky that is the underside of the sea. Pale jellyfish hang in it like lanterns. A river crosses the dark, perfectly still.', 'A boat is tied at a stone jetty, and beside it waits a tall figure in a grey hood. At the far end of the shore stands a gate made of the ribs of something enormous.', 'Your wisp hovers at the foot of the stair behind you, as far from your lantern as it can get. It will wait.']),
    spots: [
      { id: 'up', name: 'stair back to the shore', rect: [0, 150, 18, 50], at: [22, 184], exit: { to: 'mistshore', x: 226, y: 170 }, look: () => say('The black stair, and the wisp waiting to light you up it. It bobs anxiously whenever your lantern swings its way.'), hand: () => say('The stone is cold and wet, and it is the only way back to the air.'), talk: () => say('You tell the wisp to wait. It has no choice, and it knows it.') },
      { id: 'jellies', name: 'jellyfish', rect: [30, 16, 230, 70], look: () => say('Jellyfish, hanging in the water overhead and glowing blue and violet. They are the only stars this country has.'), hand: () => say('They are fathoms out of reach, and you have been stung by smaller ones.'), talk: () => say('You call up to the jellyfish. One pulses, slowly. It is not an answer. It is only how they breathe.') },
      { id: 'river', name: 'black river', rect: [86, 98, 150, 40], look: () => say('A river with no current, black and still as a tabletop. It shows no reflection of the jellyfish, or of you. Nothing that goes into it comes out the same.'), hand: s => brink(s, 'river', 'You kneel to touch the water. Before your fingers reach it, you cannot remember why you wanted to. Then you cannot remember the name of your ship.\n\nYou jerk your hand back. The name returns, slowly. "Do not touch the river," she said.', 'You trail your hand in the still black water. It is not cold. It is not anything.\n\nA little while later, a young man in a green cloak is standing on a beach, wondering pleasantly who he is, and the Tollman is sighing and making room at the table. Forget it. You have.'), talk: () => say('You speak to the river. The words go out over it and do not come back. You find you cannot quite remember what you said.') },
      { id: 'boat', name: 'ferry boat', rect: [84, 114, 48, 34], look: () => say('A narrow old boat with one lamp at the prow. It has not left the jetty in a long while. Nobody who comes here now needs to be rowed; they simply arrive.'), hand: () => say('You put a hand on the gunwale. The Tollman turns his hood toward you. You take the hand away.'), talk: () => say('You ask the boat where it goes. Across, once. Now, nowhere.') },
      {
        id: 'tollman', name: 'the Tollman', rect: [48, 100, 26, 52], at: [92, 170],
        look: () => say('A tall thin figure in a ragged grey oilskin, leaning on a pole. Under the hood there is only shadow. He does not seem unkind. He seems very, very tired of people offering him money.'),
        hand: () => say('You offer your hand. A grey glove takes it, briefly, with a grip like wet rope, and lets it go.'),
        talk: s => openTalk(s, 'tollman', flag(s, 'met_toll') ? null : (set(s, 'met_toll'), L('tollman', 'A live one. With a lamp that burns down here. Well, well. You will be wanting the gate. Everyone wants the gate. There is a toll.'))),
        item: (s, i) => {
          if (flag(s, 'toll_paid')) return say(['tollman', 'You have paid. I do not take a toll twice. I am not a bridge.']);
          if (i === 'coin') return say(['tollman', 'Gold. They all bring gold. I have a boatful. It buys nothing here.']);
          if (i !== 'ring') return say(['tollman', 'You would not miss that. Offer me the thing you would hate to lose.']);
          set(s, 'toll_paid'); pts(s, 'toll', 4);
          return say('You pull the signet of Thornmere from your finger. It is the only proof left that you are who you say you are. You hold it out.', 'The grey glove closes on it, weighs it, and opens again. The ring is still there.', ['tollman', 'You would have given it. That is the toll: the giving, not the gold. Keep it, Prince. The gate will hear you now. It asks a question; mind how you answer.']);
        }
      },
      {
        id: 'gate', name: 'the Rib Gate', rect: [240, 52, 58, 98], at: [236, 172],
        look: () => say('A gate made from the ribs of a whale, bound with coral, twice your height. There is no latch and no lock. It has a patient look, like something that asks questions.'),
        hand: s => say(flag(s, 'toll_paid') ? 'You push. It does not move. It is not that sort of gate; it wants an answer, not a shoulder.' : 'You push. The bones are as cold as the bottom of the sea, and the Tollman clears his throat behind you.'),
        talk: s => say('You say "open." The gate has heard that from better kings than you.'),
        walk: s => {
          if (flag(s, 'riddle_done')) return { go: { to: 'drownedcourt', x: 40, y: 184 } };
          if (!flag(s, 'toll_paid')) return say(['tollman', 'The toll first. Then the gate.']);
          return { say: ['You stand before the Rib Gate. Somewhere in the bones, a voice like a slow tide speaks.'], choose: { id: 'riddle', prompt: '"YOU CAN GIVE ME AND STILL KEEP ME. YOU CAN BREAK ME AND NEVER TOUCH ME. THE LIVING CARRY ME EVERYWHERE AND THE DROWNED HAVE NONE LEFT.\n\nWHAT AM I?"', options: [['secret', 'A secret'], ['word', 'Your word'], ['heart', 'A heart'], ['shadow', 'A shadow'], ['wait', 'Step back and think']] } };
        }
      }
    ]
  };
  CHOICES.riddle = (s, o) => {
    if (o === 'wait') return say('You step back. The gate waits. It has all the time there is.');
    if (o !== 'word') return brink(s, 'riddle', 'The bones groan. The gap between two ribs, where you had half stepped forward, closes like a jaw, and takes a corner of your cloak with it.\n\n"NO," says the gate. You tear the cloak free. It will not miss twice.', 'You give your answer and step forward, sure of it.\n\nIt was the wrong word. The Rib Gate closes the way a whale\'s mouth closes, and with about as much discussion.');
    set(s, 'riddle_done'); pts(s, 'riddle', 5);
    return { say: [['rowan', 'My word. I can give it and keep it. I can break it without laying a hand on it.'], '"YES," says the gate, and the great ribs swing apart without a sound.'], go: { to: 'drownedcourt', x: 40, y: 184 } };
  };
  ROOMS.drownedcourt = {
    name: 'The Drowned Court', isle: 'deep', scale: [158, 0.9, 194, 1.05],
    walk: [16, 160, 300, 194],
    enter: s => once(s, 'seen_court', ['A hall of coral pillars and ship\'s timbers, lit from far above by long green shafts of light. A banquet is laid on a table that has no end you can see.', 'At the table sits a woman with copper hair, turning an empty cup in her hands. On a throne built from a ship\'s stern, something vast and barnacled opens its eyes.', ['tideking', 'A lamp. A LIVE lamp, in my hall. Come closer, little fire-carrier, and tell me what the surface wants with the sea.']]),
    spots: [
      { id: 'out', name: 'way back to the gate', rect: [0, 150, 16, 50], at: [20, 184], exit: { to: 'drownedshore', x: 230, y: 176 }, look: () => say('The Rib Gate stands open behind you. It answered you; it will let you out.'), hand: () => say('The bones are cold. You will be glad to see the sun.'), talk: () => say('Your voice goes out through the gate and across the still river, and is forgotten.') },
      { id: 'pillars', name: 'coral pillars', rect: [20, 20, 190, 90], look: () => say('Pillars of coral grown round the masts of lost ships. You can still read a name on one: the WANDERING GULL. You hope her crew are well treated here.'), hand: () => say('The coral is rough and alive. It has been growing round that mast since before Thornmere had a king.'), talk: () => say('You say the ship\'s name aloud. Somewhere down the table, a drowned sailor lifts his cup to you.') },
      { id: 'treasure', name: 'treasure', rect: [30, 160, 60, 34], look: () => say('Chests of gold, half buried in the sand, spilling coins nobody has bothered to pick up. Down here it is worth exactly what sand is worth.'), hand: () => say('You pick up a gold cup and put it down again. You have a feeling about taking things from this hall.'), talk: () => say('You ask the gold whom it belonged to. Everyone, once. Now, the sea.') },
      { id: 'feast', name: 'banquet table', rect: [42, 124, 150, 30], look: () => say('Roast fowl, white bread, bowls of fruit, all perfect, all untouched. The woman with copper hair has an empty plate and an empty cup. Either she is not hungry, or somebody once warned her too.'), hand: s => brink(s, 'feast', 'You reach for a pear. It is the most beautiful pear you have ever seen, and you are suddenly certain that if you eat it you will be perfectly happy to stay.\n\nYou put it down. "Do not eat at the table."', 'You take one bite of the pear. It is delicious. It is so delicious that you sit down, and somebody fills your cup, and what was it you came for?\n\nThe woman with copper hair moves along to make room. You have very good table manners. You will have them for a long time.'), talk: () => say('You compliment the cook. Nobody at the table can remember who that is.') },
      {
        id: 'maren', name: 'Queen Maren', rect: [66, 106, 28, 50], at: [104, 176], gone: s => flag(s, 'maren_free'),
        look: () => say('A woman of forty or so with copper hair and a faded sea-green gown, a thin silver circlet on her brow. She has Elowen\'s chin. She is looking at you as though you remind her of a word she has lost.'),
        hand: () => say('You take her hand. It is cold, but she grips yours, hard, like someone who has been waiting to hold on to something.'),
        talk: () => say(['maren', 'Do I know you? No. But you have a look of the upper air about you. I had a garden, I think. And there was a child. A girl. Was there a girl?'], ['rowan', 'There is, Your Majesty. Her name is Elowen, and she is waiting for you.'], ['maren', 'Elowen. Say it again. No, don\'t; he will hear. He does not let go of things.'])
      },
      {
        id: 'tideking', name: 'the Tide King', rect: [236, 72, 60, 86], at: [214, 180],
        look: () => say('The Tide King fills his throne the way the sea fills a harbor. His beard is kelp, his crown is coral, and his armor was bronze before your grandfather\'s grandfather was born. His eyes are the green of deep water, and very old, and very tired.'),
        hand: () => say('You do not touch the Tide King. Ships touch the Tide King. It goes badly for the ships.'),
        talk: s => openTalk(s, 'tideking'),
        item: (s, i) => {
          if (flag(s, 'maren_free')) return say(['tideking', 'You have shown me enough for one age of the world. Go up, little prince.']);
          if (i === 'lantern') return say(['tideking', 'Fire. I have seen fire. Every burning ship brings me fire, for a moment. Show me something I have not seen.']);
          if (i === 'mirror') return say(['tideking', 'A mirror. I know what I look like. That is rather the trouble.']);
          if (i !== 'feather') return say(['tideking', 'That came down to me a thousand times over. Everything does. Show me the one thing that never has.']);
          set(s, 'maren_free'); pts(s, 'maren', 10);
          return say('You draw out the Feather of Dawn. Down here, where there has never been a morning, it burns like the first one.', 'Gold light runs up the coral pillars and along the endless table. The drowned turn their faces to it like flowers. The Tide King leans forward, and the bronze of his armor groans.', ['tideking', 'Oh. Oh, I remember. It comes up over the water. It was the first thing I ever saw.'], 'Something bright runs down into the kelp of his beard. It is some time before he speaks again.', ['tideking', 'Take her. She was never mine; she was sent, not drowned, and I have known it for three years. Go up into that light, both of you, and do not make me watch you leave.'], ['maren', 'Elowen. My daughter\'s name is Elowen. I remember all of it. Young man, whoever you are: lead on.'], 'The queen takes your arm. She will climb the black stair behind you and go by quiet ways to the castle, to be there when her husband wakes.');
        }
      }
    ]
  };

  Object.assign(ITEM_LINES, { page: { hand: 'You smooth the page. The Bookworm\'s handwriting is so small you have to hold it at arm\'s length and squint the other way.', talk: 'You read it aloud. "Only one thing can be given away and still kept." It sounds like the answer to something.' } });
  MISUSE.page = 'You read it the word to the wise. It is not wise, or not listening.';
  APPRAISE.page = 'A word to the wise, eh? Free advice is usually worth what you pay for it. That one, though. I\'d hang on to that one.';
  ['tollman', 'tideking', 'maren', 'finn', 'bookworm', 'bird', 'blanket', 'bee', 'bull', 'cage'].forEach(p => PEOPLE.add(p));
  DEATHS.push(['brass tacks', 'Brass Tacks'], ['Forget it. You have', 'Forget It'], ['It was the wrong word', 'The Wrong Word'], ['very good table manners', 'Table Manners'], ['in over your head', 'In Over Your Head']);

  const islesHints = allHints;
  function deepHints(s) {
    const m = islesHints(s), H = (q, nudge, answer) => ({ q, nudge, answer }), f = k => flag(s, k), h = i => has(s, i);
    if (s.room === 'tower' && !f('beaten') && !f('elowen_unbound') && h('primer') && RECIPE.unbind.every(h)) return H('Can I free Elowen from the cage?', 'One charm in the Primer breaks a cage made by magic.', 'Use the Hand on the Primer in your bag and read the Unbinding. Then use the mirror shell on Varrick.');
    if (s.room === 'tower' && f('pearl_cracked') && !f('beaten')) return H('How do I win the sword fight?', 'Each line tells you where his blade is going. Meet it there. At the end, do not aim at him.', 'Parry high, then parry low, then strike at the pearl.');
    if (s.room === 'bullhall' && !f('bull_done')) return H('How do I get past the Brass Bull?', 'Read the beam. You came in by a rhyme.', 'Step on three floor plates in the rhyme\'s order backwards: ' + route(s).slice().reverse().map(k => MARKS[k]).join(', then ') + '. A wrong plate means starting again.');
    if (h('oldlamp') && (s.room === 'square' || s.room === 'bullhall' || s.room === 'cellar')) return H('What is the old lamp for?', 'Somebody in Saltmarrow square gives new lamps for old.', 'Give the old lamp to the pedlar in the square. Then, in Varrick\'s study, use the new lamp on the black lamp on his desk.');
    if (s.room === 'study' && h('newlamp')) return H('What do I do with the new lamp?', 'It is the twin of the one on the desk.', 'Use the new lamp on the black lamp on Varrick\'s desk.');
    if (s.room === 'bullhall' && !f('finn_free') && h('shears')) return H('How do I free Finn?', 'The cage is tied shut with rope.', 'Use the garden shears on the iron cage.');
    if (s.room === 'drownedshore' || s.room === 'drownedcourt') {
      if (!f('toll_paid')) return H('What toll does the Tollman want?', 'Not gold. The one thing you would hate to lose.', 'Give the Tollman your signet ring. He gives it back.');
      if (!f('riddle_done')) return H('What is the answer to the gate\'s riddle?', 'The Bookworm on the Isle of Sayings wrote it down for you.', 'Answer "Your word".');
      if (!f('maren_free')) return H('What does the Tide King want to see?', 'He has not seen the sun in a thousand years. You carry a piece of the first light of morning.', 'Use the Feather of Dawn on the Tide King. Do not eat anything.');
    }
    if (f('door_open') || !(/get into the castle|Warren/.test(m.q) || s.room === 'sayings')) return m;
    if (h('lantern') && !f('got_page')) return H('What is there to do on the Isle of Sayings?', 'The Wet Blanket wants to be dry, and you carry a fire that never goes out.', 'Use the forge lantern on the Wet Blanket. Then talk to the Bookworm.');
    if (f('worm_out') && !f('got_primer')) return H('Is there any magic to be had?', 'The Bookworm lives in a very large book. Ask him about it.', 'Talk to the Bookworm on the Isle of Sayings and ask "What is this great book?" He gives you a book of three charms.');
    if (h('primer') && !f('rained') && !f('raven_turned')) { const need = ['daisy', 'toadstool', 'chalk', 'thorn', 'cog'].filter(i => !h(i)); const where = { daisy: 'a daisy and', toadstool: 'a toadstool from the Isle of Sayings', chalk: 'chalk from the beach on the Checkered Isle', thorn: 'a thorn from the rose wall by the gate on the Isle of Thorns', cog: 'a cog from the gears in the clock tower' };
      if (need.length) return H('What do the charms in the Primer need?', 'Look at the book: each charm lists three ingredients. A pinch is enough, so you only ever need one of each.', 'Use the Hand to gather: ' + need.map(i => i === 'daisy' ? 'a daisy from the Isle of Sayings' : where[i]).join('; ') + '.');
      return H('Where do I cast the charms?', 'Rain where it is least wanted. Bird-Tongue for the bird that follows you.', 'In Saltmarrow square, use the Hand on the Primer in your bag. Cast Bird-Tongue while the raven is watching (talk to the castle guards first if you have never met Varrick), then the Rain Rhyme. The rain clears the castle gate.'); }
    if (h('feather') && !f('maren_free')) return H('Is there anything left to do before the castle?', 'Once you have the Feather of Dawn, ask the Oracle about Queen Maren.', f('knows_court') ? 'Use the forge lantern on the floating light on the Isle of Mists shore. Pay the Tollman with your ring, answer the gate "Your word", and show the Tide King the Feather of Dawn.' : 'Ask the Oracle on the Isle of Mists whether Queen Maren was truly lost at sea.');
    return m;
  }


  // =====================================================================================
  // SPELLS. The Tidewitch's Primer holds three. Each wants three ingredients, gathered across
  // the isles, and each only works in the one place it can change something. A pinch is enough:
  // casting never uses an ingredient up, so no spell can strand you.
  // =====================================================================================
  Object.assign(ITEMS, {
    primer: { name: 'Tidewitch\'s Primer', desc: 'A small, salt-stained book of charms, copied out by the Bookworm. Three are still readable.\n\nTHE RAIN RHYME. "A daisy for the eye of the sky, a toadstool for the cloud, chalk for the white of the storm." Brings rain where rain is least wanted.\n\nBIRD-TONGUE. "A thorn for the beak, a cog for the tick of its heart, a daisy for the day it was hatched." Lets you speak with one bird, once.\n\nTHE UNBINDING. "A king\'s tear, sand from under the sea, a toadstool grown where sayings are true." Breaks one cage that was made by magic.\n\nUse the Hand on the book to cast.' },
    daisy: { name: 'Daisy', desc: 'A daisy from the Isle of Sayings, the size of a saucer and as fresh as one. Of course it is. That is the saying.' },
    toadstool: { name: 'Toadstool', desc: 'A red toadstool with white spots, from the Isle of Sayings. You are fairly sure nobody is sitting under it.' },
    thorn: { name: 'Briar thorn', desc: 'A thorn from the wall on the Isle of Thorns, as long as your finger and sharper than it looks. It already has some of your blood on it.' },
    cog: { name: 'Brass cog', desc: 'A loose cog from the great clock, the size of a coin. It still ticks, very faintly, if you hold it to your ear.' },
    blacksand: { name: 'Black sand', desc: 'A pinch of sand from the Drowned Shore, knotted in your handkerchief. It is black, fine as flour, and slightly colder than it ought to be.' },
    tear: { name: 'Tide King\'s tear', desc: 'A single tear of the Tide King, hard and clear as glass, with a green light turning slowly in the middle of it. He had not shed one in a thousand years.' }
  });
  const RECIPE = { rain: ['daisy', 'toadstool', 'chalk'], birds: ['thorn', 'cog', 'daisy'], unbind: ['tear', 'blacksand', 'toadstool'] };
  const SPELL_NAME = { rain: 'the Rain Rhyme', birds: 'Bird-Tongue', unbind: 'the Unbinding' };
  const spellMenu = { id: 'spell', prompt: 'The Tidewitch\'s Primer falls open. Which charm will you read?', options: [['rain', 'The Rain Rhyme'], ['birds', 'Bird-Tongue'], ['unbind', 'The Unbinding'], ['shut', 'Close the book']] };
  const pick = (s, item, done, line, again) => { if (has(s, item)) return say(again || 'You have one already, and one is all a charm asks for.'); gain(s, item); set(s, done); return say(line); };
  CHOICES.spell = (s, o) => {
    if (o === 'shut') return say('You close the book. The charms can wait.');
    const lack = RECIPE[o].filter(i => !has(s, i));
    if (lack.length) return say(`You find the page for ${SPELL_NAME[o]} and read the list twice. You still need: ${lack.map(i => ITEMS[i].name.toLowerCase()).join(', ')}.`);
    s.mix = { o, n: 0 };
    return { say: [`You open the Primer at ${SPELL_NAME[o]} and lay out what it asks for. A charm is mixed in the order the rhyme names things, and in no other.`], choose: mixChoice(s) };
  };
  const mixChoice = s => ({ id: 'mix', prompt: ['First into the charm...', 'Then...', 'And last...'][s.mix.n], options: RECIPE[s.mix.o].slice().sort().map(i => [i, ITEMS[i].name + '.']).concat([['stop', 'Close the book.']]) });
  CHOICES.mix = (s, pick) => {
    const m = s.mix; s.mix = null;
    if (!m || pick === 'stop') return say('You close the book. The charms can wait.');
    if (pick !== RECIPE[m.o][m.n]) return say('The moment it goes in you know it is wrong. The charm gives a small grey cough of smoke and falls apart in your hands, leaving everything exactly as it was, only slightly embarrassed.', 'The rhyme names its things in order. Read it again.');
    if (m.n < 2) { s.mix = { o: m.o, n: m.n + 1 }; return { say: [['In it goes. The air tightens, like a held breath.', 'That too. The page under your thumb has grown warm.'][m.n]], choose: mixChoice(s) }; }
    return castSpell(s, m.o);
  };
  const castSpell = (s, o) => {
    if (o === 'rain') {
      if (flag(s, 'rained')) return say('It is still raining on Saltmarrow. You overdid it slightly the first time.');
      if (s.room !== 'square') return say('You begin the Rain Rhyme, and stop. Rain here would only get you wet. The book says it works best "where rain is least wanted": somewhere with people who are standing about in their best uniforms.');
      set(s, 'rained'); pts(s, 'rain', 6);
      return say('You crumble a pinch of chalk over the daisy, hold the toadstool up like a tiny umbrella, and read the rhyme.', 'A single cloud slides over the castle like a lid. Then the sky opens. It is not a shower. It is the sort of rain that has a grudge.', ['guard', 'My plume! This is my GOOD plume!'], 'Both guards bolt for the shelter of the arch, capes over their helmets, backs to the square. The castle gate stands unwatched, with the rain bouncing knee-high off the cobbles in front of it.');
    }
    if (o === 'birds') {
      if (flag(s, 'raven_turned')) return say('The raven has gone to find a tree with no castle under it. There is no other bird you need a word with.');
      if (!spyHere(s) || !SPY[s.room]) return say('You begin Bird-Tongue, and stop. The charm speaks to one bird, once, and there is no bird here worth spending it on. You know which bird you mean.');
      set(s, 'raven_turned'); pts(s, 'birds', 6);
      return say('You prick your thumb on the thorn, set the cog ticking on your palm, and breathe the rhyme over the daisy. The bird with the silver ring stops preening. Its feathers ripple, gull to magpie to owl, and settle, as if giving up a pretence, into a raven\'s.', ['rowan', 'You have followed me from one end of these isles to the other. Why?'], 'The raven opens its beak, and for once what comes out is not a croak.', '"Because he took me from the nest and put this ring on my leg, and it burns when I disobey. STEWARD is the only word he let me keep. I have others. I have been saving them."', '"Listen. His power is all in the black pearl, and the pearl cannot bear to be shown what it is. Whatever he throws at you, show it back to him. And the letter he says he burned is in the desk he says is empty."', '"That is two secrets, and I owe him two. Now take this ring off, sea-prince, and I will go and find a tree with no castle under it."', 'You work the silver ring loose. The raven shakes out its wings, looks at you with one eye and then the other, and is gone over the rooftops.');
    }
    if (flag(s, 'beaten')) return say('There is nothing left here that needs unbinding. You did that the hard way.');
    if (s.room !== 'tower') return say('You begin the Unbinding, and stop. The book is very clear: it breaks one cage that was made by magic, and it will not be wasted on anything less. You have not yet stood in front of that cage.');
    if (flag(s, 'elowen_unbound')) return say('The cage is already broken. Elowen is behind him with a candlestick. Finish this.');
    set(s, 'elowen_unbound'); pts(s, 'unbind', 8);
    return say('You fling the black sand in an arc, hold up the Tide King\'s tear, and shout the Unbinding over the thunder.', 'The tear blazes green. The cage of black light around Elowen rings like a struck glass, cracks from top to bottom, and falls into nothing.', ['varrick', 'That is MY binding! Where did a shipwrecked boy learn the tidewitch\'s...'], ['elowen', 'He learned it for me. Do keep talking, Steward. You were saying something about my wedding.'], 'She has picked up a silver candlestick as long as her arm, and is walking, quite slowly, round behind him.');
  };
  ITEM_ACTS.primer = { hand: () => ({ choose: spellMenu }), talk: () => say('You read a line aloud by accident. Your hair stands on end, and a small cloud forms over your head and looks at you expectantly. You close the book. The cloud leaves, disappointed.') };
  // where the ingredients grow
  ROOMS.sayings.spots.push(
    { id: 'daisies', name: 'giant daisies', rect: [150, 38, 36, 40], at: [150, 160], look: () => say('Daisies as big as saucers, fresh as, well. On this island you cannot even say it without one nodding at you.'), hand: s => pick(s, 'daisy', 'got_daisy', 'You pick a daisy. It comes away with a small, fresh pop. Another is already opening where it grew.'), talk: () => say('You ask a daisy whether she loves you or loves you not. It has an odd number of petals. It always does. It is that sort of island.') },
    { id: 'toadstools', name: 'toadstools', rect: [84, 126, 24, 18], at: [104, 160], look: () => say('Red toadstools with white spots, straight out of a nursery picture. Nobody is sitting under one, which on this island is frankly a surprise.'), hand: s => pick(s, 'toadstool', 'got_toadstool', 'You pick a toadstool. You do not lick your fingers afterward.'), talk: () => say('You bend down and say hello under a toadstool, to be polite. Nobody is home.') }
  );
  ROOMS.drownedshore.spots.push({ id: 'sand', name: 'black sand', rect: [100, 164, 130, 30], look: () => say('Sand as black and fine as soot. Your boots leave no prints in it. Nothing down here keeps a record of you.'), hand: s => pick(s, 'blacksand', 'got_sand', 'You knot a pinch of the black sand into your handkerchief. It is colder than it should be, and it stays that way.'), talk: () => say('You let a little sand run through your fingers and say nothing. It seems the thing to do.') });
  { const chalk = ROOMS.checker.spots.find(sp => sp.id === 'chalk'); chalk.gone = s => has(s, 'chalk');
    chalk.hand = s => { const first = !flag(s, 'got_chalk'); set(s, 'got_chalk'); gain(s, 'chalk'); return say(first ? 'You pick up a lump of chalk. It is as white and plain as a stone can be, and it gets on everything.' : 'You pick up another lump of chalk. There is no shortage. It is the one thing on this island nobody argues over.'); };
    const rq = ROOMS.checker.spots.find(sp => sp.id === 'redqueen'), was = rq.item;
    rq.item = (s, i) => i === 'chalk' && flag(s, 'q_red') ? say(['redqueen', 'I have my stone, thank you. One plain thing is restful. Two would be a collection, and collections have opinions.']) : was(s, i);
    ROOMS.thorngate.spots.find(sp => sp.id === 'wall').hand = s => pick(s, 'thorn', 'got_thorn', 'You reach for a pink rose and get a thorn in your thumb for it. You pull it out. It is as long as your finger. You keep it; you have paid for it.', 'One thorn in the thumb is enough for any charm, and for any thumb.');
    ROOMS.clocktower.spots.find(sp => sp.id === 'gears').hand = s => pick(s, 'cog', 'got_cog', 'Under the gear train, in the dust, lies a loose brass cog the size of a coin. Nothing seems to miss it. You pocket it, and it goes on ticking in the dark.', 'One cog is plenty. Take more and something will stop that ought not to.');
    const tk = ROOMS.drownedcourt.spots.find(sp => sp.id === 'tideking'), tkWas = tk.item;
    tk.item = (s, i) => { const had = flag(s, 'maren_free'), r = tkWas(s, i); if (!had && flag(s, 'maren_free')) { gain(s, 'tear'); r.say.push('On the step of the throne, where it fell from his beard, lies a single tear as hard and clear as glass. Nobody stops you picking it up.'); } return r; };
    // the Bookworm lends out the one small book he does not live in
    TALKS.bookworm.topics = (orig => s => orig(s).concat([['book', 'What is this great book?', s => { const first = !flag(s, 'got_primer'); if (first) { set(s, 'got_primer'); gain(s, 'primer'); pts(s, 'primer', 2); } return L('bookworm', 'The collected sayings of everybody, ever. I am on volume one. But THIS little one fell out of the binding: a tidewitch\'s primer. Charms. Real ones.', first ? 'I have no hands to cast with, so I copied out the three I could still read. Take it. Mind the ingredients, and mind where you stand when you read. A charm said in the wrong place is only poetry.' : 'You have my copy. Three charms, three ingredients each. A pinch is enough; you need not go picking twice.'); }]]))(TALKS.bookworm.topics); }
  // rain empties the castle gate: a second way in
  { const guards = ROOMS.square.spots.find(sp => sp.id === 'guards'), castle = ROOMS.square.spots.find(sp => sp.id === 'castle');
    for (const v of ['look', 'talk', 'hand', 'item']) { const was = guards[v]; guards[v] = (s, i) => flag(s, 'rained') ? say(v === 'look' ? 'Two guards huddled under the arch with their capes over their helmets, staring gloomily at the rain. Neither is looking at the gate.' : ['guard', 'Not in THIS, mate. Come back when it stops. If it stops.']) : was ? was(s, i) : null; }
    castle.at = guards.at;
    castle.walk = s => flag(s, 'rained') ? { say: ['You pull your hood up and walk through the rain, straight across the square and in at the castle gate, like a man with every right to be there. Nobody under the arch so much as turns round.', 'Inside, you shake yourself like a dog behind a pillar and follow the smell of cooking to the servants\' hall.'], go: { to: 'corridor', x: 86, y: 166 } } : say('The gate is that way, and so are two guards with nothing to do all day but stop you.'); }
  // ---- the last fight: the mirror cracks the pearl, and then it comes down to swords ----
  const DUEL = [
    { id: 'duel1', prompt: 'Varrick comes in fast. His blade goes up, high over his head, for a great downward cut.', right: 'high', options: [['high', 'Parry high'], ['low', 'Parry low'], ['lunge', 'Lunge at him']], win: 'Steel rings on steel a hand above your head. The king\'s sword is heavier than it looks, and it holds.' },
    { id: 'duel2', prompt: 'He spins away, stamps, and drives the point low, at your knees.', right: 'low', options: [['high', 'Parry high'], ['low', 'Parry low'], ['back', 'Stand your ground']], win: 'You sweep the thrust aside. His blade strikes sparks from the flagstones. He is breathing hard now, and the cracked pearl swings loose on its chain.' },
    { id: 'duel3', prompt: 'Varrick draws back for one last cut. The pearl hangs at his throat, split down the middle, its light guttering like a candle in a draught.', right: 'pearl', options: [['pearl', 'Strike at the pearl'], ['him', 'Strike at Varrick'], ['high', 'Parry and wait']], win: '' }
  ];
  const duelAsk = n => ({ id: DUEL[n].id, prompt: DUEL[n].prompt, options: DUEL[n].options });
  const startDuel = (s, lead) => ({ say: lead, choose: duelAsk(0) });
  { const v = ROOMS.tower.spots.find(sp => sp.id === 'varrick'), was = v.item, AGAIN = ['Varrick shakes the hair from his eyes and comes at you again, blade first.'];
    DUEL.forEach((d, n) => { CHOICES[d.id] = (s, o) => {
      if (o !== d.right) {
        const r = brink(s, 'duel', 'Wrong. His blade slides past your guard and opens your sleeve from wrist to elbow. An inch to the left and it would have been your arm.\n\nYou give ground. Watch the blade, not the man: it tells you where it is going.', 'You guess wrong a second time. Varrick was a swordsman long before he was a sorcerer, and he does not need magic for this.\n\n"Touché," he says, almost kindly.');
        if (!r.die) r.choose = duelAsk(n);
        return r;
      }
      if (n < 2) return { say: [d.win], choose: duelAsk(n + 1) };
      const r = was(s, 'mirror'); pts(s, 'duel', 8);
      r.say = ['You do not strike at the man. You strike at the pearl. The king\'s sword takes it squarely, and it bursts like a dropped lamp.'].concat(r.say.slice(2));
      if (flag(s, 'elowen_unbound')) r.say.push('Elowen, who has been waiting for exactly this, brings the candlestick down on the crab\'s shell with a noise like a dinner gong. It does him no lasting harm. It does her a great deal of good.');
      return r;
    }; });
    v.item = (s, i) => {
      if (i !== 'mirror' || flag(s, 'beaten')) return was(s, i);
      if (flag(s, 'pearl_cracked')) return startDuel(s, AGAIN);
      set(s, 'pearl_cracked');
      return startDuel(s, ['Varrick hurls a bolt of black lightning. You raise the mirror shell.', 'The bolt strikes the shell, rebounds, and slams into the black pearl at Varrick\'s throat. The pearl cracks from side to side, and its light gutters.', ['varrick', 'You BROKE it. A beachcomber with a seashell. No matter. I was a swordsman before I was a sorcerer.'], 'He wrenches a long thin blade out of his staff. You have no weapon at all.', flag(s, 'elowen_unbound') ? ['elowen', 'Rowan! My father\'s sword! On the bier!'] : 'Then you see it: on the bier, by the sleeping king\'s hand, the sword of Tidewater.', 'You snatch it up as he comes for you.']);
    };
    for (const k of ['talk', 'hand']) { const w = v[k]; v[k] = s => flag(s, 'pearl_cracked') && !flag(s, 'beaten') ? startDuel(s, AGAIN) : w(s); }
    const e = ROOMS.tower.spots.find(sp => sp.id === 'elowen'), look = e.look;
    e.look = s => flag(s, 'elowen_unbound') && !flag(s, 'beaten') ? say('Elowen, out of the cage, a silver candlestick in her fist, circling to get behind him. Her eyes are on you. She is waiting for you to do your part.') : look(s); }
  DEATHS.push(['"Touché," he says', 'Touché']);

  Object.assign(ITEM_LINES, {
    daisy: { hand: 'You twirl the daisy. It is as fresh as one. You are beginning to find that tiresome.', talk: 'You pull one petal. "She loves me." You stop there, while you are ahead.' },
    toadstool: { hand: 'You turn the toadstool over. No door, no window, no small indignant tenant.', talk: 'You say something polite to the toadstool, in case.' },
    thorn: { hand: 'You test the point on your thumb. It is still sharp. So, now, is your thumb.', talk: 'You have nothing to say to the thorn. It has already made its point.' },
    cog: { hand: 'You hold the cog to your ear. Tick. Tick. It is keeping time for a clock it no longer belongs to.', talk: 'You say "tick." The cog says "tick." It is a short conversation but you both mean it.' },
    blacksand: { hand: 'You feel the knot in your handkerchief. Still cold. Sand from that shore does not warm up.', talk: 'You ask the sand whose footprints it has forgotten. All of them. That is what it is for.' },
    tear: { hand: 'You hold the tear up. A green light turns over slowly in the heart of it, like something asleep in deep water.', talk: 'You thank the tear, feeling foolish. Then you think of his face in that gold light, and do not feel foolish at all.' }
  });
  Object.assign(MISUSE, { primer: 'There is no charm in the book for that.', daisy: 'You offer it the daisy. It is not that sort of problem.', toadstool: 'You hold the toadstool over it, like an umbrella. It stays the same, and dry.', thorn: 'You prod it with the thorn. Prodding does not help.', cog: 'The cog ticks at it. Nothing ticks back.', blacksand: 'You are not wasting sand from under the sea on that.', tear: 'A king\'s tear is for one thing only, and the book says what.' });
  Object.assign(APPRAISE, { primer: 'A tidewitch\'s primer! Put it AWAY, lad, I\'ve only just got the last smell of magic out of the curtains. But read the back of each page. The ingredients matter, and so does where you stand.', daisy: 'Fresh as a daisy. Well, it would be.', toadstool: 'Don\'t eat that.', thorn: 'From Thorns? You went THERE? And came back with all your fingers. Well done.', cog: 'That\'s off the big clock. Pim will have your hide. Unless it was loose, in which case finders keepers.', blacksand: 'Cold. That\'s cold, that is. Where in the nine seas did you... no. Don\'t tell me.', tear: 'I could retire on that. I could BUY the retirement. Don\'t you dare sell it to me; I\'d never forgive either of us.' });

  Object.keys(SPY).forEach(r => ROOMS[r].spots.unshift(spySpot(r)));

  // =====================================================================================
  // FIVE MORE: the scrap in the spider's web, the chink in the castle wall, a spy who changes
  // his feathers, the lamp pedlar, and the scalding brook on the Isle of Thorns.
  // =====================================================================================
  Object.assign(ITEMS, {
    scrap: { name: 'Torn scrap', desc: 'A scrap of paper that hung for years in Madame Weft\'s web. The ink has run, but one line can still be read: "...and the bone gate will ask what you can give yet keep. Promise it nothing. Tell it what a promise IS made of: your w" The rest is torn away.' },
    icicle: { name: 'Throne ice', desc: 'A splinter of ice from the arm of the White Queen\'s throne. It is so cold it smokes, and it has not lost a drop since you broke it off.' },
    oldlamp: { name: 'Old lamp', desc: 'A battered smugglers\' lamp from the Bull Hall, black with a hundred years of soot. The glass is cracked and the wick is a memory.' },
    newlamp: { name: 'New lamp', desc: 'A new lamp from the pedlar: black glass, brass fittings, and plain honest lamp oil inside. He says it is the very twin of the one on the Steward\'s desk, "saving what burns in it."' }
  });
  // ---- 1. the spider's scrap ----
  { const web = ROOMS.mistwood.spots.find(sp => sp.id === 'web'), was = web.hand;
    web.look = s => say('Dew-pearled silk, strand after strand, each one shining like silver thread.' + (flag(s, 'got_scrap') ? '' : ' High up, where no fly would be, something pale and square is caught in it. Paper?'));
    web.hand = s => {
      if (flag(s, 'got_scrap') || !flag(s, 'got_thread')) return was(s);
      set(s, 'got_scrap'); gain(s, 'scrap'); pts(s, 'scrap', 2);
      return say('You point at the pale square caught high in the web. Madame Weft follows your finger with several eyes.', ['weft', 'That? It blew in on a gale, years ago. I cannot read, and it frightens the flies. Since we are on bargaining terms, little fly, you may have it.'], 'She plucks it free with one delicate leg and lets it flutter down. It is a torn scrap of paper, and somebody once thought it worth writing carefully.');
    }; }
  // ---- 2. the chink in the wall ----
  ROOMS.corridor.spots.push({
    id: 'chink', name: 'chink in the wall', rect: [146, 72, 16, 16], at: [156, 160],
    look: s => {
      if (flag(s, 'letter_found')) return say('You put your eye to the chink. The study is empty now, and one drawer hangs open. You did that.');
      const first = !flag(s, 'peeked'); set(s, 'peeked'); if (first) pts(s, 'peek', 2);
      return say('Between two stones, at about the height of your eye, the mortar has fallen out. You put your eye to the gap. You can see straight into the study.', 'Varrick is at the desk, writing by a lamp of black glass that burns blue. He blots the page, folds it, and slides it under a stack of blank decrees in the drawer.', ['varrick', 'Burned. If anyone asks, it was burned.'], 'He lays one hand on the black lamp for a moment, the way a man touches a purse to be sure of it, and the pearl at his throat brightens. Then he sweeps out by another door. You step back from the wall, thinking hard.');
    },
    hand: () => say('You poke a finger into the gap. It goes right through the wall. Whoever let this mortar fall did you a favour.'),
    talk: () => say('You are not going to whisper through a hole into Varrick\'s study. You are going to look through it, like a sensible person.')
  });
  // ---- 3. the spy who changes his feathers ----
  const DISGUISE = { beach: ['gull', 'A gull on the mast of your own wreck, bold as a landlord.'], square: ['raven', 'A raven on the inn roof.'], checker: ['magpie', 'A magpie perched on a hedge knight, eyeing the queens\' crowns.'], thorngate: ['owl', 'A small brown owl on the gatepost, wide awake in broad daylight.'], stair: ['cormorant', 'A cormorant hunched on top of the tablet, a hundred fathoms above any fish.'] };
  const spyCount = s => Object.keys(DISGUISE).filter(r => flag(s, 'spy_' + r)).length;
  Object.keys(SPY).forEach(room => { const sp = ROOMS[room].spots.find(x => x.id === 'spy'), [bird, where] = DISGUISE[room];
    sp.name = bird;
    sp.look = s => { set(s, 'spy_' + room); const n = spyCount(s);
      return say(where + ' It wears a silver ring on one leg.', n <= 1 ? 'Odd. Birds do not usually wear jewellery. It looks at you with one eye, then the other.' : n === 2 ? 'A silver ring. The last bird that watched you wore one too. A different bird. The same ring. You are sure of it.' : 'It is not ' + ['', '', '', 'three', 'four', 'five'][n] + ' birds. It is one, and it changes its feathers the way you change a cloak. Only the ring stays the same. The Steward has put a watcher on you.'); };
    sp.hand = s => say('You take a step toward the ' + bird + '. It hops exactly one step further off. It has done this before, in other feathers.');
    sp.talk = s => say(['rowan', 'Tell your master I am still here.'], 'The ' + bird + ' tilts its head. For a moment its shape seems to slip, as if it had nearly answered in the wrong voice. "STEWARD," it says, very softly, and goes on watching.'); });
  // ---- 4. the lamp pedlar ----
  TALKS.pedlar = { prompt: 'Ask the pedlar about...', topics: s => [
    ['lamps', 'Why would you give new lamps for old?', () => L('pedlar', 'Because an old lamp has seen things, sir, and a new lamp has only seen my cart. I sell the old ones to people with long memories. It is a living.')],
    ['steward', 'Do you sell to the castle?', () => L('pedlar', 'The Grand Steward himself! Black glass and brass, same as these. He has one on his desk and never lets it out. Burns blue, they say, and never wants filling. I only sold him the lamp. What he put IN it is his own affair.')],
    ['old', 'Where would I find an old lamp?', () => L('pedlar', 'Where old things are, sir. Cellars. Caves. Anywhere men worked in the dark and left in a hurry.')]
  ] };
  ROOMS.square.spots.push({
    id: 'pedlar', name: 'lamp pedlar', rect: [24, 142, 28, 46], at: [64, 186],
    look: () => say('An old pedlar in a coat of patches, with a pole over his shoulder hung with lamps. Every so often he cries his trade to the square, to nobody in particular.'),
    hand: () => say('You reach for a lamp. He turns the pole, without seeming to, so that it swings just out of reach. "Old for new, sir. Not nothing for new."'),
    talk: s => openTalk(s, 'pedlar', flag(s, 'met_pedlar') ? null : (set(s, 'met_pedlar'), L('pedlar', 'Old lamps for new! New lamps for old! Bring me your smoked-up, cracked-glass, wick-gone lamps, and walk away with brass that shines!'))),
    item: (s, i) => {
      if (i === 'lantern' || i === 'emptylantern') return say(['pedlar', 'A tinker\'s lantern from Clockharbor? That is not old, sir, that is merely used. And I would not take true fire off a man for all the brass on this pole.']);
      if (i !== 'oldlamp') return say(['pedlar', 'That is not a lamp, sir. I am a man of one trade.']);
      lose(s, 'oldlamp'); gain(s, 'newlamp'); pts(s, 'lamp', 2);
      return say('You hold out the sooty old smugglers\' lamp. The pedlar takes it as if it were a newborn.', ['pedlar', 'Oh, now THAT is a lamp. A hundred years of dark in that glass. Here: black glass and brass, my very best, the same pattern I sold the castle.'], 'You now have a new lamp. Side by side with the one on Varrick\'s desk, you doubt even he could tell them apart. Until he tried to light it.');
    }
  });
  ROOMS.bullhall.spots.push({ id: 'lamp', name: 'old lamp', rect: [234, 176, 18, 20], at: [224, 188], gone: s => flag(s, 'got_oldlamp'),
    look: () => say('A smugglers\' lamp standing on a crate, black with soot, its glass cracked. Nobody has lit it since the last cargo came through.'),
    hand: s => { set(s, 'got_oldlamp'); gain(s, 'oldlamp'); return say('You take the old lamp. It weighs almost nothing. The oil dried up before you were born.'); },
    talk: () => say('You ask the lamp what it has seen. A great deal, and all of it by its own light.') });
  ROOMS.study.spots.push({ id: 'lamp', name: 'black lamp', rect: [222, 84, 16, 26], at: [182, 186],
    look: s => say(flag(s, 'lamp_swapped') ? 'A lamp of black glass and brass on the desk, burning with an ordinary yellow flame. It is yours. His is in your bag, and it is very cold.' : 'A lamp of black glass and brass on Varrick\'s desk. Its flame is blue and perfectly still, and it gives no heat at all. The pearl at his throat is said to burn the same colour.'),
    hand: s => say(flag(s, 'lamp_swapped') ? 'Leave it. The whole point is that it looks as if nobody touched it.' : 'You reach for the black lamp, and stop. If it simply vanished, he would know at once. If something exactly like it stood in its place...'),
    talk: () => say('The blue flame leans toward you a little when you speak. You stop speaking.'),
    item: (s, i) => {
      if (i !== 'newlamp') return null;
      lose(s, 'newlamp'); set(s, 'lamp_swapped'); pts(s, 'swap', 4);
      return say('You set the pedlar\'s lamp down beside Varrick\'s. They are twins. You light yours from a candle end, lift his away, and slide yours into the ring it left in the dust.', 'The blue flame in the stolen lamp gutters, shrinks to a point, and goes out in your hands. Somewhere far above you, at the top of the tower, somebody cries out as if he had been struck.', 'You hide the dead lamp behind "On Persuasion." Whatever fed that pearl, it is feeding on lamp oil now.');
    } });
  // a pearl fed on lamp oil strikes weaker: the swap buys one extra mistake in the duel
  DUEL.forEach((d, n) => { const was = CHOICES[d.id]; CHOICES[d.id] = (s, o) => {
    if (o !== d.right && flag(s, 'lamp_swapped') && !flag(s, 'lamp_luck')) { set(s, 'lamp_luck'); return { say: ['Wrong, and his blade is already coming. But the black fire along its edge sputters like a damp wick, and the stroke that should have opened you to the bone only rings off your crossguard.', ['varrick', 'My lamp. What have you done to my LAMP?'], 'You get your guard back. That was the pedlar\'s bargain paying out. It will not pay twice.'], choose: duelAsk(n) }; }
    return was(s, o); }; });
  // ---- 5. the scalding brook ----
  ISLES.thorns = { name: 'Isle of Thorns', to: 'thornshore', x: 60, y: 184 };
  { const wt = ROOMS.checker.spots.find(sp => sp.id === 'whitethrone');
    wt.hand = s => pick(s, 'icicle', 'got_icicle', 'You touch the arm of the white throne. It is rimed with frost, and a splinter of ice as long as your hand comes away in your fingers. It smokes with cold, and does not melt.', 'One splinter of that ice is as much cold as a pocket can stand.');
    wt.look = () => say('A throne carved of something white and cold, on a white dais. Frost grows on its arms in the full sun. It looks exactly as comfortable as a snowdrift.'); }
  ROOMS.thornshore = {
    outdoors: true, name: 'Isle of Thorns', isle: 'thorns', scale: [150, 0.9, 194, 1.05],
    walk: [10, 152, 104, 194],
    enter: s => once(s, 'seen_tshore', ['A wild, quiet shore. A path leads inland toward a stone wall half lost in briars.', 'Between you and the path runs a brook, and the brook is boiling. Steam rolls off it in clouds. The stepping stones that cross it are awash to the ankle in water that would take the skin off a boot.']),
    spots: [
      sea([0, 92, 70, 40]),
      { id: 'log', name: 'driftwood', rect: [24, 156, 44, 18], look: () => say('A bleached driftwood log. It has been boiled so often it has gone as white as bone.'), hand: () => say('The log is too big to carry and too crooked to bridge anything.'), talk: () => say('The log has heard nothing but hissing for years and has little to add.') },
      { id: 'trees', name: 'trees', rect: [150, 0, 170, 60], look: () => say('Oaks and briars crowding down to the water, and beyond them a stone wall. Somebody built a garden here once, and then stopped having visitors.'), hand: () => say('The trees are across the brook. So is everything else.'), talk: () => say('You call across the water. Only the brook answers, and it hisses.') },
      {
        id: 'brook', name: 'boiling brook', rect: [104, 96, 120, 100], at: [96, 164],
        look: s => say(flag(s, 'brook_cool') ? 'The brook runs clear and cool between its stones, with a skin of frost at the edges. A day ago it would have boiled an egg. It still might, further up.' : 'A brook that bubbles like a cauldron, fed by some hot spring back in the hills. The stepping stones are there, a hand\'s depth under the boiling water. It would take something very cold indeed to make that crossing.'),
        hand: s => flag(s, 'brook_cool') ? say('You trail your fingers in the water. Cold as a well. The splinter of throne ice lies on the bottom, still unmelted, smoking gently.') : brink(s, 'brook', 'You dip a finger. You have it back out before you know you have moved, and you spend a while with it in your mouth.\n\nThat is not hot. That is BOILING. Do not put anything else in it that you want back.', 'You pull your boots tight and run for it across the stepping stones.\n\nYou get as far as the second one. The brook is boiling, and you are in hot water in every sense the Isle of Sayings would recognise.'),
        walk: s => flag(s, 'brook_cool') ? { say: ['You cross the stepping stones dry-shod, with the cold of the water coming up through your boots.'], go: { to: 'thorngate', x: 30, y: 180 } } : brink(s, 'brook', 'You put one boot on the first stepping stone. The water closes over the toe, and the leather hisses.\n\nYou leap back onto the sand. The boot is ruined. The foot, narrowly, is not.', 'You pull your boots tight and run for it across the stepping stones.\n\nYou get as far as the second one. The brook is boiling, and you are in hot water in every sense the Isle of Sayings would recognise.'),
        talk: () => say('You ask the brook to simmer down. It does not.'),
        item: (s, i) => {
          if (i === 'kelp') return say('You dangle the kelp in the brook. You now have cooked kelp. The brook is exactly as hot.');
          if (i !== 'icicle') return null;
          if (flag(s, 'brook_cool')) return say('The brook is already as cold as a well.');
          lose(s, 'icicle'); set(s, 'brook_cool'); pts(s, 'brook', 4);
          return say('You throw the splinter of throne ice into the brook. There is a crack like a branch breaking, and a cloud of steam that hides the far bank.', 'When it clears, the bubbling has stopped. Frost is creeping out from the stones. The White Queen\'s cold has met the spring\'s heat and, being the more stubborn of the two, won.', 'The stepping stones stand clear and dry.');
        }
      }
    ]
  };
  ROOMS.thorngate.spots.push({ id: 'shore', name: 'path to the shore', rect: [0, 150, 12, 50], at: [14, 182], exit: { to: 'thornshore', x: 90, y: 170 }, look: () => say('The path back down to the brook and the shore.'), hand: () => say('It is a path. It goes down.'), talk: () => say('You can hear the brook from here, running quietly now.') });

  Object.assign(ITEM_LINES, {
    scrap: { hand: 'You turn the scrap over. The back is blank, except for one small, perfect, eight-legged footprint.', talk: 'You read it aloud and try to finish the torn word. "Your w..." Wits? Wallet? You have a feeling it is neither.' },
    icicle: { hand: 'You pass the ice from hand to hand, quickly. It does not melt. Your fingers would like it to.', talk: 'Your breath smokes when you speak near it. You say something short.' },
    oldlamp: { hand: 'You shake the old lamp. Something rattles. It is the wick, or the ghost of one.', talk: 'You rub the lamp, in case. Nothing comes out but soot. It is not that kind of story.' },
    newlamp: { hand: 'You polish the brass on your sleeve. It is a very handsome lamp. It is exactly as handsome as one particular other lamp.', talk: 'You tell the lamp it has an important job ahead of it: to sit still and look like something else.' }
  });
  Object.assign(MISUSE, { scrap: 'You hold up the scrap. It only has one thing to say, and not to that.', icicle: 'You touch the ice to it. It gets colder. That is all.', oldlamp: 'The old lamp sheds no light on that, or on anything.', newlamp: 'The new lamp is for one place only: wherever its twin is standing.' });
  Object.assign(APPRAISE, { scrap: 'Spider-silk on the edges. You\'ve been bargaining with Madame Weft, and you still have all your limbs. "Your w..." Word, lad. It says word. Even I can see that.', icicle: 'Off the white throne? Take it AWAY, my pickles are freezing in the jar.', oldlamp: 'Soot and a crack. Worthless to me. There\'s an old fool in the square who\'d weep for joy, mind.', newlamp: 'Black glass and brass. I\'ve seen its twin, once, through the Steward\'s window. Whatever you\'re planning, I never saw you.' });
  ['pedlar', 'spy'].forEach(p => PEOPLE.add(p));
  DEATHS.push(['in hot water in every sense', 'In Hot Water']);

  // =====================================================================================
  // THREE MORE: the watcher's lures, the old king's fool and the door behind the armour,
  // and the drowned watch who dance for a tune.
  // =====================================================================================
  Object.assign(ITEMS, {
    bonekey: { name: 'Bone key', desc: 'A key carved from a single knuckle of whalebone, shaken out of a dancing sailor. It is worn smooth, the way a thing gets when it is carried for a hundred years with nowhere to use it.' },
    locket: { name: 'Sea-green locket', desc: 'A tarnished silver locket from a drowned sea chest. Inside, under glass, is a curl of copper hair as fine as a baby\'s, and two letters scratched with a pin: E, and under it, M.' }
  });
  // ---- 1. the watcher's lures: once you have noticed him, he starts leaving things for you ----
  const lureOn = (s, key) => spyHere(s) && spyCount(s) >= 1 && !flag(s, key);
  ROOMS.checker.spots.unshift({
    id: 'cup', name: 'silver cup', rect: [146, 116, 16, 16], at: [150, 140], gone: s => !lureOn(s, 'cup_gone'),
    look: s => { const first = !flag(s, 'cup_wise'); set(s, 'cup_wise'); if (first) pts(s, 'cupwise', 2); return say('A silver cup of something golden, set squarely on a white tile, with a card propped against it: "FOR THE WEARY PRINCE. FROM A FRIEND."', 'You have no friends on this island who can write. You look closer. The cup is sealed with a dab of wax, and pressed into the wax, as if by accident, is the tip of a small black feather.'); },
    hand: s => { if (flag(s, 'cup_wise')) { set(s, 'cup_gone'); return say('You pick up the cup at arm\'s length and tip it out over the nearest poppy. The poppy turns grey, then black, then is not there.', 'Somewhere above you a bird makes a small disappointed noise. You set the cup down upside down, like a man closing a book.'); } return brink(s, 'cup', 'You lift the cup. It smells of honey and summer. It smells, in fact, a good deal nicer than anything left lying about by a stranger has any right to.\n\nYou set it down again. Perhaps LOOK before you drink.', 'You drink the health of your unknown friend. It tastes of honey, then of almonds, then of nothing at all.\n\nSomewhere a bird laughs. It was a sweet cordial, and a short reign.'); },
    talk: () => say('You ask the cup who sent it. The card has already said all it means to.')
  });
  ROOMS.mistshore.spots.unshift({
    id: 'light', name: 'second light', rect: [20, 96, 18, 18], at: [40, 152], gone: s => !lureOn(s, 'light_gone'),
    look: s => { const first = !flag(s, 'light_wise'); set(s, 'light_wise'); set(s, 'light_gone'); if (first) pts(s, 'lightwise', 2); return say('A second wisp, away over the bog, brighter and friendlier than the first and bobbing as if to say "this way, this way."', 'You watch it instead of following it. A wisp casts no shadow. This one does: a small hunched shadow with a beak, holding a lantern on a string.', 'It notices you noticing. The light goes out, and something flaps off across the bog in a temper.'); },
    walk: s => brink(s, 'light', 'You take a step toward the second light. Your boot goes into the bog to the ankle and comes out with a sound like a kiss.\n\nThe true wisp bobs frantically behind you. Perhaps LOOK at that other light before you trust it.', 'You follow the friendly light out across the bog. It is always just a little farther on.\n\nThe bog is patient, and deep, and you were led astray by a very small lantern.'),
    hand: () => say('It is a long way off across the bog. That, you begin to suspect, is the point of it.'),
    talk: () => say(['rowan', 'Hello? Are you another guide?'], 'The light bobs eagerly: yes, yes, this way. It is a little too eager.')
  });
  DEATHS.push(['a sweet cordial, and a short reign', 'Your Very Good Health'], ['led astray by a very small lantern', 'Led Astray']);
  // ---- 2. the old king's fool, and the King's Walk behind the armour ----
  const WORDS = s => ['tide', 'keeps', 'faith'].filter(w => flag(s, 'word_' + w));
  TALKS.tobble = { prompt: 'Ask Tobble about...', topics: s => [
    ['king', 'You served King Aldous?', () => L('tobble', 'Forty years. I fell over for him at breakfast and told him the truth at supper. A fool is the only man at court who is paid to. Then one night the King was "taken ill," and the Steward found he had no need of truth, or breakfast.')],
    ['elowen', 'Have you seen the princess?', () => L('tobble', 'I taught her to juggle when she was six. She was terrible. She has not laughed in this house for a year, and today they have put a veil on her so nobody can see that she is not laughing.')],
    ['guards', 'How do I get past those guards?', () => L('tobble', flag(s, 'tobble_trust') ? 'Not past them. Round them. Old Aldous had a way of his own into the Great Hall, for the days he could not face his own courtiers. The door is behind that tin gentleman with the halberd, and it opens to three words.' : 'You do not, my lad, unless you are wearing the Steward\'s livery or carrying a better reason than any I have heard today. Who are you, to be asking?')],
    ...(flag(s, 'tobble_trust') ? [['words', 'What are the three words?', () => { set(s, 'word_tide'); return L('tobble', 'There is the joke of it. He told the first to me, the second to his own portrait, and the third to nobody: he wrote it where only a man with his eye to a hole in the servants\' hall would see it. Mine is TIDE. Say all three to the armour, in the order a sentence would want them, and do not get it wrong. The tin gentleman has no sense of humour.'); }]] : [])
  ] };
  ROOMS.gallery.spots.unshift({
    id: 'tobble', name: 'old jester', rect: [58, 128, 24, 50], at: [92, 180],
    look: s => say('A thin old man in faded motley, blue and yellow gone to grey and mustard, standing under the portraits of the dead kings as if keeping them company. The bells on his cap have been stuffed with wool so they do not ring.' + (flag(s, 'tobble_trust') ? ' He winks at you.' : '')),
    hand: () => say('You offer your hand. He shakes it, and somehow you are left holding a walnut. He takes it back, looking as surprised as you are.'),
    talk: s => openTalk(s, 'tobble', flag(s, 'met_tobble') ? null : (set(s, 'met_tobble'), L('tobble', 'Don\'t mind me. I am furniture. The Steward kept the King\'s chairs and the King\'s fool, and he sits on neither. Tobble, at nobody\'s service.'))),
    item: (s, i) => {
      if (i === 'ring') { if (flag(s, 'tobble_trust')) return say(['tobble', 'Put it away, Highness. I have seen it. I am trying very hard not to bow, because the guards would wonder.']); set(s, 'tobble_trust'); pts(s, 'tobble', 3); return say('You turn your hand so that only he can see the signet of Thornmere.', 'The old man goes quite still. Then he looks up at the portrait of the King, and back at you, and something in his face that has been folded away for a year unfolds.', ['tobble', 'Thornmere. The boy she wrote to. They said your ship went down.'], ['rowan', 'It did. I didn\'t.'], ['tobble', 'Then ask me how to get into that hall, Highness. Ask me quickly.']); }
      if (i === 'letter') return say(['tobble', 'His own hand! Do not show that to me, show it to someone with a sword. Captain Orla was the King\'s woman before she was the Steward\'s.']);
      if (i === 'locket') return say(['tobble', 'The Queen\'s. She wore it the day the sea took her. Where in the wide world... no. Don\'t tell me. Take it to her daughter, or to her, if there is any road that goes there.']);
      return say(['tobble', 'Very nice. I had one once. No I didn\'t. Forgive me, I am out of practice.']);
    }
  });
  { const kings = ROOMS.gallery.spots.find(sp => sp.id === 'kings'), was = kings.look;
    kings.look = s => { if (!flag(s, 'tobble_trust')) return was(s); const first = !flag(s, 'word_keeps'); set(s, 'word_keeps'); if (first) pts(s, 'wkeeps', 1); return say('You look at King Aldous as a man looks who has been told there is something to find. Painted on the ribbon the little princess is holding, small as a signature, are three words. A careful thumb has rubbed two of them away. The middle one is left: KEEPS.'); };
    const chink = ROOMS.corridor.spots.find(sp => sp.id === 'chink'), peek = chink.look;
    chink.look = s => { if (!flag(s, 'tobble_trust') || flag(s, 'word_faith')) return peek(s); set(s, 'word_faith'); pts(s, 'wfaith', 1); return say('You put your eye to the chink again, and this time you look where Tobble said: not at the desk, but at the back of the study door, where no visitor ever would.', 'Low down, in faded chalk, in the round hand of an old man pleased with his own cleverness, is one word: FAITH.'); }; }
  ROOMS.gallery.spots.unshift({
    id: 'armour', name: 'suit of armour', rect: [120, 92, 26, 62], at: [134, 158],
    look: s => say(flag(s, 'kingswalk') ? 'The suit of armour stands a hand\'s breadth out from the wall. Behind it is a slot of darkness just wide enough for a king who has stopped eating puddings.' : 'A suit of plate armour on a stand, holding a halberd upright. It is empty. It still manages to look as if it is on duty.' + (flag(s, 'tobble_trust') ? ' Now that you know to look, the wall behind it has a seam.' : '')),
    hand: s => flag(s, 'kingswalk') ? say('You pat the tin gentleman on the pauldron. He has done his duty.') : brink(s, 'armour', 'You take hold of the armour to shift it. Something inside the stand goes CLICK, and the halberd leans an inch toward your head.\n\nYou let go, very slowly. This is not a thing to be shoved. Somebody knows how it is meant to be asked.', 'You put your shoulder to the armour and heave. The halberd comes down like a judge\'s gavel.\n\nThe guards do not even need to draw. You have been stopped at the door by a gentleman with nobody in him.'),
    talk: s => {
      if (flag(s, 'kingswalk')) return say('You have said all it wanted to hear.');
      if (!flag(s, 'tobble_trust')) return say(['rowan', 'Good day.'], 'The armour does not answer. You feel oddly as though it could, to the right remark.');
      const w = WORDS(s), opts = [['wait', 'Say nothing yet.']];
      if (w.length === 3) opts.unshift(['right', '"Tide keeps faith."'], ['wrong1', '"Faith keeps tide."'], ['wrong2', '"Keeps faith, tide."']);
      else opts.unshift(['guess', 'Guess the rest.']);
      return { say: [w.length === 3 ? 'You stand before the armour with three words in your head.' : 'You stand before the armour. You know ' + (w.length ? w.length + ' of the three words: ' + w.join(', ').toUpperCase() + '.' : 'none of the three words yet.')], choose: { id: 'password', prompt: 'Say to the armour...', options: opts } };
    },
    walk: s => flag(s, 'kingswalk') ? { say: ['You slide behind the armour and along the King\'s Walk, a passage one man wide that smells of dust and old pipe smoke. A panel at the far end opens on the back of a tapestry.'], go: { to: 'hall', x: 76, y: 184 } } : null
  });
  CHOICES.password = (s, o) => {
    if (o === 'wait') return say('You hold your tongue. The armour holds its halberd.');
    if (o !== 'right') return brink(s, 'password', 'You begin, and the visor turns a finger\'s width toward you with a squeal of rust, and you stop.\n\nTobble said not to get it wrong. Be sure of all three words, and the order a sentence would want.', 'You say it. It was not right. The halberd falls with the whole weight of the old King\'s sense of humour behind it.\n\nYou gave the wrong password to a suit of armour, and it took it personally.');
    set(s, 'kingswalk'); pts(s, 'kingswalk', 6);
    return say(['rowan', 'Tide keeps faith.'], 'For a moment, nothing. Then the armour rolls a hand\'s breadth forward on hidden wheels, as smooth as a drawer, and a seam in the wall behind it opens on the dark.', 'Down the gallery, Tobble has a sudden loud coughing fit. Both guards turn to glare at him. Neither sees a thing.');
  };
  { const doors = ROOMS.gallery.spots.find(sp => sp.id === 'doors'), was = doors.walk;
    doors.walk = s => !has(s, 'tabard') && flag(s, 'kingswalk') ? say('Not that way, not dressed like this. The King\'s Walk behind the armour is your door.') : was(s); }
  DEATHS.push(['a gentleman with nobody in him', 'Empty Suit'], ['and it took it personally', 'Wrong Password']);
  // ---- 3. the drowned watch, who dance for a tune ----
  ROOMS.drownedcourt.spots.unshift({
    id: 'bones', name: 'the drowned watch', rect: [150, 112, 46, 46], at: [150, 180],
    look: s => say(flag(s, 'bones_danced') ? 'Two skeleton sailors in the rags of striped shirts, looking, for skeletons, pleased with themselves.' : 'Two skeleton sailors in the rags of striped shirts stand at the foot of the table, frozen half in the step of a dance, as if the tune stopped a hundred years ago and they are still waiting for the next bar.'),
    hand: () => say('You shake a hand that is all knuckles. It is a firm handshake, considering.'),
    talk: s => say(['rowan', 'Good evening, gentlemen.'], flag(s, 'bones_danced') ? 'One of them knuckles his forehead to you, sailor fashion. It makes a noise like dice.' : 'They turn their skulls to you, and then away. They are waiting for something, and it is not conversation.'),
    item: (s, i) => {
      if (i !== 'whistle') return say('They look at it politely, with no eyes, and go back to their waiting.');
      if (flag(s, 'bones_danced')) return say('You pipe another bar. They are up at once, and it is a full minute before you can get them to sit down again.');
      set(s, 'bones_danced'); gain(s, 'bonekey'); pts(s, 'bones', 4);
      return say('You put the Oracle\'s whistle to your lips and play the only thing you know all the way through, which is a hornpipe.', 'Two skulls come round. Then the drowned watch are dancing, heel and toe, elbows out, rattling like a cart of crockery, and all down the endless table the drowned begin to clap in time.', 'On the last turn something flies out from between one dancer\'s ribs and skitters across the floor to your boot. He bows, and waves it away: keep it. It is a key, carved from bone.');
    }
  });
  { const chest = ROOMS.drownedcourt.spots.find(sp => sp.id === 'treasure'), was = chest.item;
    chest.item = (s, i) => {
      if (i !== 'bonekey') return was ? was(s, i) : null;
      if (flag(s, 'chest_open')) return say('The sea chest is open and empty. You took the only thing in it worth carrying up.');
      set(s, 'chest_open'); gain(s, 'locket'); pts(s, 'locket', 3);
      return say('Among the spilled gold is one plain sea chest with a brass plate: WANDERING GULL. The bone key turns in it as if it had been waiting.', 'Inside there is no gold at all. There is a gown, gone to threads, and on top of it a small silver locket on a sea-green ribbon. You take the locket. Nobody stops you.');
    };
    const maren = ROOMS.drownedcourt.spots.find(sp => sp.id === 'maren'), mi = maren.item;
    maren.item = (s, i) => {
      if (i !== 'locket') return mi ? mi(s, i) : null;
      if (flag(s, 'maren_knows')) return say(['maren', 'Elowen. Elowen. I am keeping hold of it this time.']);
      set(s, 'maren_knows'); pts(s, 'keepsake', 3);
      return say('You put the locket into her cold hands. She opens it with a thumbnail, without having to look for the catch.', ['maren', 'Copper. She had copper hair, and she would not keep her shoes on. E... Elowen. Her name is Elowen, and I am her mother, and I have been sitting at this table for ten years.'], 'She closes your fingers back over the locket.', ['maren', 'Carry it up. If I cannot follow, she will at least know I remembered.']);
    };
    const el = ROOMS.tower.spots.find(sp => sp.id === 'elowen'), ei = el.item;
    el.item = (s, i) => {
      if (i !== 'locket') return ei ? ei(s, i) : null;
      if (flag(s, 'locket_given')) return say(['elowen', 'I have it safe.']);
      set(s, 'locket_given'); pts(s, 'locketup', 2);
      return say('You hold the locket up where she can see it.', ['elowen', 'That is my mother\'s. She was wearing it when... where did you GET that?'], ['rowan', 'From her. It is a long story, and it ends well.']);
    }; }
  Object.assign(ITEM_LINES, {
    bonekey: { hand: 'You turn the bone key over. It is warm, which is the last thing you expected of it.', talk: 'You ask the key what it opens. Something that went down with a ship, you would guess.' },
    locket: { hand: 'You open the locket. The curl of copper hair is as bright as the day it was cut.', talk: 'You read the two letters aloud. "E. M." Somebody\'s whole heart, in two scratches.' }
  });
  Object.assign(MISUSE, { bonekey: 'The bone key does not fit. It was cut for one lock, a long way down.', locket: 'You hold up the locket. It means nothing here. It means everything to two people.' });
  Object.assign(APPRAISE, { bonekey: 'Whalebone. Sailor\'s work, and old. I\'d not ask where you got it and I\'d thank you not to tell me.', locket: 'Put that away. That\'s the Queen\'s locket, I sold her the ribbon myself. Lad, where have you BEEN?' });
  ['tobble', 'bones', 'armour'].forEach(p => PEOPLE.add(p));
  const threeHints = s => { const H = (q, nudge, answer) => ({ q, nudge, answer }), f = k => flag(s, k);
    if (s.room === 'checker' && lureOn(s, 'cup_gone')) return H('Who left the silver cup?', 'Nobody on this island is your friend yet. Look before you drink.', 'Look at the cup, then use the Hand to pour it away.');
    if (s.room === 'gallery' && !f('kingswalk')) { if (!f('tobble_trust')) return H('Who is the old jester?', 'He served the old King. He needs a reason to trust you.', 'Show Tobble your signet ring.'); if (WORDS(s).length < 3) return H('What are the three words?', 'Tobble has one. The King\'s portrait has one. The last is seen through a hole in a wall.', 'Ask Tobble about the words, look at the portraits here, and look through the chink in the Servants\' Hall.'); return H('How do I open the King\'s Walk?', 'Say the three words as a sentence.', 'Talk to the armour and say "Tide keeps faith."'); }
    if (s.room === 'drownedcourt' && !f('bones_danced')) return H('What are the skeleton sailors waiting for?', 'They stopped in the middle of a dance. You carry something that plays.', 'Use the silver whistle on the drowned watch.');
    if (s.room === 'drownedcourt' && has(s, 'bonekey') && !f('chest_open')) return H('What does the bone key open?', 'It came from a sailor. Sailors keep sea chests.', 'Use the bone key on the treasure.');
    if (s.room === 'drownedcourt' && has(s, 'locket') && !f('maren_knows') && !f('maren_free')) return H('Who is the locket for?', 'There is a woman here who has lost a name.', 'Give the locket to Queen Maren.');
    return null; };
  // =====================================================================================
  // ALL OF THE ABOVE: charms mixed one ingredient at a time, the oyster's pearl, Bram's
  // loan shelf (one tool out at a time), the Press in the Warren, the dead man's fare
  // and the ferry, and a tight corner at the Great Forge that only rain gets you out of.
  // =====================================================================================
  Object.assign(ITEMS, {
    pearl: { name: 'Sea pearl', desc: 'A pearl the size of a hazelnut, taken from a sleeping oyster. It has the soft glow of something that was an annoyance for thirty years and is now worth a house.' },
    bar: { name: 'Iron bar', desc: 'A short iron pry bar on loan from Bram, stamped B.C. on the shank. "Bring it back straight," he said, "or bring it back with a good story."' },
    draught: { name: 'Stonesleep', desc: 'A thumb-sized blue bottle on loan from Bram. The label reads: "STONESLEEP. One sip and you are cold, grey and still for the length of a short sermon. Undertakers hate it."' },
    pennies: { name: 'Dead man\'s fare', desc: 'Two worn copper pennies from the smugglers\' strongbox, thin as leaves. Sailors were buried with a pair of these, one for each eye, to pay for the last crossing.' }
  });
  // ---- 1. the oyster ----
  ROOMS.tidepools.spots.unshift({
    id: 'oyster', name: 'oyster', rect: [166, 142, 20, 14], at: [196, 162],
    look: s => say(flag(s, 'got_pearl') ? 'The oyster is asleep, shut tight, and lighter by one pearl. It will feel much better in the morning.' : flag(s, 'oyster_yawn') ? 'The oyster is yawning, wide and helpless. Deep in the grey frill of it, something round is shining.' : 'A fat old oyster at the edge of the pool, shut like a miser\'s purse. Now and then it opens the width of a fingernail, sighs a bubble, and shuts again. It looks like something that has not slept in years.'),
    talk: s => say(['rowan', 'Can\'t sleep?'], flag(s, 'got_pearl') ? 'It snores, wetly.' : 'A bubble. You gather that there is a lump in its bed, that there has been a lump in its bed for thirty years, and that nobody has ever once read it a story.'),
    hand: s => {
      if (flag(s, 'got_pearl')) return say('Let it sleep. It has earned it.');
      if (!flag(s, 'oyster_yawn')) return say('You try to pry the shell with your fingers. It clamps shut on nothing and sulks. An oyster that is wide awake keeps what it has.');
      set(s, 'got_pearl'); gain(s, 'pearl'); pts(s, 'pearl', 3);
      return say('In the middle of its longest yawn you reach in, quick and gentle, and lift out the lump from its bed.', 'The oyster closes with a sigh of pure relief, and is asleep before the shell has finished shutting. You are holding a pearl the size of a hazelnut.');
    },
    item: (s, i) => {
      if (i !== 'guide' && i !== 'primer' && i !== 'page' && i !== 'songsheet') return say('You show it to the oyster. The oyster has no eyes, and no interest.');
      if (flag(s, 'oyster_yawn')) return say('It is already yawning. Any more of that and you will be asleep yourself.');
      if (i !== 'guide') return say('You read to the oyster. It listens, rather too well. That one is too interesting. You want something duller. Something with tide tables in it.');
      set(s, 'oyster_yawn');
      return say('You sit on a rock, open the Traveller\'s Guide, and read aloud: the tide tables, the ferry tariffs of forty years ago, and a full page on the correct stowing of rope.', 'Halfway through the rope, the oyster opens. It is not a sigh this time. It is a yawn, enormous and helpless, and it goes on and on.');
    }
  });
  // ---- 2. Bram's loan shelf: the pearl stands pledge, and only one tool is out at a time ----
  const LOAN = { bar: 'The iron bar.', draught: 'The bottle of Stonesleep.' };
  const loanOut = s => Object.keys(LOAN).find(i => has(s, i));
  const loanChoice = s => ({ id: 'loan', prompt: 'Borrow from Bram...', options: Object.keys(LOAN).filter(i => !has(s, i)).map(i => [i, LOAN[i]]).concat([['pearl', 'Nothing. I will have my pearl back.'], ['bye', 'Nothing just now.']]) });
  { const bram = ROOMS.shop.spots.find(sp => sp.id === 'bram'), was = bram.item;
    bram.item = (s, i) => {
      if (i === 'pearl') { lose(s, 'pearl'); set(s, 'pledged'); pts(s, 'pledge', 2); return { say: [['bram', 'Now THAT is a pearl. No, lad, I\'ll not buy it, I haven\'t the coin in the shop. But I\'ll hold it in pledge. See that shelf? Borrow what you like off it. One thing at a time, mind, and bring each back before you take the next. I\'ve been robbed by princes before.']], choose: loanChoice(s) }; }
      if (LOAN[i]) return { say: [['bram', 'Back in one piece? Good. On the shelf with it. Something else?']], choose: (lose(s, i), loanChoice(s)) };
      return was(s, i);
    };
    const shelf = ROOMS.shop.spots.find(sp => sp.id === 'shelf'), sh = shelf.hand;
    shelf.hand = s => !flag(s, 'pledged') ? sh(s) : loanOut(s) ? say(['bram', 'One at a time, lad. Bring back what you have and then we\'ll talk.']) : { say: [['bram', 'The loan shelf. Go on, then.']], choose: loanChoice(s) }; }
  CHOICES.loan = (s, o) => {
    if (!flag(s, 'pledged') || (LOAN[o] && loanOut(s))) return say(['bram', 'Nothing leaves that shelf without a pledge, lad, and never two things at once.']);
    if (o === 'bye') return say(['bram', 'It\'ll keep. So will your pearl.']);
    if (o === 'pearl') { delete s.flags.pledged; gain(s, 'pearl'); return say(['bram', 'There. Not a scratch on it. I only breathed on it twice.']); }
    gain(s, o);
    return say(o === 'bar' ? ['bram', 'My pry bar. It has opened every crate that ever came through this shop, and one or two that were not strictly mine. It will hold a door or stop a wheel.'] : ['bram', 'Stonesleep. I had it off an undertaker who was sick of customers sitting up. One sip, and for the length of a short sermon you are as dead as makes no difference. Do NOT take it anywhere you would mind waking up.']);
  };
  // ---- 3. the Press: a side passage in the Bull Hall with a roof that comes down ----
  ROOMS.bullhall.spots.unshift({
    id: 'passage', name: 'side passage', rect: [286, 54, 32, 36], at: [232, 168], gone: s => !flag(s, 'bull_done'),
    look: s => say(flag(s, 'press_done') ? 'The side passage, its roof stopped a foot above the floor with Bram\'s bar... no, you took the bar back out. The roof stays where it stopped. Something in the gears has given up.' : 'A black side passage behind the Bull, low and square, cut far more neatly than the rest of the Warren. The floor is one great slab. So is the roof. There are toothed wheels let into the walls where the two meet.'),
    hand: () => say('You feel the edge of the opening. The stone is polished, as if a great weight had slid up and down it for a hundred years.'),
    talk: () => say(['rowan', 'Hello?'], 'Your voice comes back flat and quick. It is not a long passage. It only has to be long enough.'),
    walk: s => {
      if (flag(s, 'press_done')) return say('You have had everything out of that passage that was in it, including, very nearly, yourself.');
      return { say: ['You squeeze past the still Bull and duck into the passage. Three steps in, the slab under your boot sinks a finger\'s width. Behind the walls, something heavy begins to turn.', 'The roof is coming down. It is in no hurry. At the far end, ten paces off, you can see an iron-bound box.'], choose: { id: 'press', prompt: 'The roof is coming down...', options: (has(s, 'bar') ? [['jam', 'Jam the iron bar into the wheels.']] : []).concat([['run', 'Run for the box.'], ['back', 'Back out, now.']]) } };
    }
  });
  CHOICES.press = (s, o) => {
    if (o === 'back') return say('You throw yourself backwards out of the passage. The roof settles to the floor with a sound like a full stop, waits, and grinds slowly back up. It will do that as often as you like.');
    if (o === 'run') return brink(s, 'press', 'You sprint for the box. Halfway there the roof touches your hair, and you turn and dive back the way you came with a hand\'s breadth to spare.\n\nNobody runs that. Those wheels in the wall want something hard put in them.', 'You run for the box. You very nearly reach it.\n\nThe smugglers called this room the Press. You have been pressed for time, and then just pressed.');
    set(s, 'press_done'); gain(s, 'pennies'); pts(s, 'press', 5);
    return say('You ram Bram\'s bar between two toothed wheels. They bite, shriek, and stop. The roof hangs a foot above your head, humming like a struck bell.', 'You crawl to the box. It is a smugglers\' strongbox, and it has been emptied by experts, long ago. All they left is what no sailor will steal: two copper pennies, thin as leaves, the fare the dead carry.', 'You pocket them, crawl back, and work the bar free. The roof stays where it is. Something in the wheels has finally given up.');
  };
  // ---- 4. the dead man's fare: the Tollman rows only the dead, and the dead pay ----
  { const boat = ROOMS.drownedshore.spots.find(sp => sp.id === 'boat'), was = boat.item;
    boat.item = (s, i) => {
      if (i === 'pennies') return say(['tollman', 'The fare. Yes. But I row the dead, little prince, and you are breathing all over my jetty.']);
      if (i !== 'draught') return was ? was(s, i) : null;
      if (flag(s, 'ferried')) return say(['tollman', 'Once is a courtesy. Twice is a habit. I do not encourage the habit.']);
      if (!has(s, 'pennies')) return say('You uncork the Stonesleep, and stop. Being dead would get you into the boat. Getting anywhere in it is another matter: the Tollman is watching the bottle with interest, and holding out an empty glove.', ['tollman', 'The dead pay, little prince. Two coppers. Not gold. The other kind.']);
      set(s, 'ferried'); lose(s, 'pennies'); pts(s, 'ferry', 6);
      return say('You lie down in the bottom of the ferry, put a penny on each eyelid, and take one sip of Stonesleep. The cold comes up from your feet like a tide.', ['tollman', 'Oh, very good. Very good indeed. It is a long time since anyone took the trouble.'], 'The pole dips. The boat moves out on water that does not ripple. Through the pennies you see, or dream, the far bank: a grey orchard, and people walking in it slowly, and one old man with a crown and a fishing rod who looks up and nods to you as if you had met.', 'Then the pole dips again, and you are back at the jetty, sitting up with a headache and no pennies.', ['tollman', 'Fare taken. You have seen it now. Most only get the one look, and not the ride home. Go and deserve it.']);
    }; }
  Object.assign(ITEM_ACTS, { draught: { hand: s => say(s.room === 'drownedshore' ? 'Not here on the sand. If you mean to be dead, be dead somewhere it will get you a seat.' : 'You sniff the Stonesleep. Your nose goes numb. This is not a place you would care to lie down cold and grey for the length of a short sermon.') } });
  // ---- 5. a tight corner at the Great Forge ----
  { const anvil = ROOMS.gearworks.spots.find(sp => sp.id === 'anvil'), was = anvil.hand;
    anvil.hand = s => {
      if (!flag(s, 'clock') || flag(s, 'forge_done')) return flag(s, 'forge_done') ? say(['anvil', 'YOU ARE FILED UNDER: NOT SCRAP. PLEASE DO NOT TOUCH THE SMITH.']) : was(s);
      return { say: ['You rap your knuckles on the brass plate on Anvil\'s chest. The bellows stop. The head turns all the way round to look at you.', ['anvil', 'UNSORTED BRASS DETECTED. ONE BUCKLE. ALL BRASS GOES TO THE FIRE.'], 'A hand like a vice closes on your belt, and you are lifted off the floor and carried, at arm\'s length, toward the mouth of the forge.'], choose: forgeChoice(s) };
    }; }
  const canRain = s => has(s, 'primer') && RECIPE.rain.every(i => has(s, i));
  const forgeChoice = s => ({ id: 'forge', prompt: 'Held over the Great Forge...', options: (canRain(s) ? [['rain', 'Read the Rain Rhyme.']] : []).concat([['fight', 'Fight the brass hand.'], ['argue', 'Explain that you are a prince.'], ['belt', 'Unbuckle the belt.']]) });
  CHOICES.forge = (s, o) => {
    if (o === 'argue') return { say: [['rowan', 'I am Rowan, Prince of Thornmere!'], ['anvil', 'PRINCE: ZERO PARTS BRASS. BUCKLE: ALL PARTS BRASS. THE BUCKLE GOES TO THE FIRE. YOU MAY ACCOMPANY IT.']], choose: forgeChoice(s) };
    if (o === 'fight') { const r = brink(s, 'forge', 'You haul at the brass fingers. They do not so much as creak, and the heat of the forge is on your face now.\n\nStrength will not do it. Either the fire goes, or the buckle does.', 'You wrestle the automaton. The automaton does not notice.\n\nYou go into the Great Forge with your buckle, and come out, in due course, as a very small part of a very fine clock.'); return r.die ? r : { say: r.say, choose: forgeChoice(s) }; }
    set(s, 'forge_done');
    if (o === 'belt') return say('You unbuckle your belt. You drop. The belt goes into the forge with a small sad flare, and Anvil goes back to the bellows, satisfied.', 'You find a length of cord on the workbench. It does the job. It does not do it with dignity.');
    pts(s, 'forgerain', 5);
    return say('Dangling by your belt, you get the Primer open one-handed: daisy, toadstool, a pinch of chalk, and the rhyme, shouted.', 'There is no sky in here. The rain comes anyway, straight down the great flue, a solid grey column of it. The forge goes out with a roar of steam.', ['anvil', 'FIRE LOST. PRIORITY ONE: RELIGHT.'], 'The brass hand opens. You land on wet flagstones, buckle and all, while Anvil stumps off for kindling. By the time you have your breath back the forge is burning again, and he has forgotten you entirely.');
  };
  DEATHS.push(['and then just pressed', 'Pressed for Time'], ['a very small part of a very fine clock', 'Melted Down']);
  Object.assign(ITEM_LINES, {
    pearl: { hand: 'You roll the pearl in your palm. It is warm, like something that has been slept on.', talk: 'You thank the pearl for its patience. Thirty years in a bed with an oyster.' },
    bar: { hand: 'You heft the bar. It is an honest piece of iron. It would stop a wheel, or start an argument.', talk: 'You promise the bar you will bring it back straight.' },
    draught: { hand: 'You hold the blue bottle up to the light. Nothing moves in it. That seems to be the idea.', talk: 'You read the label aloud. "Undertakers hate it." You can see why.' },
    pennies: { hand: 'You stack the two pennies. Together they are thinner than one honest coin.', talk: 'You ask the pennies whose eyes they were meant for. They are saying nothing. They are saving themselves.' }
  });
  Object.assign(MISUSE, { pearl: 'You hold up the pearl. It is admired, briefly, and that is all.', bar: 'There is nothing here to pry, jam or lever. You looked.', draught: 'You are not going to waste a sip of borrowed death on that.', pennies: 'The dead man\'s fare buys one thing only, and it is not for sale here.' });
  Object.assign(APPRAISE, { pearl: 'I told you, lad, I can\'t buy it. Leave it in pledge and take something off the shelf.', bar: 'That\'s mine. I\'d know it in the dark.', draught: 'That\'s mine too. Still corked? Good lad.', pennies: 'Put those AWAY. Eye-pennies. You don\'t show those in a shop, you\'ll have every sailor in Saltmarrow crossing the street.' });
  ['oyster', 'passage'].forEach(p => PEOPLE.add(p));
  // ---- the Sump: the level under the Warren, reached by a trapdoor on a wrong turn deep in ----
  const sumpChoice = () => ({ id: 'sump', prompt: 'In the Sump...', options: [['wall', 'Feel along the wall.'], ['light', 'Wade toward the glimmer.'], ['chain', 'Climb the hanging chain.']] });
  CHOICES.sump = (s, o) => {
    if (o === 'chain') return say('The chain is slimy, but it was hung by people who used this way out often. Hand over hand, you haul yourself up through a second trapdoor and out beside the scratched writing where you began.', 'A long walk, a short fall, and a long climb. The smugglers must have had a better way of remembering.');
    if (o === 'wall') return { say: ['Your fingers find scratches in the stone at knee height, cut by somebody sitting exactly where you are sitting. It is the rhyme again: ' + rhyme(s), 'Under it, smaller: "READ IT RIGHT NEXT TIME. — GRUMBO."'], choose: sumpChoice() };
    const r = brink(s, 'sump', 'You wade toward the glimmer. The water is at your knee, then your belt, and the floor under it is sloping away like the side of a bowl.\n\nYou wade back. Whatever is shining down there has been shining at people for a long time.', 'You wade on toward the glimmer. The floor goes out from under you all at once.\n\nIt was only your own lantern, shining back off deep water. You have found the bottom of the Sump, and it has found you.');
    return r.die ? r : { say: r.say, choose: sumpChoice() };
  };
  DEATHS.push(['the bottom of the Sump', 'The Sump']);
  // ---- the watcher as a man: a boatman on the docks who offers a faster passage ----
  ROOMS.docks.spots.unshift({
    id: 'boatman', name: 'cloaked boatman', rect: [122, 112, 24, 50], at: [112, 168], gone: s => !(lureOn(s, 'boatman_gone') && spyCount(s) >= 2),
    look: s => { const first = !flag(s, 'boatman_wise'); set(s, 'boatman_wise'); set(s, 'boatman_gone'); if (first) pts(s, 'boatwise', 2); return say('A stooped boatman in a black hooded cloak, beckoning with one thin hand. You look at the hand. There is a silver ring on it, worn low, where a bird would wear one on its leg. There is a black feather caught in the hood.', ['rowan', 'I know that ring. I have seen it on a gull, and on a magpie.'], 'The boatman stops beckoning. Then the cloak falls in on itself, empty, and something black goes up off the pier and away over the roofs, swearing in bird.'); },
    talk: () => say(['rowan', 'Are you for hire?'], 'The hood nods. A dry voice, like a quill on paper: "The Steward\'s men watch this dock, young sir. My boat lies round the point. Quicker than any map, and no questions. Step this way."', 'It is a kind offer. It is, now you think of it, the first kind offer anyone has made you on this pier.'),
    hand: s => brink(s, 'boatman', 'You take a step after the boatman. He turns at once to lead you, a little too quickly, and the hand that beckons has a silver ring on it.\n\nYou stop. Perhaps LOOK at him before you get into anything that floats.', 'You follow the boatman round the point and into his boat. He rows you out past the harbor mouth, pulls the bung, and flies away.\n\nIt was free passage. It did not go anywhere you wanted.'),
    walk: s => ROOMS.docks.spots.find(sp => sp.id === 'boatman').hand(s)
  });
  DEATHS.push(['did not go anywhere you wanted', 'Free Passage']);
  PEOPLE.add('boatman');
  // ---- Finn keeps his word: once freed, the cabin boy really is waiting by the wreck ----
  TALKS.finnbeach = { prompt: 'Ask Finn about...', topics: s => [
    ['storm', 'What do you remember of the storm?', () => L('finn', 'It came out of a clear sky, sir, and it came for US. The bosun said he never saw weather with a grudge before. And the light was out. A lighthouse, dark, on a night like that! Somebody wanted us on those rocks.')],
    ['crew', 'Did anyone else get ashore?', () => L('finn', 'I\'ve been counting, sir. The cook is at the inn, eating. The bosun\'s mending nets on the Isle of Clocks and won\'t say why. That\'s eleven I know of. I\'m keeping a list on a bit of sail.')],
    ['ship', 'Can she be mended?', () => L('finn', flag(s, 'beaten') ? 'With the Steward gone and the harbor open? I\'d say so, sir. I\'ve already asked about timber.' : 'Not by me, sir. But I can keep the gulls off her. A ship somebody is minding is still a ship.')]
  ] };
  ROOMS.beach.spots.unshift({
    id: 'finn', name: 'Finn', rect: [112, 128, 20, 36], at: [142, 170], gone: s => !flag(s, 'finn_free'),
    look: () => say('Finn, your cabin boy, standing guard over what is left of the ship with a piece of driftwood for a cutlass. He has made a list of the wreckage. He has spelled wreckage three different ways.'),
    hand: () => say('You clap him on the shoulder. He stands an inch taller.'),
    talk: s => openTalk(s, 'finnbeach', flag(s, 'met_finnbeach') ? null : (set(s, 'met_finnbeach'), pts(s, 'finnwreck', 2), L('finn', 'Sir! I said I\'d wait by the wreck, and here I am, waiting by it. Nobody has touched a plank. A crab tried.'))),
    item: (s, i) => say(['finn', i === 'ring' ? 'The Thornmere signet! You kept it, sir. Then we\'re not lost, are we. Not properly.' : i === 'guide' ? 'Tide tables! Can I copy them out, sir? ...It says here not to follow the lights. I wish someone had told the captain.' : 'I\'d look after it for you, sir, but I think you\'ll be needing it.'])
  });
  const moreHints = s => { const H = (q, nudge, answer) => ({ q, nudge, answer }), f = k => flag(s, k), h = i => has(s, i);
    if (s.room === 'tidepools' && !f('got_pearl')) return f('oyster_yawn') ? H('The oyster is yawning. Now what?', 'Something is shining inside.', 'Use the Hand on the oyster.') : H('What does the oyster want?', 'It cannot sleep. Nobody ever read it anything dull.', 'Use the Traveller\'s Guide from Bram\'s counter on the oyster.');
    if (s.room === 'shop' && h('pearl')) return H('What is the pearl good for?', 'Bram cannot buy it, but he lends.', 'Give the pearl to Bram, then borrow from the loan shelf. One thing at a time.');
    if (s.room === 'bullhall' && f('bull_done') && !f('press_done')) return H('What is the side passage?', 'The roof comes down on wheels. Wheels can be stopped.', 'Leave the pearl with Bram, borrow the iron bar, and jam it in the wheels.');
    if (s.room === 'drownedshore' && !f('ferried') && (h('pennies') || h('draught'))) return H('Will the Tollman ever row me?', 'He rows the dead, and the dead pay with two pennies.', 'Bring the dead man\'s fare from the Press and the Stonesleep from Bram, and use the Stonesleep on the ferry boat.');
    return null; };
  const api = { MAX_SCORE, ITEMS, ROOMS, ISLES, newState, act, smartVerb, choose, travel, tally, STOPS, DEATH_AT, canSail, enter, hitSpot, findSpot, spotsIn, has, invAct, hints: s => moreHints(s) || threeHints(s) || deepHints(s), path, freeAt, DEATHS, deathTitle, DEFAULTS, answer, migrate, stairView, stoneFor, SPY, plateFor, RECIPE, DISGUISE };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Game = api;
})(this);
