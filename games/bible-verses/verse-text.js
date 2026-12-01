// KJV supplied words are stored as [word] in the data and shown in italics.
const SUPPLIED=/\[([^\[\]]*)\]/g;
const isReference=value=>/\d:\d/.test(value);
export function plainVerse(text){return String(text||'').replace(SUPPLIED,(match,word)=>isReference(word)?match:word);}
export function verseParts(text){
  const value=String(text||''),parts=[];let cursor=0;
  for(const match of value.matchAll(SUPPLIED)){
    if(isReference(match[1]))continue;
    if(match.index>cursor)parts.push({text:value.slice(cursor,match.index),supplied:false});
    parts.push({text:match[1],supplied:true});cursor=match.index+match[0].length;
  }
  if(cursor<value.length)parts.push({text:value.slice(cursor),supplied:false});
  return parts;
}
export function appendVerse(node,text){
  for(const part of verseParts(text)){
    if(!part.supplied){node.append(document.createTextNode(part.text));continue;}
    const word=document.createElement('em');word.className='supplied-word';word.textContent=part.text;node.append(word);
  }
  return node;
}
