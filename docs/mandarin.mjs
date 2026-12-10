// Local phrase-based conversion. Unknown text is preserved, never invented.
// This is a reading aid, not a general-purpose translation model.
const phrases = [
 ['你欲去就位','你要去哪裡'], // User-reported recognizer spelling; only this full phrase is corrected.
 ['食飽未','吃飽了嗎'],['食飽矣','吃飽了'],['食飽','吃飽'],
 ['你欲去佗位','你要去哪裡'],['欲去佗位','要去哪裡'],
 ['欲食啥物','要吃什麼'],['欲食啥','要吃什麼'],['欲食飯','要吃飯'],
 ['欲食','要吃'],['欲飲','要喝'],['欲去','要去'],['欲來','要來'],['欲買','要買'],['欲睏','想睡覺'],
 ['袂曉','不會'],['毋知影','不知道'],['毋知','不知道'],['毋是','不是'],['毋免','不用'],['毋通','不要'],
 ['有影無','真的嗎'],['有影','真的'],['無要緊','沒關係'],['歹勢','不好意思'],['多謝','謝謝'],
 ['今仔日','今天'],['明仔載','明天'],['昨昏','昨天'],['這馬','現在'],['等一下仔','等一下'],
 ['啥物時陣','什麼時候'],['啥時','什麼時候'],['啥物','什麼'],['按怎','怎麼'],['為啥物','為什麼'],
 ['佗位','哪裡'],['佗一個','哪一個'],['佗一个','哪一個'],['幾若','好幾'],['偌濟錢','多少錢'],
 ['足感心','很感動'],['真歡喜','很高興'],['真好食','很好吃'],['好食','好吃'],
 ['食飯','吃飯'],['食啥','吃什麼'],['食物件','吃東西'],['飲水','喝水'],['啉水','喝水'],['啉茶','喝茶'],
 ['轉厝','回家'],['倒轉去','回去'],['睏覺','睡覺'],['看醫生','看醫生'],
 ['阮兜','我家'],['恁兜','你們家'],['咱兜','我們家'],['𪜶','他們'],['咱','我們'],['阮','我們'],['恁','你們'],
 ['伊','他／她'],['知影','知道'],['啥','什麼']
].sort((a,b)=>b[0].length-a[0].length);
export function toMandarin(input){
 const source=String(input||'');let text='',changes=0;
 // One pass avoids applying a second translation to generated Mandarin words.
 for(let i=0;i<source.length;){
  const match=phrases.find(([from])=>source.startsWith(from,i));
  if(match){text+=match[1];if(match[0]!==match[1])changes++;i+=match[0].length;}
  else{text+=source[i++];}
 }
 return {text,changes,hasRomanization:/[a-zA-Z\u00c0-\u024f]/u.test(source)};
}
