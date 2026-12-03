/** What each activity looks like: pose, where in the room, what is in your hands, any effect. Matched on the activity label.
 * at: anchor type to go to (seat, bed, wash, floor, pool, sink). queue: join the room's queue first. wander: move about the room.
 * move: pose while moving between points. scene: play it in a separate work scene. */
const RULES=[
  [/bed queue/i,{pose:'queue',queue:1,all:1}],
  [/hot meal/i,{pose:'eat',at:'seat',prop:'bowl',queue:1}],
  [/langar/i,{pose:'eat',at:'floor',prop:'bowl',queue:1}],
  [/ticket 47/i,{pose:'write',at:'seat',prop:'pen',queue:1}],
  [/day labour/i,{scene:'site',pose:'carry',prop:'box',wander:1}],
  [/working your shift/i,{scene:'kitchen',pose:'scrub',at:'sink',fx:'tap'}],
  [/floating/i,{pose:'swim',at:'pool'}],
  [/shower|in the bath/i,{pose:'shower',at:'wash',fx:'water'}],
  [/washing steel/i,{pose:'scrub',fx:'tap'}],
  [/washing up/i,{pose:'wash',at:'wash',fx:'tap'}],
  [/unloading|moving furniture/i,{pose:'carry',prop:'box',wander:1}],
  [/wiping/i,{pose:'wipe',move:'walk',prop:'cloth',wander:1}],
  [/galler/i,{pose:'browse',move:'walk',wander:1}],
  [/clearing a garden/i,{pose:'work'}],
  [/cooking/i,{pose:'cook'}],
  [/cards/i,{pose:'cards',at:'seat',prop:'cards'}],
  [/dinner|meal|lunch|^eating|hot plate/i,{pose:'eat',at:'seat',prop:'fork'}],
  [/\b(coffee|tea|chai)\b/i,{pose:'drink',at:'seat',prop:'cup',fx:'steam'}],
  [/^reading/i,{pose:'read',at:'seat',prop:'book'}],
  [/browse/i,{pose:'browse',prop:'book'}],
  [/form|letter|writing/i,{pose:'write',at:'seat',prop:'pen'}],
  [/^searching/i,{pose:'type',at:'seat'}],
  [/caseworker|interview|talking it through|opening an account/i,{pose:'talk',at:'seat'}],
  [/\btv\b|television|red seat|departures/i,{pose:'watch',at:'seat'}],
  [/dozing/i,{pose:'doze',at:'seat'}],
  [/cannot face/i,{pose:'sad'}],
  [/warming up/i,{pose:'warm'}],
  [/by the fire/i,{pose:'sitfloor',fire:1}],
  [/packing up/i,{pose:'play',prop:'harp'}],
  [/walking/i,{pose:'walk'}],
  [/locked door|waiting for the|watching luc|appeals desk/i,{pose:'wait'}]
];
/** Stage directions for an activity. */
export function stageFor(a){
  if(a.kind==='sleep')return {pose:'lie',at:'bed'};
  if(a.kind==='ask')return {pose:'beg',sign:1};
  for(const [re,sp] of RULES)if(re.test(a.label))return sp;
  return a.rest?{pose:'sit',at:'seat'}:{pose:'wait'};
}
/** Short gesture for an instant action (buying, taking, drinking), from its label. */
export function gestureFor(label){
  if(/search|sift/i.test(label))return {pose:'search'};
  if(/knock/i.test(label))return {pose:'knock'};
  if(/refill|drink|coffee|\btea\b|chai|soup|glass of/i.test(label))return {pose:'sip',prop:'cup'};
  if(/hot dog|snack|popcorn|chips|pastry|biscuit/i.test(label))return {pose:'bite'};
  return {pose:'take'};
}
/** Pose to use instead when there is nothing to sit on. */
export const NOSEAT={sit:'sitfloor',watch:'sitfloor',doze:'sad',eat:'eatfloor',drink:'sip',read:'browse',write:'browse',type:'browse',talk:'wait',cards:'sitfloor'};
