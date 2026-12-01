import './button-hints.js';
import './help-tour.js';
import {psalmTitles,proverbTitles,matthewTitles,markTitles,lukeTitles,johnTitles,actsTitles,romansTitles,danielTitles,prayerTitles} from './contextual-titles.js';
import {isJesusSpeech} from './red-letter-ranges.js';
import {appendVerse,plainVerse,verseParts} from './verse-text.js';
import {bookDescriptions} from './book-descriptions.js';

const PAGE_FONT_KEY='still-waters-page-font-v1';
const fontMenu=document.querySelector('#font-menu');
const pageFonts=[
  {id:'caslon',label:'Caslon',stack:'"Caslon","Libre Baskerville",Georgia,serif'}
];
function applyPageFont(id,persist=true){
  const preset=pageFonts[0];
  document.documentElement.dataset.pageFont=preset.id;document.documentElement.style.setProperty('--page-font-stack',preset.stack);
  fontMenu.querySelectorAll('[data-page-font]').forEach(button=>button.setAttribute('aria-checked',String(button.dataset.pageFont===preset.id)));
  if(persist)try{localStorage.setItem(PAGE_FONT_KEY,preset.id);}catch{}
}
for(const preset of pageFonts){
  const button=document.createElement('button');button.type='button';button.setAttribute('role','menuitemradio');button.dataset.pageFont=preset.id;button.textContent=preset.label;button.setAttribute('aria-checked','false');
  button.addEventListener('click',()=>{applyPageFont(preset.id);fontMenu.hidden=true;});fontMenu.append(button);
}
applyPageFont('caslon',true);
function wordAtPoint(x,y){
  let range=null;
  if(document.caretRangeFromPoint)range=document.caretRangeFromPoint(x,y);
  else if(document.caretPositionFromPoint){const position=document.caretPositionFromPoint(x,y);if(position){range=document.createRange();range.setStart(position.offsetNode,position.offset);range.collapse(true);}}
  const node=range?.startContainer;if(!node||node.nodeType!==Node.TEXT_NODE)return '';
  const text=node.textContent||'',offset=range.startOffset;
  if(Intl.Segmenter){for(const part of new Intl.Segmenter(undefined,{granularity:'word'}).segment(text)){if(part.isWordLike&&offset>=part.index&&offset<=part.index+part.segment.length)return part.segment;}}
  const matcher=/[\p{L}\p{M}\p{N}]+(?:['’][\p{L}\p{M}\p{N}]+)*/gu;let match;
  while((match=matcher.exec(text))!==null)if(offset>=match.index&&offset<=match.index+match[0].length)return match[0];
  return '';
}
document.addEventListener('contextmenu',event=>{
  const target=event.target instanceof Element?event.target:null;
  if(target?.closest('#font-menu')){event.preventDefault();return;}
  const control=target?.closest('input,textarea,select,button,[contenteditable="true"]');
  if(control&&!(control instanceof HTMLButtonElement&&control.classList.contains('verse-row')))return;
  const word=wordAtPoint(event.clientX,event.clientY);
  if(word)return;
  if(target?.closest('a'))return;
  event.preventDefault();fontMenu.hidden=false;
  const rect=fontMenu.getBoundingClientRect();
  const left=Math.max(8,Math.min(event.clientX,window.innerWidth-rect.width-8));
  const top=Math.max(8,Math.min(event.clientY,window.innerHeight-rect.height-8));
  fontMenu.style.left=left+'px';fontMenu.style.top=top+'px';fontMenu.querySelector('button')?.focus();
});
document.addEventListener('pointerdown',event=>{if(!fontMenu.hidden&&!fontMenu.contains(event.target))fontMenu.hidden=true;});
document.addEventListener('keydown',event=>{if(event.key==='Escape'&&!fontMenu.hidden){fontMenu.hidden=true;}});
window.addEventListener('resize',()=>{fontMenu.hidden=true;});

const groups = [
  {id:'comfort',label:'Comfort',title:'When your heart feels heavy',chapters:[6,13,22,25,31,38,39,42,43,55,69,77,88,102,109,130,142,143]},
  {id:'courage',label:'Courage',title:'Courage and protection',chapters:[3,7,11,17,18,20,27,28,34,46,56,57,59,61,71,91,112,118,121,124,140,144]},
  {id:'rest',label:'Stillness',title:'Stillness and rest',chapters:[4,23,29,62,63,85,90,127,131,133]},
  {id:'hope',label:'Hope',title:'Hope and renewal',chapters:[9,30,37,40,41,49,52,54,60,66,70,73,80,86,94,107,116,126,138,147]},
  {id:'guidance',label:'Guidance',title:'Guidance and wisdom',chapters:[1,5,15,19,24,26,32,36,50,78,101,111,119,139,141]},
  {id:'praise',label:'Gratitude',title:'Gratitude and praise',chapters:[8,21,33,45,47,48,65,67,75,92,95,96,97,98,99,100,103,104,105,108,110,113,114,115,117,134,135,136,145,146,148,149,150]},
  {id:'community',label:'Community',title:'Care for one another',chapters:[10,12,16,35,44,53,58,64,68,72,74,79,82,87,122,123,125,128,129,132,137]},
  {id:'faithfulness',label:'Faithfulness',title:'Remembering what is true',chapters:[2,14,51,76,81,83,84,89,93,106,120]}
];
const morePsalmTopics = [
  {id:'p01',label:'Trust in uncertainty',title:'Trust in uncertain moments',chapters:[3,4,11,23,27,34,46,56,91,112,118,121,125]},
  {id:'p02',label:'Safe in God’s care',title:'Held in God’s care',chapters:[17,23,36,61,91,121,125,139,145]},
  {id:'p03',label:'Peaceful sleep',title:'Rest for the night',chapters:[3,4,23,55,63,91,121,127,131]},
  {id:'p04',label:'Grief and tears',title:'When grief feels close',chapters:[6,13,22,31,38,39,42,69,77,88,102,130,143]},
  {id:'p05',label:'Feeling alone',title:'When you feel alone',chapters:[23,25,27,34,42,68,139,142,145]},
  {id:'p06',label:'Prayer for help',title:'A prayer for help',chapters:[3,5,6,17,28,30,40,54,61,86,102,120,142,143]},
  {id:'p07',label:'Waiting patiently',title:'While you wait',chapters:[27,37,40,62,69,123,130]},
  {id:'p08',label:'Hope after hardship',title:'Hope after a hard season',chapters:[30,37,40,41,71,73,85,107,116,126,138,143,147]},
  {id:'p09',label:'Strength when tired',title:'Strength for weary days',chapters:[18,28,29,46,59,61,71,73,84,89,118,144]},
  {id:'p10',label:'Healing and restoration',title:'Healing and restoration',chapters:[6,30,41,51,103,107,147]},
  {id:'p11',label:'Mercy and forgiveness',title:'Mercy and forgiveness',chapters:[25,32,51,86,103,130,136,145]},
  {id:'p12',label:'A fresh start',title:'Beginning again',chapters:[30,40,51,71,80,85,103,126,143]},
  {id:'p13',label:'Thankfulness in hard times',title:'Finding thanks in hard times',chapters:[30,34,40,57,71,92,103,107,116,118]},
  {id:'p14',label:'Praise through music',title:'Praise through song',chapters:[33,40,57,71,92,98,108,149,150]},
  {id:'p15',label:'Beauty of creation',title:'Wonder in creation',chapters:[8,19,29,65,93,96,104,147,148]},
  {id:'p16',label:'Wonders of the heavens',title:'Looking up at the heavens',chapters:[8,19,33,65,104,136,147,148]},
  {id:'p17',label:'Justice for the vulnerable',title:'Justice for those in need',chapters:[9,10,12,37,72,82,94,140,146]},
  {id:'p18',label:'Living with integrity',title:'Walking with integrity',chapters:[1,15,24,26,37,41,101,112,125,141]},
  {id:'p19',label:'Protection for those in need',title:'Protection for the vulnerable',chapters:[9,10,12,68,72,82,113,140,146]},
  {id:'p20',label:'Family and generations',title:'Care across generations',chapters:[68,78,89,100,103,112,127,128,133]},
  {id:'p21',label:'Trusting God’s timing',title:'Trusting the timing',chapters:[13,25,27,37,40,62,123,130]},
  {id:'p22',label:'Perseverance',title:'Keep going, one step at a time',chapters:[18,27,31,37,40,71,73,118,126,138]},
  {id:'p23',label:'Courage for a new day',title:'Courage for today',chapters:[3,18,20,27,31,46,56,91,112,118]},
  {id:'p24',label:'Shelter in storms',title:'Shelter in the storm',chapters:[18,29,46,65,89,93,107,124]},
  {id:'p25',label:'Finding refuge',title:'A place of refuge',chapters:[9,17,23,31,36,57,61,91,119,142]},
  {id:'p26',label:'Nighttime comfort',title:'Comfort through the night',chapters:[3,4,17,63,91,121,130,134]},
  {id:'p27',label:'Direction for the next step',title:'Finding the next step',chapters:[25,32,37,48,73,119,121,143]},
  {id:'p28',label:'Choosing wisely',title:'Choosing a wise path',chapters:[1,15,19,25,32,37,119,143]},
  {id:'p29',label:'Wisdom for daily life',title:'Wisdom for everyday living',chapters:[1,19,37,49,90,111,119,127]},
  {id:'p30',label:'Humility',title:'A humble heart',chapters:[25,34,51,131,138,147,149]},
  {id:'p31',label:'Contentment',title:'Learning contentment',chapters:[16,23,37,49,62,73,84,131]},
  {id:'p32',label:'Calm in conflict',title:'When tensions rise',chapters:[4,11,35,37,55,103,141,143]},
  {id:'p33',label:'Words that bring peace',title:'Words for peace',chapters:[15,19,34,37,49,101,120,141]},
  {id:'p34',label:'Belonging and community',title:'Finding belonging',chapters:[22,34,68,84,116,122,133,147]},
  {id:'p35',label:'Facing hostility',title:'When others oppose you',chapters:[3,27,31,35,56,59,64,140]},
  {id:'p36',label:'Through seasons of change',title:'Through changing seasons',chapters:[23,30,40,46,90,102,121,126]},
  {id:'p37',label:'Hope for tomorrow',title:'Looking toward tomorrow',chapters:[30,37,71,90,126,130,143,147]},
  {id:'p38',label:'When you feel forgotten',title:'When you feel forgotten',chapters:[13,22,25,31,42,71,77,88,102]},
  {id:'p39',label:'When life seems unfair',title:'When life feels unfair',chapters:[10,37,73,74,82,94,109,140]},
  {id:'p40',label:'When overwhelmed',title:'When everything feels like too much',chapters:[18,42,55,61,69,88,102,142,143]},
  {id:'p41',label:'Quieting the mind',title:'Quieting a busy mind',chapters:[4,19,46,62,63,94,131,143]},
  {id:'p42',label:'Patience in uncertainty',title:'Patience when answers take time',chapters:[27,37,40,62,123,130]},
  {id:'p43',label:'Nearness of God',title:'Remembering God is near',chapters:[16,23,34,73,139,145]},
  {id:'p44',label:'God’s faithful care',title:'Resting in faithful care',chapters:[8,23,36,65,104,121,145,147]},
  {id:'p45',label:'Steadfast love',title:'Steadfast love through every season',chapters:[23,25,36,89,103,107,136,145]},
  {id:'p46',label:'Remembering the good',title:'Remembering what has carried you',chapters:[66,77,78,103,105,106,111,136]},
  {id:'p47',label:'Singing with joy',title:'Making room for joy',chapters:[33,40,57,71,92,98,108,149,150]},
  {id:'p48',label:'Through deep waters',title:'When the waters feel deep',chapters:[18,42,69,77,88,93,107,124]},
  {id:'p49',label:'Light in darkness',title:'Finding light in darkness',chapters:[18,27,43,56,112,119,139]},
  {id:'p50',label:'Rooted and growing',title:'Growing steady roots',chapters:[1,19,37,52,92,126,131,147]}
];
const proverbsGroups = [
  {id:'v-wisdom',label:'Wisdom',title:'Wisdom and understanding',chapters:[1,2,3,4,8,9,10,12,14,15,16,18,19,21,23,24,28,30]},
  {id:'v-guidance',label:'Guidance',title:'Guidance and wise choices',chapters:[2,3,4,5,7,8,9,11,12,13,14,15,16,19,20,21,22,23,24,27,28,29,30]},
  {id:'v-words',label:'Words and speech',title:'The power of words',chapters:[1,4,6,10,11,12,13,14,15,16,17,18,20,21,25,26,29,30,31]},
  {id:'v-relationships',label:'Relationships',title:'Relationships and friendship',chapters:[1,3,5,6,7,11,12,13,14,15,17,18,19,20,22,25,27,29,31]},
  {id:'v-work',label:'Work and diligence',title:'Diligence and daily work',chapters:[6,10,12,13,14,18,20,21,22,24,26,27,30,31]},
  {id:'v-peace',label:'Peace and self-control',title:'Peace and self-control',chapters:[3,14,15,16,17,18,19,20,21,22,23,25,26,27,29]},
  {id:'v-character',label:'Character',title:'Humility and character',chapters:[3,6,8,11,12,13,14,15,16,18,20,21,22,24,25,26,27,28,29,30,31]},
  {id:'v-friendship',label:'Friendship',title:'Friendship and loyalty',chapters:[12,13,14,17,18,19,20,22,24,25,27,29]},
  {id:'v-contentment',label:'Money and contentment',title:'Money, generosity, and contentment',chapters:[3,10,11,13,14,15,16,19,20,21,22,23,27,28,30,31]},
  {id:'v-family',label:'Family',title:'Family and generations',chapters:[1,3,4,5,6,10,13,15,17,19,20,22,23,29,31]},
  {id:'v-justice',label:'Justice and compassion',title:'Justice and compassion',chapters:[10,11,12,14,15,16,17,18,19,20,21,22,24,25,28,29,31]}
];
const moreProverbsTopics = [
  {id:'vx01',label:'Receiving instruction',title:'An open heart for instruction',chapters:[1,2,3,4,5,6,8,9,15,19,22,23,24]},
  {id:'vx02',label:'Learning from correction',title:'Growing through correction',chapters:[3,5,6,9,10,12,13,15,19,27,29]},
  {id:'vx03',label:'Reverence and wisdom',title:'Reverence as the beginning of wisdom',chapters:[1,2,8,9,10,14,15,16,19,22,23,24,31]},
  {id:'vx04',label:'Wisdom at the crossroads',title:'Choosing the wise way',chapters:[1,2,3,4,8,9,14,16,18,21,28]},
  {id:'vx05',label:'Avoiding foolish choices',title:'Stepping away from foolishness',chapters:[1,5,7,9,10,12,13,14,15,18,19,20,21,22,26,28]},
  {id:'vx06',label:'Resisting temptation',title:'Keeping to a faithful path',chapters:[2,5,6,7,9,22,23,25,27,29]},
  {id:'vx07',label:'Honesty and truth',title:'Choosing truth and honesty',chapters:[6,11,12,14,16,19,20,21,24,25,28]},
  {id:'vx08',label:'Integrity in private',title:'Integrity in every part of life',chapters:[10,11,20,21,25,28,29]},
  {id:'vx09',label:'Fair dealing',title:'Fairness in everyday dealings',chapters:[11,16,20,21,22,24,28,29]},
  {id:'vx10',label:'Keeping your promises',title:'Let your words be dependable',chapters:[6,11,12,20,25,27]},
  {id:'vx11',label:'Listening well',title:'The wisdom of listening',chapters:[1,8,12,15,18,19,20,21,23,25]},
  {id:'vx12',label:'Speaking with kindness',title:'Words that bring kindness',chapters:[10,12,15,16,17,18,25,31]},
  {id:'vx13',label:'Thinking before speaking',title:'A thoughtful pause before speaking',chapters:[10,11,13,15,17,18,21,29]},
  {id:'vx14',label:'Gossip and secrets',title:'Guarding trust and private words',chapters:[11,16,18,20,25,26]},
  {id:'vx15',label:'Gentle answers',title:'A gentle answer in tense moments',chapters:[15,16,17,18,25,29]},
  {id:'vx16',label:'Anger and patience',title:'Responding with patience',chapters:[14,15,16,19,22,25,29]},
  {id:'vx17',label:'Choosing your friends',title:'Choosing good companions',chapters:[1,13,14,17,18,19,22,27]},
  {id:'vx18',label:'Loyal friendship',title:'Friendship that stays faithful',chapters:[12,17,18,19,20,25,27]},
  {id:'vx19',label:'Making peace after conflict',title:'Finding a way through conflict',chapters:[15,17,18,20,25,26,29]},
  {id:'vx20',label:'Marriage and faithful love',title:'Building a faithful marriage',chapters:[2,5,12,18,19,20,31]},
  {id:'vx21',label:'Parenting with wisdom',title:'Wisdom for parents and caregivers',chapters:[1,3,4,13,19,22,23,29]},
  {id:'vx22',label:'Teaching children',title:'Passing wisdom to children',chapters:[1,4,6,13,22,23,29]},
  {id:'vx23',label:'Diligence and effort',title:'The fruit of diligent effort',chapters:[6,10,12,13,14,18,20,21,22,24,26,27,30,31]},
  {id:'vx24',label:'Planning your work',title:'Planning and carrying through',chapters:[6,16,19,20,21,24,27,31]},
  {id:'vx25',label:'Overcoming laziness',title:'Finding steady motivation',chapters:[6,10,12,13,15,19,20,21,24,26]},
  {id:'vx26',label:'Using time wisely',title:'Making wise use of each day',chapters:[6,10,12,13,14,20,21,24,27]},
  {id:'vx27',label:'Wise leadership',title:'Leading with wisdom',chapters:[8,11,14,16,20,21,24,25,28,29,31]},
  {id:'vx28',label:'Justice in leadership',title:'Leadership shaped by justice',chapters:[16,20,21,24,28,29,31]},
  {id:'vx29',label:'Care for people in need',title:'Remembering those in need',chapters:[14,19,21,22,28,29,31]},
  {id:'vx30',label:'Generosity',title:'A generous heart',chapters:[11,19,21,22,28,31]},
  {id:'vx31',label:'Money and possessions',title:'A wise view of money and possessions',chapters:[3,10,11,13,14,15,16,19,20,21,22,23,27,28,30,31]},
  {id:'vx32',label:'Contentment over riches',title:'Contentment over riches',chapters:[11,15,16,22,23,27,28,30]},
  {id:'vx33',label:'Living within your means',title:'Wise limits and lasting contentment',chapters:[6,21,22,23,27,28,30]},
  {id:'vx34',label:'Humility over pride',title:'The strength of humility',chapters:[3,11,15,16,18,21,22,25,27,29]},
  {id:'vx35',label:'A good reputation',title:'Building a trustworthy reputation',chapters:[10,11,15,16,20,22,27,28]},
  {id:'vx36',label:'Self-control',title:'Strength through self-control',chapters:[14,15,16,17,19,20,21,23,25,29]},
  {id:'vx37',label:'Patience',title:'The quiet strength of patience',chapters:[14,15,16,19,25,27,29]},
  {id:'vx38',label:'Peace of mind',title:'Wisdom for a peaceful heart',chapters:[3,12,14,15,16,17,19,22,23]},
  {id:'vx39',label:'Courage and confidence',title:'Courage grounded in wisdom',chapters:[3,14,18,24,28,29,30,31]},
  {id:'vx40',label:'Steady through trouble',title:'Staying steady through trouble',chapters:[3,10,11,12,14,15,16,17,18,19,24,28,29]},
  {id:'vx41',label:'Hope in hard seasons',title:'Hope for difficult seasons',chapters:[3,10,11,12,13,14,15,16,18,19,20,21,24,28,29]},
  {id:'vx42',label:'A safe path',title:'Walking a safe and wise path',chapters:[2,3,4,8,10,11,12,14,16,18,19,22,24,28]},
  {id:'vx43',label:'Honest work',title:'Honesty in your work',chapters:[10,11,12,13,14,16,20,21,22,24,28,31]},
  {id:'vx44',label:'A wise home',title:'Building a wise and peaceful home',chapters:[9,14,15,21,24,27,31]},
  {id:'vx45',label:'Hospitality',title:'Making room for others',chapters:[9,14,15,19,21,22,25,31]},
  {id:'vx46',label:'Everyday choices',title:'Wisdom for everyday choices',chapters:[2,3,4,8,14,16,19,20,21,24,27]},
  {id:'vx47',label:'Wisdom for young people',title:'A strong beginning for young people',chapters:[1,2,3,4,5,6,7,22,23]},
  {id:'vx48',label:'The value of knowledge',title:'Seeking knowledge and understanding',chapters:[1,2,3,8,9,10,14,15,18,19,20,21,24]},
  {id:'vx49',label:'Choosing your influences',title:'Choosing what shapes your life',chapters:[1,4,13,14,19,20,22,23,27]},
  {id:'vx50',label:'Living with purpose',title:'Living wisely and with purpose',chapters:[3,4,8,16,19,20,24,27,31]}
];
const moreMatthewTopics = [
  {id:'m01',label:'Promise fulfilled',title:'The promises that lead to Jesus',chapters:[1,2,3,4,8,12,13,21,26,27,28]},
  {id:'m02',label:'Beginnings and birth',title:'Beginnings and the birth of Jesus',chapters:[1,2,3,4,11,16,21,28]},
  {id:'m03',label:'Who Jesus is',title:'Recognizing who Jesus is',chapters:[1,3,4,8,11,12,14,16,17,21,22,26,27,28]},
  {id:'m04',label:'The kingdom of heaven',title:'Life in the kingdom of heaven',chapters:[3,4,5,6,7,8,9,10,11,13,18,19,20,21,22,23,24,25,28]},
  {id:'m05',label:'Faith and trust',title:'Learning to trust in faith',chapters:[6,8,9,14,15,16,17,19,21,24,27,28]},
  {id:'m06',label:'Prayer',title:'Turning to God in prayer',chapters:[6,7,14,17,18,21,26]},
  {id:'m07',label:'Compassion',title:'The compassion of Jesus',chapters:[9,14,15,18,20,25,27]},
  {id:'m08',label:'Healing and wholeness',title:'Healing and restoration',chapters:[4,8,9,12,14,15,17,20]},
  {id:'m09',label:'Mercy',title:'Choosing mercy',chapters:[5,9,12,15,18,20,23,25]},
  {id:'m10',label:'Forgiveness',title:'The practice of forgiveness',chapters:[6,9,12,18,20,26,27]},
  {id:'m11',label:'Following Jesus',title:'The path of following Jesus',chapters:[4,8,9,10,16,19,20,26,28]},
  {id:'m12',label:'Courage in difficulty',title:'Courage when the way is hard',chapters:[4,10,14,16,17,24,26,27]},
  {id:'m13',label:'Rest for the weary',title:'Finding rest for the weary',chapters:[6,11,12,14,23,24,26]},
  {id:'m14',label:'Love your neighbor',title:'Love expressed in action',chapters:[5,7,9,12,18,19,22,25]},
  {id:'m15',label:'Peacemaking',title:'Making peace with others',chapters:[5,10,18,22,26]},
  {id:'m16',label:'Words and the heart',title:'Words that reveal the heart',chapters:[5,12,15,18,21,23,26]},
  {id:'m17',label:'Discernment',title:'Seeing clearly and choosing wisely',chapters:[7,10,12,16,22,24]},
  {id:'m18',label:'Trusting God with tomorrow',title:'Trusting God with what lies ahead',chapters:[6,8,10,14,16,24,25]},
  {id:'m19',label:'Generosity',title:'A generous way of living',chapters:[5,6,10,19,20,25]},
  {id:'m20',label:'Seeking God',title:'Seeking God with a whole heart',chapters:[4,6,9,17,21,26]},
  {id:'m21',label:'God’s justice and reign',title:'The justice and reign of God',chapters:[3,5,7,10,11,12,13,18,21,22,23,24,25]},
  {id:'m22',label:'Parables of the kingdom',title:'Stories that reveal the kingdom',chapters:[13,18,20,21,22,24,25]},
  {id:'m23',label:'Wisdom for life',title:'Wisdom for the way ahead',chapters:[5,6,7,10,11,13,16,18,22,24,25]},
  {id:'m24',label:'Faithful service',title:'Serving with faithfulness',chapters:[10,18,20,23,24,25,28]},
  {id:'m25',label:'Stay watchful',title:'Living ready and watchful',chapters:[10,24,25,26,28]},
  {id:'m26',label:'Humility',title:'The way of humility',chapters:[5,18,20,23,25,26]},
  {id:'m27',label:'Children and care',title:'Welcoming and protecting children',chapters:[18,19,21,23,25]},
  {id:'m28',label:'Family and relationships',title:'Faith in family life',chapters:[1,2,5,12,18,19,20,22]},
  {id:'m29',label:'Community and belonging',title:'Finding a place among others',chapters:[9,10,18,20,22,23,26,28]},
  {id:'m30',label:'Money and priorities',title:'Choosing what matters most',chapters:[6,13,19,20,22,25,26,27]},
  {id:'m31',label:'Justice and mercy',title:'Living with justice and mercy',chapters:[5,9,12,18,20,23,25,27]},
  {id:'m32',label:'Repentance and return',title:'Turning back toward God',chapters:[3,4,11,12,21,27,28]},
  {id:'m33',label:'Obedience',title:'Hearing and doing what is good',chapters:[5,6,7,12,19,21,22,28]},
  {id:'m34',label:'Guarding against hypocrisy',title:'A faith that is sincere',chapters:[6,7,15,16,22,23,24]},
  {id:'m35',label:'Waiting for Christ',title:'Waiting with hope and faithfulness',chapters:[11,24,25,26,28]},
  {id:'m36',label:'Suffering and endurance',title:'Endurance through suffering',chapters:[10,14,16,17,20,26,27]},
  {id:'m37',label:'Restoration and new life',title:'Hope for restoration and new life',chapters:[1,2,3,9,11,12,27,28]},
  {id:'m38',label:'God’s love',title:'The love and care of God',chapters:[5,6,9,11,12,18,20,25]},
  {id:'m39',label:'Mission and witness',title:'Sharing the good news',chapters:[5,10,13,24,28]},
  {id:'m40',label:'Signs and wonders',title:'Signs of the kingdom at work',chapters:[8,9,11,12,14,15,16,17,21]},
  {id:'m41',label:'Journeys and turning points',title:'Journeys that change the story',chapters:[2,3,4,8,10,14,15,16,17,19,20,21,26,28]},
  {id:'m42',label:'Gratitude and praise',title:'Responding with gratitude and praise',chapters:[5,6,9,11,14,15,26,28]},
  {id:'m43',label:'Generous compassion',title:'Compassion that gives',chapters:[5,6,9,14,15,19,20,25]},
  {id:'m44',label:'Teachings of Jesus',title:'The teachings of Jesus',chapters:[5,6,7,10,11,13,18,19,20,22,23,24,25]},
  {id:'m45',label:'Resurrection hope',title:'Hope beyond the cross',chapters:[16,17,20,22,26,27,28]},
  {id:'m46',label:'Care for the overlooked',title:'Seeing and serving the overlooked',chapters:[9,10,14,15,18,20,25]},
  {id:'m47',label:'Faithfulness under pressure',title:'Staying faithful under pressure',chapters:[4,6,10,16,23,24,26,27]},
  {id:'m48',label:'Leadership and service',title:'Leadership shaped by service',chapters:[10,18,20,21,23,24,27]},
  {id:'m49',label:'Preparing the way',title:'Preparing the way for the King',chapters:[1,2,3,4,11,13,21,24]},
  {id:'m50',label:'Light in darkness',title:'Finding light in dark times',chapters:[4,5,6,10,11,14,17,24,28]}
];
const moreMarkTopics = [
  {id:'mk01',label:'Good news',title:'The good news of Jesus',chapters:[1,6,8,10,13,14,16]},
  {id:'mk02',label:'Preparing the way',title:'Preparing the way for the Lord',chapters:[1,6,11,13,14]},
  {id:'mk03',label:'Baptism and calling',title:'Called into a new life',chapters:[1,3,6,10,11]},
  {id:'mk04',label:'Following Jesus',title:'Learning to follow Jesus',chapters:[1,2,3,6,8,10,14,16]},
  {id:'mk05',label:'Prayer',title:'Making room for prayer',chapters:[1,6,9,11,13,14]},
  {id:'mk06',label:'Healing',title:'Jesus brings healing',chapters:[1,2,3,5,6,7,8,9,10]},
  {id:'mk07',label:'Compassion',title:'Compassion in action',chapters:[1,5,6,8,9,10,14]},
  {id:'mk08',label:'Faith when afraid',title:'Holding on to faith in fear',chapters:[4,5,6,9,10,11,13,14]},
  {id:'mk09',label:'Calm in the storm',title:'Peace in the storm',chapters:[4,6,8,11,13,14]},
  {id:'mk10',label:'Hearing and understanding',title:'Learning to hear and understand',chapters:[4,7,8,9,10,12,13]},
  {id:'mk11',label:'Words and the heart',title:'What the heart reveals',chapters:[3,4,7,8,11,12]},
  {id:'mk12',label:'New beginnings',title:'A new beginning with Jesus',chapters:[1,2,3,4,8,10,16]},
  {id:'mk13',label:'Forgiveness',title:'Forgiveness and a fresh start',chapters:[2,3,5,8,9,10,11]},
  {id:'mk14',label:'Sabbath and mercy',title:'Mercy at the heart of rest',chapters:[2,3,6,11,12]},
  {id:'mk15',label:'Serving others',title:'A life given in service',chapters:[6,9,10,12,13,14,15]},
  {id:'mk16',label:'Humility',title:'Choosing the humble way',chapters:[8,9,10,12,13,14]},
  {id:'mk17',label:'Children and welcome',title:'Welcoming the little ones',chapters:[5,9,10,13,14]},
  {id:'mk18',label:'Discipleship',title:'The road of discipleship',chapters:[1,2,3,6,8,9,10,14,16]},
  {id:'mk19',label:'Courage',title:'Courage for the next step',chapters:[4,5,6,8,10,13,14,15]},
  {id:'mk20',label:'Rest',title:'Finding space to rest',chapters:[1,4,6,9,11,14]},
  {id:'mk21',label:'Trusting God',title:'Trusting God in uncertainty',chapters:[4,5,6,8,9,10,14,15]},
  {id:'mk22',label:'Discernment',title:'Seeing with discernment',chapters:[2,3,7,8,11,12,13]},
  {id:'mk23',label:'Teaching and learning',title:'Learning from the words of Jesus',chapters:[1,2,4,6,7,8,9,10,11,12,13]},
  {id:'mk24',label:'Parables',title:'Parables that open the heart',chapters:[3,4,7,12,13]},
  {id:'mk25',label:'Growth and fruit',title:'Small seeds and lasting growth',chapters:[4,6,8,11,13]},
  {id:'mk26',label:'Leadership',title:'Leadership shaped by service',chapters:[3,6,9,10,11,12,13,14,15]},
  {id:'mk27',label:'Generosity',title:'Giving with an open heart',chapters:[6,8,10,12,14,15]},
  {id:'mk28',label:'Care for people in need',title:'Noticing those in need',chapters:[6,8,10,12,14,15]},
  {id:'mk29',label:'Money and priorities',title:'Choosing what matters most',chapters:[6,8,10,12,14,15]},
  {id:'mk30',label:'Honesty and integrity',title:'Living with integrity',chapters:[7,10,11,12,14,15]},
  {id:'mk31',label:'Conflict and reconciliation',title:'Finding a way through conflict',chapters:[2,3,7,10,11,12,14,15]},
  {id:'mk32',label:'Grief and loss',title:'Meeting grief with hope',chapters:[5,6,9,14,15,16]},
  {id:'mk33',label:'Enduring hardship',title:'Steadfast through hardship',chapters:[8,9,10,13,14,15,16]},
  {id:'mk34',label:'Watchfulness',title:'Stay awake and watchful',chapters:[11,13,14,15,16]},
  {id:'mk35',label:'Waiting and readiness',title:'Waiting with readiness',chapters:[1,6,11,13,14,16]},
  {id:'mk36',label:'The table and fellowship',title:'Sharing life around the table',chapters:[2,6,7,8,14,15]},
  {id:'mk37',label:'Community and belonging',title:'Finding a place in community',chapters:[3,6,9,10,12,14,16]},
  {id:'mk38',label:'Healing heart and body',title:'Wholeness for body and heart',chapters:[1,2,3,5,6,7,8,9,10]},
  {id:'mk39',label:'Prayer and trust',title:'Prayer that rests in trust',chapters:[6,9,11,13,14]},
  {id:'mk40',label:'Humble service',title:'Serving without seeking status',chapters:[9,10,12,13,14,15]},
  {id:'mk41',label:'Truth under pressure',title:'Holding to truth under pressure',chapters:[8,10,11,12,14,15]},
  {id:'mk42',label:'Courage to speak',title:'Speaking with courage',chapters:[6,8,10,11,12,13,14]},
  {id:'mk43',label:'The identity of Jesus',title:'Discovering the identity of Jesus',chapters:[1,2,3,4,5,6,8,9,10,11,14,15,16]},
  {id:'mk44',label:'Wilderness and mountains',title:'Meeting God in lonely places',chapters:[1,3,6,9,11,13,14,15]},
  {id:'mk45',label:'Restoration and new life',title:'Restoration and new life',chapters:[1,2,3,5,6,8,9,10,16]},
  {id:'mk46',label:'Resurrection hope',title:'Hope beyond death',chapters:[8,9,10,14,15,16]},
  {id:'mk47',label:'Family and relationships',title:'Faith in our relationships',chapters:[3,5,6,7,9,10,14]},
  {id:'mk48',label:'The kingdom of God',title:'The kingdom of God at work',chapters:[1,3,4,6,9,10,11,12,13,14,15,16]},
  {id:'mk49',label:'Mission and witness',title:'Carrying the good news outward',chapters:[1,6,10,13,14,16]},
  {id:'mk50',label:'Going out to serve',title:'Sent to serve and share',chapters:[6,9,10,13,14,16]}
];
const moreLukeTopics = [
  {id:'lk01',label:'Promises and beginnings',title:'The promises that begin the story',chapters:[1,2,3,4,7,9,24]},
  {id:'lk02',label:'The birth of Jesus',title:'The birth and childhood of Jesus',chapters:[1,2,3,9,18,19]},
  {id:'lk03',label:'Preparing the way',title:'Preparing a path for the Lord',chapters:[1,3,7,9,11,13]},
  {id:'lk04',label:'Prayer',title:'Making room for prayer',chapters:[1,3,5,6,9,11,18,21,22]},
  {id:'lk05',label:'Women of faith',title:'Women who witness and serve',chapters:[1,2,7,8,10,13,23,24]},
  {id:'lk06',label:'Joy and praise',title:'Finding joy and giving praise',chapters:[1,2,7,10,13,15,17,19,24]},
  {id:'lk07',label:'Mercy',title:'The wide reach of mercy',chapters:[1,4,6,7,10,15,18,23]},
  {id:'lk08',label:'Healing and wholeness',title:'Healing for body and spirit',chapters:[4,5,6,7,8,9,13,14,17,18,22]},
  {id:'lk09',label:'Forgiveness',title:'Receiving and sharing forgiveness',chapters:[1,5,6,7,11,15,17,23,24]},
  {id:'lk10',label:'Compassion',title:'Compassion that draws near',chapters:[4,7,8,10,13,14,15,19]},
  {id:'lk11',label:'Faith and trust',title:'Learning to trust Jesus',chapters:[5,7,8,17,18,22,24]},
  {id:'lk12',label:'Good news for the overlooked',title:'Good news for the overlooked',chapters:[4,5,7,14,15,16,18,19]},
  {id:'lk13',label:'Following Jesus',title:'The path of following Jesus',chapters:[5,6,9,10,12,14,18,19]},
  {id:'lk14',label:'Service',title:'A life shaped by service',chapters:[4,8,9,10,12,14,22]},
  {id:'lk15',label:'Humility',title:'Choosing the humble way',chapters:[1,6,7,9,14,18,22]},
  {id:'lk16',label:'Generosity',title:'Giving with an open heart',chapters:[3,6,10,12,14,16,19,21]},
  {id:'lk17',label:'Love your neighbor',title:'Becoming a neighbor through love',chapters:[5,6,8,10,12,14,15,18]},
  {id:'lk18',label:'Peace and rest',title:'Finding peace and rest',chapters:[1,2,7,8,10,12,19,24]},
  {id:'lk19',label:'Trusting God with tomorrow',title:'Trusting God with what lies ahead',chapters:[8,10,12,18,21,22]},
  {id:'lk20',label:'Wisdom for daily life',title:'Wisdom for the road ahead',chapters:[6,10,11,12,14,16,18,20,21]},
  {id:'lk21',label:'Stories that teach',title:'Stories that open the heart',chapters:[5,6,8,10,12,13,14,15,16,18,19,20]},
  {id:'lk22',label:'The kingdom of God',title:'The kingdom drawing near',chapters:[1,4,6,8,9,10,11,13,14,17,18,19,21,22,23,24]},
  {id:'lk23',label:'Repentance and return',title:'Turning back toward God',chapters:[3,5,7,13,15,16,19,24]},
  {id:'lk24',label:'The lost are found',title:'The joy of finding what was lost',chapters:[5,7,8,15,18,19,23,24]},
  {id:'lk25',label:'Persistent prayer',title:'Keep asking, seeking, and praying',chapters:[1,5,6,9,11,18,21,22]},
  {id:'lk26',label:'Justice and fairness',title:'A life of justice and fairness',chapters:[3,4,6,10,11,12,14,18,19,20,21,23]},
  {id:'lk27',label:'Riches and stewardship',title:'Holding possessions with wisdom',chapters:[6,12,14,16,18,19,21]},
  {id:'lk28',label:'Hospitality and the table',title:'Welcome around the table',chapters:[5,7,10,11,14,15,19,22,24]},
  {id:'lk29',label:'Family and generations',title:'Faith across generations',chapters:[1,2,8,9,11,15,18,19]},
  {id:'lk30',label:'Children and welcome',title:'Making room for children',chapters:[1,2,9,18,19,23]},
  {id:'lk31',label:'Courage in hard times',title:'Courage through difficult days',chapters:[6,9,12,18,21,22,23]},
  {id:'lk32',label:'Light and guidance',title:'Light for the way ahead',chapters:[1,2,4,8,11,16,24]},
  {id:'lk33',label:'God seeks the lost',title:'The searching love of God',chapters:[5,7,15,18,19,23,24]},
  {id:'lk34',label:'Gratitude',title:'A grateful heart',chapters:[1,2,7,8,17,18,19,22,24]},
  {id:'lk35',label:'Parables of grace',title:'Parables of mercy and grace',chapters:[7,10,13,14,15,16,18,19]},
  {id:'lk36',label:'Sharing what you have',title:'Sharing what has been given',chapters:[6,10,12,14,16,19,21]},
  {id:'lk37',label:'Humility and service',title:'Greatness through humility and service',chapters:[6,9,14,18,19,22]},
  {id:'lk38',label:'Enduring hope',title:'Hope for every season',chapters:[1,2,7,8,18,21,23,24]},
  {id:'lk39',label:'Suffering and trust',title:'Holding to hope through suffering',chapters:[9,18,22,23,24]},
  {id:'lk40',label:'Resurrection hope',title:'Hope beyond the grave',chapters:[9,18,20,22,23,24]},
  {id:'lk41',label:'Peacemaking',title:'Choosing the way of peace',chapters:[6,10,14,19,22,24]},
  {id:'lk42',label:'Sabbath and mercy',title:'Mercy at the heart of rest',chapters:[4,6,13,14,19,20]},
  {id:'lk43',label:'An invitation to rest',title:'Receiving rest and choosing what matters',chapters:[4,6,10,12,14,15]},
  {id:'lk44',label:'The cost of discipleship',title:'Counting the cost of following',chapters:[9,12,14,18,19,22]},
  {id:'lk45',label:'Words and the heart',title:'Words that reveal the heart',chapters:[6,11,12,16,20,21,23]},
  {id:'lk46',label:'Truth and discernment',title:'Seeing clearly and holding to truth',chapters:[8,11,12,16,20,21]},
  {id:'lk47',label:'Watchfulness',title:'Staying awake and ready',chapters:[12,17,21,22,23,24]},
  {id:'lk48',label:'Trust in hard times',title:'Trusting through hard times',chapters:[8,12,18,21,22,23,24]},
  {id:'lk49',label:'The road to Jerusalem',title:'The journey toward Jerusalem',chapters:[9,13,17,18,19,21,22]},
  {id:'lk50',label:'Resurrection and sending',title:'The risen Jesus sends his witnesses',chapters:[9,18,22,23,24]}
];
const morePrayerTopics = [
  {id:'pr-t1',label:'Our Father',title:'The Lord’s Prayer',chapters:[1]},
  {id:'pr-t2',label:'The Creeds',title:'The Apostles’ Creed and Nicene Creed',chapters:[2,3]},
  {id:'pr-t3',label:'Praise and doxology',title:'Words of praise and glory',chapters:[4,5]},
  {id:'pr-t4',label:'Serenity and wisdom',title:'A prayer for serenity, courage, and wisdom',chapters:[6]},
  {id:'pr-t5',label:'Thanksgiving',title:'A prayer of thanksgiving',chapters:[7]},
  {id:'pr-t6',label:'Protection',title:'The Lord as shepherd and protector',chapters:[8]},
  {id:'pr-t7',label:'Peace',title:'A prayer for peace',chapters:[9]},
  {id:'pr-t8',label:'Grace before meals',title:'A blessing before a meal',chapters:[10]}
];
const moreJohnTopics = [
  {id:'jn01',label:'The Word and creation',title:'The eternal Word and the life of creation',chapters:[1,3,8,10,17]},
  {id:'jn02',label:'Light in darkness',title:'The light that darkness cannot overcome',chapters:[1,3,8,9,12]},
  {id:'jn03',label:'Witnesses to the truth',title:'Bearing witness to what is true',chapters:[1,5,8,10,15,18,19,20,21]},
  {id:'jn04',label:'New birth and new life',title:'Receiving new life from God',chapters:[1,3,5,6,8,11,20]},
  {id:'jn05',label:'Believing in Jesus',title:'Coming to believe in Jesus',chapters:[1,2,3,4,5,6,7,8,9,10,11,12,14,16,17,19,20,21]},
  {id:'jn06',label:'Signs and wonders',title:'Signs that reveal the glory of Jesus',chapters:[2,4,5,6,9,11,20,21]},
  {id:'jn07',label:'Living water and renewal',title:'Thirsting for living water',chapters:[2,3,4,7,13,19]},
  {id:'jn08',label:'The love of God',title:'The love of God made known',chapters:[3,5,10,13,14,15,16,17]},
  {id:'jn09',label:'Following Jesus',title:'Learning to follow the way of Jesus',chapters:[1,6,8,10,12,13,14,15,18,21]},
  {id:'jn10',label:'Prayer and communion',title:'Remaining close to God in prayer',chapters:[4,11,12,14,16,17]},
  {id:'jn11',label:'The Holy Spirit',title:'The Spirit who gives life and comfort',chapters:[1,3,4,7,14,15,16,20]},
  {id:'jn12',label:'Jesus, the Son of God',title:'Recognizing the Son of God',chapters:[1,4,5,6,8,9,10,11,12,14,17,18,19,20]},
  {id:'jn13',label:'The Bread of Life',title:'Receiving the bread of life',chapters:[2,4,5,6,12,13]},
  {id:'jn14',label:'The shepherd and his care',title:'The good shepherd knows his own',chapters:[10,11,13,15,21]},
  {id:'jn15',label:'Forgiveness and mercy',title:'Finding mercy and beginning again',chapters:[3,4,8,9,13,20,21]},
  {id:'jn16',label:'Healing and restoration',title:'Healing that restores life',chapters:[4,5,9,11,20,21]},
  {id:'jn17',label:'Peace in troubled times',title:'Receiving the peace of Jesus',chapters:[14,16,17,20,21]},
  {id:'jn18',label:'Truth and freedom',title:'The truth that makes us free',chapters:[1,3,4,8,14,16,17,18]},
  {id:'jn19',label:'Love one another',title:'Loving one another as Jesus loves',chapters:[13,14,15,17,21]},
  {id:'jn20',label:'Service and humility',title:'The humble way of serving',chapters:[10,12,13,15,21]},
  {id:'jn21',label:'The cross and the Passion',title:'The love revealed at the cross',chapters:[3,8,10,12,13,18,19,20]},
  {id:'jn22',label:'Resurrection hope',title:'Hope in the resurrection',chapters:[2,5,6,11,19,20,21]},
  {id:'jn23',label:'Eternal life',title:'The promise of eternal life',chapters:[3,5,6,10,12,17,20,21]},
  {id:'jn24',label:'Encounters with Jesus',title:'Lives changed by meeting Jesus',chapters:[1,3,4,5,6,8,9,11,18,20,21]},
  {id:'jn25',label:'Mary at Cana and the cross',title:'Mary’s quiet presence in John',chapters:[1,2,11,19,20]},
  {id:'jn26',label:'The way to the Father',title:'Jesus, the way to the Father',chapters:[1,6,10,14,17]},
  {id:'jn27',label:'The vine and its fruit',title:'Abiding in the vine and bearing fruit',chapters:[14,15,16,17,21]},
  {id:'jn28',label:'Unity and mission',title:'Called to be one and sent in love',chapters:[15,17,20,21,10]},
  {id:'jn29',label:'The disciples’ call',title:'Hearing the call to come and see',chapters:[1,2,6,13,15,20,21]},
  {id:'jn30',label:'Courage under pressure',title:'Holding to faith in difficult hours',chapters:[6,9,10,11,14,16,18,19,20]},
  {id:'jn31',label:'The Lamb of God',title:'Beholding the Lamb of God',chapters:[1,12,19,20,21]},
  {id:'jn32',label:'Worship in spirit and truth',title:'Worshiping in spirit and in truth',chapters:[2,4,7,8,10]},
  {id:'jn33',label:'Nicodemus and new birth',title:'The night conversation about new birth',chapters:[1,3,5,8,20]},
  {id:'jn34',label:'The Samaritan woman',title:'Living water for every seeker',chapters:[1,3,4,7,8,20]},
  {id:'jn35',label:'Bread shared and received',title:'The bread given for the life of the world',chapters:[2,5,6,12,13,21]},
  {id:'jn36',label:'The man born blind',title:'Learning to see the light',chapters:[1,8,9,10,12]},
  {id:'jn37',label:'Lazarus and life',title:'Jesus calls life out of the grave',chapters:[5,6,11,19,20,21]},
  {id:'jn38',label:'Jesus’ final teaching',title:'The words Jesus leaves with his friends',chapters:[13,14,15,16,17]},
  {id:'jn39',label:'Abiding in the true vine',title:'Staying rooted in the love of Christ',chapters:[14,15,16,17,21]},
  {id:'jn40',label:'Jesus prays for his own',title:'Jesus’ prayer for his disciples and the world',chapters:[14,15,16,17,20]},
  {id:'jn41',label:'Trial and kingship',title:'The King who stands in truth',chapters:[8,10,12,18,19]},
  {id:'jn42',label:'The open tomb',title:'Meeting the risen Lord',chapters:[2,11,19,20,21]},
  {id:'jn43',label:'Peter’s restoration',title:'Peter is welcomed and entrusted again',chapters:[13,18,20,21,15]},
  {id:'jn44',label:'Signs that reveal glory',title:'Seeing glory through the signs',chapters:[2,4,5,6,9,11,12,20]},
  {id:'jn45',label:'Conflict and rejection',title:'Faithfulness amid opposition',chapters:[5,7,8,9,10,11,12,18,19]},
  {id:'jn46',label:'Compassion for the vulnerable',title:'Jesus draws near to those in need',chapters:[4,5,8,9,11,13,19,21]},
  {id:'jn47',label:'Sent into the world',title:'Carrying love and truth into the world',chapters:[10,15,17,20,21]},
  {id:'jn48',label:'The promised Comforter',title:'The Spirit who remains with us',chapters:[14,15,16,17,20]},
  {id:'jn49',label:'Love and friendship',title:'The faithful love of friends',chapters:[11,13,15,16,17,21]},
  {id:'jn50',label:'The Word abides',title:'Living by the word that remains',chapters:[1,3,6,8,14,15,17,20,21]}
];
const moreActsTopics = [
  {id:'ac01',label:'The Holy Spirit and power',title:'The Spirit empowers the church to witness',chapters:[1,2,4,8,10,11,13,19,20]},
  {id:'ac02',label:'Witnesses to Jesus',title:'Carrying the witness of Jesus outward',chapters:[1,2,3,4,5,7,8,10,13,14,20,22,26,28]},
  {id:'ac03',label:'Prayer and worship',title:'A people gathered in prayer and praise',chapters:[1,2,3,4,6,7,9,10,12,13,16,20,21,22,27]},
  {id:'ac04',label:'Resurrection hope',title:'The risen Christ at the heart of the message',chapters:[1,2,3,4,5,10,13,17,23,24,26,28]},
  {id:'ac05',label:'Fellowship and community',title:'Learning to live as one community',chapters:[2,4,5,6,9,11,12,13,14,15,20]},
  {id:'ac06',label:'Generosity and sharing',title:'Sharing freely and caring for one another',chapters:[2,4,5,6,9,10,11,20,24]},
  {id:'ac07',label:'Healing and signs',title:'Signs of healing and new life',chapters:[3,4,5,8,9,14,16,19,20,28]},
  {id:'ac08',label:'Boldness under pressure',title:'Speaking with courage through opposition',chapters:[4,5,7,8,9,12,14,16,18,21,22,23,24,25,26,27,28]},
  {id:'ac09',label:'Stephen’s witness',title:'Stephen’s faithful witness',chapters:[4,5,6,7,8]},
  {id:'ac10',label:'Saul’s conversion and calling',title:'Saul meets Jesus and receives a mission',chapters:[8,9,13,14,16,17,20,22,26]},
  {id:'ac11',label:'Paul’s journeys',title:'The good news travels with Paul',chapters:[8,9,11,13,14,15,16,17,18,19,20,21,27,28]},
  {id:'ac12',label:'The gospel for all nations',title:'The welcome of the gospel widens',chapters:[8,10,11,13,14,15,18,20,21,22,26,28]},
  {id:'ac13',label:'Unity through disagreement',title:'Finding a faithful way through disagreement',chapters:[2,4,5,6,10,11,15,16,21]},
  {id:'ac14',label:'Baptism and new beginnings',title:'Entering a new life of faith',chapters:[2,8,9,10,16,18,19]},
  {id:'ac15',label:'Sharing the good news',title:'The message of Jesus reaches new places',chapters:[2,4,5,8,9,10,13,14,16,17,18,19,20,26,28]},
  {id:'ac16',label:'Prison and freedom',title:'Finding freedom and hope in confinement',chapters:[5,12,16,21,22,23,24,25,26,27,28]},
  {id:'ac17',label:'Peter’s ministry',title:'Peter bears witness and serves the church',chapters:[1,2,3,4,5,8,9,10,11,12,15]},
  {id:'ac18',label:'Peter and Cornelius',title:'A new welcome through Peter and Cornelius',chapters:[9,10,11,15,18]},
  {id:'ac19',label:'Leadership and service',title:'Serving the growing community with wisdom',chapters:[1,2,4,5,6,8,11,12,14,15,20]},
  {id:'ac20',label:'Proclaiming Christ',title:'Proclaiming Christ in every setting',chapters:[2,4,5,8,9,10,13,14,16,17,18,19,20,26,28]},
  {id:'ac21',label:'Repentance and forgiveness',title:'Turning toward God and receiving forgiveness',chapters:[2,3,8,9,10,13,17,19,22,26]},
  {id:'ac22',label:'God’s guidance',title:'Listening for God’s direction',chapters:[1,8,9,10,11,13,16,18,20,21,23,27]},
  {id:'ac23',label:'Visions and dreams',title:'Visions that open a way forward',chapters:[2,9,10,11,12,16,18,22,23,26,27]},
  {id:'ac24',label:'Compassion and healing',title:'Compassion made visible through healing',chapters:[3,4,5,8,9,14,16,19,20,28]},
  {id:'ac25',label:'Wisdom and discernment',title:'Seeking wisdom for difficult decisions',chapters:[6,7,15,17,18,20,22,23,24,25,26,28]},
  {id:'ac26',label:'Belonging in the church',title:'Finding belonging in a growing church',chapters:[2,4,5,6,8,9,11,12,13,14,15,18,20,21,28]},
  {id:'ac27',label:'Care for those in need',title:'Making sure no one is forgotten',chapters:[2,4,5,6,9,10,11,20,24]},
  {id:'ac28',label:'Courageous witness',title:'Holding to the truth with courage',chapters:[4,5,7,9,13,14,18,19,20,22,26,28]},
  {id:'ac29',label:'Open doors and new paths',title:'Following God through unexpected openings',chapters:[8,10,12,14,16,18,20,21,27]},
  {id:'ac30',label:'Deliverance from danger',title:'Finding deliverance in dangerous places',chapters:[5,12,16,23,27]},
  {id:'ac31',label:'Journeys of faith',title:'Faith carried across a changing landscape',chapters:[8,9,11,13,14,15,16,17,18,19,20,21,27,28]},
  {id:'ac32',label:'The gospel in the cities',title:'The message takes root in city after city',chapters:[8,9,11,13,14,16,17,18,19,20,21,27,28]},
  {id:'ac33',label:'Women of faith',title:'Women who welcome, serve, and believe',chapters:[5,9,12,16,17,18,21]},
  {id:'ac34',label:'Hospitality and welcome',title:'Making room for travelers and strangers',chapters:[9,10,16,18,21,27,28]},
  {id:'ac35',label:'Peace through hardship',title:'Keeping peace and hope through hardship',chapters:[4,5,7,9,12,16,18,20,21,23,27,28]},
  {id:'ac36',label:'Unity across cultures',title:'One church across many backgrounds',chapters:[2,4,5,6,10,11,13,14,15,20]},
  {id:'ac37',label:'God’s promises',title:'Remembering the promises fulfilled in Christ',chapters:[1,2,3,7,13,15,26,28]},
  {id:'ac38',label:'Scripture and prophecy',title:'Reading the story through Scripture',chapters:[1,2,3,7,8,13,15,17,26,28]},
  {id:'ac39',label:'Before rulers and councils',title:'Giving a faithful answer before authority',chapters:[4,5,22,23,24,25,26,27,28]},
  {id:'ac40',label:'Across cultural boundaries',title:'Crossing boundaries with the good news',chapters:[10,13,14,17,18,19,21,22,26,28]},
  {id:'ac41',label:'Praise and thanksgiving',title:'Giving thanks through every season',chapters:[2,3,4,7,10,11,13,14,16,20,21,27,28]},
  {id:'ac42',label:'Resilience and endurance',title:'Continuing faithfully through difficulty',chapters:[4,5,7,8,9,12,14,16,18,20,21,22,23,26,27,28]},
  {id:'ac43',label:'Care for the vulnerable',title:'Serving people who need care',chapters:[3,4,6,9,10,11,20,28]},
  {id:'ac44',label:'Persecution and faithfulness',title:'Remaining faithful when opposed',chapters:[7,8,9,12,14,16,21,22,23,24,25,26]},
  {id:'ac45',label:'The word keeps growing',title:'The word of God continues to grow',chapters:[2,4,5,6,8,9,11,12,13,19,20,28]},
  {id:'ac46',label:'Discernment and decision',title:'Testing a path and choosing wisely',chapters:[5,8,10,13,15,17,19,20,21,23,24]},
  {id:'ac47',label:'Paul’s life and witness',title:'Paul’s life of service and witness',chapters:[7,8,9,11,13,14,15,16,17,18,19,20,21,22,23,24,25,26,27,28]},
  {id:'ac48',label:'Voyage and storm',title:'Trusting through storm and shipwreck',chapters:[20,21,23,25,27,28]},
  {id:'ac49',label:'Meals and fellowship',title:'Breaking bread and sharing life',chapters:[2,10,16,20,27,28]},
  {id:'ac50',label:'Persevering hope',title:'Holding fast to hope on the long road',chapters:[1,2,4,9,12,16,20,23,24,26,27,28]}
];
const moreRomansTopics = [
  {id:'rm01',label:'The gospel and its promise',title:'The good news promised and revealed',chapters:[1,3,4,10,15,16]},
  {id:'rm02',label:'Faith and righteousness',title:'Righteousness received through faith',chapters:[1,3,4,5,9,10]},
  {id:'rm03',label:'Grace and justification',title:'Made right through grace',chapters:[3,4,5,6,11]},
  {id:'rm04',label:'Sin and redemption',title:'The human need for redemption',chapters:[1,2,3,5,6,7,8]},
  {id:'rm05',label:'Abraham and the promise',title:'Faith in the promise given to Abraham',chapters:[4,9,11,15,16]},
  {id:'rm06',label:'Peace with God',title:'Finding peace with God through Christ',chapters:[5,8,12,14,15]},
  {id:'rm07',label:'Life in the Spirit',title:'Walking in the life of the Spirit',chapters:[5,7,8,12,14]},
  {id:'rm08',label:'Adoption and belonging',title:'Belonging as God’s children',chapters:[8,9,11,12,15,16]},
  {id:'rm09',label:'Hope amid suffering',title:'Hope that holds through suffering',chapters:[5,8,12,15,16]},
  {id:'rm10',label:'The love of God in Christ',title:'Nothing can diminish God’s love',chapters:[5,8,12,13,14,15,16]},
  {id:'rm11',label:'God’s mercy',title:'The depth and reach of God’s mercy',chapters:[9,10,11,12,15,16]},
  {id:'rm12',label:'Israel and the nations',title:'One gospel reaching every nation',chapters:[1,2,3,9,10,11,15]},
  {id:'rm13',label:'Faith comes by hearing',title:'Hearing and trusting the word',chapters:[1,3,10,15,16]},
  {id:'rm14',label:'Baptism and new life',title:'Walking in newness of life',chapters:[5,6,8,12,14]},
  {id:'rm15',label:'Freedom from sin',title:'Freedom to live for God',chapters:[6,7,8,13,14]},
  {id:'rm16',label:'Struggle and grace',title:'Finding help in the struggle',chapters:[5,6,7,8,12]},
  {id:'rm17',label:'No condemnation',title:'Life beyond condemnation',chapters:[5,6,7,8,12,13]},
  {id:'rm18',label:'Nothing separates us',title:'Held fast in the love of Christ',chapters:[5,8,12,13,14,15]},
  {id:'rm19',label:'Living as God’s people',title:'Offering everyday life to God',chapters:[6,8,12,13,14,15]},
  {id:'rm20',label:'Love your neighbor',title:'Love expressed in daily life',chapters:[12,13,14,15,16]},
  {id:'rm21',label:'Humility and spiritual gifts',title:'Using every gift with humility',chapters:[1,2,3,12,14,16]},
  {id:'rm22',label:'Peacemaking',title:'Choosing the things that make for peace',chapters:[12,13,14,15,16]},
  {id:'rm23',label:'Love fulfills the law',title:'Love as the heart of the law',chapters:[12,13,14,15,16]},
  {id:'rm24',label:'Conscience and convictions',title:'Honoring conscience with kindness',chapters:[2,13,14,15,16]},
  {id:'rm25',label:'Unity in diversity',title:'Many lives joined in one hope',chapters:[11,12,14,15,16]},
  {id:'rm26',label:'Welcome one another',title:'Receiving one another as Christ does',chapters:[12,13,14,15,16]},
  {id:'rm27',label:'Hope and endurance',title:'Patience, comfort, and hope',chapters:[5,8,12,14,15,16]},
  {id:'rm28',label:'Prayer and intercession',title:'Carrying one another in prayer',chapters:[1,8,9,10,15,16]},
  {id:'rm29',label:'Paul’s ministry and mission',title:'A calling to share the gospel',chapters:[1,10,11,15,16]},
  {id:'rm30',label:'Serving the church',title:'Serving together in the body of Christ',chapters:[1,6,12,15,16]},
  {id:'rm31',label:'Generosity and practical care',title:'Meeting needs with open hands',chapters:[2,12,13,15,16]},
  {id:'rm32',label:'Wisdom and discernment',title:'Learning to recognize what is good',chapters:[1,2,9,12,14,16]},
  {id:'rm33',label:'Overcome evil with good',title:'Answering harm with goodness',chapters:[12,13,14,15,16]},
  {id:'rm34',label:'A living sacrifice',title:'Offering your life in worship',chapters:[6,8,12,15,16]},
  {id:'rm35',label:'Everyday faithfulness',title:'Faithfulness in ordinary life',chapters:[6,12,13,14,15,16]},
  {id:'rm36',label:'God’s faithfulness',title:'Trusting the faithfulness of God',chapters:[3,4,9,11,15,16]},
  {id:'rm37',label:'Redemption through Christ',title:'The freedom and life found in Christ',chapters:[3,5,6,8,10,11]},
  {id:'rm38',label:'Peace, joy, and hope',title:'Abounding in peace and hope',chapters:[5,8,12,14,15,16]},
  {id:'rm39',label:'Reconciliation',title:'Restored to God and one another',chapters:[5,11,12,15,16]},
  {id:'rm40',label:'The law and faith',title:'Understanding the law through faith',chapters:[2,3,4,7,8,10]},
  {id:'rm41',label:'Scripture and promise',title:'Finding hope in the Scriptures',chapters:[1,3,4,9,10,15,16]},
  {id:'rm42',label:'Humble cooperation',title:'Working together in humility',chapters:[12,13,14,15,16]},
  {id:'rm43',label:'Gifts for service',title:'Putting grace-given gifts to work',chapters:[1,6,12,15,16]},
  {id:'rm44',label:'Community and friendship',title:'The bonds of faith and friendship',chapters:[1,12,14,15,16]},
  {id:'rm45',label:'Steadfast love',title:'Practicing love through every season',chapters:[5,8,12,13,14,15,16]},
  {id:'rm46',label:'Courage and perseverance',title:'Standing firm in hope',chapters:[5,8,12,15,16]},
  {id:'rm47',label:'The wisdom of God',title:'Resting in the wisdom of God',chapters:[1,3,9,11,16]},
  {id:'rm48',label:'The gospel for all nations',title:'The good news offered to all',chapters:[1,10,11,15,16]},
  {id:'rm49',label:'A life shaped by the gospel',title:'Letting the gospel shape each choice',chapters:[6,8,12,13,14,15]},
  {id:'rm50',label:'Praise and doxology',title:'Giving glory to the God of wisdom',chapters:[8,9,11,15,16]}
];
const moreDanielTopics = [
  {id:'dn01',label:'Faithfulness in exile',title:'Keeping faith far from home',chapters:[1,2,3,6,9,10]},
  {id:'dn02',label:'Wisdom from God',title:'Wisdom that comes from God',chapters:[1,2,4,5,9,10]},
  {id:'dn03',label:'Prayer and devotion',title:'Turning to God in every season',chapters:[2,6,9,10,12]},
  {id:'dn04',label:'Courage and conviction',title:'Holding to conviction under pressure',chapters:[1,3,5,6,9,10]},
  {id:'dn05',label:'Dreams and visions',title:'Seeking understanding for visions and dreams',chapters:[2,4,5,7,8,9,10,11,12]},
  {id:'dn06',label:'God rules over kingdoms',title:'The kingdoms of earth remain in God’s hands',chapters:[2,4,5,6,7,8,9,10,11,12]},
  {id:'dn07',label:'Pride and humility',title:'The danger of pride and the way of humility',chapters:[2,4,5,6,9]},
  {id:'dn08',label:'Faithful in trouble',title:'Trusting God in times of trouble',chapters:[3,6,9,10,11,12]},
  {id:'dn09',label:'Deliverance and protection',title:'God’s power to deliver and protect',chapters:[3,6,9,10,12]},
  {id:'dn10',label:'Integrity and faithfulness',title:'Living with integrity before God',chapters:[1,5,6,9,10]},
  {id:'dn11',label:'Friendship and community',title:'Faith strengthened by faithful companions',chapters:[1,2,3,6,9]},
  {id:'dn12',label:'The kingdom of God',title:'A kingdom that will never be destroyed',chapters:[2,4,6,7,9,10,12]},
  {id:'dn13',label:'Hope in oppression',title:'Hope that endures through oppression',chapters:[7,8,9,10,11,12]},
  {id:'dn14',label:'Perseverance',title:'Remaining faithful to the end',chapters:[1,3,6,9,10,11,12]},
  {id:'dn15',label:'Angels and messengers',title:'Heavenly messengers bring help and understanding',chapters:[3,6,8,9,10,12]},
  {id:'dn16',label:'Repentance and restoration',title:'Returning to God and seeking restoration',chapters:[4,9,10,12,1]},
  {id:'dn17',label:'Prophecy and the future',title:'Visions that point toward the future',chapters:[7,8,9,10,11,12]},
  {id:'dn18',label:'The Ancient of Days',title:'The Ancient of Days and the lasting kingdom',chapters:[2,4,7,10,12]},
  {id:'dn19',label:'The Son of Man',title:'The Son of Man receives an everlasting kingdom',chapters:[2,7,9,10,12]},
  {id:'dn20',label:'Worship and loyalty',title:'Worshiping God above every power',chapters:[1,3,6,9,10]},
  {id:'dn21',label:'God reveals secrets',title:'God brings hidden things to light',chapters:[2,4,5,7,8,10]},
  {id:'dn22',label:'Prayer and fasting',title:'Seeking God with prayer and fasting',chapters:[1,2,6,9,10]},
  {id:'dn23',label:'Prayers answered',title:'God hears and answers prayer',chapters:[2,6,9,10,12]},
  {id:'dn24',label:'Courage before rulers',title:'Speaking truth before kings and rulers',chapters:[1,2,3,4,5,6]},
  {id:'dn25',label:'The furnace and the lions’ den',title:'God’s presence in the place of danger',chapters:[2,3,4,6,12]},
  {id:'dn26',label:'Identity in exile',title:'Remembering who you are in a foreign land',chapters:[1,2,5,6,9]},
  {id:'dn27',label:'Humbling the heart',title:'Learning to humble the heart before God',chapters:[2,4,5,9,10]},
  {id:'dn28',label:'Justice and judgment',title:'Justice belongs to the God who sees',chapters:[4,5,7,8,9,11,12]},
  {id:'dn29',label:'Hope for the future',title:'Looking toward God’s promised future',chapters:[2,7,8,9,10,11,12]},
  {id:'dn30',label:'Waiting for God',title:'Waiting with patience and understanding',chapters:[8,9,10,11,12]},
  {id:'dn31',label:'Dreams interpreted',title:'Understanding dreams through God’s wisdom',chapters:[2,4,5,7,8]},
  {id:'dn32',label:'The humble are lifted',title:'God lifts those who turn to him',chapters:[4,5,6,9,10]},
  {id:'dn33',label:'Standing firm',title:'Standing firm when faith is tested',chapters:[1,3,6,9,11,12]},
  {id:'dn34',label:'Nations and rulers',title:'God’s authority reaches every nation',chapters:[2,4,5,7,8,10,11,12]},
  {id:'dn35',label:'Truth and discernment',title:'Seeking truth with a discerning heart',chapters:[1,2,5,7,8,9,10]},
  {id:'dn36',label:'Confession and mercy',title:'Confessing honestly and asking for mercy',chapters:[4,9,10,11,12]},
  {id:'dn37',label:'Three friends who stood firm',title:'Shadrach, Meshach, and Abednego remain faithful',chapters:[1,2,3,4,6]},
  {id:'dn38',label:'Nebuchadnezzar humbled',title:'A king learns who truly reigns',chapters:[2,3,4,5,6]},
  {id:'dn39',label:'The writing on the wall',title:'A warning written for a proud king',chapters:[2,4,5,6,7]},
  {id:'dn40',label:'Daniel’s faithful witness',title:'Daniel’s steady witness through changing reigns',chapters:[1,2,5,6,9,10]},
  {id:'dn41',label:'Gabriel’s message',title:'Gabriel brings understanding and hope',chapters:[8,9,10,11,12]},
  {id:'dn42',label:'Strength for the weary',title:'Receiving strength when your own strength fails',chapters:[3,6,9,10,12]},
  {id:'dn43',label:'Courage under pressure',title:'Choosing faithfulness when threatened',chapters:[3,5,6,7,8,11]},
  {id:'dn44',label:'Visions of kingdoms',title:'Seeing the rise and fall of kingdoms',chapters:[2,7,8,10,11,12]},
  {id:'dn45',label:'An everlasting dominion',title:'The lasting reign of God',chapters:[2,4,6,7,12]},
  {id:'dn46',label:'Faithful prayer habits',title:'Keeping prayer at the center of life',chapters:[1,2,6,9,10]},
  {id:'dn47',label:'Wisdom over power',title:'Choosing wisdom over influence and reward',chapters:[1,2,5,6,9]},
  {id:'dn48',label:'Testing and refining',title:'Faith made steadfast through testing',chapters:[3,6,9,11,12]},
  {id:'dn49',label:'Resurrection and renewal',title:'Hope beyond death and trouble',chapters:[7,9,10,11,12]},
  {id:'dn50',label:'Faithful to the end',title:'Keeping faith until the end',chapters:[1,6,9,10,11,12]}
];
const psalmTopics=[...groups,...morePsalmTopics];
const psalmNumbers=Array.from({length:150},(_,i)=>i+1);
const proverbsNumbers=Array.from({length:31},(_,i)=>i+1);
const matthewNumbers=Array.from({length:28},(_,i)=>i+1);
const markNumbers=Array.from({length:16},(_,i)=>i+1);
const lukeNumbers=Array.from({length:24},(_,i)=>i+1);
const johnNumbers=Array.from({length:21},(_,i)=>i+1);
const actsNumbers=Array.from({length:28},(_,i)=>i+1);
const romansNumbers=Array.from({length:16},(_,i)=>i+1);
const danielNumbers=Array.from({length:12},(_,i)=>i+1);
const prayerNumbers=Array.from({length:10},(_,i)=>i+1);
const allPsalms={id:'all',label:'Psalms',title:'Psalms',chapters:psalmNumbers};
const allProverbs={id:'all',label:'Proverbs',title:'Proverbs',chapters:proverbsNumbers};
const allMatthew={id:'all',label:'All Matthew',title:'Matthew',chapters:matthewNumbers};
const allMark={id:'all',label:'All Mark',title:'Mark',chapters:markNumbers};
const allLuke={id:'all',label:'All Luke',title:'Luke',chapters:lukeNumbers};
const allJohn={id:'all',label:'All John',title:'John',chapters:johnNumbers};
const allActs={id:'all',label:'All Acts',title:'Acts',chapters:actsNumbers};
const allRomans={id:'all',label:'All Romans',title:'Romans',chapters:romansNumbers};
const allDaniel={id:'all',label:'All Daniel',title:'Daniel',chapters:danielNumbers};
const allPrayer={id:'all',label:'All prayers',title:'Prayer',chapters:prayerNumbers};
const curatedTopicsByBook={
  Psalms:psalmTopics,
  Proverbs:[...proverbsGroups,...moreProverbsTopics],
  Matthew:moreMatthewTopics,
  Mark:moreMarkTopics,
  Luke:moreLukeTopics,
  John:moreJohnTopics,
  Acts:moreActsTopics,
  Romans:moreRomansTopics,
  Daniel:moreDanielTopics,
  Prayer:morePrayerTopics
};
const allTopicsByBook={Psalms:allPsalms,Proverbs:allProverbs,Matthew:allMatthew,Mark:allMark,Luke:allLuke,John:allJohn,Acts:allActs,Romans:allRomans,Daniel:allDaniel,Prayer:allPrayer};
const books={};
let bible=null;
let bibleZipBusy=false;
let bibleMetadata={};
let prayerData=null;
let bibleBookOrder=[];
let sidebarCategoryGroups={};
const bookSelect=document.querySelector('#book-select');
const bookSearchInput=document.querySelector('#book-search');
const bookSearchResults=document.querySelector('#book-search-results');
const bookSearchWrap=document.querySelector('.header-book-search');
const bookField=document.querySelector('.book-field');
const prayerModeButton=document.querySelector('#open-prayers');
const prayerMenuWrap=document.querySelector('.prayer-menu-wrap');
const prayerMenu=document.querySelector('#prayer-menu');
const backupWrap=document.querySelector('.backup-wrap');
const backupMenuToggle=document.querySelector('#backup-menu-toggle');
const backupMenu=document.querySelector('#backup-menu');
const translationNameNode=document.querySelector('#translation-name');
const topicSelect=document.querySelector('#topic-select');
const topicField=document.querySelector('#topic-field');
const chapterSelect=document.querySelector('#chapter-select');
const chapterLabel=document.querySelector('#chapter-label');
const displayNode=document.querySelector('#selected-chapter');
const emptyNode=document.querySelector('#empty-state');
const bookLinkList=document.querySelector('#book-link-list');
const bookInfoCard=document.querySelector('#book-info-card');
const savedSummaryNode=document.querySelector('#saved-summary');
const exportStatusNode=document.querySelector('#export-status');
const downloadZipButton=document.querySelector('#download-zip');
const downloadBibleZipButton=document.querySelector('#download-bible-zip');
const bibleExportDialog=document.querySelector('#bible-export-dialog');
const bibleExportChoices=document.querySelector('#bible-export-choices');
const bibleBookPicker=document.querySelector('#bible-book-picker');
const bibleExportBookList=document.querySelector('#bible-export-book-list');
const bibleSelectionCount=document.querySelector('#bible-selection-count');
const exportSelectedBibleButton=document.querySelector('#export-selected-bible');
const contentDownloadsButton=document.querySelector('#open-content-downloads');
const contentDownloadDialog=document.querySelector('#content-download-dialog');
const closeContentDownloadButton=document.querySelector('#close-content-download');
const contentDownloadTabs=[...document.querySelectorAll('[data-content-kind]')];
const contentDownloadSummary=document.querySelector('#content-download-summary');
const contentDownloadSearch=document.querySelector('#content-download-search');
const contentDownloadSelectVisibleButton=document.querySelector('#content-download-select-visible');
const contentDownloadList=document.querySelector('#content-download-list');
const contentDownloadCount=document.querySelector('#content-download-count');
const downloadContentSelectedButton=document.querySelector('#download-content-selected');
const contentDownloadStatus=document.querySelector('#content-download-status');
let activeContentDownloadKind='topics';
const contentDownloadSelections={topics:new Set(),devotionals:new Set(),surveys:new Set(),prayers:new Set()};
let visibleContentDownloadItems=[];
const downloadJsonButton=document.querySelector('#download-json');
const importJsonButton=document.querySelector('#import-json-button');
const importJsonInput=document.querySelector('#import-saved-json');
const selectionToolsNode=document.querySelector('#selection-tools');
const selectionSummaryNode=document.querySelector('#selection-summary');
document.body.append(selectionToolsNode);
selectionToolsNode.classList.add('selection-popover');
const saveHighlightButton=document.querySelector('#save-highlight');
const favoriteSelectionButton=document.querySelector('#favorite-selection');
const copySelectionButton=document.querySelector('#copy-selection');
const clearSelectionButton=document.querySelector('#clear-selection');
const verseDialog=document.querySelector('#verse-dialog');
const dialogReference=document.querySelector('#dialog-reference');
const dialogKjv=document.querySelector('#dialog-kjv');
const readProgressCheckbox=document.querySelector('#mark-read-verse');
const messageDialog=document.querySelector('#message-dialog');
const experienceDialog=document.querySelector('#experience-dialog');
const messageForm=document.querySelector('#message-questionnaire-form');
const messageGenerating=document.querySelector('#message-generating');
const messageResult=document.querySelector('#message-result');
const messageOpening=document.querySelector('#message-opening');
const messageVerses=document.querySelector('#message-verses');
const messageClosing=document.querySelector('#message-closing');
const downloadCurrentJpgButton=document.querySelector('#download-current-jpg');
const downloadCurrentVerseButton=document.querySelector('#download-current-verse');
const verseExportStatus=document.querySelector('#verse-export-status');
const previousVerseButton=document.querySelector('#previous-verse');
const nextVerseButton=document.querySelector('#next-verse');
const versePositionNode=document.querySelector('#verse-position');
const favoriteButton=document.querySelector('#favorite-verse');
const highlightVerseButton=document.querySelector('#highlight-verse');
const scrollModeToggle=document.querySelector('#scroll-mode-toggle');
const scrollSpeedControl=document.querySelector('#scroll-speed-control');
const scrollSpeedInput=document.querySelector('#scroll-speed');
const scrollSpeedValue=document.querySelector('#scroll-speed-value');
const scrollReaderPane=document.querySelector('#scroll-reader-pane');
const copyActiveVerseButton=document.querySelector('#copy-active-verse');
const verseNote=document.querySelector('#verse-note');
const noteStatus=document.querySelector('#note-status');
let selectedBook='';
let lastBibleBook='Psalms';
let userNavigatedDuringStartup=false;
let chapterKeyboardActive=false;
let selectedTopic='';
let selectedChapter=0;
let activeVerse=null;
let scrollModeActive=false;
let scrollModeEnded=false;
let scrollFrameId=0;
let scrollLastTimestamp=null;
let scrollReaderKey='';
let selectionMode=false;
let selectedVerseRecords=new Map();
let activeTextSelection={text:'',records:[]};
const SAVED_VERSES_KEY='quiet-word-saved-verses-v1';
const DEVOTIONAL_ANNOTATION_KEY='still-waters-devotional-annotations-v1';
const DEVOTIONAL_ARCHIVE_KEY='still-waters-devotional-archive-v1';
const SURVEY_RESULTS_KEY='still-waters-survey-results-v1';
function readSavedVerses(){
  try{const records=JSON.parse(localStorage.getItem(SAVED_VERSES_KEY)||'{}')||{};for(const record of Object.values(records))if(record&&typeof record==='object')delete record.wev;return records;}catch{return {};}
}
let savedVerses=readSavedVerses();

function loadBooks(){
  for(const book of bibleBookOrder)books[book]=bible.books[book].map(chapter=>({number:chapter.number,verses:[...chapter.verses]}));
  books.Prayer=prayerData;
}
function friendlyError(error,fallback){const m=String(error?.message||'');return /dynamically imported module|esm\.sh|Failed to fetch|NetworkError|Load failed/i.test(m)?'This download needs an internet connection to load its tools. Connect and try again.':(m||fallback);}
function verseKey(book,chapter,verse){return [book,chapter,verse].join('|');}
function isExportable(record){return Boolean(record.read||record.favorite||(record.note&&record.note.trim())||(record.highlights&&record.highlights.length));}
function getCurrentSelectionRecords(){
  const merged=new Map();
  const add=record=>merged.set(record.key,{...(merged.get(record.key)||{}),...record,selected:true});
  selectedVerseRecords.forEach(add);
  activeTextSelection.records.forEach(add);
  return [...merged.values()];
}
async function copySelectedVerses(){
  const order=new Map(bibleBookOrder.map((book,index)=>[book,index]));
  const records=getCurrentSelectionRecords().sort((a,b)=>(order.get(a.book)??99)-(order.get(b.book)??99)||a.chapter-b.chapter||a.verse-b.verse);
  if(!records.length)return;
  const text=records.map(record=>record.book+' '+record.chapter+':'+record.verse+'\n'+plainVerse(record.kjv)).join('\n\n');
  try{
    if(navigator.clipboard?.writeText)await navigator.clipboard.writeText(text);
    else throw new Error('Clipboard API unavailable');
    exportStatusNode.textContent='Copied '+records.length+' verse'+(records.length===1?'':'s')+'.';
  }catch{
    const field=document.createElement('textarea');field.value=text;field.setAttribute('readonly','');field.style.position='fixed';field.style.opacity='0';document.body.append(field);field.select();
    const copied=document.execCommand('copy');field.remove();
    exportStatusNode.textContent=copied?'Copied '+records.length+' verse'+(records.length===1?'':'s')+'.':'Could not copy the selected verses.';
  }
}
function positionSelectionTools(){
  if(selectionToolsNode.hidden)return;
  let rect=null;
  if(activeTextSelection.records.length){
    try{const selection=window.getSelection();if(selection?.rangeCount)rect=selection.getRangeAt(0).getBoundingClientRect();}catch{}
  }
  if(!rect||(!rect.width&&!rect.height)){
    const rows=[...document.querySelectorAll('#selected-chapter .verse-row.verse-selected')];
    if(rows.length){
      const boxes=rows.map(row=>row.getBoundingClientRect());
      rect={left:Math.min(...boxes.map(box=>box.left)),right:Math.max(...boxes.map(box=>box.right)),top:Math.min(...boxes.map(box=>box.top)),bottom:Math.max(...boxes.map(box=>box.bottom)),width:0,height:0};
      rect.width=rect.right-rect.left;rect.height=rect.bottom-rect.top;
    }
  }
  if(!rect)return;
  const margin=10,box=selectionToolsNode.getBoundingClientRect();
  const left=Math.max(margin,Math.min(window.innerWidth-box.width-margin,(rect.left+rect.right-box.width)/2));
  let top=rect.top-box.height-10;
  if(top<margin)top=Math.min(window.innerHeight-box.height-margin,rect.bottom+10);
  top=Math.max(margin,top);
  selectionToolsNode.style.left=left+'px';selectionToolsNode.style.top=top+'px';
}
function updateSelectionTools(){
  const records=getCurrentSelectionRecords();
  selectionToolsNode.hidden=records.length===0;
  copySelectionButton.disabled=records.length===0;
  selectionSummaryNode.textContent=records.length+' verse'+(records.length===1?'':'s')+' selected'+(activeTextSelection.text?' · highlight ready':'');
  const highlightRecords=activeTextSelection.records.filter(record=>record.highlightText&&record.highlightText.trim());
  saveHighlightButton.hidden=!highlightRecords.length;
  const isSaved=highlightRecords.length>0&&highlightRecords.every(record=>(savedVerses[record.key]?.highlights||[]).includes(record.highlightText.trim()));
  saveHighlightButton.textContent=isSaved?'Remove highlight':'Save highlight';
  saveHighlightButton.setAttribute('aria-pressed',String(isSaved));
  if(records.length)requestAnimationFrame(positionSelectionTools);
}
window.addEventListener('scroll',()=>requestAnimationFrame(positionSelectionTools),true);
window.addEventListener('resize',()=>requestAnimationFrame(positionSelectionTools));
function updateSavedSummary(){
  const count=Object.values(savedVerses).filter(isExportable).length;
  const selected=getCurrentSelectionRecords().length;
  savedSummaryNode.textContent=count+' ☆';
  savedSummaryNode.title=count+' saved verse'+(count===1?'':'s');
  downloadZipButton.disabled=count===0&&selected===0;
  downloadBibleZipButton.disabled=!bible||bibleZipBusy;
  downloadJsonButton.disabled=count===0;
  updateSelectionTools();
}
function clearCurrentSelection(){
  selectedVerseRecords.clear();
  activeTextSelection={text:'',records:[]};
  selectionMode=false;
  window.getSelection()?.removeAllRanges();
  updateSavedSummary();
}
function dismissSelectionMenu(){
  document.querySelectorAll('#selected-chapter .verse-row.verse-selected').forEach(row=>{
    row.classList.remove('verse-selected');
    const checkbox=row.querySelector('.verse-select-box');if(checkbox)checkbox.checked=false;
  });
  clearCurrentSelection();
}
document.addEventListener('click',event=>{
  if(event.button!==0||selectionToolsNode.hidden||selectionToolsNode.contains(event.target))return;
  if(event.target instanceof Element&&event.target.closest('#selected-chapter .verse-row'))return;
  dismissSelectionMenu();
});
document.addEventListener('keydown',event=>{
  if(event.key==='Escape'&&!selectionToolsNode.hidden){event.preventDefault();dismissSelectionMenu();}
});
function compactSavedRecord(record,existing={}){
  return {key:record.key||existing.key,book:record.book||existing.book,chapter:record.chapter||existing.chapter,verse:record.verse||existing.verse,favorite:Boolean(record.favorite),read:Boolean(record.read??existing.read),note:record.note??existing.note??'',highlights:Array.isArray(record.highlights)?record.highlights:(existing.highlights||[])};
}
function persistSavedRecord(record){
  const existing=savedVerses[record.key]||{};const compact=compactSavedRecord(record,existing);
  if(isExportable(compact))savedVerses[compact.key]=compact;
  else delete savedVerses[record.key];
  try{localStorage.setItem(SAVED_VERSES_KEY,JSON.stringify(savedVerses));}catch(error){console.warn('Could not save verse data locally.',error);}
  updateSavedSummary();
}
function persistFavoriteBatch(records,favorite){
  for(const record of records){
    const existing=savedVerses[record.key]||{};
    const compact=compactSavedRecord({...existing,...record,favorite,note:existing.note||''},existing);
    if(isExportable(compact))savedVerses[record.key]=compact;
    else delete savedVerses[record.key];
  }
  try{localStorage.setItem(SAVED_VERSES_KEY,JSON.stringify(savedVerses));}catch(error){console.warn('Could not save verse data locally.',error);}
  updateSavedSummary();
}
function toggleVerseSelection(record,selected){
  if(selected)selectedVerseRecords.set(record.key,{...record,selected:true});
  else selectedVerseRecords.delete(record.key);
  updateSavedSummary();
}
function persistHighlights(records,remove=false){
  for(const record of records){
    const highlight=String(record.highlightText||'').trim();if(!highlight)continue;
    const existing=savedVerses[record.key]||{};
    const current=Array.isArray(existing.highlights)?existing.highlights:[];
    const highlights=remove?current.filter(value=>value!==highlight):[...new Set([...current,highlight])];
    const compact=compactSavedRecord({...existing,...record,highlights,favorite:Boolean(existing.favorite),note:existing.note||''},existing);
    if(isExportable(compact))savedVerses[record.key]=compact;else delete savedVerses[record.key];
  }
  try{localStorage.setItem(SAVED_VERSES_KEY,JSON.stringify(savedVerses));}catch(error){console.warn('Could not save verse highlights locally.',error);}
  updateSavedSummary();
}
function syncFavoriteButton(){
  const favorite=Boolean(activeVerse&&savedVerses[activeVerse.key]?.favorite);
  favoriteButton.textContent=favorite?'★ Favorited':'☆ Favorite';
  favoriteButton.setAttribute('aria-pressed',String(favorite));
}
function syncHighlightVerseButton(){
  const highlights=activeVerse?savedVerses[activeVerse.key]?.highlights||[]:[];
  const highlighted=Boolean(activeVerse&&highlights.includes(activeVerse.kjv));
  highlightVerseButton.textContent=highlighted?'Remove highlight':'Highlight verse';
  highlightVerseButton.setAttribute('aria-pressed',String(highlighted));
}
function adjacentVerse(direction){
  if(!activeVerse)return null;
  const chapters=books[activeVerse.book]||[];
  let chapterNumber=activeVerse.chapter;
  let verseNumber=activeVerse.verse+direction;
  let chapter=chapters[chapterNumber-1];
  if(verseNumber<1){chapterNumber--;chapter=chapters[chapterNumber-1];if(!chapter)return null;verseNumber=chapter.verses.length;}
  else if(verseNumber>chapter.verses.length){chapterNumber++;chapter=chapters[chapterNumber-1];if(!chapter)return null;verseNumber=1;}
  return {book:activeVerse.book,chapter:chapterNumber,verse:verseNumber,kjv:chapter.verses[verseNumber-1]};
}
function syncVerseNavigation(){
  const chapter=activeVerse&&books[activeVerse.book]?.[activeVerse.chapter-1];
  if(!activeVerse||!chapter)return;
  versePositionNode.textContent=activeVerse.verse+' of '+chapter.verses.length;
  previousVerseButton.disabled=!adjacentVerse(-1);
  nextVerseButton.disabled=!adjacentVerse(1);
}
async function copyCloserVerse(){
  if(!activeVerse)return;
  const selection=window.getSelection();
  const selected=selection&&verseDialog.contains(selection.anchorNode)?selection.toString().trim():'';
  const reference=activeVerse.book+' '+activeVerse.chapter+':'+activeVerse.verse;
  const text=selected||reference+'\n'+plainVerse(activeVerse.kjv);
  try{
    if(navigator.clipboard?.writeText)await navigator.clipboard.writeText(text);
    else throw new Error('Clipboard API unavailable');
    noteStatus.textContent=selected?'Selection copied.':'Verse copied.';
  }catch{
    const field=document.createElement('textarea');field.value=text;field.setAttribute('readonly','');field.style.position='fixed';field.style.opacity='0';document.body.append(field);field.select();
    const copied=document.execCommand('copy');field.remove();noteStatus.textContent=copied?(selected?'Selection copied.':'Verse copied.'):'Could not copy to clipboard.';
  }
}
function buildScrollReader(){
  if(!activeVerse)return;
  const chapters=books[activeVerse.book]||[];const fragment=document.createDocumentFragment();
  for(const chapter of chapters){
    if(chapter.number<activeVerse.chapter)continue;
    const heading=document.createElement('h3');heading.className='scroll-chapter-heading';
    const context=titlesForBook(activeVerse.book)[chapter.number-1]||'';
    heading.textContent=chapterReference(activeVerse.book,chapter.number)+(context?' · '+context:'');fragment.append(heading);
    const startVerse=chapter.number===activeVerse.chapter?activeVerse.verse:1;
    for(let verseNumber=startVerse;verseNumber<=chapter.verses.length;verseNumber++){
      const text=chapter.verses[verseNumber-1];const row=document.createElement('p');row.className='scroll-verse';
      const reference=document.createElement('strong');reference.textContent=chapterReference(activeVerse.book,chapter.number)+':'+verseNumber;
      const words=document.createElement('span');words.className='scroll-verse-text';
      if(isJesusSpeech(activeVerse.book,chapter.number,verseNumber))words.classList.add('jesus-speech');
      const saved=savedVerses[verseKey(activeVerse.book,chapter.number,verseNumber)];appendInsertedWords(words,text,saved?.highlights||[]);
      row.append(reference,document.createTextNode(' '),words);fragment.append(row);
    }
  }
  scrollReaderPane.replaceChildren(fragment);scrollReaderPane.scrollTop=0;scrollReaderKey=activeVerse.key;scrollModeEnded=false;
}
function stopScrollMode(hidePane=false){
  if(scrollFrameId)cancelAnimationFrame(scrollFrameId);
  scrollFrameId=0;scrollModeActive=false;scrollLastTimestamp=null;
  scrollModeToggle.setAttribute('aria-pressed','false');
  if(hidePane){scrollReaderPane.hidden=true;scrollSpeedControl.hidden=true;scrollReaderPane.replaceChildren();scrollReaderKey='';scrollModeEnded=false;scrollModeToggle.textContent='Scroll rest of this book';}
  else scrollModeToggle.textContent=scrollModeEnded?'Replay scroll':'Resume scrolling';
}
function scrollReaderFrame(timestamp){
  if(!scrollModeActive)return;
  if(scrollLastTimestamp!==null)scrollReaderPane.scrollTop+=(timestamp-scrollLastTimestamp)*Number(scrollSpeedInput.value)/1000;
  scrollLastTimestamp=timestamp;
  if(scrollReaderPane.scrollTop+scrollReaderPane.clientHeight>=scrollReaderPane.scrollHeight-1){
    scrollFrameId=0;scrollModeActive=false;scrollModeEnded=true;scrollModeToggle.textContent='Replay scroll';scrollModeToggle.setAttribute('aria-pressed','false');return;
  }
  scrollFrameId=requestAnimationFrame(scrollReaderFrame);
}
function toggleScrollMode(){
  if(scrollModeActive){stopScrollMode(false);return;}
  if(!activeVerse)return;
  if(scrollReaderKey!==activeVerse.key)buildScrollReader();
  if(scrollModeEnded)scrollReaderPane.scrollTop=0;
  scrollReaderPane.hidden=false;scrollSpeedControl.hidden=false;scrollModeActive=true;scrollLastTimestamp=null;
  scrollModeToggle.textContent='Pause scrolling';scrollModeToggle.setAttribute('aria-pressed','true');scrollFrameId=requestAnimationFrame(scrollReaderFrame);
}
function saveActiveNote(showStatus=true){
  if(!activeVerse)return;
  const existing=savedVerses[activeVerse.key]||{};
  const note=verseNote.value;
  persistSavedRecord({...activeVerse,...existing,note});
  syncFavoriteButton();
  if(showStatus)noteStatus.textContent=note.trim()?'Note saved.':(existing.favorite?'Note cleared.':'Note removed.');
}
async function navigateVerse(direction){
  if(!activeVerse)return;
  const target=adjacentVerse(direction);
  if(!target)return;
  saveActiveNote(false);
  await openVerse(target.book,target.chapter,target.verse,target.kjv);
}
function openVerse(book,chapter,verse,kjv){
  stopScrollMode(true);
  const key=verseKey(book,chapter,verse);
  const saved=savedVerses[key]||{};
  activeVerse={key,book,chapter,verse,kjv};
  dialogReference.textContent=book+' '+chapter+':'+verse;
  syncVerseNavigation();
  dialogKjv.replaceChildren();
  dialogKjv.classList.toggle('jesus-speech',isJesusSpeech(book,chapter,verse));
  appendInsertedWords(dialogKjv,kjv,savedVerses[key]?.highlights||[]);
  verseNote.value=saved.note||'';
  readProgressCheckbox.checked=Boolean(saved.read);
  noteStatus.textContent='';
  syncFavoriteButton();
  syncHighlightVerseButton();
  if(!verseDialog.open)verseDialog.showModal();
}

function chapterReference(book,number){
  return (book==='Psalms'?'Psalm ':book==='Prayer'?'Prayer ':book+' ')+number;
}
function topicGroupsForBook(book){
  const metadataKey=String(book||'').trim().toLocaleLowerCase();
  return curatedTopicsByBook[book]||bibleMetadata[book]?.topics||bibleMetadata[metadataKey]?.topics||[];
}
function topicListForBook(book){
  const chapters=books[book]||[];
  const all=allTopicsByBook[book]||{id:'all',label:'All '+book,title:book,chapters:chapters.map(chapter=>chapter.number)};
  return [all,...topicGroupsForBook(book)];
}
function titlesForBook(book){
  if(book==='Psalms')return psalmTitles;
  if(book==='Proverbs')return proverbTitles;
  if(book==='Matthew')return matthewTitles;
  if(book==='Mark')return markTitles;
  if(book==='Luke')return lukeTitles;
  if(book==='John')return johnTitles;
  if(book==='Acts')return actsTitles;
  if(book==='Romans')return romansTitles;
  if(book==='Daniel')return danielTitles;
  if(book==='Prayer')return prayerTitles;
  return bibleMetadata[book]?.titles||[];
}
function appendInsertedWords(node,text,highlights=[]){
  const parts=verseParts(text),plain=parts.map(part=>part.text).join(''),lower=plain.toLocaleLowerCase();
  const highlightRanges=[],suppliedRanges=[];let offset=0;
  for(const part of parts){if(part.supplied)suppliedRanges.push([offset,offset+part.text.length]);offset+=part.text.length;}
  for(const raw of highlights){
    const phrase=plainVerse(raw).trim().toLocaleLowerCase();if(!phrase)continue;
    let from=0,index;
    while((index=lower.indexOf(phrase,from))!==-1){highlightRanges.push([index,index+phrase.length]);from=index+phrase.length;}
  }
  const points=[...new Set([0,plain.length,...suppliedRanges.flat(),...highlightRanges.flat()])].sort((a,b)=>a-b);
  for(let i=0;i<points.length-1;i++){
    const start=points[i],end=points[i+1];
    let content=document.createTextNode(plain.slice(start,end));
    if(highlightRanges.some(([a,b])=>a<=start&&b>=end)){const mark=document.createElement('mark');mark.className='verse-highlight';mark.append(content);content=mark;}
    if(suppliedRanges.some(([a,b])=>a<=start&&b>=end)){const word=document.createElement('em');word.className='supplied-word';word.append(content);content=word;}
    node.append(content);
  }
}
function makeVerseList(chapter){
  const list=document.createElement('ol');
  list.className='full-verses'+(selectionMode?' selecting-verses':'');
  chapter.verses.forEach((text,index)=>{
    const verseNumber=index+1;
    const key=verseKey(selectedBook,chapter.number,verseNumber);
    const record={key,book:selectedBook,chapter:chapter.number,verse:verseNumber,kjv:text};
    const row=document.createElement('li');
    row.className='verse-row';
    row.dataset.book=selectedBook;row.dataset.chapter=String(chapter.number);row.dataset.verse=String(verseNumber);row.dataset.kjv=text;
    row.tabIndex=selectionMode?-1:0;
    row.setAttribute('role',selectionMode?'group':'button');
    row.setAttribute('aria-label','Open '+chapterReference(selectedBook,chapter.number)+':'+verseNumber+' to save, highlight, or add a note');
    const selectBox=document.createElement('input');
    selectBox.type='checkbox';selectBox.className='verse-select-box';selectBox.checked=selectedVerseRecords.has(key);
    selectBox.setAttribute('aria-label','Select '+chapterReference(selectedBook,chapter.number)+':'+verseNumber);
    const number=document.createElement('span');
    number.className='verse-number';
    number.textContent=String(verseNumber);number.classList.toggle('verse-read',Boolean(savedVerses[key]?.read));
    const words=document.createElement('span');words.className='verse-words';
    if(isJesusSpeech(selectedBook,chapter.number,verseNumber))words.classList.add('jesus-speech');
    appendInsertedWords(words,text,savedVerses[key]?.highlights||[]);row.append(selectBox,number,words);
    row.classList.toggle('verse-selected',selectBox.checked);
    selectBox.addEventListener('click',event=>event.stopPropagation());
    selectBox.addEventListener('change',()=>{
      toggleVerseSelection(record,selectBox.checked);
      row.classList.toggle('verse-selected',selectBox.checked);
    });
    row.addEventListener('click',()=>{
      if(selectionMode){selectBox.checked=!selectBox.checked;toggleVerseSelection(record,selectBox.checked);row.classList.toggle('verse-selected',selectBox.checked);return;}
      if(window.getSelection()?.toString().trim()||activeTextSelection.records.length)return;
      openVerse(selectedBook,chapter.number,verseNumber,text);
    });
    row.addEventListener('keydown',event=>{
      if(event.key==='Enter'||event.key===' '){event.preventDefault();if(selectionMode){selectBox.checked=!selectBox.checked;toggleVerseSelection(record,selectBox.checked);row.classList.toggle('verse-selected',selectBox.checked);}else openVerse(selectedBook,chapter.number,verseNumber,text);}
    });
    list.append(row);
  });
  return list;
}
function makeChapter(chapter, bookChapters){
  const card=document.createElement('article');
  card.className='chapter-card';
  const header=document.createElement('div');
  header.className='chapter-heading';
  const previous=document.createElement('button');
  previous.type='button';
  previous.className='chapter-nav';
  previous.textContent='‹';
  previous.setAttribute('aria-label',selectedBook==='Psalms'?'Previous Psalm':selectedBook==='Prayer'?'Previous prayer':'Previous chapter in '+selectedBook);
  previous.disabled=chapter.number===1;
  const name=document.createElement('h3');
  name.textContent=chapterReference(selectedBook,chapter.number);
  const headingCenter=document.createElement('div');
  headingCenter.className='chapter-title';
  const contextualTitle=document.createElement('p');
  contextualTitle.className='contextual-title';
  contextualTitle.textContent=titlesForBook(selectedBook)[chapter.number-1];
  headingCenter.append(name,contextualTitle);
  headingCenter.tabIndex=0;headingCenter.setAttribute('role','button');headingCenter.setAttribute('aria-label','Open '+chapterReference(selectedBook,chapter.number)+' starting at verse 1');
  headingCenter.addEventListener('click',()=>openVerse(selectedBook,chapter.number,1,chapter.verses[0]));
  headingCenter.addEventListener('keydown',event=>{if(event.key==='Enter'||event.key===' '){event.preventDefault();openVerse(selectedBook,chapter.number,1,chapter.verses[0]);}});
  const next=document.createElement('button');
  next.type='button';
  next.className='chapter-nav';
  next.textContent='›';
  next.setAttribute('aria-label',selectedBook==='Psalms'?'Next Psalm':selectedBook==='Prayer'?'Next prayer':'Next chapter in '+selectedBook);
  next.disabled=chapter.number===bookChapters.length;
  previous.addEventListener('click',()=>moveChapter(-1,bookChapters));
  next.addEventListener('click',()=>moveChapter(1,bookChapters));
  header.append(previous,headingCenter,next);
  if(selectedBook==='Prayer'){
    const prayerText=document.createElement('p');
    prayerText.className='prayer-text';
    appendInsertedWords(prayerText,chapter.verses.join('\n\n'));
    card.append(header);
    if(chapter.description){const description=document.createElement('p');description.className='prayer-description';description.textContent=chapter.description;card.append(description);}
    card.append(prayerText);
    if(chapter.note){const note=document.createElement('p');note.className='prayer-note';note.textContent=chapter.note;card.append(note);}
  }else{
    const records=chapter.verses.map((text,index)=>({key:verseKey(selectedBook,chapter.number,index+1),book:selectedBook,chapter:chapter.number,verse:index+1,kjv:text}));
    const allFavorite=()=>records.length>0&&records.every(record=>savedVerses[record.key]?.favorite);
    const favoriteSection=document.createElement('button');favoriteSection.type='button';favoriteSection.className='section-favorite-button';
    const syncSectionFavorite=()=>{const active=allFavorite();favoriteSection.textContent=active?'★':'☆';favoriteSection.title=active?'Remove section favorite':'Favorite section';favoriteSection.setAttribute('aria-label',active?'Remove section favorite':'Favorite section');favoriteSection.setAttribute('aria-pressed',String(active));};
    syncSectionFavorite();
    favoriteSection.addEventListener('click',()=>{persistFavoriteBatch(records,!allFavorite());syncSectionFavorite();});
    const selectVerses=document.createElement('button');selectVerses.type='button';selectVerses.className='select-verses-button';
    const syncSelectionMode=()=>{selectVerses.textContent=selectionMode?'☑':'☐';selectVerses.title=selectionMode?'Finish selecting verses':'Select verses';selectVerses.setAttribute('aria-label',selectVerses.title);selectVerses.setAttribute('aria-pressed',String(selectionMode));};
    syncSelectionMode();
    selectVerses.addEventListener('click',()=>{selectionMode=!selectionMode;syncSelectionMode();render();});
    header.classList.add('chapter-heading-with-actions');header.replaceChildren(previous,favoriteSection,headingCenter,selectVerses,next);
    card.append(header);card.append(makeVerseList(chapter));
  }
  return card;
}
function syncBookSelect(){
  bookField.hidden=false;
  bookSelect.disabled=false;
  if(!selectedBook)bookSelect.value='';
  else if(selectedBook==='Prayer')bookSelect.value='Prayer';
  else{lastBibleBook=selectedBook;bookSelect.value=selectedBook;}
}
function showBookInfo(book,anchor){
  const chapters=bible?.books?.[book]||[];
  const verseCount=chapters.reduce((sum,chapter)=>sum+chapter.verses.length,0);
  const testament=bibleBookOrder.indexOf(book)<39?'Old Testament':'New Testament';
  bookInfoCard.replaceChildren();
  const heading=document.createElement('strong');heading.textContent=book;
  const stats=document.createElement('span');stats.textContent=testament+' · '+chapters.length+' chapters · '+verseCount.toLocaleString()+' verses';
  const description=document.createElement('p');description.textContent=bookDescriptions[book]||'A book of the Bible.';
  bookInfoCard.append(heading,stats,description);bookInfoCard.hidden=false;
  const rect=anchor.getBoundingClientRect(),card=bookInfoCard.getBoundingClientRect(),margin=10;
  let left=Math.max(margin,Math.min(rect.left,window.innerWidth-card.width-margin));
  let top=rect.bottom+7;
  if(top+card.height>window.innerHeight-margin)top=Math.max(margin,rect.top-card.height-7);
  bookInfoCard.style.left=left+'px';bookInfoCard.style.top=top+'px';
}
function hideBookInfo(){bookInfoCard.hidden=true;}
function bindBookInfo(link,book){
  link.setAttribute('aria-describedby','book-info-card');
  link.addEventListener('pointerenter',event=>{if(event.pointerType==='mouse')showBookInfo(book,link);});
  link.addEventListener('pointerleave',event=>{if(event.pointerType==='mouse')hideBookInfo();});
  link.addEventListener('focus',()=>showBookInfo(book,link));
  link.addEventListener('blur',hideBookInfo);
  let pressTimer=0,longPressed=false;
  link.addEventListener('pointerdown',event=>{
    if(event.pointerType!=='touch')return;
    longPressed=false;clearTimeout(pressTimer);
    pressTimer=setTimeout(()=>{longPressed=true;showBookInfo(book,link);},480);
  });
  link.addEventListener('pointerup',()=>{clearTimeout(pressTimer);if(longPressed)setTimeout(hideBookInfo,2800);});
  link.addEventListener('pointercancel',()=>{clearTimeout(pressTimer);});
  link.addEventListener('pointermove',event=>{if(event.pointerType==='touch'&&pressTimer&&Math.abs(event.movementX)+Math.abs(event.movementY)>12)clearTimeout(pressTimer);});
  link.addEventListener('click',event=>{if(longPressed){event.preventDefault();event.stopImmediatePropagation();longPressed=false;setTimeout(hideBookInfo,2800);}});
}
function fillBookOptions(){
  bookSelect.replaceChildren();bookLinkList.replaceChildren();
  const chooseBook=document.createElement('option');chooseBook.value='';chooseBook.textContent='Choose a book';chooseBook.disabled=true;bookSelect.append(chooseBook);
  const testamentLists={};
  [['Old Testament',0,39],['New Testament',39,bibleBookOrder.length]].forEach(([title,start,end])=>{
    const section=document.createElement('details');section.className='testament-group';
    const heading=document.createElement('summary');heading.className='testament-heading';
    const label=document.createElement('span');label.textContent=title;
    const count=document.createElement('span');count.className='testament-count';count.textContent=(end-start)+' books';
    const chevron=document.createElement('span');chevron.className='testament-chevron';chevron.setAttribute('aria-hidden','true');chevron.textContent='⌄';
    heading.append(label,count,chevron);
    const list=document.createElement('div');list.className='testament-links';
    section.append(heading,list);bookLinkList.append(section);testamentLists[title]=list;
  });
  bibleBookOrder.forEach((book,index)=>{
    const option=document.createElement('option');option.value=book;option.textContent=book;bookSelect.append(option);
    const entry=document.createElement('div');entry.className='book-entry';
    const row=document.createElement('div');row.className='book-entry-row';
    const link=document.createElement('a');link.href='#selected-chapter';link.className='book-link';link.dataset.book=book;
    const number=document.createElement('span');number.className='book-number';number.textContent=String(index+1).padStart(2,'0');
    const name=document.createElement('span');name.className='book-name';name.textContent=book;
    link.append(number,name);bindBookInfo(link,book);
    link.addEventListener('click',event=>{
      event.preventDefault();hideBookInfo();clearCurrentSelection();selectedBook=book;lastBibleBook=book;selectedTopic='all';selectedChapter=1;render();
      document.querySelector('.reading').scrollIntoView({behavior:'smooth',block:'start'});
    });
    const toggle=document.createElement('button');toggle.type='button';toggle.className='book-chapter-toggle';toggle.setAttribute('aria-expanded','false');toggle.setAttribute('aria-label','Show '+book+' chapter titles');toggle.textContent='+';
    const chaptersNode=document.createElement('div');chaptersNode.className='book-chapters';chaptersNode.hidden=true;
    toggle.addEventListener('click',()=>{
      const opening=chaptersNode.hidden;
      if(opening&&!chaptersNode.dataset.loaded){
        const chapters=books[book]||[],titles=titlesForBook(book);
        chapters.forEach((chapter,chapterIndex)=>{
          const chapterNumber=chapter.number||chapterIndex+1;
          const chapterLink=document.createElement('a');chapterLink.className='chapter-directory-link';chapterLink.href='#selected-chapter';
          const chapterLabel=document.createElement('span');chapterLabel.className='chapter-directory-number';chapterLabel.textContent=String(chapterNumber).padStart(2,'0');
          const chapterTitle=document.createElement('span');chapterTitle.className='chapter-directory-title';chapterTitle.textContent=titles[chapterIndex]||('Chapter '+chapterNumber);
          chapterLink.append(chapterLabel,chapterTitle);
          chapterLink.addEventListener('click',event=>{
            event.preventDefault();hideBookInfo();clearCurrentSelection();selectedBook=book;lastBibleBook=book;selectedTopic='all';selectedChapter=chapterNumber;render();
            document.querySelector('.reading').scrollIntoView({behavior:'smooth',block:'start'});
          });
          chaptersNode.append(chapterLink);
        });
        chaptersNode.dataset.loaded='true';
      }
      chaptersNode.hidden=!opening;entry.classList.toggle('is-expanded',opening);toggle.setAttribute('aria-expanded',String(opening));toggle.textContent=opening?'−':'+';
      toggle.setAttribute('aria-label',(opening?'Hide ':'Show ')+book+' chapter titles');
    });
    row.append(link,toggle);entry.append(row,chaptersNode);
    testamentLists[index<39?'Old Testament':'New Testament'].append(entry);
  });
  const prayerOption=document.createElement('option');
  prayerOption.value='Prayer';prayerOption.textContent='Prayer';bookSelect.append(prayerOption);
  syncBookSelect();syncBookLinks();
}
function syncBookLinks(){
  bookLinkList.querySelectorAll('.book-link').forEach(link=>{
    const active=link.dataset.book===selectedBook;
    if(active)link.setAttribute('aria-current','page');else link.removeAttribute('aria-current');
  });
}
function fillTopicOptions(topics){
  topicSelect.replaceChildren();
  const chooseTopic=document.createElement('option');chooseTopic.value='';chooseTopic.textContent='Choose a topic';chooseTopic.disabled=true;topicSelect.append(chooseTopic);
  topics.forEach(topic=>{
    const option=document.createElement('option');
    option.value=topic.id;
    const omitAllCount=topic.id==='all'&&['Psalms','Proverbs'].includes(selectedBook);
    option.textContent=omitAllCount?topic.label:topic.label+' · '+topic.chapters.length;
    topicSelect.append(option);
  });
  topicSelect.value=selectedTopic;
}
function moveChapter(direction, bookChapters){
  const nextNumber=selectedChapter+direction;
  if(nextNumber<1||nextNumber>bookChapters.length)return;
  clearCurrentSelection();
  if(selectedTopic!=='all'){
    const availableTopics=topicGroupsForBook(selectedBook);
    const currentGroup=availableTopics.find(group=>group.id===selectedTopic);
    if(!currentGroup?.chapters.includes(nextNumber))selectedTopic='all';
  }
  selectedChapter=nextNumber;
  render();
}
function render(){
  const spotlightChapters=books[selectedBook]||[];
  const spotlightChapter=spotlightChapters.find(chapter=>Number(chapter.number)===Number(selectedChapter));
  window.dispatchEvent(new CustomEvent('stillwaters:reading-changed',{detail:{book:selectedBook,chapter:selectedChapter,chapters:spotlightChapters,verses:spotlightChapter?.verses||[],bookOrder:bibleBookOrder,chaptersByBook:books,categoriesByBook:sidebarCategoryGroups}}));
  const readingSection=document.querySelector('.reading');
  const topicKicker=document.querySelector('#topic-kicker');
  const topicTitle=document.querySelector('#topic-title');
  syncBookLinks();syncBookSelect();
  topicField.hidden=false;

  const chooseTopicFirst=()=>{
    chapterSelect.replaceChildren();
    const prompt=document.createElement('option');prompt.value='';prompt.textContent=selectedBook?'Select':'Choose a book first';prompt.disabled=true;chapterSelect.append(prompt);
    chapterSelect.value='';chapterSelect.disabled=true;
    displayNode.replaceChildren();emptyNode.hidden=true;readingSection.hidden=true;
    topicKicker.textContent='';topicTitle.textContent='';
  };

  if(!selectedBook){
    fillTopicOptions([]);topicSelect.disabled=true;
    chapterLabel.textContent='Select';
    chapterSelect.setAttribute('aria-label','Select a Psalm, Proverb or chapter');
    chooseTopicFirst();
    return;
  }

  const bookChapters=books[selectedBook]||[];
  if(!bookChapters.length){
    fillTopicOptions([]);topicSelect.disabled=true;
    chapterLabel.textContent=selectedBook==='Psalms'?'Psalm':selectedBook==='Proverbs'?'Proverb':selectedBook==='Prayer'?'Prayer':'Chapter';
    chapterSelect.setAttribute('aria-label',chapterLabel.textContent);
    chooseTopicFirst();
    return;
  }

  const topicList=topicListForBook(selectedBook);
  if(selectedTopic&&!topicList.some(item=>item.id===selectedTopic))selectedTopic='';
  fillTopicOptions(topicList);
  topicSelect.disabled=false;
  chapterLabel.textContent=selectedBook==='Psalms'?'Psalm':selectedBook==='Proverbs'?'Proverb':selectedBook==='Prayer'?'Prayer':'Chapter';
  chapterSelect.setAttribute('aria-label',chapterLabel.textContent);
  emptyNode.textContent='No matching chapters.';
  topicKicker.textContent=selectedTopic==='all'?'':selectedBook+' by topic';
  const topic=topicList.find(item=>item.id===selectedTopic);
  topicTitle.textContent=topic?.title||'';

  if(!topic){chooseTopicFirst();return;}

  const allowed=new Set(topic.chapters);
  const choices=bookChapters.filter(chapter=>allowed.has(chapter.number));
  chapterSelect.replaceChildren();
  const prompt=document.createElement('option');prompt.value='';
  prompt.textContent=selectedBook==='Psalms'?'Psalm':selectedBook==='Proverbs'?'Proverb':selectedBook==='Prayer'?'Prayer':'Chapter';
  prompt.disabled=true;chapterSelect.append(prompt);
  choices.forEach(chapter=>{
    const option=document.createElement('option');
    option.value=String(chapter.number);
    const contextualTitle=titlesForBook(selectedBook)[chapter.number-1];
    option.textContent=chapterReference(selectedBook,chapter.number)+(contextualTitle?' · '+contextualTitle:'');
    chapterSelect.append(option);
  });
  if(choices.length){
    if(selectedChapter&&!choices.some(chapter=>chapter.number===selectedChapter))selectedChapter=0;
    chapterSelect.disabled=false;
    if(selectedChapter){
      chapterSelect.value=String(selectedChapter);
      const chapter=choices.find(item=>item.number===selectedChapter);
      displayNode.replaceChildren(makeChapter(chapter,bookChapters));
      emptyNode.hidden=true;readingSection.hidden=false;
    }else{
      chapterSelect.value='';displayNode.replaceChildren();emptyNode.hidden=true;readingSection.hidden=true;
    }
  }else{
    selectedChapter=0;displayNode.replaceChildren();emptyNode.hidden=false;
    chapterSelect.disabled=true;readingSection.hidden=false;
  }
}
const messageSignalWords={
  moment:{carry:['burden','carry','trouble','affliction','comfort','strength','help','sorrow','fear','weary','cast'],waiting:['wait','waiting','hope','patience','promise','deliver','trust','time','look'],next:['wisdom','guide','way','path','counsel','choose','understand','lead','step'],thanks:['thank','thanks','thanksgiving','praise','bless','good','rejoice','glory','goodness'],quiet:['peace','rest','still','quiet','calm','fear not','sleep','refuge'],change:['new','renew','restore','forgive','mercy','return','begin','healing','create'],unsure:['comfort','help','hope','peace','love','guide','trust','strength','near']},
  wish:{'keep-going':['strength','endure','patience','persevere','hope','help'],steady:['faithful','trust','promise','remain','steadfast','foundation'],'next-step':['guide','way','path','wisdom','counsel','lead'],breathing:['peace','rest','still','quiet','refuge','comfort'],day:['word','heart','remember','love','bless','light']},
  stage:{starting:['begin','start','first','foundation'],middle:['walk','through','endure','patient'],next:['way','guide','step','path'],'looking-back':['remember','past','mercy','deliver','learn'],unsure:['wait','hope','trust','guide']},
  tone:{calm:['peace','rest','still','quiet'],direct:['truth','word','way','command'],reflective:['heart','consider','meditate','remember'],encouraging:['hope','strength','comfort','help'],mixed:['wisdom','peace','hope','love']},
  passage:{story:['said','came','heard','went','king','woman','Jesus'],promise:['promise','everlasting','faithful','covenant','will'],prayer:['pray','prayed','praise','thanks','Lord','Father'],teaching:['wisdom','teach','word','command','instruction'],poetry:['heart','soul','praise','sing','light','water']},
  timing:{morning:['day','morning','light','new'],pause:['rest','still','peace','quiet'],'before-choice':['way','guide','wisdom','choose'],evening:['night','sleep','keep','peace'],anytime:['word','always','heart','remember']},
  focus:{remember:['remember','word','heart'],consider:['think','consider','understand','meditate'],step:['walk','way','step','path'],question:['ask','seek','find','knock'],simple:['one','day','peace','word']}
};
function syncQuestionCounts(){
  messageForm.querySelectorAll('details[data-question]').forEach(group=>{
    const count=group.querySelectorAll('input:checked').length;const badge=group.querySelector('.selected-count');
    if(badge)badge.textContent=count?count+' selected':'';
  });
}
function openMessageQuestionnaire(){
  messageForm.hidden=false;messageResult.hidden=true;messageGenerating.hidden=true;
  messageForm.querySelectorAll('details.question-group').forEach(group=>group.open=false);syncQuestionCounts();
  if(!messageDialog.open)messageDialog.showModal();
}
function surveyTokens(text){
  const skip=new Set(['that','this','with','from','have','what','when','where','would','could','should','about','there','their','they','them','then','your','you','today','right','please','want','need','like','into','some','more','less']);
  return String(text||'').toLocaleLowerCase().match(/[a-z]{4,}/g)?.filter(word=>!skip.has(word)).slice(0,10)||[];
}
function chooseMessageVerses(answers){
  const keywords=Object.entries(messageSignalWords).flatMap(([group,values])=>(answers[group]||[]).flatMap(value=>values[value]||[]));
  if(!keywords.length)keywords.push(...messageSignalWords.moment.unsure);
  const extra=surveyTokens(answers.context);const count=answers.count;const preferred=new Set(['Psalms','Proverbs','Isaiah','Matthew','Luke','John','Romans','Philippians','Hebrews','James']);
  const groups=new Map();
  for(const book of bibleBookOrder){
    for(const chapter of books[book]||[]){
      const chapterKey=book+'|'+chapter.number;
      for(let index=0;index<chapter.verses.length;index++){
        const text=chapter.verses[index],lower=text.toLocaleLowerCase();let score=0;
        for(const keyword of keywords)if(lower.includes(keyword))score+=keyword.includes(' ')?2:1;
        for(const token of extra)if(lower.includes(token))score+=0.65;
        if(preferred.has(book))score+=0.1;
        if(score<=0)continue;
        const key=verseKey(book,chapter.number,index+1);
        const item={id:'v-'+book+'-'+chapter.number+'-'+(index+1),key,book,chapter:chapter.number,verse:index+1,text,score};
        if(!groups.has(chapterKey))groups.set(chapterKey,[]);
        groups.get(chapterKey).push(item);
      }
    }
  }
  const chapters=[...groups.values()].map(items=>items.sort((a,b)=>b.score-a.score||a.verse-b.verse)).sort((a,b)=>b[0].score-a[0].score||a[0].book.localeCompare(b[0].book)||a[0].chapter-b[0].chapter);
  const chosen=[];
  for(let depth=0;chosen.length<count;depth++){
    let added=false;
    for(const group of chapters){if(group[depth]){chosen.push(group[depth]);added=true;if(chosen.length===count)break;}}
    if(!added)break;
  }
  if(chosen.length<count){
    for(const book of ['Psalms','Proverbs','John','Matthew','Romans']){
      for(const chapter of books[book]||[])for(let index=0;index<chapter.verses.length;index++){
        const key=verseKey(book,chapter.number,index+1);
        if(chosen.some(item=>item.key===key))continue;
        chosen.push({id:'v-'+book+'-'+chapter.number+'-'+(index+1),key,book,chapter:chapter.number,verse:index+1,text:chapter.verses[index],score:0});
        if(chosen.length===count)break;
      }
      if(chosen.length===count)break;
    }
  }
  return chosen.slice(0,count);
}
function fallbackMessage(verses,answers){
  const moment=answers.moment[0]||'unsure';
  const lead={carry:'You shared that you are carrying more than usual. Let each verse be one small place to pause for a moment.',waiting:'You shared that you are waiting on something important. These verses offer words to return to while the next part is still unfolding.',next:'You shared that a decision is on your mind. Let these verses make room for a thoughtful next step rather than a hurried one.',thanks:'You wanted to notice what is good. These verses can help you pause with gratitude and carry it into what comes next.',quiet:'You asked for a quiet place to begin. Read slowly, and keep only the words that meet you today.',change:'You are finding your footing after a change. These verses offer a few steady words for the ground ahead.',unsure:'You said it is hard to name what is present. This message offers a few gentle lines to sit with without needing to solve everything.'};
  const allKeywords=Object.entries(messageSignalWords).flatMap(([group,values])=>(answers[group]||[]).flatMap(value=>values[value]||[]));
  const closing=answers.wishText?'You chose '+answers.wishText+'. Take one line with you for today; you can return to the rest when you are ready.':'Take one line with you for today; you can return to the rest when you are ready.';
  return {opening:lead[moment]||lead.unsure,closing,entries:verses.map(item=>{
    const lower=item.text.toLocaleLowerCase();const anchor=allKeywords.find(word=>lower.includes(word));
    const phrase=anchor?"Notice the verse’s word “"+anchor+"”. ":'';
    return {id:item.id,commentary:phrase+'This passage can be a companion to the answers you gave, leaving room to take it in at your own pace.'};
  })};
}
function saveSurveyResult(payload,verses,answers){
  const record={id:'survey-'+Date.now()+'-'+Math.random().toString(36).slice(2,7),createdAt:new Date().toISOString(),answers,opening:payload.opening,closing:payload.closing,verses:verses.map((item,index)=>({book:item.book,chapter:item.chapter,verse:item.verse,text:item.text,commentary:payload.entries[index]?.commentary||''}))};
  try{const history=JSON.parse(localStorage.getItem(SURVEY_RESULTS_KEY)||'[]');const safe=Array.isArray(history)?history:[];safe.push(record);localStorage.setItem(SURVEY_RESULTS_KEY,JSON.stringify(safe.slice(-50)));}catch(error){console.warn('Could not save survey result on this device.',error);}
}
function showMessageResult(payload,verses){
  messageOpening.textContent=payload.opening;messageVerses.replaceChildren();
  verses.forEach((item,index)=>{
    const record={key:item.key,book:item.book,chapter:item.chapter,verse:item.verse,kjv:item.text};
    const entry=document.createElement('article');entry.className='message-verse-entry';
    const ref=document.createElement('h3');ref.textContent=item.book+' '+item.chapter+':'+item.verse;
    const text=document.createElement('p');text.className='message-verse-text';if(isJesusSpeech(item.book,item.chapter,item.verse))text.classList.add('jesus-speech');
    const renderText=()=>{text.replaceChildren();appendInsertedWords(text,item.text,savedVerses[item.key]?.highlights||[]);};renderText();
    const commentary=document.createElement('p');commentary.className='message-commentary';commentary.textContent=payload.entries[index].commentary;
    const actions=document.createElement('div');actions.className='message-verse-actions';
    const favorite=document.createElement('button');favorite.type='button';favorite.className='message-save-button';
    const syncFavorite=()=>{const active=Boolean(savedVerses[item.key]?.favorite);favorite.textContent=active?'★ Favorited':'☆ Favorite';favorite.setAttribute('aria-pressed',String(active));};
    syncFavorite();favorite.addEventListener('click',()=>{persistFavoriteBatch([record],!Boolean(savedVerses[item.key]?.favorite));syncFavorite();});
    const highlight=document.createElement('button');highlight.type='button';highlight.className='message-save-button';
    const syncHighlight=()=>{const active=(savedVerses[item.key]?.highlights||[]).includes(item.text);highlight.textContent=active?'Remove highlight':'Highlight verse';highlight.setAttribute('aria-pressed',String(active));};
    syncHighlight();highlight.addEventListener('click',()=>{
      const existing=savedVerses[item.key]||{};const current=existing.highlights||[];
      if(current.includes(item.text))persistSavedRecord({...record,...existing,highlights:current.filter(value=>value!==item.text)});
      else persistHighlights([{...record,highlightText:item.text}]);
      syncHighlight();syncFavorite();renderText();
    });
    const noteDetails=document.createElement('details');noteDetails.className='message-note-editor';
    const noteSummary=document.createElement('summary');noteSummary.textContent=savedVerses[item.key]?.note?'Edit note':'Add note';
    const noteArea=document.createElement('textarea');noteArea.rows=3;noteArea.maxLength=2000;noteArea.placeholder='Write a note for this verse…';noteArea.value=savedVerses[item.key]?.note||'';
    const noteFooter=document.createElement('div');noteFooter.className='message-note-footer';
    const noteStatus=document.createElement('span');noteStatus.className='message-note-status';noteStatus.setAttribute('role','status');
    const saveNote=document.createElement('button');saveNote.type='button';saveNote.className='message-save-button';saveNote.textContent='Save note';
    saveNote.addEventListener('click',()=>{
      const existing=savedVerses[item.key]||{};persistSavedRecord({...record,...existing,note:noteArea.value});
      noteSummary.textContent=noteArea.value.trim()?'Edit note':'Add note';noteStatus.textContent=noteArea.value.trim()?'Saved':'Cleared';syncFavorite();syncHighlight();
    });
    noteFooter.append(noteStatus,saveNote);noteDetails.append(noteSummary,noteArea,noteFooter);
    actions.append(favorite,highlight,noteDetails);
    entry.append(ref,text,commentary,actions);messageVerses.append(entry);
  });
  messageClosing.textContent=payload.closing;messageForm.hidden=true;messageGenerating.hidden=true;messageResult.hidden=false;
}
async function submitMessageQuestionnaire(event){
  event.preventDefault();
  if(!bibleBookOrder.length){messageGenerating.textContent='Scripture is still loading. Please try again in a moment.';messageGenerating.hidden=false;return;}
  const data=new FormData(messageForm);const groups=['moment','wish','stage','tone','passage','timing','focus'];
  const answers={count:Number(data.get('length')),context:String(data.get('context')||'').trim()};
  for(const group of groups)answers[group]=data.getAll(group);
  for(const group of groups){
    const selected=[...messageForm.querySelectorAll('input[name="'+group+'"]:checked')].map(input=>input.nextElementSibling.textContent.trim());
    answers[group+'Text']=selected.join('; ');
  }
  const verses=chooseMessageVerses(answers);
  if(verses.length!==answers.count){messageGenerating.textContent='Could not find enough matching verses. Please choose fewer verses.';messageGenerating.hidden=false;messageForm.hidden=false;return;}
  messageForm.hidden=true;messageResult.hidden=true;messageGenerating.textContent='Gathering '+answers.count+' verses and shaping your reflection…';messageGenerating.hidden=false;
  try{
    let reflection;
    reflection=fallbackMessage(verses,answers);
    saveSurveyResult(reflection,verses,answers);
    showMessageResult(reflection,verses);
  }catch(error){console.error('Could not create the reflection.',error);messageGenerating.textContent='The reflection could not be prepared. Please try again.';messageForm.hidden=false;}
}

function getExportRecords(){
  const saved=Object.values(savedVerses).filter(isExportable).map(record=>{
    const chapter=books[record.book]?.[record.chapter-1];
    return {...record,kjv:record.kjv||chapter?.verses[record.verse-1]||'',selected:false};
  });
  const merged=new Map(saved.map(record=>[record.key,record]));
  for(const record of getCurrentSelectionRecords()){
    merged.set(record.key,{...(merged.get(record.key)||{}),...record,selected:true,highlightText:record.highlightText||activeTextSelection.text||''});
  }
  const order=new Map(bibleBookOrder.map((book,index)=>[book,index]));
  return [...merged.values()].sort((a,b)=>(order.get(a.book)??99)-(order.get(b.book)??99)||a.chapter-b.chapter||a.verse-b.verse);
}
function exportTimestamp(){const d=new Date();const pad=value=>String(value).padStart(2,'0');return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate())+'_'+pad(d.getHours())+'-'+pad(d.getMinutes())+'-'+pad(d.getSeconds());}
function downloadBlob(blob,filename){
  const url=URL.createObjectURL(blob);
  const link=document.createElement('a');
  link.href=url;link.download=filename;document.body.append(link);link.click();link.remove();
  setTimeout(()=>URL.revokeObjectURL(url),1200);
}
function readLocalArchive(key){try{const value=JSON.parse(localStorage.getItem(key)||'[]');return Array.isArray(value)?value:[];}catch{return [];}}
function getContentDownloadCatalog(kind){
  if(kind==='topics'){
    const entries=[];
    for(const book of bibleBookOrder)for(const topic of topicGroupsForBook(book)){
      if(!topic?.chapters?.length||topic.id==='all')continue;
      const id=book+'::'+(topic.id||topic.label||topic.title);
      entries.push({id,label:book+' · '+(topic.label||topic.title||'Topic'),detail:(topic.title&&topic.title!==topic.label?topic.title+' · ':'')+topic.chapters.length+' chapters',data:{book,topic}});
    }
    return entries;
  }
  if(kind==='devotionals'){
    const byId=new Map(readLocalArchive(DEVOTIONAL_ARCHIVE_KEY).filter(item=>item&&item.id&&item.content).map(item=>[item.id,item]));
    try{for(let index=0;index<localStorage.length;index++){const key=localStorage.key(index);const match=key?.match(/^daily-devotional-v2-(\d{4}-\d{2}-\d{2})$/);if(!match||byId.has('daily:'+match[1]))continue;const content=JSON.parse(localStorage.getItem(key)||'null');if(content)byId.set('daily:'+match[1],{id:'daily:'+match[1],mode:'daily',date:match[1],title:'Devotional',content,references:[]});}}catch{}
    return [...byId.values()].sort((a,b)=>String(b.date||b.createdAt).localeCompare(String(a.date||a.createdAt))).map(item=>({id:item.id,label:item.title||'Devotional',detail:[item.date,item.theme,item.mode==='random'?'Random':''].filter(Boolean).join(' · '),data:item}));
  }
  if(kind==='surveys'){
    return readLocalArchive(SURVEY_RESULTS_KEY).filter(item=>item&&item.id).sort((a,b)=>String(b.createdAt).localeCompare(String(a.createdAt))).map(item=>({id:item.id,label:'Survey · '+new Date(item.createdAt).toLocaleDateString(),detail:(item.answers?.momentText||'Personalized scripture reflection')+(item.verses?.length?' · '+item.verses.length+' verses':''),data:item}));
  }
  if(kind==='prayers'){
    return (prayerData||[]).map((prayer,index)=>({id:'prayer-'+index,label:prayerTitles[index]||'Prayer '+(index+1),detail:prayer.description||prayer.note||'Prayer '+(index+1),data:{prayer,index}}));
  }
  return [];
}
function contentDownloadCategoryName(kind){return ({topics:'Bible topics',devotionals:'Devotionals',surveys:'Survey results',prayers:'Prayers'})[kind]||'Selections';}
function renderContentDownloadList(){
  const catalog=getContentDownloadCatalog(activeContentDownloadKind);
  const query=contentDownloadSearch.value.trim().toLocaleLowerCase();
  visibleContentDownloadItems=catalog.filter(item=>(item.label+' '+item.detail).toLocaleLowerCase().includes(query));
  contentDownloadList.replaceChildren();
  if(!visibleContentDownloadItems.length){
    const empty=document.createElement('p');empty.className='content-download-empty';
    empty.textContent=catalog.length?'No items match this filter.':activeContentDownloadKind==='surveys'?'No survey results saved on this device yet. Complete the survey to add one.':activeContentDownloadKind==='devotionals'?'No prepared devotionals found on this device yet. Prepare a devotional to add it here.':activeContentDownloadKind==='topics'?'No Bible topics are available yet.':'Prayers are still loading.';
    contentDownloadList.append(empty);
  }else visibleContentDownloadItems.forEach(item=>{
    const label=document.createElement('label');label.className='content-download-item';
    const checkbox=document.createElement('input');checkbox.type='checkbox';checkbox.checked=contentDownloadSelections[activeContentDownloadKind].has(item.id);
    const copy=document.createElement('span');copy.className='content-download-item-copy';
    const name=document.createElement('span');name.textContent=item.label;
    const detail=document.createElement('small');detail.textContent=item.detail;copy.append(name,detail);label.append(checkbox,copy);
    checkbox.addEventListener('change',()=>{const selection=contentDownloadSelections[activeContentDownloadKind];if(checkbox.checked)selection.add(item.id);else selection.delete(item.id);syncContentDownloadControls();});
    contentDownloadList.append(label);
  });
  syncContentDownloadControls(catalog);
}
function syncContentDownloadControls(catalog=getContentDownloadCatalog(activeContentDownloadKind)){
  const selection=contentDownloadSelections[activeContentDownloadKind];
  const selectedCount=catalog.filter(item=>selection.has(item.id)).length;
  contentDownloadCount.textContent=selectedCount+' selected';downloadContentSelectedButton.disabled=selectedCount===0;
  const allVisible=visibleContentDownloadItems.length>0&&visibleContentDownloadItems.every(item=>selection.has(item.id));
  contentDownloadSelectVisibleButton.textContent=allVisible?'Clear visible':'Select visible';
}
function formatDevotionalValue(value){return Array.isArray(value)?value.filter(Boolean).join('\n\n'):String(value||'');}
function buildContentDownloadText(kind,items){
  const output=['BIBLE VERSES · '+contentDownloadCategoryName(kind).toUpperCase(),'Downloaded '+new Date().toLocaleString(),''];
  if(kind==='topics'){
    output.push('Translation: '+(translationNameNode.textContent||'King James Version'),'');
    for(const item of items){
      const {book,topic}=item.data;output.push(topic.title||topic.label||book+' topic',book+' · '+topic.chapters.length+' chapters','');
      for(const chapterNumber of topic.chapters){
        const chapter=(books[book]||[]).find(value=>Number(value.number)===Number(chapterNumber));if(!chapter)continue;
        const title=titlesForBook(book)[chapterNumber-1];output.push(book+' '+chapterNumber+(title?' · '+title:''));
        chapter.verses.forEach((verse,index)=>output.push((index+1)+'. '+plainVerse(verse)));output.push('');
      }
      output.push('—'.repeat(36),'');
    }
  }else if(kind==='devotionals'){
    for(const item of items){
      const entry=item.data,content=entry.content||{};output.push(entry.title||'Devotional', [entry.date,entry.theme,entry.focus].filter(Boolean).join(' · '));
      if(entry.references?.length)output.push('Scripture readings: '+entry.references.join(' · '));
      if(content.opening)output.push('OPENING',formatDevotionalValue(content.opening));
      if(content.middle)output.push('REFLECTION',formatDevotionalValue(content.middle));
      if(content.body)output.push('REFLECTION',formatDevotionalValue(content.body));
      if(content.closing)output.push('CLOSING',formatDevotionalValue(content.closing));
      if(content.reflectionQuestions?.length)output.push('REFLECTION QUESTIONS',...content.reflectionQuestions.map((question,index)=>(index+1)+'. '+question));
      output.push('—'.repeat(36),'');
    }
  }else if(kind==='surveys'){
    for(const item of items){
      const result=item.data,answers=result.answers||{};output.push('SCRIPTURE REFLECTION · '+new Date(result.createdAt).toLocaleString());
      for(const label of ['momentText','wishText','stageText','toneText','passageText','timingText','focusText'])if(answers[label])output.push(label.replace('Text','').replace(/[A-Z]/g,letter=>' '+letter.toLowerCase())+': '+answers[label]);
      if(answers.context)output.push('Additional context: '+answers.context);
      if(result.opening)output.push('',result.opening);
      for(const verse of result.verses||[]){output.push('',verse.book+' '+verse.chapter+':'+verse.verse,plainVerse(verse.text));if(verse.commentary)output.push(verse.commentary);}
      if(result.closing)output.push('',result.closing);output.push('','—'.repeat(36),'');
    }
  }else if(kind==='prayers'){
    for(const item of items){const {prayer,index}=item.data;output.push(prayerTitles[index]||'Prayer '+(index+1));if(prayer.description)output.push(prayer.description);output.push('',(prayer.verses||[]).join('\n\n'));if(prayer.note)output.push('',prayer.note);output.push('','—'.repeat(36),'');}
  }
  return output.join('\n').trim()+'\n';
}
function exportSelectedContent(){
  const catalog=getContentDownloadCatalog(activeContentDownloadKind);
  const selected=catalog.filter(item=>contentDownloadSelections[activeContentDownloadKind].has(item.id));
  if(!selected.length)return;
  contentDownloadStatus.textContent='Preparing '+selected.length+' selection'+(selected.length===1?'':'s')+'…';
  const content=buildContentDownloadText(activeContentDownloadKind,selected);
  const filename='bible-verses-'+activeContentDownloadKind+'_'+exportTimestamp()+'.txt';
  downloadBlob(new Blob([content],{type:'text/plain;charset=utf-8'}),filename);
  contentDownloadStatus.textContent='';
}
function plainRecord(record){return {...record,kjv:plainVerse(record.kjv),highlightText:plainVerse(record.highlightText),highlights:(record.highlights||[]).map(plainVerse)};}
function exportText(records){
  records=records.map(plainRecord);
  const sections=records.map(record=>{
    const lines=[record.book+' '+record.chapter+':'+record.verse];
    if(record.selected||(record.highlights&&record.highlights.length))lines.push('HIGHLIGHTED VERSE');
    for(const highlight of [...(record.highlights||[]),record.highlightText].filter(Boolean))lines.push('HIGHLIGHTED TEXT: '+highlight);
    lines.push(record.translation||'KING JAMES VERSION',record.kjv);
    if(record.note?.trim())lines.push('MY NOTE',record.note.trim());
    return lines.join('\n');
  });
  return sections.join('\n\n'+'—'.repeat(36)+'\n\n');
}
async function exportPdf(records){
  records=records.map(plainRecord);
  const module=await import('https://esm.sh/jspdf@2.5.2');
  const Pdf=module.jsPDF||module.default?.jsPDF;
  const wholeBible=Boolean(records[0]?.wholeBible),translation=records[0]?.translation||translationNameNode.textContent;
  const doc=new Pdf({unit:'mm',format:'a4',orientation:wholeBible?'portrait':'landscape'});
  const pageWidth=doc.internal.pageSize.getWidth(),pageHeight=doc.internal.pageSize.getHeight();
  const margin=18,width=pageWidth-margin*2,bottom=pageHeight-margin-8;
  let y=margin+14;
  function drawPageHeader(){doc.setTextColor(130,133,123);doc.setFont('helvetica','normal');doc.setFontSize(8);doc.text(wholeBible?(records[0]?.completeBible===false?'SELECTED BIBLE BOOKS · '+translation.toUpperCase():'HOLY BIBLE · '+translation.toUpperCase()):'SAVED VERSES',margin,13);doc.setDrawColor(226,224,215);doc.line(margin,margin+2,pageWidth-margin,margin+2);}
  drawPageHeader();
  function nextPage(){doc.addPage();y=margin+14;drawPageHeader();}
  if(wholeBible){
    const chapterCounts=new Map();
    for(const record of records)chapterCounts.set(record.book,(chapterCounts.get(record.book)||new Set()).add(record.chapter));
    const entries=[...chapterCounts].map(([book,chapters])=>({book,count:chapters.size}));
    doc.setTextColor(89,111,91);doc.setFont('times','bold');doc.setFontSize(15);doc.text('CONTENTS',margin,y);y+=10;
    doc.setFont('times','normal');doc.setFontSize(8.5);
    const rowsPerColumn=Math.ceil(entries.length/2),columnGap=12,columnWidth=(width-columnGap)/2,startY=y,rowHeight=6.4;
    entries.forEach((entry,index)=>{const column=index<rowsPerColumn?0:1,row=column===0?index:index-rowsPerColumn,x=margin+column*(columnWidth+columnGap),rowY=startY+row*rowHeight;doc.setTextColor(48,54,45);doc.text(entry.book,x,rowY);doc.setTextColor(130,113,58);doc.text(entry.count+' ch.',x+columnWidth,rowY,{align:'right'});});
    y=startY+rowsPerColumn*rowHeight;
    nextPage();
    let lastBook='',lastChapter=0;
    for(let index=0;index<records.length;){
      const first=records[index],chapterLines=[];let next=index;
      while(next<records.length&&records[next].book===first.book&&records[next].chapter===first.chapter){const record=records[next++];chapterLines.push(record.verse+'. '+record.kjv);}
      doc.setFont('times','normal');doc.setFontSize(10.5);
      const lines=doc.splitTextToSize(chapterLines.join('\n'),width-10);
      if(index>0)nextPage();
      const lineHeight=5.1;
      if(y+8+lineHeight>bottom)nextPage();
      doc.setTextColor(89,111,91);doc.setFont('times','bold');doc.setFontSize(11);doc.text(first.book+' · Chapter '+first.chapter,margin,y);y+=8;
      lastBook=first.book;lastChapter=first.chapter;
      doc.setTextColor(42,48,40);doc.setFont('times','normal');doc.setFontSize(10.5);
      for(let line=0;line<lines.length;){
        const capacity=Math.max(1,Math.floor((bottom-y)/lineHeight));
        const chunk=lines.slice(line,line+capacity);doc.text(chunk,margin+6,y);y+=chunk.length*lineHeight;line+=chunk.length;
        if(line<lines.length)nextPage();
      }
      y+=3;index=next;
    }
  }else{
  for(const record of records){
    const kjvLines=doc.splitTextToSize(record.kjv,width-4);
    const highlightLines=[...(record.highlights||[]),record.highlightText].filter(Boolean).flatMap(text=>doc.splitTextToSize('Highlighted text: '+text,width-4));
    const noteLines=record.note?.trim()?doc.splitTextToSize(record.note.trim(),width-8):[];
    const need=8+kjvLines.length*5.8+highlightLines.length*4+(noteLines.length?10+noteLines.length*5.1:0)+11;
    if(y+need>bottom)nextPage();
    doc.setTextColor(89,111,91);doc.setFont('helvetica','bold');doc.setFontSize(10);doc.text(record.book+' '+record.chapter+':'+record.verse,margin,y);y+=7;
    const kjvHeight=kjvLines.length*5.8+4;
    if(record.selected||(record.highlights&&record.highlights.length)){doc.setFillColor(250,243,214);doc.roundedRect(margin,y-4,width,kjvHeight+4,2,2,'F');}
    doc.setTextColor(42,54,47);doc.setFont('times','italic');doc.setFontSize(13);doc.text(kjvLines,margin+2,y);y+=kjvHeight+1;
    if(highlightLines.length){doc.setTextColor(130,113,58);doc.setFont('helvetica','italic');doc.setFontSize(8);doc.text(highlightLines,margin+2,y);y+=highlightLines.length*4+2;}
    if(noteLines.length){const height=noteLines.length*5.1+9;if(y+height>bottom)nextPage();doc.setFillColor(248,247,241);doc.roundedRect(margin,y,width,height,2,2,'F');doc.setTextColor(89,111,91);doc.setFont('helvetica','bold');doc.setFontSize(8);doc.text('MY NOTE',margin+4,y+5);doc.setTextColor(48,61,53);doc.setFont('times','normal');doc.setFontSize(11);doc.text(noteLines,margin+4,y+10);y+=height+5;}
    y+=5;
  }
  }
  const total=doc.getNumberOfPages();
  for(let page=1;page<=total;page++){doc.setPage(page);doc.setDrawColor(226,224,215);doc.line(margin,pageHeight-10,pageWidth-margin,pageHeight-10);doc.setTextColor(128,133,123);doc.setFont('helvetica','normal');doc.setFontSize(8);doc.text(page+' / '+total,pageWidth-margin,pageHeight-6,{align:'right'});}
  doc.setProperties({title:wholeBible?'Holy Bible - '+translation+(records[0]?.completeBible===false?' - Selected Books':''):'Saved Verses',subject:wholeBible?'Bible text in '+translation:'Favorited verses and personal notes'});
  return doc.output('blob');
}
async function exportWord(records){
  records=records.map(plainRecord);
  const lib=await import('https://esm.sh/docx@8.5.0?bundle');
  const {Document,Packer,Paragraph,TextRun,AlignmentType}=lib;
  const wholeBible=Boolean(records[0]?.wholeBible);
  const title=wholeBible?(records[0]?.completeBible===false?'SELECTED BIBLE BOOKS':'THE HOLY BIBLE'):'SAVED VERSES';
  const subtitle=wholeBible?(records[0]?.translation||translationNameNode.textContent):'A collection of selected verses';
  const children=[
    new Paragraph({alignment:AlignmentType.CENTER,spacing:{after:80},children:[new TextRun({text:title,bold:true,color:'596F5B',font:'Caslon',size:34})]}),
    new Paragraph({alignment:AlignmentType.CENTER,spacing:{after:220},children:[new TextRun({text:subtitle,bold:true,color:'82713A',font:'Caslon',size:20})]})
  ];
  if(wholeBible){
    const chapterCounts=new Map();
    for(const record of records)chapterCounts.set(record.book,(chapterCounts.get(record.book)||new Set()).add(record.chapter));
    children.push(new Paragraph({spacing:{before:100,after:130},children:[new TextRun({text:'CONTENTS',bold:true,color:'596F5B',font:'Caslon',size:24})]}));
    for(const [book,chapters] of chapterCounts){children.push(new Paragraph({spacing:{after:55},children:[new TextRun({text:book,bold:true,color:'4b5a47',font:'Caslon',size:18}),new TextRun({text:'    '+chapters.size+' chapters',color:'82713A',font:'Caslon',size:17})]}));}
  }
  let lastBook='',lastChapter=0,chapterVerses=[];
  const flushChapter=()=>{if(chapterVerses.length){children.push(new Paragraph({spacing:{after:180,line:330},children:[new TextRun({text:chapterVerses.join('   '),color:'253B34',font:'Caslon',size:22})]}));chapterVerses=[];}};
  for(const record of records){
    if(record.book!==lastBook){
      flushChapter();
      if(!wholeBible)children.push(new Paragraph({spacing:{before:lastBook?420:120,after:120},children:[new TextRun({text:record.book.toUpperCase(),bold:true,color:'596F5B',font:'Caslon',size:28})]}));
      lastBook=record.book;lastChapter=0;
    }
    if(record.chapter!==lastChapter){
      flushChapter();
      const heading=wholeBible?record.book+' · Chapter '+record.chapter:'Chapter '+record.chapter;
      children.push(new Paragraph({pageBreakBefore:wholeBible,spacing:{before:140,after:100},children:[new TextRun({text:heading,bold:true,color:'82713A',font:'Caslon',size:20})]}));
      lastChapter=record.chapter;
    }
    chapterVerses.push(String(record.verse)+'. '+record.kjv);
  }
  flushChapter();
  const documentFile=new Document({sections:[{properties:{page:{margin:{top:900,right:980,bottom:900,left:980}}},children}]});
  return await Packer.toBlob(documentFile);
}
function canvasWrap(ctx,text,maxWidth){
  const words=String(text||'').replace(/\s+/g,' ').trim().split(' ').filter(Boolean);
  const lines=[];let line='';
  for(const word of words){const test=line?line+' '+word:word;if(line&&ctx.measureText(test).width>maxWidth){lines.push(line);line=word;}else line=test;}
  if(line)lines.push(line);
  return lines;
}
function canvasToBlob(canvas,type,quality){
  return new Promise((resolve,reject)=>canvas.toBlob(blob=>blob?resolve(blob):reject(new Error('Image creation failed.')),type,quality));
}
async function createSingleVerseImages(record){
  record=plainRecord(record);
  const canvas=document.createElement('canvas');canvas.width=1400;
  let ctx=canvas.getContext('2d');if(!ctx)throw new Error('Image export is not available in this browser.');
  const margin=88,width=1224;
  ctx.font='48px Georgia';const verseLines=canvasWrap(ctx,record.kjv,width);
  const highlights=[...new Set((record.highlights||[]).filter(Boolean))];ctx.font='italic 28px Georgia';const highlightLines=highlights.flatMap(text=>canvasWrap(ctx,text,width-48));
  const noteLines=record.note?.trim()?(ctx.font='27px Georgia',canvasWrap(ctx,record.note.trim(),width-48)):[];
  const header=104,verseHeight=verseLines.length*62,highlightHeight=highlightLines.length?54+highlightLines.length*42:0,noteHeight=noteLines.length?44+noteLines.length*40:0;
  canvas.height=header+verseHeight+highlightHeight+noteHeight+110;ctx=canvas.getContext('2d');
  ctx.fillStyle='#f5f0e4';ctx.fillRect(0,0,canvas.width,canvas.height);
  ctx.fillStyle='#fffdf8';ctx.fillRect(margin,48,width,canvas.height-96);
  ctx.fillStyle='#66765c';ctx.font='bold 24px Arial';ctx.fillText(record.book+' '+record.chapter+':'+record.verse,margin+44,112);
  let y=180;ctx.fillStyle='#302e27';ctx.font='48px Georgia';verseLines.forEach(line=>{ctx.fillText(line,margin+44,y);y+=62;});
  if(highlightLines.length){y+=22;ctx.fillStyle='#f4e5b8';ctx.fillRect(margin+30,y-29,width-60,highlightHeight-10);ctx.fillStyle='#8c7040';ctx.font='bold 16px Arial';ctx.fillText('HIGHLIGHTED TEXT',margin+50,y);y+=32;ctx.fillStyle='#493b29';ctx.font='italic 28px Georgia';highlightLines.forEach(line=>{ctx.fillText(line,margin+50,y);y+=42;});}
  if(noteLines.length){y+=18;ctx.fillStyle='#eee8da';ctx.fillRect(margin+30,y-27,width-60,noteHeight-8);ctx.fillStyle='#69745f';ctx.font='bold 15px Arial';ctx.fillText('NOTE',margin+50,y);y+=30;ctx.fillStyle='#403a30';ctx.font='27px Georgia';noteLines.forEach(line=>{ctx.fillText(line,margin+50,y);y+=40;});}
  const [jpg,png]=await Promise.all([canvasToBlob(canvas,'image/jpeg',0.94),canvasToBlob(canvas,'image/png')]);return {jpg,png};
}
function verseExportStem(record){return 'verse-'+[record.book,record.chapter,record.verse].join('-').toLowerCase().replace(/[^a-z0-9-]+/g,'-');}
async function downloadCurrentVerseFormats(){
  if(!activeVerse)return;
  const existing=savedVerses[activeVerse.key]||{};const record={...activeVerse,...existing,kjv:activeVerse.kjv,selected:false};
  const stem=verseExportStem(record);verseExportStatus.textContent='Preparing JPG…';downloadCurrentJpgButton.disabled=true;downloadCurrentVerseButton.disabled=true;
  try{const images=await createSingleVerseImages(record);downloadBlob(images.jpg,stem+'.jpg');verseExportStatus.textContent='JPG ready.';}
  catch(error){console.error('Verse JPG export failed:',error);verseExportStatus.textContent=friendlyError(error,'Could not create the JPG.');}
  finally{downloadCurrentJpgButton.disabled=false;downloadCurrentVerseButton.disabled=false;}
}
async function downloadCurrentVerseZip(){
  if(!activeVerse)return;
  const existing=savedVerses[activeVerse.key]||{};const record={...activeVerse,...existing,kjv:activeVerse.kjv,selected:false};
  const stem=verseExportStem(record);verseExportStatus.textContent='Preparing all formats…';downloadCurrentJpgButton.disabled=true;downloadCurrentVerseButton.disabled=true;
  try{
    const [pdf,docx,images,zipModule]=await Promise.all([exportPdf([record]),exportWord([record]),createSingleVerseImages(record),import('https://esm.sh/jszip@3.10.1?bundle')]);
    const JSZip=zipModule.default||zipModule.JSZip;const zip=new JSZip();zip.file(stem+'.jpg',images.jpg);zip.file(stem+'.png',images.png);zip.file(stem+'.pdf',pdf);zip.file(stem+'.docx',docx);
    const archive=await zip.generateAsync({type:'blob',compression:'DEFLATE',compressionOptions:{level:5}});downloadBlob(archive,stem+'-all-formats.zip');verseExportStatus.textContent='ZIP ready · JPG, PNG, PDF and DOCX.';
  }catch(error){console.error('Verse ZIP export failed:',error);verseExportStatus.textContent=friendlyError(error,'Could not create the ZIP.');}
  finally{downloadCurrentJpgButton.disabled=false;downloadCurrentVerseButton.disabled=false;}
}
async function createSavedVerseImages(records){
  records=records.map(plainRecord);
  const images=[];const chunks=[];
  for(let i=0;i<records.length;i+=4)chunks.push(records.slice(i,i+4));
  for(let page=0;page<chunks.length;page++){
    const chunk=chunks[page];const canvas=document.createElement('canvas');canvas.width=1400;
    let ctx=canvas.getContext('2d');
    const margin=76,cardWidth=1248,maxTextWidth=1110;
    ctx.font='32px Georgia';
    const layouts=chunk.map(record=>{
      const lines=canvasWrap(ctx,record.kjv,maxTextWidth);
      const highlights=[...new Set([...(record.highlights||[]),record.highlightText].filter(Boolean))];
      ctx.font='22px Georgia';const highlightLines=highlights.flatMap(text=>canvasWrap(ctx,text,maxTextWidth));
      ctx.font='22px Georgia';const noteLines=record.note?.trim()?canvasWrap(ctx,record.note.trim(),maxTextWidth):[];
      ctx.font='32px Georgia';return {record,lines,highlightLines,noteLines};
    });
    const phrase=(activeTextSelection.text||'').trim().slice(0,400);
    ctx.font='27px Arial';const phraseLines=phrase?canvasWrap(ctx,phrase,maxTextWidth-40):[];
    const phraseHeight=phraseLines.length?44+phraseLines.length*38:0;
    const contentHeight=layouts.reduce((sum,item)=>sum+84+item.lines.length*46+item.highlightLines.length*34+item.noteLines.length*34+20,0);
    canvas.height=Math.max(900,88+phraseHeight+contentHeight+80);
    ctx=canvas.getContext('2d');ctx.fillStyle='#f4f1e9';ctx.fillRect(0,0,canvas.width,canvas.height);
    ctx.fillStyle='#596f5b';ctx.font='bold 24px Georgia';ctx.fillText('BIBLE VERSES',margin,38);
    ctx.fillStyle='#8b7943';ctx.font='bold 13px Arial';ctx.fillText('SAVED VERSES',margin+220,38);
    let y=70;
    if(phraseLines.length){
      const height=36+phraseLines.length*38;ctx.fillStyle='#f2e4ae';ctx.fillRect(margin,y,cardWidth,height);
      ctx.fillStyle='#85743e';ctx.font='bold 16px Arial';ctx.fillText('HIGHLIGHTED TEXT',margin+22,y+25);
      ctx.fillStyle='#33443a';ctx.font='27px Georgia';phraseLines.forEach((line,index)=>ctx.fillText(line,margin+22,y+58+index*38));y+=height+22;
    }
    for(const item of layouts){
      const {record,lines,highlightLines,noteLines}=item;const highlighted=record.selected||(record.highlights&&record.highlights.length);
      const height=70+lines.length*46+highlightLines.length*34+noteLines.length*34+18;
      ctx.fillStyle=highlighted?'#fbf1cb':'#fffefa';ctx.fillRect(margin,y,cardWidth,height);
      ctx.fillStyle=highlighted?'#b39b58':'#c9d0c4';ctx.fillRect(margin,y,7,height);
      ctx.fillStyle='#596f5b';ctx.font='bold 22px Arial';ctx.fillText(record.book+' '+record.chapter+':'+record.verse,margin+26,y+35);
      if(highlighted){ctx.fillStyle='#8b7943';ctx.font='bold 13px Arial';ctx.fillText('HIGHLIGHTED',margin+cardWidth-150,y+33);}
      ctx.fillStyle='#30433a';ctx.font='32px Georgia';lines.forEach((line,index)=>ctx.fillText(line,margin+26,y+77+index*46));
      let extraY=y+77+lines.length*46;
      if(highlightLines.length){ctx.fillStyle='#85743e';ctx.font='italic 22px Georgia';highlightLines.forEach((line,index)=>ctx.fillText(line,margin+26,extraY+index*34));extraY+=highlightLines.length*34;}
      if(noteLines.length){ctx.fillStyle='#778476';ctx.font='italic 22px Georgia';noteLines.forEach((line,index)=>ctx.fillText(line,margin+26,extraY+index*34));}
      y+=height+20;
    }
    const name=chunks.length===1?'saved-verses':'saved-verses-'+String(page+1).padStart(2,'0');
    images.push({name:name+'.png',blob:await canvasToBlob(canvas,'image/png')});
    images.push({name:name+'.jpg',blob:await canvasToBlob(canvas,'image/jpeg',0.94)});
  }
  return images;
}

function getEntireBibleRecords(selectedBooks=null){
  const translation=translationNameNode.textContent||'King James Version',records=[];
  const included=selectedBooks?new Set(selectedBooks):null;
  for(const book of bibleBookOrder){
    if(included&&!included.has(book))continue;
    for(const chapter of books[book]||[]){
      for(let index=0;index<chapter.verses.length;index++)records.push({book,chapter:chapter.number,verse:index+1,kjv:chapter.verses[index],translation,wholeBible:true,completeBible:!included||included.size===bibleBookOrder.length,selected:false});
    }
  }
  return records;
}
function exportBibleText(records){
  records=records.map(plainRecord);
  const translation=records[0]?.translation||translationNameNode.textContent||'King James Version';
  const bookCount=new Set(records.map(record=>record.book)).size;
  const chapterCount=new Set(records.map(record=>record.book+' '+record.chapter)).size;
  const title=records[0]?.completeBible===false?'SELECTED BIBLE BOOKS':'THE HOLY BIBLE';
  const lines=[title,'Translation: '+translation,bookCount+' books · '+chapterCount.toLocaleString()+' chapters · '+records.length.toLocaleString()+' verses',''];
  let lastBook='',lastChapter=0;
  for(const record of records){
    if(record.book!==lastBook){if(lastBook)lines.push('');lines.push(record.book.toUpperCase(),'='.repeat(record.book.length));lastBook=record.book;lastChapter=0;}
    if(record.chapter!==lastChapter){if(lastChapter)lines.push('');lines.push('CHAPTER '+record.chapter,'');lastChapter=record.chapter;}
    lines.push(String(record.verse).padStart(3,' ')+'  '+record.kjv);
  }
  return lines.join('\n');
}
async function addBibleRasterPages(zip,records,translation){
  records=records.map(plainRecord);
  const width=1400,height=4200,margin=76,cardWidth=1248,headerHeight=132,footerHeight=88,lineHeight=23;
  const textWidth=1035,canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;
  let ctx=canvas.getContext('2d');if(!ctx)throw new Error('Image export is not available in this browser.');
  ctx.font='17px Georgia';
  const maxContentHeight=height-margin-headerHeight-footerHeight;
  const pages=[];let page=[],pageHeight=0;
  for(const record of records){
    const lines=canvasWrap(ctx,record.kjv,textWidth),rowHeight=Math.max(1,lines.length)*lineHeight+7;
    if(page.length&&pageHeight+rowHeight>maxContentHeight){pages.push(page);page=[];pageHeight=0;}
    page.push({record,lines,rowHeight});pageHeight+=rowHeight;
  }
  if(page.length)pages.push(page);
  for(let pageIndex=0;pageIndex<pages.length;pageIndex++){
    ctx=canvas.getContext('2d');ctx.clearRect(0,0,width,height);
    ctx.fillStyle='#f2eee4';ctx.fillRect(0,0,width,height);
    ctx.fillStyle='#fffdf8';ctx.fillRect(34,28,width-68,height-56);
    ctx.strokeStyle='#dfd4c0';ctx.lineWidth=2;ctx.strokeRect(34,28,width-68,height-56);
    ctx.fillStyle='#596f5b';ctx.font='bold 27px Georgia';ctx.fillText('BIBLE VERSES',margin+24,82);
    ctx.fillStyle='#8b7943';ctx.font='bold 14px Arial';ctx.fillText('THE HOLY BIBLE · '+translation.toUpperCase(),margin+24,111);
    ctx.strokeStyle='#ded3c1';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(margin+24,130);ctx.lineTo(margin+cardWidth-24,130);ctx.stroke();
    let y=margin+headerHeight;
    for(const item of pages[pageIndex]){
      const {record,lines,rowHeight}=item;
      ctx.fillStyle='#71806c';ctx.font='bold 13px Arial';ctx.fillText(record.book+' '+record.chapter+':'+record.verse,margin+24,y+15);
      ctx.fillStyle='#302e27';ctx.font='17px Georgia';
      lines.forEach((line,index)=>ctx.fillText(line,margin+194,y+15+index*lineHeight,textWidth));
      y+=rowHeight;
      ctx.strokeStyle='#eee8dc';ctx.beginPath();ctx.moveTo(margin+24,y-3);ctx.lineTo(margin+cardWidth-24,y-3);ctx.stroke();
    }
    ctx.fillStyle='#908875';ctx.font='12px Arial';ctx.textAlign='right';ctx.fillText((pageIndex+1)+' / '+pages.length,width-margin-24,height-52);ctx.textAlign='left';
    const [jpg,png]=await Promise.all([canvasToBlob(canvas,'image/jpeg',0.93),canvasToBlob(canvas,'image/png')]);
    const number=String(pageIndex+1).padStart(3,'0');
    zip.file('bible-images/page-'+number+'.jpg',jpg);zip.file('bible-images/page-'+number+'.png',png);
    if(pageIndex%8===0||pageIndex===pages.length-1)exportStatusNode.textContent='Creating Bible image pages · '+(pageIndex+1)+' of '+pages.length+'…';
  }
  return pages.length;
}
async function exportEntireBibleZip(selectedBooks=null){
  if(!bible||bibleZipBusy)return;
  if(bibleExportDialog.open)bibleExportDialog.close();
  bibleZipBusy=true;updateSavedSummary();
  try{
    const records=getEntireBibleRecords(selectedBooks);
    if(!records.length)throw new Error('Choose at least one Bible book to export.');
    const translation=records[0].translation;
    const booksIncluded=[...new Set(records.map(record=>record.book))];
    const isComplete=booksIncluded.length===bibleBookOrder.length;
    const safeTranslation=translation.replace(/[\\/:*?"<>|]/g,'-').replace(/\s+/g,' ').trim();
    const editionName='Holy Bible - '+safeTranslation+(isComplete?'':' - Selected Books');
    const title=editionName;
    exportStatusNode.textContent='Preparing Bible editions…';
    const zipModule=await import('https://esm.sh/jszip@3.10.1?bundle');
    const JSZip=zipModule.default||zipModule.JSZip,zip=new JSZip();
    exportStatusNode.textContent='Creating the PDF and Word editions…';
    const [pdf,docx]=await Promise.all([exportPdf(records),exportWord(records)]);
    const documents=zip.folder('documents');
    documents.file(editionName+'.pdf',pdf);
    documents.file(editionName+'.docx',docx);
    zip.folder('text').file(editionName+'.txt',exportBibleText(records));
    const chapterCount=new Set(records.map(record=>record.book+' '+record.chapter)).size;
    zip.file('README.txt',[title,'Translation: '+translation,'Books: '+booksIncluded.join(', '),records.length.toLocaleString()+' verses · '+chapterCount.toLocaleString()+' chapters · '+booksIncluded.length+' books','','documents/'+editionName+'.pdf — print-ready PDF','documents/'+editionName+'.docx — editable Word document','text/'+editionName+'.txt — plain text, organized by book and chapter'].join('\n'));
    exportStatusNode.textContent='Packing the Bible files…';
    const archive=await zip.generateAsync({type:'blob',compression:'STORE'},metadata=>{exportStatusNode.textContent='Packing Bible download · '+Math.round(metadata.percent)+'%…';});
    downloadBlob(archive,editionName+' - '+exportTimestamp()+'.zip');
    exportStatusNode.textContent='';
  }catch(error){
    console.error('Bible ZIP export failed:',error);
    exportStatusNode.textContent=friendlyError(error,'Could not create the Bible ZIP. Please try again.');
  }finally{bibleZipBusy=false;updateSavedSummary();}
}

function exportSavedJson(){
  const order=new Map(bibleBookOrder.map((book,index)=>[book,index]));
  const records=Object.values(savedVerses).filter(isExportable).map(record=>({...record,highlights:[...(record.highlights||[])]})).sort((a,b)=>(order.get(a.book)??99)-(order.get(b.book)??99)||a.chapter-b.chapter||a.verse-b.verse);
  if(!records.length)return;
  let devotionalAnnotations={};try{devotionalAnnotations=JSON.parse(localStorage.getItem(DEVOTIONAL_ANNOTATION_KEY)||'{}')||{};}catch{}
  const backup={format:'still-waters-saved-verses',version:1,exportedAt:new Date().toISOString(),records,devotionalAnnotations};
  downloadBlob(new Blob([JSON.stringify(backup,null,2)],{type:'application/json;charset=utf-8'}),'bible-verses-backup_'+exportTimestamp()+'.json');
  exportStatusNode.textContent='JSON backup ready · '+records.length+' verse'+(records.length===1?'':'s')+'.';
}
function normalizeImportedRecord(input){
  if(!input||typeof input!=='object')return null;
  const book=String(input.book||'');const chapterNumber=Number(input.chapter);const verseNumber=Number(input.verse);
  if(!bibleBookOrder.includes(book)||!Number.isInteger(chapterNumber)||!Number.isInteger(verseNumber))return null;
  const chapter=bible.books[book]?.[chapterNumber-1];if(!chapter||verseNumber<1||verseNumber>chapter.verses.length)return null;
  const highlights=[...new Set((Array.isArray(input.highlights)?input.highlights:[]).filter(value=>typeof value==='string').map(value=>value.trim()).filter(Boolean))];
  const note=typeof input.note==='string'?input.note:'';
  return {key:verseKey(book,chapterNumber,verseNumber),book,chapter:chapterNumber,verse:verseNumber,kjv:typeof input.kjv==='string'&&input.kjv?input.kjv:chapter.verses[verseNumber-1],favorite:Boolean(input.favorite),note,highlights};
}
async function importSavedJson(event){
  const file=event.target.files?.[0];if(!file)return;
  if(!bible){exportStatusNode.textContent='Wait until Scripture has loaded, then import your backup.';event.target.value='';return;}
  exportStatusNode.textContent='Reading JSON backup…';
  try{
    let backup;
    try{backup=JSON.parse(await file.text());}catch{throw new Error('That file is not valid JSON. Choose a backup you downloaded from this app.');}
    if(!backup||backup.format!=='still-waters-saved-verses'||!Array.isArray(backup.records))throw new Error('This file is not a Bible Verses saved-verses backup.');
    let imported=0,skipped=0;
    for(const raw of backup.records){
      const item=normalizeImportedRecord(raw);if(!item||!isExportable(item)){skipped++;continue;}
      const previous=savedVerses[item.key]||{};
      const merged={...previous,...item,favorite:Boolean(previous.favorite||item.favorite),note:item.note.trim()?item.note:(previous.note||''),highlights:[...new Set([...(previous.highlights||[]),...item.highlights])]};
      if(isExportable(merged)){savedVerses[item.key]=merged;imported++;}
    }
    try{localStorage.setItem(SAVED_VERSES_KEY,JSON.stringify(savedVerses));}catch(error){console.warn('Could not persist imported verses locally.',error);}
    if(backup.devotionalAnnotations&&typeof backup.devotionalAnnotations==='object'&&!Array.isArray(backup.devotionalAnnotations)){try{localStorage.setItem(DEVOTIONAL_ANNOTATION_KEY,JSON.stringify(backup.devotionalAnnotations));}catch(error){console.warn('Could not restore devotional annotations locally.',error);}}
    clearCurrentSelection();render();
    exportStatusNode.textContent=imported+' saved verse'+(imported===1?'':'s')+' restored'+(skipped?', '+skipped+' skipped':'')+'.';
  }catch(error){exportStatusNode.textContent=error?.message||'Could not read this JSON backup.';}
  finally{event.target.value='';}
}
async function exportSavedVerses(){
  const records=getExportRecords();
  if(!records.length)return;
  exportStatusNode.textContent='Preparing your ZIP…';downloadZipButton.disabled=true;
  try{
    const [pdf,word,images,zipModule]=await Promise.all([
      exportPdf(records),exportWord(records),createSavedVerseImages(records),import('https://esm.sh/jszip@3.10.1?bundle')
    ]);
    const JSZip=zipModule.default||zipModule.JSZip;
    const zip=new JSZip();
    zip.file('saved-verses.pdf',pdf);
    zip.file('saved-verses.docx',word);
    zip.file('saved-verses.txt',exportText(records));
    for(const image of images)zip.file('images/'+image.name,image.blob);
    const archive=await zip.generateAsync({type:'blob',compression:'DEFLATE',compressionOptions:{level:5}});
    downloadBlob(archive,'saved-verses_'+exportTimestamp()+'.zip');
    exportStatusNode.textContent='ZIP ready · PDF, DOCX, TXT, JPG and PNG.';
  }catch(error){
    console.error('ZIP export failed:',error);
    exportStatusNode.textContent=/dynamically imported module|esm\.sh|Failed to fetch|NetworkError|Load failed/i.test(String(error?.message))?friendlyError(error):'Could not create the ZIP. Please try again.';
  }finally{updateSavedSummary();}
}

function selectedTextInNode(range,node){
  try{
    const bounds=document.createRange();bounds.selectNodeContents(node);
    const startBefore=range.compareBoundaryPoints(Range.START_TO_START,bounds)<0;
    const endAfter=range.compareBoundaryPoints(Range.END_TO_END,bounds)>0;
    const part=document.createRange();
    if(startBefore)part.setStart(bounds.startContainer,bounds.startOffset);else part.setStart(range.startContainer,range.startOffset);
    if(endAfter)part.setEnd(bounds.endContainer,bounds.endOffset);else part.setEnd(range.endContainer,range.endOffset);
    return part.toString();
  }catch{return '';}
}
document.addEventListener('selectionchange',()=>{
  const selection=window.getSelection();
  const text=selection?.toString().trim()||'';
  if(!selection||selection.isCollapsed||!text){
    if(activeTextSelection.records.length){updateSavedSummary();return;}
    activeTextSelection={text:'',records:[]};
    updateSavedSummary();
    return;
  }
  let range;
  try{range=selection.getRangeAt(0);}catch{activeTextSelection={text:'',records:[]};updateSavedSummary();return;}
  const rows=[...document.querySelectorAll('#selected-chapter .verse-row')].filter(row=>{try{return range.intersectsNode(row);}catch{return false;}});
  let records=rows.map(row=>({key:verseKey(row.dataset.book,Number(row.dataset.chapter),Number(row.dataset.verse)),book:row.dataset.book,chapter:Number(row.dataset.chapter),verse:Number(row.dataset.verse),kjv:row.dataset.kjv||row.textContent,selected:true,highlightText:selectedTextInNode(range,row.querySelector('.verse-words'))}));
  if(!records.length&&activeVerse&&verseDialog.open){
    let inVerseText=false;try{inVerseText=range.intersectsNode(dialogKjv);}catch{}
    if(inVerseText)records=[{key:activeVerse.key,book:activeVerse.book,chapter:activeVerse.chapter,verse:activeVerse.verse,kjv:activeVerse.kjv,selected:true,highlightText:selectedTextInNode(range,dialogKjv)}];
  }
  activeTextSelection={text,records};
  updateSavedSummary();
});

document.querySelector('#close-verse-dialog').addEventListener('click',()=>verseDialog.close());
downloadCurrentJpgButton.addEventListener('click',downloadCurrentVerseFormats);
downloadCurrentVerseButton.addEventListener('click',downloadCurrentVerseZip);
previousVerseButton.addEventListener('click',()=>navigateVerse(-1));
nextVerseButton.addEventListener('click',()=>navigateVerse(1));
scrollModeToggle.addEventListener('click',toggleScrollMode);
scrollSpeedInput.addEventListener('input',()=>{scrollSpeedValue.value=scrollSpeedInput.value+' px/s';scrollSpeedValue.textContent=scrollSpeedInput.value+' px/s';});
copyActiveVerseButton.addEventListener('click',copyCloserVerse);
verseDialog.addEventListener('close',()=>{stopScrollMode(true);});
document.addEventListener('click',event=>{
  chapterKeyboardActive=event.target instanceof Element&&Boolean(event.target.closest('#selected-chapter .chapter-card'));
});
document.addEventListener('keydown',event=>{
  if(!['ArrowLeft','ArrowRight'].includes(event.key)||event.altKey||event.ctrlKey||event.metaKey||event.shiftKey)return;
  if(event.target instanceof HTMLElement&&event.target.matches('input,textarea,select,[contenteditable="true"]'))return;
  if(verseDialog.open){event.preventDefault();navigateVerse(event.key==='ArrowLeft'?-1:1);return;}
  const inCurrentSection=event.target instanceof Element&&Boolean(event.target.closest('#selected-chapter .chapter-card'));
  if(!inCurrentSection&&!chapterKeyboardActive)return;
  event.preventDefault();moveChapter(event.key==='ArrowLeft'?-1:1,books[selectedBook]||[]);
});
verseDialog.addEventListener('click',event=>{if(event.target===verseDialog)verseDialog.close();});
document.querySelector('#open-experience-menu').addEventListener('click',()=>experienceDialog.showModal());
document.querySelector('#close-experience-dialog').addEventListener('click',()=>experienceDialog.close());
experienceDialog.addEventListener('click',event=>{if(event.target===experienceDialog)experienceDialog.close();});
document.querySelector('#open-message-questionnaire').addEventListener('click',()=>{experienceDialog.close();openMessageQuestionnaire();});
messageForm.addEventListener('submit',submitMessageQuestionnaire);
messageForm.addEventListener('change',syncQuestionCounts);
document.querySelector('#random-survey-answers').addEventListener('click',()=>{
  const groups=['moment','wish','stage','tone','passage','timing','focus'];
  for(const name of groups){
    const inputs=[...messageForm.querySelectorAll('input[type="checkbox"][name="'+name+'"]')];
    inputs.forEach(input=>input.checked=false);
    if(inputs.length)inputs[Math.floor(Math.random()*inputs.length)].checked=true;
  }
  const lengths=[...messageForm.querySelectorAll('input[type="radio"][name="length"]')];
  if(lengths.length)lengths[Math.floor(Math.random()*lengths.length)].checked=true;
  syncQuestionCounts();
});
document.querySelector('#close-message-dialog').addEventListener('click',()=>messageDialog.close());
messageDialog.addEventListener('click',event=>{if(event.target===messageDialog)messageDialog.close();});
readProgressCheckbox.addEventListener('change',()=>{
  if(!activeVerse)return;
  const existing=savedVerses[activeVerse.key]||{};
  persistSavedRecord({...activeVerse,...existing,read:readProgressCheckbox.checked});
  render();
});
favoriteButton.addEventListener('click',()=>{
  if(!activeVerse)return;
  const existing=savedVerses[activeVerse.key]||{};
  const nextFavorite=!existing.favorite;
  persistSavedRecord({...activeVerse,...existing,favorite:nextFavorite,note:existing.note||''});
  syncFavoriteButton();
  noteStatus.textContent=nextFavorite?'Added to favorites.':'Removed from favorites.';
});
highlightVerseButton.addEventListener('click',()=>{
  if(!activeVerse)return;
  const existing=savedVerses[activeVerse.key]||{};
  const current=Array.isArray(existing.highlights)?existing.highlights:[];
  const remove=current.includes(activeVerse.kjv);
  if(remove)persistSavedRecord({...activeVerse,...existing,highlights:current.filter(value=>value!==activeVerse.kjv),note:existing.note||''});
  else persistHighlights([{...activeVerse,highlightText:activeVerse.kjv}]);
  dialogKjv.replaceChildren();
  appendInsertedWords(dialogKjv,activeVerse.kjv,savedVerses[activeVerse.key]?.highlights||[]);
  syncHighlightVerseButton();
  noteStatus.textContent=remove?'Highlight removed.':'Highlight saved on this device.';
  render();
});
document.querySelector('#save-note').addEventListener('click',()=>saveActiveNote(true));
saveHighlightButton.addEventListener('click',()=>{
  const records=activeTextSelection.records.filter(record=>record.highlightText&&record.highlightText.trim());
  if(!records.length)return;
  const remove=records.every(record=>(savedVerses[record.key]?.highlights||[]).includes(record.highlightText.trim()));
  persistHighlights(records,remove);
  exportStatusNode.textContent=remove?'Highlight removed from this device.':'Highlight saved on this device.';
  clearCurrentSelection();render();
});
favoriteSelectionButton.addEventListener('click',()=>{
  const records=getCurrentSelectionRecords();
  if(records.length)persistFavoriteBatch(records,true);
});
copySelectionButton.addEventListener('click',copySelectedVerses);
clearSelectionButton.addEventListener('click',()=>{clearCurrentSelection();render();});
downloadZipButton.addEventListener('click',()=>exportSavedVerses());
function buildBibleExportBookList(){
  bibleExportBookList.replaceChildren();
  [['Old Testament',bibleBookOrder.slice(0,39),0],['New Testament',bibleBookOrder.slice(39),39]].forEach(([title,booksInGroup,offset])=>{
    const group=document.createElement('section');group.className='bible-export-testament';
    const heading=document.createElement('h4');heading.textContent=title;group.append(heading);
    const grid=document.createElement('div');grid.className='bible-export-testament-books';
    booksInGroup.forEach((book,index)=>{
      const label=document.createElement('label');label.className='bible-export-book';
      const checkbox=document.createElement('input');checkbox.type='checkbox';checkbox.value=book;
      const number=document.createElement('span');number.className='bible-export-number';number.textContent=String(offset+index+1).padStart(2,'0');
      const name=document.createElement('span');name.textContent=book;
      label.append(checkbox,number,name);grid.append(label);
    });
    group.append(grid);bibleExportBookList.append(group);
  });
  syncBibleExportSelection();
}
function syncBibleExportSelection(){
  const count=bibleExportBookList.querySelectorAll('input[type="checkbox"]:checked').length;
  bibleSelectionCount.textContent=count+' selected';exportSelectedBibleButton.disabled=count===0;
}
bibleExportBookList.addEventListener('change',syncBibleExportSelection);
downloadBibleZipButton.addEventListener('click',()=>{
  bibleExportChoices.hidden=false;bibleBookPicker.hidden=true;
  document.querySelector('#bible-export-dialog-status').textContent='';
  buildBibleExportBookList();bibleExportDialog.showModal();
});
document.querySelector('#close-bible-export').addEventListener('click',()=>bibleExportDialog.close());
document.querySelector('#show-bible-book-picker').addEventListener('click',()=>{bibleExportChoices.hidden=true;bibleBookPicker.hidden=false;});
document.querySelector('#back-bible-export').addEventListener('click',()=>{bibleBookPicker.hidden=true;bibleExportChoices.hidden=false;});
document.querySelector('#export-all-bible').addEventListener('click',()=>exportEntireBibleZip());
exportSelectedBibleButton.addEventListener('click',()=>{
  const selected=[...bibleExportBookList.querySelectorAll('input[type="checkbox"]:checked')].map(input=>input.value);
  if(selected.length)exportEntireBibleZip(selected);
});
bibleExportDialog.addEventListener('click',event=>{if(event.target===bibleExportDialog)bibleExportDialog.close();});
contentDownloadsButton.addEventListener('click',()=>{activeContentDownloadKind='topics';contentDownloadSearch.value='';contentDownloadStatus.textContent='';contentDownloadTabs.forEach(tab=>tab.setAttribute('aria-selected',String(tab.dataset.contentKind===activeContentDownloadKind)));renderContentDownloadList();contentDownloadDialog.showModal();});
closeContentDownloadButton.addEventListener('click',()=>contentDownloadDialog.close());
contentDownloadDialog.addEventListener('click',event=>{if(event.target===contentDownloadDialog)contentDownloadDialog.close();});
contentDownloadTabs.forEach(tab=>tab.addEventListener('click',()=>{activeContentDownloadKind=tab.dataset.contentKind;contentDownloadSearch.value='';contentDownloadStatus.textContent='';contentDownloadTabs.forEach(item=>item.setAttribute('aria-selected',String(item===tab)));renderContentDownloadList();}));
contentDownloadSearch.addEventListener('input',renderContentDownloadList);
contentDownloadSelectVisibleButton.addEventListener('click',()=>{
  const selection=contentDownloadSelections[activeContentDownloadKind];
  const clear=visibleContentDownloadItems.length>0&&visibleContentDownloadItems.every(item=>selection.has(item.id));
  visibleContentDownloadItems.forEach(item=>clear?selection.delete(item.id):selection.add(item.id));
  renderContentDownloadList();
});
downloadContentSelectedButton.addEventListener('click',exportSelectedContent);
downloadJsonButton.addEventListener('click',()=>{exportSavedJson();closeBackupMenu();});
importJsonButton.addEventListener('click',()=>{closeBackupMenu();importJsonInput.click();});
importJsonInput.addEventListener('change',importSavedJson);
updateSavedSummary();

function closeBackupMenu(){backupMenu.hidden=true;backupMenuToggle.setAttribute('aria-expanded','false');}
backupMenuToggle.addEventListener('click',()=>{
  const open=backupMenu.hidden;backupMenu.hidden=!open;backupMenuToggle.setAttribute('aria-expanded',String(open));
});
document.addEventListener('pointerdown',event=>{if(!backupWrap.contains(event.target))closeBackupMenu();});
document.addEventListener('keydown',event=>{if(event.key==='Escape')closeBackupMenu();});

const BOOK_ALIASES={gen:'Genesis',ex:'Exodus',exo:'Exodus',lev:'Leviticus',num:'Numbers',deut:'Deuteronomy',dt:'Deuteronomy',josh:'Joshua',judg:'Judges',ps:'Psalms',psa:'Psalms',psalm:'Psalms',prov:'Proverbs',pr:'Proverbs',eccl:'Ecclesiastes',song:'Song of Solomon',isa:'Isaiah',jer:'Jeremiah',lam:'Lamentations',ezek:'Ezekiel',dan:'Daniel',matt:'Matthew',mt:'Matthew',mk:'Mark',lk:'Luke',jn:'John',rom:'Romans',gal:'Galatians',eph:'Ephesians',phil:'Philippians',col:'Colossians',heb:'Hebrews',jas:'James',rev:'Revelation'};
function normalizeBookQuery(text){
  return text.toLocaleLowerCase().replace(/\./g,'').replace(/\s+/g,' ').trim().replace(/^(first|1st|i)\s+/,'1 ').replace(/^(second|2nd|ii)\s+/,'2 ').replace(/^(third|3rd|iii)\s+/,'3 ');
}
function rankBookMatches(rawQuery){
  const query=normalizeBookQuery(rawQuery);if(!query)return [];
  const compact=query.replace(/\s/g,'');
  let alias=BOOK_ALIASES[query]||BOOK_ALIASES[compact];
  const numbered=query.match(/^([123])\s?([a-z]+)$/);
  if(numbered){const base={jn:'John',jhn:'John',kgs:'Kings',ki:'Kings',kin:'Kings',chr:'Chronicles',chron:'Chronicles',sam:'Samuel',cor:'Corinthians',thess:'Thessalonians',th:'Thessalonians',tim:'Timothy',pet:'Peter',pt:'Peter'}[numbered[2]];if(base)alias=numbered[1]+' '+base;}
  const scored=[];
  bibleBookOrder.forEach((book,index)=>{
    const name=book.toLocaleLowerCase(),flat=name.replace(/\s/g,'');
    let score=0;
    if(name===query||flat===compact)score=100;
    else if(alias===book)score=90;
    else if(name.startsWith(query)||flat.startsWith(compact))score=80;
    else if(name.split(' ').some(word=>word.startsWith(query)))score=60;
    else if(name.includes(query)||flat.includes(compact))score=40;
    if(score)scored.push({book,score,index});
  });
  return scored.sort((x,y)=>y.score-x.score||x.index-y.index).map(item=>item.book);
}
function hideBookSearchResults(){bookSearchResults.hidden=true;bookSearchInput.setAttribute('aria-expanded','false');}
function chooseBookFromSearch(book){
  bookSearchInput.value='';hideBookSearchResults();bookSelect.value=book;
  bookSelect.dispatchEvent(new Event('change',{bubbles:true}));
}
function renderBookSearchResults(){
  const query=bookSearchInput.value.trim().toLocaleLowerCase();bookSearchResults.replaceChildren();
  if(!query){hideBookSearchResults();return;}
  const matches=rankBookMatches(query).slice(0,12);
  if(!matches.length){const empty=document.createElement('div');empty.className='book-search-empty';empty.textContent='No matching books';empty.setAttribute('role','status');bookSearchResults.append(empty);}
  else matches.forEach(book=>{const option=document.createElement('button');option.type='button';option.className='book-search-option';option.setAttribute('role','option');option.setAttribute('aria-selected',String(book===selectedBook));option.dataset.book=book;option.textContent=book;bookSearchResults.append(option);});
  bookSearchResults.hidden=false;bookSearchInput.setAttribute('aria-expanded','true');
}
bookSearchInput.addEventListener('input',renderBookSearchResults);
bookSearchInput.addEventListener('keydown',event=>{
  if(event.key==='Escape'){hideBookSearchResults();return;}
  if(event.key==='ArrowDown'&&!bookSearchResults.hidden){event.preventDefault();bookSearchResults.querySelector('.book-search-option')?.focus();return;}
  if(event.key==='Enter'&&bookSearchInput.value.trim()){
    const query=bookSearchInput.value.trim().toLocaleLowerCase();
    const book=rankBookMatches(query)[0];
    if(book){event.preventDefault();chooseBookFromSearch(book);}
  }
});
bookSearchResults.addEventListener('click',event=>{const option=event.target.closest('.book-search-option');if(option)chooseBookFromSearch(option.dataset.book);});
bookSearchResults.addEventListener('keydown',event=>{
  const options=[...bookSearchResults.querySelectorAll('.book-search-option')],index=options.indexOf(document.activeElement);
  if(event.key==='ArrowDown'&&index<options.length-1){event.preventDefault();options[index+1].focus();}
  else if(event.key==='ArrowUp'){event.preventDefault();if(index>0)options[index-1].focus();else bookSearchInput.focus();}
  else if(event.key==='Escape'){hideBookSearchResults();bookSearchInput.focus();}
});
document.addEventListener('pointerdown',event=>{if(!bookSearchWrap.contains(event.target))hideBookSearchResults();});
bookSelect.addEventListener('change',()=>{
  const value=bookSelect.value;bookSelect.blur();bookSearchInput.value='';hideBookSearchResults();
  clearCurrentSelection();selectedBook=value;userNavigatedDuringStartup=true;
  if(value&&value!=='Prayer')lastBibleBook=value;
  selectedTopic='all';selectedChapter=1;
  requestAnimationFrame(render);
});
topicSelect.addEventListener('change',()=>{
  const value=topicSelect.value;topicSelect.blur();
  clearCurrentSelection();
  const topic=topicListForBook(selectedBook).find(item=>item.id===value);
  const availableChapters=topic?.chapters||[];
  selectedTopic=value;
  if(!availableChapters.includes(selectedChapter))selectedChapter=availableChapters[0]||0;
  requestAnimationFrame(render);
});
chapterSelect.addEventListener('change',()=>{
  const value=Number(chapterSelect.value);chapterSelect.blur();
  clearCurrentSelection();selectedChapter=value;
  requestAnimationFrame(render);
});
function closePrayerMenu(){prayerMenu.hidden=true;prayerModeButton.setAttribute('aria-expanded','false');}
function openPrayerMenu(){
  prayerMenu.replaceChildren();
  if(selectedBook==='Prayer'){
    const back=document.createElement('button');back.type='button';back.className='prayer-menu-return';back.setAttribute('role','menuitem');back.textContent='Return to '+lastBibleBook;
    back.addEventListener('click',()=>{userNavigatedDuringStartup=true;clearCurrentSelection();selectedBook=lastBibleBook;selectedTopic='all';selectedChapter=1;render();closePrayerMenu();});
    prayerMenu.append(back);
  }
  prayerTitles.forEach((title,index)=>{
    const option=document.createElement('button');option.type='button';option.setAttribute('role','menuitem');option.textContent=title;
    option.addEventListener('click',()=>{
      userNavigatedDuringStartup=true;clearCurrentSelection();
      if(selectedBook!=='Prayer'&&bibleBookOrder.includes(selectedBook))lastBibleBook=selectedBook;
      selectedBook='Prayer';selectedTopic='all';selectedChapter=index+1;render();closePrayerMenu();
    });
    prayerMenu.append(option);
  });
}
prayerModeButton.addEventListener('click',()=>{
  const open=prayerMenu.hidden;
  if(open){openPrayerMenu();prayerMenu.hidden=false;prayerModeButton.setAttribute('aria-expanded','true');}
  else closePrayerMenu();
});
document.addEventListener('pointerdown',event=>{if(!prayerMenuWrap.contains(event.target))closePrayerMenu();});
document.addEventListener('keydown',event=>{if(event.key==='Escape')closePrayerMenu();});
Promise.all([fetch('./bible.json').then(response=>{if(!response.ok)throw new Error('Bible text could not be loaded.');return response.json();}),fetch('./bible-metadata.json').then(response=>{if(!response.ok)throw new Error('Book metadata could not be loaded.');return response.json();}),fetch('./prayers.json').then(response=>{if(!response.ok)throw new Error('Prayers could not be loaded.');return response.json();})]).then(async ([loadedBible,metadata,prayers])=>{
  bible=loadedBible;
  bibleMetadata=metadata;
  bibleBookOrder=bible.order;
  sidebarCategoryGroups=Object.fromEntries(bibleBookOrder.map(book=>[book,topicGroupsForBook(book)]));
  prayerData=prayers;
  loadBooks();
  const verseLink=new URLSearchParams(window.location.search);
  const linkBook=verseLink.get('book');
  const linkChapter=Number(verseLink.get('chapter'));
  const linkVerse=Number(verseLink.get('verse'));
  const linkText=books[linkBook]?.[linkChapter-1]?.verses[linkVerse-1];
  const linkChapterData=books[linkBook]?.[linkChapter-1];
  if(linkChapterData&&!userNavigatedDuringStartup){selectedBook=linkBook;selectedChapter=linkChapter;selectedTopic='all';}
  else if(books[linkBook]&&!userNavigatedDuringStartup){selectedBook=linkBook;selectedChapter=1;selectedTopic='all';}
  else if(!userNavigatedDuringStartup){selectedBook='';selectedTopic='';selectedChapter=0;}
  const ourFatherText=document.querySelector('#our-father-prayer-text');
  const prayerText=(prayers[0]?.verses||[]).join(' ').replace(/\s+/g,' ').trim()
    .replace(/[,;]\s*(As we forgive\b)/i,'. $1')
    .replace(/[,;]\s*(For ?ever and ever\b)/i,'. $1');
  const sentences=prayerText.match(/[^.!?]+[.!?]+|[^.!?]+$/g)||[prayerText];
  ourFatherText.replaceChildren(...sentences.filter(Boolean).map(sentence=>{const line=document.createElement('p');line.textContent=sentence.trim();if(/^for ?ever and ever[.!?]?$/i.test(line.textContent))line.classList.add('our-father-refrain');return line;}));
  fillBookOptions();
  render();
  updateSavedSummary();
  if(linkText&&!userNavigatedDuringStartup)openVerse(linkBook,linkChapter,linkVerse,linkText);
  const requestedHeaderTool=new URLSearchParams(window.location.search).get('headerTool');
  const headerToolTargets={
    prayers:prayerModeButton,
    backup:backupMenuToggle,
    'bible-download':downloadBibleZipButton,
    'content-downloads':contentDownloadsButton,
    help:document.querySelector('#open-help-tour')
  };
  const requestedHeaderButton=headerToolTargets[requestedHeaderTool];
  if(requestedHeaderButton){requestedHeaderButton.click();const cleanUrl=new URL(window.location.href);cleanUrl.searchParams.delete('headerTool');window.history.replaceState(null,'',cleanUrl);}
}).catch(error=>{
  document.querySelector('#topic-title').textContent='Scripture unavailable';
  emptyNode.textContent='The collection could not be loaded. Please refresh to try again.';
  emptyNode.hidden=false;
  if(!document.querySelector('#retry-load')){const retry=document.createElement('button');retry.type='button';retry.id='retry-load';retry.textContent='Try again';retry.addEventListener('click',()=>location.reload());emptyNode.after(retry);}
  console.error(error);
});