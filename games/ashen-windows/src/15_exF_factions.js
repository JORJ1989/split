/* ==========================================================================
   FACTIONS - every neighbour also belongs (or belonged) to one of ten factions
   of the Puppet Cult. Two are written so far; eight slots are held open.
   Story text only: no new art or animation.
   ========================================================================== */
const FACTIONS = {
  broom: { n: 'Fellowship of the Golden Broom', short: 'Golden Broom', head: 'the Illuminator',
    d: 'Communal households that clean and mend for coin. The elders keep the treasury, and asking about it counts as weak faith.' },
  string: { n: 'Institute of the Unburdened String', short: 'Unburdened String', head: 'the Architect',
    d: 'Examinations, a needle, and a ladder of levels that promise freedom. There is always one more rung, and the files are kept.' }
};
for (let i = 3; i <= 10; i++) FACTIONS['slot' + i] = { n: 'Faction ' + i + ' (not yet written)', short: 'Unwritten', open: true, d: '' };

const MEMBERSHIP = {
  marta: ['string', 'left', 'She kept the Institute\'s private files until she read her own.'],
  dov: ['broom', 'left', 'He mended Golden Broom floors for six years and left with his hammer.'],
  ines: ['broom', 'still', 'She still runs parcels for the Golden Broom, and counts what they weigh.'],
  toby: ['broom', 'still', 'His family slept in a Golden Broom house. He kept the little broom.'],
  bea: ['broom', 'left', 'She cooked for a Golden Broom household that never saw its own accounts.'],
  ravi: ['string', 'still', 'He is three rungs up the Unburdened String and short every coin it cost.'],
  yara: ['string', 'left', 'She read the Architect\'s lessons on air, until a caller asked how many rungs there were.'],
  pavel: ['string', 'still', 'He guards the Institute door on Sundays and has begun to wonder about it.'],
  lamp: ['slot10', 'still', 'Whatever house the Lamplighter belongs to has not given its name.']
};
for (const id in MEMBERSHIP) {
  const m = MEMBERSHIP[id], s = SURVIVORS[id], f = FACTIONS[m[0]];
  if (!s) continue;
  s.faction = m[0];
  s.role = s.role + ' · ' + (f.open ? 'faction unknown' : (m[1] === 'left' ? 'left the ' : 'of the ') + f.short);
  s.bio = s.bio + ' ' + m[2];
}

/* --- Story --- */
(function () {
  const intro = CUTS.intro;
  intro.splice(intro.length - 2, 0,
    ['narr', 'Before the guns, Greywater had its Puppet Cult: ten factions, each sure it held the true thread. Most of us belonged to one. Some of us still do.', 'building'],
    ['narr', 'The Golden Broom offers a bed and work without end. The Unburdened String offers a ladder to freedom, one paid rung at a time. Eight more keep their own doors.', 'list']);
  CUTS.ch1.push(['dov', 'I swept for the Golden Broom once. Here we count the tins where everyone can see.']);
  CUTS.ch2.push(['ines', 'The Broom is selling bread at the market. Ask who baked it. Then ask who got paid.']);
  CUTS.ch3.push(['narr', 'The Golden Broom opened its houses to the freezing. The price of a bed was your days.', 'snow']);
  CUTS.ch4.push(['narr', 'The Institute keeps files on every neighbour who ever sat its examination. The Grey Coats would pay well for them.', 'list'],
    ['marta', 'What people told us in trust does not belong to anyone\'s list.']);
  CUTS.ch5.push(['yara', 'Ten factions, one bridge. Nobody has to buy another rung to cross it.']);
  DIARY.quiet.push('Dov opened the supply ledger on the table. Anyone may read it. That is the rule now.',
    'Ravi asked what level of quiet this was. Marta said there are no levels here.');
  DIARY.generic.push('A Golden Broom elder knocked, offering shelter for service. We asked to see the accounts.',
    'The Institute sent a certificate under the door. We used the back for a shopping list.',
    'Bea says rest is not a failing. Anyone from the Broom may repeat it until they believe it.');
  RADIO.push({ t: 'The Golden Broom announces new households for the willing. "Bring your hands," the voice says.', m: -1 },
    { t: 'An Institute lesson: "Your next rung is waiting." Ravi turns it down. Then, slowly, off.', m: 1 });
  NPC_LINES.civTrade.push('The Broom pays in soup. I would rather have tins.', 'I owe the Institute for a rung. Got anything to trade?');
  NPC_LINES.civBeg.push('I left the Golden Broom with nothing. Anything to eat?', 'The Institute kept my savings. A bandage, please?');
})();
