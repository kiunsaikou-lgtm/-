import { useState, useEffect } from "react";

async function sg(k, fb) {
  try { const r = await window.storage.get(k); return r ? JSON.parse(r.value) : fb; }
  catch { return fb; }
}
async function ss(k, v) { try { await window.storage.set(k, JSON.stringify(v)); } catch {} }

const SH = 20, SM = 15, TH = 96 * SH;
const COLS = ['#FF6B6B','#FF9F43','#FECA57','#A3CB38','#48DBFB','#A29BFE','#FD79A8','#55EFC4','#74B9FF','#E17055','#6C5CE7','#00B894'];
const DEF_ITEMS = [
  { id:'sleep',   name:'睡眠', color:'#6C5CE7' },
  { id:'meal',    name:'ご飯', color:'#FECA57' },
  { id:'bath',    name:'風呂', color:'#48DBFB' },
  { id:'commute', name:'通学', color:'#55EFC4' },
  { id:'school',  name:'学校', color:'#74B9FF' },
  { id:'juku',    name:'塾',   color:'#A29BFE' },
  { id:'rest',    name:'休憩', color:'#B2BEC3' },
];

const pad = n => String(n).padStart(2,'0');
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2);
const todayKey = () => new Date().toISOString().slice(0,10);
const m2t = m => `${pad(Math.floor(m/60))}:${pad(m%60)}`;
const dstr = m => { const h=Math.floor(m/60),mm=m%60; return h&&mm?`${h}時間${mm}分`:h?`${h}時間`:`${mm}分`; };
const dlabel = s => {
  const d = new Date(s+'T00:00:00'), yd = new Date();
  yd.setDate(yd.getDate()-1);
  if(s===todayKey()) return '今日';
  if(s===yd.toISOString().slice(0,10)) return '昨日';
  return `${d.getMonth()+1}月${d.getDate()}日(${['日','月','火','水','木','金','土'][d.getDay()]})`;
};

function calcGaps(plan, doBlocks) {
  if(!plan.length) return [];
  const ps = new Set(), ds = new Set();
  plan.forEach(b => { for(let m=b.startMin;m<b.endMin;m+=SM) ps.add(Math.floor(m/SM)); });
  doBlocks.forEach(b => { for(let m=b.startMin;m<b.endMin;m+=SM) ds.add(Math.floor(m/SM)); });
  const gaps=[]; let gs=null;
  for(let i=0;i<96;i++){
    const g=ps.has(i)&&!ds.has(i);
    if(g&&gs===null) gs=i;
    else if(!g&&gs!==null){gaps.push({s:gs,e:i});gs=null;}
  }
  if(gs!==null) gaps.push({s:gs,e:96});
  return gaps;
}

// ── カレンダーモーダル ──────────────────────────────────────────────────────
function CalModal({ date, onSelect, onClose }) {
  const today = todayKey();
  const [ym, setYm] = useState(date.slice(0,7));
  const [year, mon] = ym.split('-').map(Number);

  const shiftM = d => {
    const dt = new Date(year, mon-1+d, 1);
    setYm(`${dt.getFullYear()}-${pad(dt.getMonth()+1)}`);
  };
  const firstDow = new Date(year, mon-1, 1).getDay();
  const daysInMon = new Date(year, mon, 0).getDate();
  const cells = [...Array(firstDow).fill(null),
    ...Array.from({length:daysInMon},(_,i)=>i+1)];

  return (
    <div onClick={onClose} style={{position:'fixed',inset:0,background:'#000D',zIndex:700,display:'flex',alignItems:'flex-end',justifyContent:'center'}}>
      <div onClick={e=>e.stopPropagation()} style={{background:'#0F0F1E',borderRadius:'20px 20px 0 0',padding:'18px 14px 36px',width:'100%',maxWidth:440,border:'1px solid #1C1C30',animation:'slideUp .22s ease'}}>
        {/* 月ナビ */}
        <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',marginBottom:12}}>
          <button onClick={()=>shiftM(-1)} className="t" style={{background:'#1A1A28',border:'none',color:'#888',width:32,height:32,borderRadius:8,fontSize:18}}>‹</button>
          <div style={{fontSize:15,fontWeight:700}}>{year}年{mon}月</div>
          <button onClick={()=>shiftM(1)} className="t" style={{background:'#1A1A28',border:'none',color:'#888',width:32,height:32,borderRadius:8,fontSize:18}}>›</button>
        </div>
        {/* 曜日ヘッダ */}
        <div style={{display:'grid',gridTemplateColumns:'repeat(7,1fr)',marginBottom:4}}>
          {['日','月','火','水','木','金','土'].map((d,i)=>(
            <div key={d} style={{textAlign:'center',fontSize:10,padding:'3px 0',color:i===0?'#FF6B6B':i===6?'#74B9FF':'#3A3A5A'}}>{d}</div>
          ))}
        </div>
        {/* 日付グリッド */}
        <div style={{display:'grid',gridTemplateColumns:'repeat(7,1fr)',gap:2}}>
          {cells.map((d,i)=>{
            if(!d) return <div key={i}/>;
            const ds2 = `${ym}-${pad(d)}`;
            const isT = ds2===today, isSel = ds2===date;
            const dow = (firstDow+d-1)%7;
            return (
              <button key={i} onClick={()=>onSelect(ds2)} className="t" style={{
                padding:'7px 0', borderRadius:8,
                background: isSel?'#A29BFE':isT?'#A29BFE22':'none',
                border: isSel?'none':isT?'1px solid #A29BFE60':'1px solid transparent',
                color: isSel?'#000':isT?'#A29BFE':dow===0?'#FF6B6B':dow===6?'#74B9FF':'#C0C0D0',
                fontWeight: isSel||isT?700:400, fontSize:13, cursor:'pointer',
              }}>{d}</button>
            );
          })}
        </div>
        {/* 今日に戻るボタン */}
        <button onClick={()=>onSelect(today)} className="t" style={{
          width:'100%',marginTop:14,background:'#A29BFE',color:'#000',
          fontWeight:700,fontSize:13,padding:13,borderRadius:10,border:'none',
        }}>📅 今日に戻る</button>
      </div>
    </div>
  );
}

// ── メインApp ───────────────────────────────────────────────────────────────
export default function App() {
  const [loaded, setLoaded]   = useState(false);
  const [tab, setTab]         = useState('tl');
  const [date, setDate]       = useState(todayKey());
  const [items, setItems]     = useState(DEF_ITEMS);
  const [days, setDays]       = useState({});
  const [reviews, setReviews] = useState([]);
  const [presets, setPresets] = useState([]);

  const [placing, setPlacing]   = useState(null);
  const [sel, setSel]           = useState(null);
  const [editNote, setEditNote] = useState('');
  const [sheet, setSheet]       = useState(false);
  const [sheetCol, setSheetCol] = useState('plan');
  const [calOpen, setCalOpen]   = useState(false);

  const [qOpen, setQOpen]   = useState(false);
  const [qItem, setQItem]   = useState(null);
  const [qRange, setQRange] = useState('');

  const [eRevId, setERevId] = useState(null);

  const [mModal, setMModal] = useState(null);
  const [mName, setMName]   = useState('');
  const [mColor, setMColor] = useState('#A29BFE');

  const [tRev, setTRev]   = useState(null);
  const [tDate, setTDate] = useState(todayKey());

  const [pModal, setPModal] = useState(null);
  const [pName, setPName]   = useState('');

  useEffect(() => {
    (async () => {
      const [a,b,c,d] = await Promise.all([
        sg('j24_items',DEF_ITEMS), sg('j24_days',{}),
        sg('j24_reviews',[]), sg('j24_presets',[]),
      ]);
      setItems(a); setDays(b); setReviews(c); setPresets(d); setLoaded(true);
    })();
  }, []);
  useEffect(()=>{ if(loaded) ss('j24_items',items);   },[items,loaded]);
  useEffect(()=>{ if(loaded) ss('j24_days',days);     },[days,loaded]);
  useEffect(()=>{ if(loaded) ss('j24_reviews',reviews); },[reviews,loaded]);
  useEffect(()=>{ if(loaded) ss('j24_presets',presets); },[presets,loaded]);

  const gd  = d => days[d]||{plan:[],do:[]};
  const addB = (d,col,b) => setDays(p=>{const dy=p[d]||{plan:[],do:[]};return{...p,[d]:{...dy,[col]:[...dy[col],b]}};});
  const rmB  = (d,col,id) => setDays(p=>{const dy=p[d]||{plan:[],do:[]};return{...p,[d]:{...dy,[col]:dy[col].filter(b=>b.id!==id)}};});
  const upB  = (d,col,id,u) => setDays(p=>{const dy=p[d]||{plan:[],do:[]};return{...p,[d]:{...dy,[col]:dy[col].map(b=>b.id===id?{...b,...u}:b)}};});

  const shiftD = delta => {
    const d=new Date(date+'T00:00:00'); d.setDate(d.getDate()+delta);
    setDate(d.toISOString().slice(0,10));
    setSel(null); setPlacing(null);
  };

  const qReg = () => {
    if(!qItem) return;
    setReviews(p=>[{id:uid(),date:todayKey(),itemName:qItem.name,range:qRange.trim(),stars:1,note:'',createdAt:Date.now()},...p]);
    setQItem(null); setQRange(''); setQOpen(false);
  };

  const colTap = (e,col) => {
    if(!placing) return;
    const rect=e.currentTarget.getBoundingClientRect();
    const slot=Math.max(0,Math.min(95,Math.floor((e.clientY-rect.top)/SH)));
    const sm2=slot*SM, em=Math.min(1440,sm2+60);
    const b={id:uid(),itemId:placing.id,itemName:placing.name,color:placing.color,startMin:sm2,endMin:em,note:''};
    addB(date,col,b); setPlacing(null); setSel({blk:b,col}); setEditNote('');
  };

  const blkTap = (e,blk,col) => {
    if(placing) return;
    e.stopPropagation();
    setSel({blk,col}); setEditNote(blk.note||'');
  };

  const savePreset = () => {
    if(!pName.trim()) return;
    setPresets(p=>[{id:uid(),name:pName.trim(),blocks:[...gd(date).plan],createdAt:Date.now()},...p]);
    setPModal(null); setPName('');
  };
  const loadPreset = preset => {
    setDays(p=>{const dy=p[date]||{plan:[],do:[]};return{...p,[date]:{...dy,plan:preset.blocks.map(b=>({...b,id:uid()}))}};});
    setPModal(null);
  };

  if(!loaded) return (
    <div style={{minHeight:'100vh',background:'#08080F',display:'flex',alignItems:'center',justifyContent:'center',flexDirection:'column',gap:12}}>
      <div style={{fontSize:28}}>📓</div>
      <div style={{fontSize:12,color:'#333',fontFamily:'monospace'}}>読み込み中...</div>
    </div>
  );

  const day    = gd(date);
  const today  = todayKey();
  const nowMin = new Date().getHours()*60+new Date().getMinutes();
  const gaps   = calcGaps(day.plan, day.do);

  return (
    <div style={{minHeight:'100vh',background:'#08080F',color:'#E0E0EE',fontFamily:"'Noto Sans JP',sans-serif"}}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Noto+Sans+JP:wght@400;500;700;900&family=Space+Mono:wght@400;700&display=swap');
        *{box-sizing:border-box;margin:0;padding:0}
        button{font-family:'Noto Sans JP',sans-serif;cursor:pointer}
        input{outline:none;font-family:'Noto Sans JP',sans-serif}
        ::-webkit-scrollbar{width:3px}::-webkit-scrollbar-thumb{background:#222;border-radius:2px}
        @keyframes slideUp{from{transform:translateY(100%)}to{transform:translateY(0)}}
        @keyframes fadein{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:translateY(0)}}
        .t{transition:filter .12s,transform .12s}.t:active{filter:brightness(.75);transform:scale(.96)}
      `}</style>

      {/* ── HEADER ── */}
      <div style={{position:'sticky',top:0,zIndex:200,background:'#0C0C18',borderBottom:'1px solid #1A1A2A'}}>
        <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',padding:'10px 14px 8px'}}>
          <button onClick={()=>shiftD(-1)} className="t" style={{background:'#171728',border:'none',color:'#888',width:32,height:32,borderRadius:8,fontSize:17}}>‹</button>

          {/* 日付タップ → カレンダー */}
          <button onClick={()=>setCalOpen(true)} className="t" style={{background:'none',border:'none',textAlign:'center',color:'#E0E0EE',flex:1}}>
            <div style={{fontSize:16,fontWeight:700}}>{dlabel(date)}</div>
            <div style={{fontSize:9,color:'#4A4A7A',fontFamily:'Space Mono,monospace',marginTop:1}}>
              {date} · タップで日付選択
            </div>
          </button>

          <button onClick={()=>shiftD(1)} className="t" style={{background:'#171728',border:'none',color:'#888',width:32,height:32,borderRadius:8,fontSize:17}}>›</button>
        </div>
        <div style={{display:'flex',borderTop:'1px solid #1A1A2A'}}>
          {[['tl','⏱ タイムライン'],['rv','📚 復習'],['ms','🗂 マイ項目']].map(([v,l])=>(
            <button key={v} onClick={()=>setTab(v)} style={{flex:1,background:'none',border:'none',padding:'7px 2px',fontSize:11,fontWeight:600,color:tab===v?'#E0E0EE':'#3A3A5A',borderBottom:tab===v?'2px solid #A29BFE':'2px solid transparent'}}>{l}</button>
          ))}
        </div>
      </div>

      {/* ── 1行バー: 復習登録 + プリセット保存 + 読込 ── */}
      {tab==='tl' && (
        <div style={{background:'#0D0D1C',borderBottom:'1px solid #1A1A2A',padding:'8px 12px',display:'flex',gap:6}}>
          {/* 復習登録（メイン・大きめ） */}
          <button onClick={()=>setQOpen(true)} className="t" style={{
            flex:2,background:'#161630',border:'1px solid #3A3A68',
            borderRadius:9,padding:'9px 10px',display:'flex',alignItems:'center',gap:7,color:'#E0E0EE',textAlign:'left',
          }}>
            <span style={{fontSize:15}}>⚡</span>
            <div>
              <div style={{fontSize:11,fontWeight:700,color:'#A29BFE'}}>復習を登録</div>
              <div style={{fontSize:9,color:'#3A3A5A'}}>タップで展開</div>
            </div>
          </button>
          {/* プリセット保存 */}
          <button onClick={()=>{setPName('');setPModal('save')}} className="t" style={{
            flex:1,background:'#0E1020',border:'1px solid #2A2A50',color:'#6868B0',
            fontSize:10,fontWeight:600,borderRadius:9,padding:'9px 4px',lineHeight:1.3,
          }}>💾{'\n'}保存</button>
          {/* プリセット読込 */}
          <button onClick={()=>setPModal('load')} className="t" style={{
            flex:1,background:'#0E1020',border:'1px solid #2A2A50',color:'#6868B0',
            fontSize:10,fontWeight:600,borderRadius:9,padding:'9px 4px',lineHeight:1.3,
          }}>📂{'\n'}読込</button>
        </div>
      )}

      {/* ══════════════ TIMELINE TAB ══════════════ */}
      {tab==='tl' && (
        <div style={{paddingBottom:sel?240:80}}>
          {/* Column headers */}
          <div style={{display:'grid',gridTemplateColumns:'34px 1fr 1fr',background:'#0C0C18',padding:'5px 10px',borderBottom:'1px solid #1A1A2A'}}>
            <div/>
            <div style={{textAlign:'center',fontSize:10,fontWeight:700,color:'#74B9FF'}}>📋 PLAN</div>
            <div style={{textAlign:'center',fontSize:10,fontWeight:700,color:'#55EFC4'}}>✅ DO</div>
          </div>

          {/* グリッド */}
          <div style={{padding:'0 10px'}}>
            <div style={{display:'grid',gridTemplateColumns:'34px 1fr 1fr',height:TH,position:'relative'}}>
              <div style={{position:'relative'}}>
                {Array.from({length:25},(_,i)=>(
                  <div key={i} style={{position:'absolute',top:i*4*SH-5,right:4,fontSize:8,color:'#202038',fontFamily:'Space Mono,monospace'}}>{pad(i)}:00</div>
                ))}
              </div>
              {/* PLAN列 */}
              <div style={{position:'relative',borderLeft:'1px solid #151525',cursor:placing?'crosshair':'default'}} onClick={e=>colTap(e,'plan')}>
                {Array.from({length:96},(_,i)=>(
                  <div key={i} style={{position:'absolute',top:i*SH,left:0,right:0,height:SH,borderBottom:i%4===3?'1px solid #1C1C2C':'1px solid #101020'}}/>
                ))}
                {date===today&&<div style={{position:'absolute',top:(nowMin/SM)*SH,left:0,right:0,height:1,background:'#FF6B6B70',zIndex:5,pointerEvents:'none'}}><div style={{width:5,height:5,borderRadius:'50%',background:'#FF6B6B',marginLeft:-2,marginTop:-2}}/></div>}
                {day.plan.map(b=><TBlk key={b.id} b={b} sel={sel?.blk.id===b.id&&sel?.col==='plan'} onTap={e=>blkTap(e,b,'plan')}/>)}
              </div>
              {/* DO列 */}
              <div style={{position:'relative',borderLeft:'1px solid #151525',cursor:placing?'crosshair':'default'}} onClick={e=>colTap(e,'do')}>
                {Array.from({length:96},(_,i)=>(
                  <div key={i} style={{position:'absolute',top:i*SH,left:0,right:0,height:SH,borderBottom:i%4===3?'1px solid #1C1C2C':'1px solid #101020'}}/>
                ))}
                {gaps.map((g,i)=>(
                  <div key={i} style={{position:'absolute',top:g.s*SH,left:0,right:0,height:(g.e-g.s)*SH,background:'linear-gradient(90deg,#FF6B6B18,#FF9F4310)',borderLeft:'2px solid #FF6B6B50',pointerEvents:'none',zIndex:1}}>
                    {(g.e-g.s)>=4&&<div style={{fontSize:7,color:'#FF6B6B70',padding:'2px 3px',fontFamily:'Space Mono,monospace'}}>サボり {dstr((g.e-g.s)*SM)}</div>}
                  </div>
                ))}
                {date===today&&<div style={{position:'absolute',top:(nowMin/SM)*SH,left:0,right:0,height:1,background:'#FF6B6B70',zIndex:5,pointerEvents:'none'}}><div style={{width:5,height:5,borderRadius:'50%',background:'#FF6B6B',marginLeft:-2,marginTop:-2}}/></div>}
                {day.do.map(b=><TBlk key={b.id} b={b} sel={sel?.blk.id===b.id&&sel?.col==='do'} onTap={e=>blkTap(e,b,'do')}/>)}
              </div>
            </div>
          </div>

          {placing&&(
            <div style={{position:'fixed',bottom:sel?230:70,left:'50%',transform:'translateX(-50%)',background:placing.color,color:'#000',fontWeight:700,padding:'9px 16px',borderRadius:100,fontSize:12,zIndex:350,boxShadow:'0 4px 20px #0009',display:'flex',alignItems:'center',gap:8,animation:'fadein .2s ease',whiteSpace:'nowrap'}}>
              {placing.name} をタイムラインでタップ
              <button onClick={()=>setPlacing(null)} style={{background:'none',border:'none',color:'#0006',fontSize:16,lineHeight:1}}>✕</button>
            </div>
          )}

          {/* 選択ブロック詳細 */}
          {sel&&(()=>{
            const lb=(sel.col==='plan'?day.plan:day.do).find(b=>b.id===sel.blk.id)||sel.blk;
            return (
              <div style={{position:'fixed',bottom:0,left:0,right:0,zIndex:300,background:'#10101E',borderTop:'1px solid #1C1C30',borderRadius:'16px 16px 0 0',padding:'14px 14px 24px',animation:'slideUp .2s ease'}}>
                <div style={{display:'flex',alignItems:'center',gap:8,marginBottom:8}}>
                  <div style={{width:8,height:8,borderRadius:2,background:lb.color,flexShrink:0}}/>
                  <div style={{flex:1,fontSize:14,fontWeight:700}}>{lb.itemName}</div>
                  <div style={{fontSize:9,color:sel.col==='plan'?'#74B9FF':'#55EFC4',fontFamily:'Space Mono,monospace'}}>{sel.col==='plan'?'PLAN':'DO'}</div>
                  <button onClick={()=>setSel(null)} style={{background:'none',border:'none',color:'#444',fontSize:18}}>×</button>
                </div>
                <div style={{fontSize:11,color:'#555',fontFamily:'Space Mono,monospace',marginBottom:10}}>{m2t(lb.startMin)}〜{m2t(lb.endMin)} ({dstr(lb.endMin-lb.startMin)})</div>
                <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:6,marginBottom:10}}>
                  {[['開始時間','startMin',v=>Math.max(0,Math.min(lb.endMin-SM,lb.startMin+v))],
                    ['終了時間','endMin',  v=>Math.max(lb.startMin+SM,Math.min(1440,lb.endMin+v))]].map(([lbl,field,calc])=>(
                    <div key={lbl}>
                      <div style={{fontSize:9,color:'#3A3A5A',fontFamily:'Space Mono,monospace',marginBottom:3}}>{lbl}</div>
                      <div style={{display:'flex',gap:3}}>
                        {[-15,15].map(d=>(
                          <button key={d} onClick={()=>upB(date,sel.col,sel.blk.id,{[field]:calc(d)})} className="t"
                            style={{flex:1,background:'#1A1A28',border:'1px solid #2A2A3A',color:'#777',fontSize:10,padding:'5px 2px',borderRadius:6}}>{d>0?'+':''}{d}m</button>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
                <div style={{display:'flex',gap:6}}>
                  <input value={editNote} onChange={e=>setEditNote(e.target.value)} placeholder="メモ（ページ数など）"
                    style={{flex:1,background:'#1A1A28',border:'1px solid #2A2A3A',borderRadius:7,padding:'8px 10px',color:'#E0E0EE',fontSize:12}}/>
                  <button onClick={()=>{upB(date,sel.col,sel.blk.id,{note:editNote});setSel(null)}} className="t"
                    style={{background:'#A29BFE',color:'#000',fontWeight:700,fontSize:12,padding:'8px 12px',borderRadius:7,border:'none'}}>保存</button>
                  <button onClick={()=>{rmB(date,sel.col,sel.blk.id);setSel(null)}} className="t"
                    style={{background:'#1E0808',color:'#FF6B6B',fontSize:12,padding:'8px 9px',borderRadius:7,border:'1px solid #FF6B6B40'}}>削除</button>
                </div>
              </div>
            );
          })()}

          {!sel&&(
            <div style={{position:'fixed',bottom:0,left:0,right:0,zIndex:200,background:'#0C0C18',borderTop:'1px solid #1A1A2A',padding:'8px 12px',display:'flex',gap:0}}>
              <button onClick={()=>{setSheetCol('plan');setSheet(true)}} className="t" style={{flex:1,background:'#0C1420',border:'1px solid #1A2A4A',color:'#74B9FF',fontWeight:700,fontSize:12,padding:'10px',borderRadius:'10px 0 0 10px'}}>＋ PLANに追加</button>
              <button onClick={()=>{setSheetCol('do');setSheet(true)}} className="t" style={{flex:1,background:'#0A1A12',border:'1px solid #1A3A22',color:'#55EFC4',fontWeight:700,fontSize:12,padding:'10px',borderRadius:'0 10px 10px 0',borderLeft:'none'}}>＋ DOに追加</button>
            </div>
          )}
        </div>
      )}

      {/* ══════════════ REVIEWS TAB ══════════════ */}
      {tab==='rv'&&(
        <div style={{padding:'14px 14px 100px'}}>
          <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:12}}>
            <div style={{fontSize:10,color:'#2A2A4A',fontFamily:'Space Mono,monospace'}}>REVIEW TASKS — {reviews.length}件</div>
            <button onClick={()=>{const r={id:uid(),date:todayKey(),itemName:'教材名',range:'',stars:1,note:'',createdAt:Date.now()};setReviews(p=>[r,...p]);setERevId(r.id)}} className="t"
              style={{background:'#0E0E1F',border:'1.5px dashed #3A3A5A',color:'#A29BFE',fontWeight:700,fontSize:11,padding:'6px 12px',borderRadius:8}}>＋ 手動追加</button>
          </div>
          {reviews.length===0
            ?<div style={{textAlign:'center',padding:'60px 20px',color:'#222238',fontSize:13}}>復習タスクはありません</div>
            :<div style={{display:'flex',flexDirection:'column',gap:8}}>
              {reviews.map(r=>(
                <RCard key={r.id} r={r} items={items} isE={eRevId===r.id}
                  onTogE={()=>setERevId(eRevId===r.id?null:r.id)}
                  onUpd={u=>setReviews(p=>p.map(x=>x.id===r.id?{...x,...u}:x))}
                  onDel={()=>setReviews(p=>p.filter(x=>x.id!==r.id))}
                  onToss={()=>{setTRev(r);setTDate(todayKey())}}
                />
              ))}
            </div>
          }
        </div>
      )}

      {/* ══════════════ MASTER TAB ══════════════ */}
      {tab==='ms'&&(
        <div style={{padding:'14px 14px 100px'}}>
          <div style={{fontSize:11,color:'#2A2A4A',marginBottom:12}}>教材・生活イベントを管理します</div>
          <div style={{display:'flex',flexDirection:'column',gap:8,marginBottom:12}}>
            {items.map(item=>(
              <div key={item.id} style={{display:'flex',alignItems:'center',gap:10,background:'#111118',borderRadius:12,padding:'12px',border:'1px solid #1C1C2A'}}>
                <div style={{width:30,height:30,borderRadius:7,background:`${item.color}20`,border:`1px solid ${item.color}50`,display:'flex',alignItems:'center',justifyContent:'center',fontSize:11,fontWeight:700,color:item.color,flexShrink:0}}>{item.name[0]}</div>
                <div style={{flex:1,fontSize:13,fontWeight:600}}>{item.name}</div>
                <div style={{width:12,height:12,borderRadius:'50%',background:item.color,flexShrink:0}}/>
                <button onClick={()=>{setMName(item.name);setMColor(item.color);setMModal(item)}} className="t" style={{background:'#1A1A28',border:'1px solid #2A2A3A',color:'#666',fontSize:11,padding:'5px 10px',borderRadius:7}}>編集</button>
                <button onClick={()=>setItems(p=>p.filter(i=>i.id!==item.id))} className="t" style={{background:'#1A0808',border:'1px solid #3A1515',color:'#FF6B6B',fontSize:11,padding:'5px 8px',borderRadius:7}}>削除</button>
              </div>
            ))}
          </div>
          <button onClick={()=>{setMName('');setMColor('#A29BFE');setMModal('new')}} className="t"
            style={{width:'100%',background:'#0E0E1F',border:'1.5px dashed #3A3A5A',color:'#A29BFE',fontWeight:700,fontSize:13,padding:14,borderRadius:12}}>＋ 項目を追加</button>
        </div>
      )}

      {/* ══════════════ カレンダーモーダル ══════════════ */}
      {calOpen&&<CalModal date={date} onSelect={d=>{setDate(d);setSel(null);setPlacing(null);setCalOpen(false)}} onClose={()=>setCalOpen(false)}/>}

      {/* ══════════════ クイック登録展開 ══════════════ */}
      {qOpen&&(
        <>
          <div onClick={()=>{setQOpen(false);setQItem(null);setQRange('');}} style={{position:'fixed',inset:0,background:'#000B',zIndex:450}}/>
          <div style={{position:'fixed',bottom:0,left:0,right:0,zIndex:500,background:'#0F0F1E',borderRadius:'22px 22px 0 0',borderTop:'1px solid #2A2A50',padding:'20px 16px 40px',maxHeight:'85vh',overflowY:'auto',animation:'slideUp .22s ease'}}>
            <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:18}}>
              <div>
                <div style={{fontSize:16,fontWeight:700}}>⚡ 復習を登録</div>
                <div style={{fontSize:10,color:'#3A3A5A',marginTop:2}}>今日 {today} · 星1でスタート</div>
              </div>
              <button onClick={()=>{setQOpen(false);setQItem(null);setQRange('');}} style={{background:'none',border:'none',color:'#444',fontSize:22}}>×</button>
            </div>
            <div style={{fontSize:10,color:'#3A3A5A',fontFamily:'Space Mono,monospace',marginBottom:8,letterSpacing:'.08em'}}>教材を選択</div>
            <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:8,marginBottom:16}}>
              {items.map(item=>{
                const isSel2=qItem?.id===item.id;
                return (
                  <button key={item.id} onClick={()=>setQItem(isSel2?null:item)} className="t"
                    style={{background:isSel2?`${item.color}30`:`${item.color}12`,border:`1.5px solid ${isSel2?item.color:item.color+'40'}`,borderRadius:12,padding:'13px 12px',textAlign:'left',color:'#E0E0EE',boxShadow:isSel2?`0 0 10px ${item.color}50`:'none'}}>
                    <div style={{fontSize:14,fontWeight:700,marginBottom:4,color:isSel2?item.color:'#C0C0D0'}}>{item.name}</div>
                    <div style={{width:20,height:3,borderRadius:2,background:item.color}}/>
                  </button>
                );
              })}
            </div>
            {qItem&&(
              <div style={{background:`${qItem.color}15`,border:`1px solid ${qItem.color}40`,borderRadius:12,padding:'12px 14px',marginBottom:14}}>
                <div style={{fontSize:12,color:qItem.color,fontWeight:700,marginBottom:8}}>✓ {qItem.name}</div>
                <div style={{fontSize:10,color:'#3A3A5A',marginBottom:5}}>範囲・ページ数（任意）</div>
                <input value={qRange} onChange={e=>setQRange(e.target.value)} onKeyDown={e=>e.key==='Enter'&&qReg()}
                  placeholder="例: P.120〜135 / 大問3〜5" autoFocus
                  style={{width:'100%',background:'#1A1A2C',border:'1px solid #2A2A50',borderRadius:9,padding:'12px',color:'#E0E0EE',fontSize:14}}/>
              </div>
            )}
            <button onClick={qReg} className="t"
              style={{width:'100%',background:qItem?qItem.color:'#2A2A3A',color:'#000',fontWeight:700,fontSize:15,padding:'15px',borderRadius:12,border:'none',opacity:qItem?1:0.4}}>
              登録する
            </button>
          </div>
        </>
      )}

      {/* ══════════════ ボトムシート ══════════════ */}
      {sheet&&(
        <>
          <div onClick={()=>setSheet(false)} style={{position:'fixed',inset:0,background:'#000A',zIndex:350}}/>
          <div style={{position:'fixed',bottom:0,left:0,right:0,zIndex:400,background:'#10101E',borderRadius:'18px 18px 0 0',borderTop:'1px solid #1C1C30',padding:'14px 14px 36px',maxHeight:'65vh',overflowY:'auto',animation:'slideUp .22s ease'}}>
            <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:12}}>
              <div style={{fontSize:13,fontWeight:700}}>
                <span style={{color:sheetCol==='plan'?'#74B9FF':'#55EFC4'}}>{sheetCol==='plan'?'📋 PLAN':'✅ DO'}</span> に追加
              </div>
              <button onClick={()=>setSheet(false)} style={{background:'none',border:'none',color:'#444',fontSize:18}}>×</button>
            </div>
            <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:8}}>
              {items.map(item=>(
                <button key={item.id} onClick={()=>{setPlacing(item);setSheet(false)}} className="t"
                  style={{background:`${item.color}16`,border:`1px solid ${item.color}40`,borderRadius:10,padding:'11px',textAlign:'left',color:'#E0E0EE'}}>
                  <div style={{fontSize:13,fontWeight:600,marginBottom:4}}>{item.name}</div>
                  <div style={{width:18,height:3,borderRadius:2,background:item.color}}/>
                </button>
              ))}
            </div>
          </div>
        </>
      )}

      {/* ══════════════ プリセット保存 ══════════════ */}
      {pModal==='save'&&(
        <div onClick={()=>setPModal(null)} style={{position:'fixed',inset:0,background:'#000C',zIndex:600,display:'flex',alignItems:'flex-end'}}>
          <div onClick={e=>e.stopPropagation()} style={{background:'#10101E',borderRadius:'18px 18px 0 0',padding:'20px 14px 36px',width:'100%',border:'1px solid #1C1C30'}}>
            <div style={{fontSize:14,fontWeight:700,marginBottom:4}}>💾 PLANをプリセット保存</div>
            <div style={{fontSize:11,color:'#555',marginBottom:14}}>{date} の PLAN（{gd(date).plan.length}件）を保存</div>
            <div style={{fontSize:10,color:'#3A3A5A',marginBottom:4}}>プリセット名</div>
            <input value={pName} onChange={e=>setPName(e.target.value)} placeholder="例: 平日パターン、受験直前" autoFocus
              style={{width:'100%',background:'#1A1A28',border:'1px solid #2A2A3A',borderRadius:8,padding:'11px',color:'#E0E0EE',fontSize:14,marginBottom:18}}/>
            <div style={{display:'flex',gap:8}}>
              <button onClick={()=>setPModal(null)} className="t" style={{flex:1,background:'#1A1A28',border:'1px solid #2A2A3A',color:'#777',fontWeight:600,fontSize:13,padding:12,borderRadius:10}}>キャンセル</button>
              <button onClick={savePreset} className="t" style={{flex:1,background:'#A29BFE',color:'#000',fontWeight:700,fontSize:13,padding:12,borderRadius:10,border:'none',opacity:pName.trim()?1:0.4}}>保存</button>
            </div>
          </div>
        </div>
      )}

      {/* ══════════════ プリセット読込 ══════════════ */}
      {pModal==='load'&&(
        <div onClick={()=>setPModal(null)} style={{position:'fixed',inset:0,background:'#000C',zIndex:600,display:'flex',alignItems:'flex-end'}}>
          <div onClick={e=>e.stopPropagation()} style={{background:'#10101E',borderRadius:'18px 18px 0 0',padding:'20px 14px 36px',width:'100%',border:'1px solid #1C1C30',maxHeight:'75vh',overflowY:'auto'}}>
            <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:14}}>
              <div style={{fontSize:14,fontWeight:700}}>📂 プリセットを読み込む</div>
              <button onClick={()=>setPModal(null)} style={{background:'none',border:'none',color:'#444',fontSize:18}}>×</button>
            </div>
            {presets.length===0
              ?<div style={{textAlign:'center',padding:'30px',color:'#2A2A3A',fontSize:13}}>保存されたプリセットはありません</div>
              :<div style={{display:'flex',flexDirection:'column',gap:8}}>
                {presets.map(p=>(
                  <div key={p.id} style={{display:'flex',alignItems:'center',gap:10,background:'#1A1A28',borderRadius:10,padding:'12px 14px',border:'1px solid #2A2A3A'}}>
                    <div style={{flex:1}}>
                      <div style={{fontSize:13,fontWeight:700}}>{p.name}</div>
                      <div style={{fontSize:10,color:'#3A3A5A',marginTop:2,fontFamily:'Space Mono,monospace'}}>{p.blocks.length}件 · {new Date(p.createdAt).toLocaleDateString('ja')}</div>
                    </div>
                    <button onClick={()=>{if(window.confirm(`「${p.name}」を ${date} のPLANに流し込みます。\n現在のPLANは上書きされます。`)) loadPreset(p);}} className="t"
                      style={{background:'#A29BFE',color:'#000',fontWeight:700,fontSize:12,padding:'8px 14px',borderRadius:8,border:'none'}}>適用</button>
                    <button onClick={()=>setPresets(pp=>pp.filter(x=>x.id!==p.id))} className="t"
                      style={{background:'#1A0808',border:'1px solid #3A1515',color:'#FF6B6B',fontSize:12,padding:'8px 10px',borderRadius:8}}>削除</button>
                  </div>
                ))}
              </div>
            }
          </div>
        </div>
      )}

      {/* ══════════════ マイ項目モーダル ══════════════ */}
      {mModal&&(
        <div onClick={()=>setMModal(null)} style={{position:'fixed',inset:0,background:'#000C',zIndex:600,display:'flex',alignItems:'flex-end'}}>
          <div onClick={e=>e.stopPropagation()} style={{background:'#10101E',borderRadius:'18px 18px 0 0',padding:'20px 14px 36px',width:'100%',border:'1px solid #1C1C30'}}>
            <div style={{fontSize:14,fontWeight:700,marginBottom:14}}>{mModal==='new'?'項目を追加':'項目を編集'}</div>
            <div style={{fontSize:10,color:'#3A3A5A',marginBottom:4}}>名前</div>
            <input value={mName} onChange={e=>setMName(e.target.value)} placeholder="教材名・イベント名"
              style={{width:'100%',background:'#1A1A28',border:'1px solid #2A2A3A',borderRadius:8,padding:'10px',color:'#E0E0EE',fontSize:13,marginBottom:12}}/>
            <div style={{fontSize:10,color:'#3A3A5A',marginBottom:6}}>カラー</div>
            <div style={{display:'flex',flexWrap:'wrap',gap:6,marginBottom:18}}>
              {COLS.map(c=><button key={c} onClick={()=>setMColor(c)} style={{width:26,height:26,borderRadius:'50%',background:c,border:'none',outline:mColor===c?'2.5px solid #E0E0EE':'2.5px solid transparent',outlineOffset:2}}/>)}
            </div>
            <div style={{display:'flex',gap:8}}>
              <button onClick={()=>setMModal(null)} className="t" style={{flex:1,background:'#1A1A28',border:'1px solid #2A2A3A',color:'#777',fontWeight:600,fontSize:13,padding:12,borderRadius:10}}>キャンセル</button>
              <button onClick={()=>{if(!mName.trim())return;if(mModal==='new')setItems(p=>[...p,{id:uid(),name:mName.trim(),color:mColor}]);else setItems(p=>p.map(i=>i.id===mModal.id?{...i,name:mName.trim(),color:mColor}:i));setMModal(null);}} className="t"
                style={{flex:1,background:mColor,color:'#000',fontWeight:700,fontSize:13,padding:12,borderRadius:10,border:'none',opacity:mName.trim()?1:0.4}}>{mModal==='new'?'追加':'保存'}</button>
            </div>
          </div>
        </div>
      )}

      {/* ══════════════ トスモーダル ══════════════ */}
      {tRev&&(
        <div onClick={()=>setTRev(null)} style={{position:'fixed',inset:0,background:'#000C',zIndex:600,display:'flex',alignItems:'flex-end'}}>
          <div onClick={e=>e.stopPropagation()} style={{background:'#10101E',borderRadius:'18px 18px 0 0',padding:'20px 14px 36px',width:'100%',border:'1px solid #1C1C30'}}>
            <div style={{fontSize:14,fontWeight:700,marginBottom:4}}>📅 PLANへトス</div>
            <div style={{fontSize:12,color:'#555',marginBottom:14}}>「{tRev.itemName}{tRev.range?` ${tRev.range}`:''}」を追加します</div>
            <div style={{fontSize:10,color:'#3A3A5A',marginBottom:4}}>日付</div>
            <input type="date" value={tDate} onChange={e=>setTDate(e.target.value)}
              style={{width:'100%',background:'#1A1A28',border:'1px solid #2A2A3A',borderRadius:8,padding:'10px',color:'#E0E0EE',fontSize:13,marginBottom:18}}/>
            <div style={{display:'flex',gap:8}}>
              <button onClick={()=>setTRev(null)} className="t" style={{flex:1,background:'#1A1A28',border:'1px solid #2A2A3A',color:'#777',fontWeight:600,fontSize:13,padding:12,borderRadius:10}}>キャンセル</button>
              <button onClick={()=>{const item=items.find(i=>i.name===tRev.itemName)||{id:uid(),name:tRev.itemName,color:'#A29BFE'};addB(tDate,'plan',{id:uid(),itemId:item.id,itemName:item.name+(tRev.range?` ${tRev.range}`:''),color:item.color,startMin:8*60,endMin:9*60,note:tRev.range});setTRev(null);}} className="t"
                style={{flex:1,background:'#A29BFE',color:'#000',fontWeight:700,fontSize:13,padding:12,borderRadius:10,border:'none'}}>トス</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function TBlk({ b, sel, onTap }) {
  const top=(b.startMin/SM)*SH, h=Math.max(SH,((b.endMin-b.startMin)/SM)*SH);
  return (
    <div onClick={onTap} style={{position:'absolute',top,left:1,right:1,height:h,background:sel?b.color:`${b.color}C0`,borderRadius:4,border:sel?`2px solid ${b.color}`:`1px solid ${b.color}60`,overflow:'hidden',cursor:'pointer',boxShadow:sel?`0 0 10px ${b.color}50`:'none',padding:'1px 3px',display:'flex',flexDirection:'column',userSelect:'none',zIndex:sel?10:2}}>
      {h>=18&&<div style={{fontSize:8,fontWeight:700,color:'#000',lineHeight:1.3,overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}}>{b.itemName}</div>}
      {h>=30&&b.note&&<div style={{fontSize:7,color:'#0007',overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}}>{b.note}</div>}
    </div>
  );
}

function RCard({ r, items, isE, onTogE, onUpd, onDel, onToss }) {
  const [ln, setLn] = useState(r.itemName);
  const [lr, setLr] = useState(r.range);
  useEffect(()=>{ setLn(r.itemName); },[r.itemName]);
  useEffect(()=>{ setLr(r.range); },[r.range]);
  const item=items.find(i=>i.name===r.itemName), color=item?.color||'#A29BFE';
  return (
    <div style={{background:'#0F0F1A',borderRadius:11,border:'1px solid #1A1A28',overflow:'hidden'}}>
      <div style={{display:'flex',alignItems:'center',gap:8,padding:'10px 12px'}}>
        <div style={{width:3,alignSelf:'stretch',borderRadius:2,background:color,flexShrink:0}}/>
        {isE?(
          <div style={{flex:1,display:'flex',flexDirection:'column',gap:5}}>
            <input value={ln} onChange={e=>setLn(e.target.value)} style={{background:'#1A1A28',border:'1px solid #2A2A3A',borderRadius:6,padding:'6px 8px',color:'#E0E0EE',fontSize:12}}/>
            <input value={lr} onChange={e=>setLr(e.target.value)} placeholder="範囲" style={{background:'#1A1A28',border:'1px solid #2A2A3A',borderRadius:6,padding:'6px 8px',color:'#E0E0EE',fontSize:11}}/>
            <div style={{display:'flex',gap:5}}>
              <button onClick={onTogE} style={{flex:1,background:'#1A1A28',border:'1px solid #2A2A3A',color:'#666',fontSize:11,padding:'5px',borderRadius:6}}>キャンセル</button>
              <button onClick={()=>{onUpd({itemName:ln,range:lr});onTogE()}} style={{flex:1,background:color,color:'#000',fontWeight:700,fontSize:11,padding:'5px',borderRadius:6,border:'none'}}>保存</button>
            </div>
          </div>
        ):(
          <>
            <div style={{flex:1,minWidth:0}}>
              <div style={{fontSize:13,fontWeight:600,color:'#C0C0D0',overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}}>{r.itemName}</div>
              <div style={{fontSize:10,color:'#333',marginTop:2}}>
                {r.range&&<span style={{color:'#555'}}>{r.range} · </span>}
                <span style={{fontFamily:'Space Mono,monospace'}}>{r.date}</span>
              </div>
            </div>
            <div style={{display:'flex',gap:1,flexShrink:0}}>
              {[1,2,3,4,5].map(n=>(
                <button key={n} onClick={()=>onUpd({stars:n})} style={{background:'none',border:'none',fontSize:14,color:n<=r.stars?'#FECA57':'#222235',padding:'0 1px',lineHeight:1}}>★</button>
              ))}
            </div>
            <button onClick={onToss} style={{background:'none',border:'none',color:'#2A2A4A',fontSize:14,padding:'0 2px'}}>📅</button>
            <button onClick={onTogE} style={{background:'none',border:'none',color:'#2A2A4A',fontSize:13,padding:'0 2px'}}>✎</button>
            <button onClick={onDel} style={{background:'none',border:'none',color:'#2A1A1A',fontSize:13,padding:'0 2px'}}
              onMouseEnter={e=>e.currentTarget.style.color='#FF6B6B'}
              onMouseLeave={e=>e.currentTarget.style.color='#2A1A1A'}>✕</button>
          </>
        )}
      </div>
    </div>
  );
}
