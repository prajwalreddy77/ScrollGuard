/* Tiny on-device multinomial naive Bayes classifier. No external API, no network. */
(function(root){
const training={
'Educational':['lecture tutorial learn programming class course lesson science math','explain concepts study coding algorithms education','research paper machine learning university professor','English vocabulary grammar practice language','history documentary textbook exam study tutorial'],
'Productive':['career interview resume internship job skills professional','productivity focus study habits discipline time management','book reading personal growth research notes','software project build career developer tools','work planning checklist organization'],
'Entertainment':['movie trailer music dance comedy funny meme reaction','celebrity entertainment film game highlights','sports match comedy prank laughter music video','funny animal cute dog cat joke entertainment','gaming stream gameplay concert'],
'Clickbait':['shocking unbelievable secret you wont believe must watch','this changed everything watch until the end viral','number one trick guaranteed miracle instant results','exposed shocking truth nobody tells you','crazy unbelievable sensational clickbait revealed'],
'Irrelevant':['random unrelated miscellaneous daily update','announcements random photo miscellaneous post','weather parking local traffic update unrelated','generic miscellaneous image no context'],
'Potentially distracting':['viral trending reels shorts scroll challenge meme','endless scrolling drama gossip celebrity feud','prank reaction viral challenge addictive compilation','random controversy argument gossip watch more','trending reels dance challenge viral clips']};
const tokens=t=>(String(t).toLowerCase().match(/[\p{L}\p{N}]+/gu)||[]).filter(x=>x.length>1).slice(0,240);
const models={},vocab=new Set();for(const [cat,docs] of Object.entries(training)){const counts={};let total=0;for(const t of tokens(docs.join(' '))){counts[t]=(counts[t]||0)+1;vocab.add(t);total++;}models[cat]={counts,total};}
function classify(text){const words=tokens(text).filter(x=>vocab.has(x));if(!words.length)return {category:'Irrelevant',confidence:0,confident:false};let scores=Object.entries(models).map(([category,m])=>({category,score:words.reduce((n,w)=>n+Math.log(((m.counts[w]||0)+1)/(m.total+vocab.size)),0)})).sort((a,b)=>b.score-a.score);const best=scores[0],mass=scores.reduce((n,s)=>n+Math.exp(s.score-best.score),0);const confidence=1/mass;return {category:best.category,confidence,confident:words.length>=2&&confidence>=.56};}
root.SGClassifier={classify};if(typeof module!=='undefined')module.exports=root.SGClassifier;
})(globalThis);
