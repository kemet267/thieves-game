const http=require('http'),fs=require('fs'),path=require('path');
const page=fs.readFileSync(path.join(__dirname,'public','index.html'));
const server=http.createServer((q,s)=>{if(q.method==='POST'){let b='';q.on('data',d=>{b+=d;if(b.length>5000)q.destroy()});q.on('end',()=>{let o;try{o=handle(JSON.parse(b))}catch(e){o={err:'خطأ'}}s.writeHead(200,{'Content-Type':'application/json'});s.end(JSON.stringify(o))})}else{s.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});s.end(page)}});
const rooms=new Map();
const on=p=>p.bot||(Date.now()-(p.seen||0)<10000);
const owner=r=>{const o=r.pl.find(p=>on(p)&&!p.bot);return o?o.id:null};
const str=(s,n)=>String(s==null?'':s).slice(0,n);
function win(r){let t=0,v=0;r.pl.forEach(p=>{if(p.a)p.role==='t'?t++:v++});r.w=t===0?'v':t>=v?'t':null;return r.w}
function view(r,p){
 const o={gid:r.gid,code:r.code,me:p.id,owner:owner(r),ph:r.ph,rd:r.rd,vt:r.vt,left:Math.max(0,Math.ceil((r.t-(r.paused?r.pausedAt:Date.now()))/1000)),paused:!!r.paused,w:r.w,
  pl:r.pl.map(x=>({i:x.id,n:x.n,a:x.a,k:!!x.kick,c:on(x),rv:(r.ph==='end'||(r.ph!=='lobby'&&!x.a))?x.role:null})),
  role:p.role,rdy:r.pl.filter(x=>x.rdy).length,my:{rdy:!!p.rdy,s:!!p.s,v:!!p.v,df:p.df!=null},last:r.last,top:r.top,cnt:r.cnt,tie:r.tie};
 if(p.role==='t')o.mates=r.pl.filter(x=>x.role==='t'&&x.id!==p.id).map(x=>x.n);
 if(['def','vote','rev'].includes(r.ph)){o.sus=r.pl.filter(x=>x.a||x.s).map(x=>({i:x.id,p:x.s?x.s.p:[],c:x.s?x.s.c:{},x:!!x.s}));o.defs=r.pl.filter(x=>x.df!=null).map(x=>({i:x.id,t:x.df}))}
 return o}
const bc=()=>{};
const alive=r=>r.pl.filter(p=>p.a);
function toSus(r){alive(r).forEach(p=>{if(on(p))p.m=0;else if(++p.m>2)p.a=false});
 if(win(r)){r.ph='end';return bc(r)}
 r.pl.forEach(p=>{p.s=null;p.df=null;p.v=null});r.ph='sus';r.t=Date.now()+90000;bc(r)}
function toDef(r){const c={};alive(r).forEach(p=>p.s&&p.s.p.forEach(i=>c[i]=(c[i]||0)+1));
 r.cnt=c;const mx=Math.max(0,...Object.values(c));r.top=mx?Object.keys(c).filter(i=>c[i]===mx):[];
 if(!r.top.length)return toVote(r);r.ph='def';r.t=Date.now()+45000;r.dm=Date.now()+12000;bc(r)}
function toVote(r){r.pl.forEach(p=>p.v=null);r.ph='vote';r.vt=1;r.tie=null;r.t=Date.now()+45000;bc(r)}
function tally(r){const c={};alive(r).forEach(p=>{if(p.v)c[p.v]=(c[p.v]||0)+1});
 const mx=Math.max(0,...Object.values(c)),w=Object.keys(c).filter(i=>c[i]===mx&&mx>0);
 if(w.length===1){const x=r.pl.find(p=>p.id===w[0]);x.a=false;r.last={i:x.id,n:x.n,r:x.role};win(r);r.ph='rev';r.t=Date.now()+9000;return bc(r)}
 if(w.length>1&&r.vt===1){r.tie=w;r.vt=2;r.pl.forEach(p=>p.v=null);r.t=Date.now()+45000;return bc(r)}
 r.last=null;r.ph='rev';r.t=Date.now()+6000;bc(r)}
const BN=['سمسم','بيبو','زيزو','كوكو','ميدو','لولو','فيفي','حمو'],WHY=['تصرفه غريب','هادي زيادة عن اللزوم','كلامه متناقض','حاسس إنه بيداري حاجة','مش مرتاحله','بيرمي الشك على غيره'],DEF=['أنا بريء والله!','ليه أنا؟ دور على غيري','ده شك من غير دليل','أنا من أهل القريه وأقسم بالله'];
const pick=a=>a[Math.floor(Math.random()*a.length)],shuf=a=>a.map(x=>[Math.random(),x]).sort((p,q)=>p[0]-q[0]).map(x=>x[1]);
function botAct(r){const al=alive(r);r.pl.filter(p=>p.bot&&p.a).forEach(p=>{
 if(r.ph==='role')p.rdy=true;
 else if(r.ph==='sus'&&!p.s&&Math.random()<.4){const o=al.filter(x=>x.id!==p.id),pool=p.role==='t'?o.filter(x=>x.role!=='t'):o,ids=shuf(pool).slice(0,1+Math.floor(Math.random()*3)).map(x=>x.id),c={};ids.forEach(i=>c[i]=pick(WHY));p.s={p:ids,c}}
 else if(r.ph==='def'&&r.top.includes(p.id)&&p.df==null)p.df=pick(DEF);
 else if(r.ph==='vote'&&!p.v&&Math.random()<.4){let o=al.filter(x=>x.id!==p.id&&(!r.tie||r.tie.includes(x.id)));if(p.role==='t'){const n=o.filter(x=>x.role!=='t');if(n.length)o=n}
  o.sort((a,b)=>((r.cnt[b.id]||0)+Math.random()*1.5)-((r.cnt[a.id]||0)+Math.random()*1.5));p.v=o.length?o[0].id:null}})}
function tick(r){if(r.paused)return;botAct(r);const now=Date.now(),ps=alive(r).filter(on),all=f=>ps.every(f);
 if(r.ph==='role'&&(all(p=>p.rdy)||now>r.t))toSus(r);
 else if(r.ph==='sus'&&(all(p=>p.s)||now>r.t))toDef(r);
 else if(r.ph==='def'&&((all(p=>!r.top.includes(p.id)||p.df!=null)&&now>r.dm)||now>r.t))toVote(r);
 else if(r.ph==='vote'&&(all(p=>p.v)||now>r.t))tally(r);
 else if(r.ph==='rev'&&now>r.t){if(r.w){r.ph='end';bc(r)}else{r.rd++;toSus(r)}}}
setInterval(()=>{rooms.forEach((r,k)=>{if(!r.pl.some(p=>on(p)&&!p.bot)){if(Date.now()-r.idle>600000)rooms.delete(k);return}r.idle=Date.now();tick(r);bc(r)})},1000);
function startGame(r){r.pl=r.pl.filter(x=>x.bot||on(x));if(r.pl.length<5)return false;
 const n=r.pl.length,tc=Math.max(1,Math.floor(n/3)),a=r.pl.map((_,i)=>i<tc?'t':'v');
 for(let i=n-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}
 r.pl.forEach((x,i)=>{x.role=a[i];x.a=true;x.m=0;x.rdy=false;x.kick=false;x.s=x.df=x.v=null});
 r.gid=Date.now();r.rd=1;r.w=null;r.last=null;r.top=[];r.cnt={};r.tie=null;r.paused=false;r.ph='role';r.t=Date.now()+60000;return true}
function handle(m){const id=str(m.id,12);if(!id)return{err:'خطأ'};let r,p;
 if(m.t==='join'){const nm=str(m.name,14).trim();if(!nm)return{err:'اكتب اسمك'};
  if(m.create){let c;do{c=String(1000+Math.floor(Math.random()*9000))}while(rooms.has(c));
   r={code:c,pl:[],ph:'lobby',rd:1,vt:0,t:0,tie:null,top:[],cnt:{},last:null,w:null,idle:Date.now()};rooms.set(c,r)}
  else r=rooms.get(str(m.code,4));
  if(!r)return{err:'مفيش غرفة بالكود ده'};
  p=r.pl.find(x=>x.id===id);
  if(p&&p.kick)return{err:'صاحب الغرفة أخرجك من الغرفة'};
  if(!p){if(r.pl.length>=20)return{err:'الغرفة مليانة'};p={id,n:nm,a:r.ph==='lobby',role:null,m:0};r.pl.push(p)}
  p.seen=Date.now();return view(r,p)}
 r=rooms.get(str(m.code,4));if(!r)return{err:'الغرفة اتقفلت'};p=r.pl.find(x=>x.id===id);if(!p)return{err:'انت مش في الغرفة'};
 if(p.kick)return{err:'صاحب الغرفة أخرجك من اللعبة'};
 p.seen=Date.now();
 const isO=owner(r)===p.id;
 if(r.paused&&['ready','sus','df','vote'].includes(m.t))return view(r,p);
 if(m.t==='start'&&r.ph==='lobby'&&isO)startGame(r);
 else if(m.t==='pause'&&isO&&!r.paused&&['role','sus','def','vote','rev'].includes(r.ph)){r.paused=true;r.pausedAt=Date.now()}
 else if(m.t==='resume'&&isO&&r.paused){const d=Date.now()-r.pausedAt;r.t+=d;r.dm=(r.dm||0)+d;r.paused=false}
 else if(m.t==='endgame'&&isO&&r.ph!=='lobby'&&r.ph!=='end'){r.paused=false;r.w=null;r.ph='end'}
 else if(m.t==='newgame'&&isO){r.paused=false;r.pl=r.pl.filter(x=>x.bot||(on(x)&&!x.kick));
  if(!startGame(r)){r.ph='lobby';r.w=null;r.pl.forEach(x=>{x.role=null;x.a=true;x.rdy=false;x.s=x.df=x.v=null})}}
 else if(m.t==='kick'&&isO){const x=r.pl.find(y=>y.id===str(m.x,12));
  if(x&&x.id!==p.id){if(r.ph==='lobby')r.pl.splice(r.pl.indexOf(x),1);
   else{if(x.a){x.a=false;if(r.ph!=='end'&&win(r))r.ph='end'}x.kick=true}}}
 else if(m.t==='bots'&&r.ph==='lobby'&&owner(r)===p.id){const n=Math.min(Math.max(+m.n||0,0),20-r.pl.length);for(let i=0;i<n;i++){const k=r.pl.filter(x=>x.bot).length;r.pl.push({id:'b'+(r.bid=(r.bid||0)+1),n:BN[k%8]+(k>=8?k:'')+' 🤖',bot:true,a:true,role:null,m:0})}}
 else if(m.t==='unbot'&&r.ph==='lobby'&&owner(r)===p.id){const i=r.pl.map(x=>!!x.bot).lastIndexOf(true);if(i>=0)r.pl.splice(i,1)}
 else if(m.t==='ready'&&r.ph==='role'&&p.a)p.rdy=true;
 else if(m.t==='sus'&&r.ph==='sus'&&p.a&&!p.s){const ids=[...new Set(Array.isArray(m.p)?m.p:[])].filter(i=>i!==p.id&&alive(r).some(x=>x.id===i)).slice(0,5),c={};
   ids.forEach(i=>c[i]=str(m.c&&m.c[i],50));p.s={p:ids,c}}
 else if(m.t==='df'&&r.ph==='def'&&r.top.includes(p.id)&&p.df==null)p.df=str(m.x,140);
 else if(m.t==='vote'&&r.ph==='vote'&&p.a&&!p.v){const t=str(m.x,12);
   if(t!==p.id&&alive(r).some(x=>x.id===t)&&(!r.tie||r.tie.includes(t)))p.v=t}
 else if(m.t==='again'&&r.ph==='end'&&owner(r)===p.id){r.ph='lobby';r.pl=r.pl.filter(on);r.pl.forEach(x=>{x.role=null;x.a=true;x.rdy=false;x.s=x.df=x.v=null})}
 tick(r);return view(r,p)}
server.listen(process.env.PORT||3000,()=>console.log('running'));
