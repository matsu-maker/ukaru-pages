/* 印のボタン（○△×？）を「答えを見る」のすぐ右に出す共通の部品（2026-12-27）。
   元のボタンと記録のしくみには触らない。右に出したボタンを押すと、元のボタンが押される。見出しの文字は増やさない（ボタンの文字は CSS で出す） */
(function(){
if(window.__nr)return;
var ANS=/答え|解答|正解|解説|模範/,NOT=/問題文|問題を開く|問いを開く|おさらい|未完了|過去の記録|一覧|採点/;
var SY={'○':'o','◯':'o','△':'t','×':'x','✕':'x','？':'q','?':'q'},LB={o:'○',t:'△',x:'×',q:'？'},NM={o:'できた',t:'あやしい',x:'できなかった',q:'解説を見ても分からない'};
var CSS='.nrw{display:inline-flex!important;align-items:center;gap:4px;float:right;margin:0 0 0 auto;padding-left:8px;vertical-align:middle;flex:none;order:10}.nrw.nrd{display:flex!important;float:none;clear:both;width:100%;box-sizing:border-box;justify-content:flex-end;padding:6px 0 0}.nrw.nrf{padding:6px 0 0 8px}'
+'summary.nrp{position:relative}.nrw.nrp{position:absolute;left:100%;top:50%;transform:translateY(-50%);float:none;margin:0;padding-left:10px}'
+'.nrm{display:flex!important;flex-wrap:wrap;gap:6px 14px;clear:both;width:100%;box-sizing:border-box;padding:6px 0 2px;order:10}.nrm .nrg{display:inline-flex;align-items:center;gap:4px}.nrl::before{content:attr(data-l);font-size:15px;font-weight:700;color:#434c5c;margin-right:2px;white-space:nowrap}'
+'button.nrb{box-sizing:border-box!important;display:inline-flex!important;align-items:center;justify-content:center;width:36px!important;height:36px!important;min-width:0!important;min-height:0!important;max-width:none!important;margin:0!important;padding:0!important;border:1px solid #c9d0db!important;border-radius:8px!important;background:#fff!important;color:#434c5c!important;font:700 17px/1 "Hiragino Sans","Yu Gothic",sans-serif!important;cursor:pointer;flex:none!important;touch-action:manipulation}button.nrb::before{content:attr(data-l)}'
+'button.nrb[aria-pressed=true]{color:#fff!important;border-color:transparent!important}button.nrb[data-n=o][aria-pressed=true]{background:#2c7a4b!important}button.nrb[data-n=t][aria-pressed=true]{background:#b36b00!important}button.nrb[data-n=x][aria-pressed=true]{background:#c4302b!important}button.nrb[data-n=q][aria-pressed=true]{background:#7b4fc9!important}button.nrb:disabled{opacity:.45}'
+'summary.nrs{overflow:visible}[data-nrh]{display:none!important}@media(max-width:340px){button.nrb{width:32px!important}.nrw{gap:3px;padding-left:4px}}';
var roots=[],MAP=new WeakMap(),T=0;
function sy(b){return SY[(b.textContent||'').trim().charAt(0)]}
function sum(d){for(var c=d.firstElementChild;c;c=c.nextElementSibling)if(c.tagName==='SUMMARY')return c;return null}
function isAns(d){var s=sum(d);if(!s)return false;var t=(s.textContent||'').replace(/\s+/g,'');return t.length<40&&ANS.test(t)&&!NOT.test(t)}
function group(b){var p=b.parentElement;if(!p||p.closest('.nrw,.nrm'))return null;var g={p:p,b:{o:b}};[].forEach.call(p.children,function(c){if(c.tagName==='BUTTON'){var k=sy(c);if(k&&!g.b[k])g.b[k]=c}});if(!g.b.t||!g.b.x)return null;
 if(!g.b.q&&p.parentElement){var q=[].filter.call(p.parentElement.children,function(c){return c.tagName==='BUTTON'&&sy(c)==='q'});if(q.length===1)g.b.q=q[0]}return g}
var QD=/(^|\s)(rq|fkq)(\s|$)/;/* 見出しが問いそのもので、開くと答えが出る扉 */
function AF(d){var s=sum(d),b=s&&s.nextElementSibling;if(b&&b.children.length>1&&!/(^|\s)(ra|ra1|aw|oa)(\s|$)/.test(b.className))b=b.firstElementChild;return !!b&&/(^|\s)(ra|ra1|aw|oa)(\s|$)/.test(b.className)}/* 開いてすぐ答えが出る扉だけ。問題文が中にある扉は、問題の下のまま */
function door(p){var e=p.parentElement,d=null;for(;e;e=e.parentElement){if(e.tagName==='DETAILS'){if(isAns(e))d=e;else{if(!d&&QD.test(e.className)&&count(e)===1&&AF(e))return e;break}}}
 if(d)return d;
 for(var x=p,n=0;x&&n<3;x=x.parentElement,n++){for(var s=x.previousElementSibling,i=0;s&&i<2;s=s.previousElementSibling,i++)if(s.tagName==='DETAILS'&&isAns(s))return s;for(s=x.nextElementSibling,i=0;s&&i<2;s=s.nextElementSibling,i++)if(s.tagName==='DETAILS'&&isAns(s))return s;if(/^(LI|ARTICLE|SECTION|DETAILS|TD)$/.test(x.tagName))break;if(x.parentElement&&count(x.parentElement)>1)break}
 return null}
function count(e){var n=0;[].forEach.call(e.querySelectorAll('button'),function(b){if(!b.classList.contains('nrb')&&sy(b)==='o'&&group(b))n++});return n}
function label(p,i){var f=window.__nrLabel&&window.__nrLabel(p);if(f)return f;var a=(p.getAttribute('aria-label')||'').replace(/の自己採点$/,'');if(a&&a.length<9&&!/理解度|自己採点/.test(a))return a;var dq=(p.getAttribute('data-q')||'').match(/_(問[^_\s]{1,12}|\([^_\s]{1,12})$/);if(dq)return dq[1];
 for(var e=p,n=0;e&&n<3;e=e.parentElement,n++){for(var s=e.previousElementSibling;s;s=s.previousElementSibling){var t=(s.textContent||'').trim();var m=t.match(/^(問\s*\d+\s*(?:[（(][^）)]{1,4}[）)]|[a-zａ-ｚ])?|[（(][^）)]{1,4}[）)](?:[（(][^）)]{1,3}[）)])?|[ア-ン]{1,4}(?:[・〜～,、][ア-ン]{1,4})?|[①-⑳])(?:\s|$|[　：:．.])/);if(m)return m[1]}}
 return String(i+1)}
function on(b){return b.getAttribute('aria-pressed')==='true'||/(^|\s)(on|sel|cur|act|active|on-\w+)(\s|$)/.test(b.className)}
function mk(g,k){var b=document.createElement('button');b.type='button';b.className='nrb';b.setAttribute('data-n',k);b.setAttribute('data-l',LB[k]);b.setAttribute('aria-label',NM[k]);b.title=NM[k];b.__o=g.b[k];
 return b}
/* 見出しの作りに合わせて置く：ふつう＝右端、枠つきの小さいボタン＝その外側の右、長い問いの見出し＝問いの下の行の右端 */
function place(s,w,one,lg){
 s.classList.add('nrs');var cs=s.__nrd||{},dp=cs.display||'';
 if(one&&!lg&&/inline/.test(dp)){s.classList.add('nrp');w.classList.add('nrp');s.appendChild(w);return}
 if(/flex/.test(dp)){
  if(one&&!lg){s.appendChild(w);return}
  if(cs.flexWrap==='wrap'){if(one){w.classList.remove('nrd');w.classList.add('nrf')}s.appendChild(w);return}
  var t=null;[].forEach.call(s.children,function(c){if(!t||(c.textContent||'').length>(t.textContent||'').length)t=c});(t||s).appendChild(w);return}
 if(one&&!lg)s.insertBefore(w,s.firstChild);else s.appendChild(w)}
var KS=['o','t','x','q'];
function put(d,G){
 var s=sum(d);if(!s)return;var w=s.querySelector('.nrw,.nrm'),one=G.length===1,ks=KS.filter(function(k){return G.every(function(g){return g.b[k]})});
 if(s.__nrt==null)s.__nrt=(s.textContent||'').replace(/\s+/g,'').length;
 var lg=s.__nrt>13,ok=w&&w.__g&&w.__g.length===G.length&&w.__g.every(function(p,i){return p===G[i].p});
 if(!ok){
  if(w)w.parentNode.removeChild(w);
  w=document.createElement('span');w.className=lg?'nrw nrd':'nrw';w.__g=G.map(function(g){return g.p});
  if(!one){var l=document.createElement('span');l.className='nrl';l.setAttribute('data-l','全体');w.appendChild(l)}
  (one?KS:ks).forEach(function(k){if(G[0].b[k]){var b=mk(G[0],k);if(!one){b.setAttribute('aria-label','全体：'+NM[k]);b.title='小問'+G.length+'つに、まとめて '+LB[k]}w.appendChild(b)}});
  place(s,w,true,lg)}
 var B=w.querySelectorAll('.nrb'),i=0;
 if(!one){[].forEach.call(B,function(b){var k=b.getAttribute('data-n');b.__d=d;b.__os=G.map(function(g){return g.b[k]});
   var v=String(b.__os.every(on)),z=b.__os.every(function(o){return o.disabled});if(b.getAttribute('aria-pressed')!==v)b.setAttribute('aria-pressed',v);if(b.disabled!==z)b.disabled=z});return}
 G.forEach(function(g){
  KS.forEach(function(k){var o=g.b[k],b;if(!o)return;b=B[i++];if(!b)return;b.__o=o;var v=String(on(o));
   if(b.getAttribute('aria-pressed')!==v)b.setAttribute('aria-pressed',v);
   if(b.disabled!==o.disabled)b.disabled=o.disabled;
   if(one&&!o.hasAttribute('data-nrh'))o.setAttribute('data-nrh','')});
  if(one)[].forEach.call(g.p.children,function(c){if(c.tagName==='SPAN'&&!c.children.length&&!c.hasAttribute('data-nrh')&&/^(記録|できた？|自己採点|印)$/.test((c.textContent||'').trim()))c.setAttribute('data-nrh','')})})}
function scan(){T=0;roots=roots.filter(function(r){return r===document||r.host.isConnected});roots.forEach(function(r){style(r);var D=new Map();[].forEach.call(r.querySelectorAll('button'),function(b){if(b.classList.contains('nrb')||sy(b)!=='o')return;var g=group(b);if(!g)return;var d=door(g.p);if(!d)return;if(!D.has(d))D.set(d,[]);D.get(d).push(g)});D.forEach(function(G,d){var s=sum(d);if(s&&!s.__nrd){var c=getComputedStyle(s);s.__nrd={display:c.display,flexWrap:c.flexWrap}}});/* 先に全部読んでから書く（重くしない） */
 D.forEach(function(G,d){put(d,G)});
 [].forEach.call(r.querySelectorAll('.nrw,.nrm'),function(w){var d=w.closest('details');if(!D.has(d))w.parentNode.removeChild(w)})})}
function kick(t){if(T)return;T=setTimeout(function(){try{scan()}catch(e){T=0}},t||60)}
function style(r){if(r.__nrs&&r.__nrs.isConnected)return;var s=document.createElement('style');s.textContent=CSS;(r===document?document.head:r).appendChild(s);r.__nrs=s}
function hit(m){var t=m.target;if(m.type==='attributes')return t.tagName==='BUTTON'&&!t.classList.contains('nrb');if(t.closest&&t.closest('.nrw,.nrm'))return false;if(t.tagName==='SUMMARY')return !!t.querySelector('.nrw,.nrm')!==t.classList.contains('nrs');for(var i=0;i<m.addedNodes.length;i++){var n=m.addedNodes[i];if(n.nodeType===1&&(n.tagName==='BUTTON'||n.querySelector('button')))return true}for(i=0;i<m.removedNodes.length;i++){n=m.removedNodes[i];if(n.nodeType===1&&(n.tagName==='BUTTON'||n.querySelector('button')))return true}return false}
function add(r){if(roots.indexOf(r)<0){roots.push(r);new MutationObserver(function(L){for(var i=0;i<L.length;i++)if(hit(L[i])){kick();return}}).observe(r,{childList:true,subtree:true,attributes:true,attributeFilter:['class','aria-pressed','disabled']})}}
var AS=Element.prototype.attachShadow;if(AS)Element.prototype.attachShadow=function(o){var r=AS.call(this,o);add(r);kick();return r};
/* 右のボタンを押したら、いちばん先に受けて、元のボタンを押したことにする（利用の記録にも、元のボタンの1回だけが残る）。ボタンのすき間を押しても答えは開かない */
window.addEventListener('click',function(e){var t=(e.composedPath&&e.composedPath()[0])||e.target;if(!t||!t.closest)return;var b=t.closest('.nrb'),w=b||t.closest('.nrw,.nrm');if(!w)return;e.preventDefault();e.stopImmediatePropagation();if(b&&b.__os){all(b);kick(30)}else if(b){var o=b.__o;if(o&&o.isConnected&&!o.disabled)o.click();kick(30)}},true);
/* 全体の印（2027/01/02 決定）：小問が複数ある題は、見出しの右に「全体」の1組だけを出し、押すと全部の小問に同じ印を1つずつ付ける。もう付いている小問は飛ばす。全部に付いている時にもう一度押すと、全部の小問の元のボタンをもう一度押したことになる。小問ごとの印は、解説の中の元のボタンで付ける */
function kd(d){var R=d.getRootNode(),L=[];[].forEach.call(R.querySelectorAll('button'),function(b){if(b.classList.contains('nrb')||sy(b)!=='o')return;var g=group(b);if(g&&door(g.p)===d)L.push(g)});return L}
function all(b){var k=b.getAttribute('data-n'),d=b.__d,os=b.__os,n=os.length,un=os.every(on);if(b.__busy)return;b.__busy=1;
 for(var i=0;i<n;i++){var o=os[i];if(!o.isConnected){var g=d.isConnected?kd(d):[];if(g.length!==n)break;os=g.map(function(x){return x.b[k]});o=os[i]}
  if(o&&!o.disabled&&(un||!on(o)))o.click()}
 b.__busy=0}
window.__nr={scan:scan,all:all,get roots(){return roots},_:{group:group,door:door,sy:sy}};
function go(){add(document);kick(1)}
if(window.__nrDry)return;if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',go);else go();
})();
/* 時間の書き方（2026/12/28 決定）：目安時間は 30m・3h・1h30m と出す。もとのデータ（「目安 90分」）はそのままで、画面の文字だけを変える。問題文・解説・説明の文の「分」「時間」には触らない */
(function(){
if(window.HM)return;
var N='(\\d+(?:\\.\\d+)?)',NO='(?![の子母割数類布圧離散力岐配裂極量野泌解目])',
 D=N+'(?:\\s*[〜～]\\s*'+N+')?\\s*(?:時間(?:\\s*(\\d+)\\s*分'+NO+')?(?![目割])|分'+NO+')',
 R=new RegExp(D,'g'),
 G=/目安[^。\n]*?(?=[。）)]|$)/g,B=new RegExp('('+D+')(が目安)','g');
var UI='.mn,.tmin,.tsum,.kdsm,.tdtot,.cnt',ROW='.tt',DAY='#tdy,#kdview,.tday,.tdd,#t-daily,.kdday,.td,.tl';
function hm(m){if(m<60&&m%1)return m+'m';m=Math.round(m);var h=Math.floor(m/60),r=m%60;return h?h+'h'+(r?r+'m':''):r+'m'}
function one(s,a,b,c){var H=/時間/.test(s),k=H?60:1,x=a*k+(H&&!b&&c?+c:0);if(!b)return hm(x);var y=b*k+(H&&c?+c:0);
 return y<60?x+'〜'+y+'m':hm(x)+'〜'+hm(y)}
function all(s){return s.replace(R,one)}
function tidy(s){return s.replace(/((?:\d+h)?(?:\d+m)?)（\1）/g,function(t,a){return a||t})}
function conv(s,how){if(how==='all'||/^\s*この日の目安/.test(s))return tidy(all(s));
 s=s.replace(/目安([^。\n]*?)（(\d+時間(?:\d+分)?)）/g,function(t,a,b){return '目安'+all(a)+'（'+all(b)+'）'});
 return tidy(s.replace(G,all).replace(B,function(t,d){return all(d)+'が目安'}))}
var Q=/\d\s*(?:分|時間)/,CNT=new WeakMap();
function fix(n){var s=n.nodeValue;if(!Q.test(s))return;var p=n.parentElement;if(!p||p.closest('script,style,textarea,.katex,svg,[contenteditable]'))return;
 var how='';if(p.closest(UI)&&p.closest(DAY+',body'))how=/目安|合計/.test(p.closest(UI).textContent)?'all':'';
 else if(p.closest(ROW)&&p.closest(DAY)&&!/歩/.test(s))how='all';
 if(!how){if(!/目安/.test(s)||(s.length>160&&!/^\s*この日の目安/.test(s)))return;how='meyasu'}
 var t=conv(s,how);if(t===s)return;var c=CNT.get(p)||[0,0],w=Date.now();if(w-c[0]>2000)c=[w,0];if(++c[1]>40)return;CNT.set(p,c);n.nodeValue=t}
function both(n){fix(n);hid(n)}
function walk(r){if(r.nodeType===3){both(r);return}if(r.nodeType!==1)return;var w=document.createTreeWalker(r,4),n,L=[];while((n=w.nextNode()))if(Q.test(n.nodeValue)||n.nodeValue.indexOf('目安')>=0)L.push(n);L.forEach(both)}
/* 「目安」の字を出さない（2026/12/30 決定）：毎日の課題の中で、時間の前の「目安」だけを画面で隠す。字はデータにも画面の文字列にも残すので、合計の計算や見出しの切り取りは変わらない。「外れ値の目安は？」「1日1hが目安」のような文と、ほかの科目のタブには触らない */
var MA=/^((?:合計|計)?\s*約?\s*)\d+(?:\.\d+)?(?:[〜～]\d+(?:\.\d+)?)?(?:h|m|秒|分|時間)(?![a-zA-Z])/,
 KA='#tdy,#kdview,#t-daily,#t-rev,#dy-days,#fk,#dhold,#dhist,#dtop,.tday,.kdday,.kday,.kdwrap';
function hid(n){var s=n.nodeValue,i=s.indexOf('目安');if(i<0)return;var p=n.parentElement;if(!p||p.closest('script,style,textarea,.katex,svg,.hmy,[contenteditable]')||!p.closest(KA))return;
 for(;i>=0;i=s.indexOf('目安',i+1)){var a=i,b=i+2,m,day=/^\s*この日の$/.test(s.slice(0,i))&&s.charAt(b)==='：';
  if(day)a=i-1;else{m=/^(?:時間)?[：:]?[ \u3000]*/.exec(s.slice(b))[0];if(!a&&/^は [^。\d]{1,8}\d+(?:h|m)/.test(s.slice(b)))m='は ';else if(!MA.test(s.slice(b+m.length)))continue;
   b+=m.length;if(/[ \u3000]$/.test(m)&&a&&!/[\s（(／・｜。、：]/.test(s.charAt(a-1)))b--}
  var x=document.createElement('span');x.className='hmy';x.style.cssText='display:none!important';x.textContent=s.slice(a,b);
  var r=n.splitText(a);r.splitText(b-a);r.parentNode.replaceChild(x,r);if(!n.nodeValue)n.remove();
  hid(x.nextSibling);return}}
window.HM={hm:hm,conv:conv};
function go(){walk(document.body);new MutationObserver(function(M){M.forEach(function(m){if(m.type==='characterData')both(m.target);else m.addedNodes.forEach(walk)})}).observe(document.body,{childList:true,characterData:true,subtree:true})}
(function st(){if(document.body)go();else setTimeout(st,30)})()})();

/* 開き扉の見える形（2026/12/30）：①答え・解説の扉を開くと、いちばん下に「閉じる ▲」を出す ②毎日の課題の「〜を開く」を、下線の文字ではなくボタンの形にする ③矢印も枠もなく押す所が見えない見出しに ▼（開くと ▲）と枠を付ける。near.js の印のボタンが要らないページは、先に window.__nrDry=1 と書いて読み込むと、扉の部分だけが動く。元の見出し・○△×？・記録のしくみには触らない。ボタンの文字は CSS で出す（ページの文字列は変わらない） */
(function(){
if(window.__nd)return;
var ANS=/答え|解答|正解|解説|模範/,NOT=/問題文|問題を開く|問いを開く|おさらい|未完了|過去の記録|一覧|採点|答えよ|答えなさい|答えられ/,AR=/[▼▲▶▸▾►◀▷▽△＋›»]|開く|閉じる/;
var CSS='button.ndc{display:flex!important;align-items:center;justify-content:center;width:fit-content!important;min-width:0!important;min-height:40px!important;margin:12px 0 8px auto!important;padding:4px 16px!important;border:1.5px solid #c9d0db!important;border-radius:999px!important;background:#fff!important;color:#434c5c!important;font:700 16px/1.4 "Hiragino Sans","Yu Gothic",sans-serif!important;cursor:pointer;clear:both;float:none!important;position:static!important;touch-action:manipulation}button.ndc::before{content:"閉じる ▲"}'
+'summary.ndv::after{content:"▼";flex:none;margin-left:8px;font-size:.8em;color:#2457c5}details[open]>summary.ndv::after{content:"▲"}'
+'details:is(.rq,.ka,.tq,.ans)[open]>summary.nrs{flex-wrap:wrap}'
+'a.gt{display:inline-block!important;align-self:flex-start;position:static;margin-top:4px;padding:5px 14px!important;border:1.5px solid #2457c5!important;border-radius:999px!important;background:#eef3fd!important;color:#2457c5!important;font-weight:700;line-height:1.5;text-decoration:none!important}'
+'summary.ndp{box-sizing:border-box;min-height:48px;padding:7px 12px!important;border:1px solid #b9c8ee!important;border-radius:8px!important;background:#eef3fd!important;cursor:pointer}';
function sum(d){for(var c=d.firstElementChild;c;c=c.nextElementSibling)if(c.tagName==='SUMMARY')return c;return null}
function txt(s){var t='';[].forEach.call(s.childNodes,function(n){if(!(n.classList&&/(^|\s)(nrw|nrm|cmk|icgrp|cmh|hi)(\s|$)/.test(n.className)))t+=n.textContent});return t.replace(/\s+/g,'')}
function isAns(s){var t=txt(s);return t.length<40&&ANS.test(t)&&!NOT.test(t)}
function style(r){if(r.__nds&&r.__nds.isConnected)return;var s=document.createElement('style');s.textContent=CSS;(r===document?document.head:r).appendChild(s);r.__nds=s;if(r!==document&&!r.__ndl){r.__ndl=1;r.addEventListener('toggle',tog,true)}}
function put(d){var s=sum(d);if(!s||!isAns(s)||d.closest('svg'))return;
 if([].some.call(d.querySelectorAll('button,summary~*>a'),function(b){return b.closest('details')===d&&(b.classList.contains('ndc')||/閉じる/.test(b.textContent||'')&&b.textContent.trim().length<16)}))return;
 if(!s.nextElementSibling)return;style(d.getRootNode());var b=document.createElement('button');b.type='button';b.className='ndc';b.setAttribute('aria-label','閉じる');d.appendChild(b)}
function tog(e){var d=e.target;if(d&&d.tagName==='DETAILS'&&d.open)setTimeout(function(){if(d.isConnected&&d.open)put(d)},0);kick(120)}
function has(e){var c=getComputedStyle(e);return parseFloat(c.borderTopWidth)>0&&c.borderTopStyle!=='none'||!/^(transparent|rgba\(\d+, \d+, \d+, 0\))$/.test(c.backgroundColor)}
function look(s){var c=getComputedStyle(s),a=getComputedStyle(s,'::after').content,p=getComputedStyle(s,'::before').content+a,k=[].slice.call(s.querySelectorAll('*'),0,12),mark=c.display==='list-item'&&c.listStyleType!=='none'||AR.test(p)||AR.test(s.textContent)||k.some(function(e){return AR.test(getComputedStyle(e,'::before').content+getComputedStyle(e,'::after').content)||(e.tagName==='svg')});
 return{v:!mark&&/^(none|normal)$/.test(a),p:isAns(s)&&!has(s)&&!has(s.parentElement)&&!k.some(function(e){return !e.closest('.nrw,.nrm,button')&&!/^(SVG|PATH|IMG)$/i.test(e.tagName)&&has(e)})}}
var T=0;function kick(t){if(!T)T=setTimeout(function(){T=0;try{see()}catch(e){}},t||60)}
function see(){var R=[document].concat(((window.__nr||{}).roots||[]).filter(function(r){return r!==document&&r.host&&r.host.isConnected}));R.forEach(function(r){style(r);var L=[];[].forEach.call(r.querySelectorAll('summary'),function(s){if(s.__ndv||!s.getClientRects().length||s.parentElement.tagName!=='DETAILS')return;s.__ndv=1;var o=look(s);if(o.v||o.p)L.push([s,o])});
 L.forEach(function(x){if(x[1].v)x[0].classList.add('ndv');if(x[1].p)x[0].classList.add('ndp')});
 [].forEach.call(r.querySelectorAll('details[open]'),function(d){if(!d.__ndo){d.__ndo=1;put(d)}})})}
/* 閉じる：見出しを押したのと同じにする（ページごとの後始末＝本文の色を消すなども、いつもどおり動く） */
window.addEventListener('click',function(e){var t=(e.composedPath&&e.composedPath()[0])||e.target;if(t&&t.classList&&t.classList.contains('ndc')){e.preventDefault();e.stopImmediatePropagation();var d=t.closest('details'),s=d&&sum(d);if(s){s.click();if(d.open)d.open=false;if(s.getBoundingClientRect().top<60)s.scrollIntoView({block:'center'})}return}kick(150)},true);
window.__nd={see:see,put:put};
function go(){document.addEventListener('toggle',tog,true);kick(1);setTimeout(kick,900);setTimeout(kick,3000)}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',go);else go();
})();
