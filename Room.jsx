import {useEffect,useRef,useState} from 'react';
import {motion,AnimatePresence} from 'framer-motion';
import {useRando} from './useRando';
import {t} from './i18n';

const ICE=["What's your favorite movie?","Best place you've been to?","Cricket or football?","What are you building lately?"];
const EMO=['😀','😂','😍','🙌','🔥','👍','🤔','😎'];
const REASONS=['nudity','harassment','spam','other'];
const beep=(f)=>{try{const c=new AudioContext(),o=c.createOscillator(),g=c.createGain();o.frequency.value=f;g.gain.value=.05;o.connect(g);g.connect(c.destination);o.start();o.stop(c.currentTime+.15);}catch{}};
const Q={good:'bg-emerald-400',average:'bg-amber-400',poor:'bg-red-500'};

function Media({stream,muted,className,mirror,elRef}){
 const ref=useRef();
 useEffect(()=>{const el=ref.current;if(el){el.srcObject=stream;if(elRef)elRef.current=el;}},[stream]);
 return <video ref={ref} autoPlay playsInline muted={muted} className={className} style={mirror?{transform:'scaleX(-1)'}:undefined}/>;
}

export default function Room({mode,settings,onExit}){
 const {lang}=settings;
 const R=useRando({...settings,mode,onCue:k=>{beep(k==='match'?660:330);navigator.vibrate?.(k==='match'?30:[20,40,20]);}});
 const [chat,setChat]=useState(mode==='text');
 const [text,setText]=useState('');
 const [mic,setMic]=useState(true),[cam,setCam]=useState(true),[mirror,setMirror]=useState(true);
 const [reveal,setReveal]=useState(!settings.blur),[report,setReport]=useState(false);
 const [outs,setOuts]=useState([]),[secs,setSecs]=useState(0);
 const box=useRef(),remoteEl=useRef(),endRef=useRef(),tt=useRef();
 const on=R.status==='connected';

 const tog=k=>{R.local?.getTracks().filter(x=>x.kind===k).forEach(x=>x.enabled=!x.enabled);k==='audio'?setMic(m=>!m):setCam(c=>!c);};
 useEffect(()=>{setReveal(!settings.blur);setSecs(0);if(!on)return;const i=setInterval(()=>setSecs(s=>s+1),1000);return()=>clearInterval(i);},[R.peer,on]);
 useEffect(()=>{endRef.current?.scrollIntoView({behavior:'smooth'});},[R.msgs,R.typing]);
 useEffect(()=>{if(R.local)navigator.mediaDevices.enumerateDevices().then(d=>setOuts(d.filter(x=>x.kind==='audiooutput')));},[R.local]);
 useEffect(()=>{
  const h=e=>{if(e.target.tagName==='INPUT')return;const k=e.key.toLowerCase();
   if(k==='escape')onExit();else if(k===' '||k==='n'){e.preventDefault();R.next();}
   else if(k==='m'&&mode!=='text')tog('audio');else if(k==='v'&&mode==='video')tog('video');};
  addEventListener('keydown',h);return()=>removeEventListener('keydown',h);});

 const submit=e=>{e.preventDefault();R.send(text);R.typingNow(false);setText('');};
 const onType=v=>{setText(v);R.typingNow(true);clearTimeout(tt.current);tt.current=setTimeout(()=>R.typingNow(false),1200);};
 const mmss=`${String(secs/60|0).padStart(2,'0')}:${String(secs%60).padStart(2,'0')}`;
 const Btn=({onClick,children,label,off,accent})=><button aria-label={label} title={label} onClick={onClick}
  className={`btn !px-4 ${accent?'bg-emerald-500 text-white':off?'bg-red-500/90 text-white':'glass'}`}>{children}</button>;

 const status=R.status==='error'?R.error:R.status==='reconnecting'?'Reconnecting…':R.status==='left'?t(lang,'left'):!on?t(lang,'finding'):'';

 const panel=<div className={`flex flex-col glass ${mode==='text'?'h-full rounded-none sm:rounded-3xl':'rounded-t-3xl md:rounded-3xl h-full'} text-zinc-900 dark:text-zinc-100`}>
  <div className="flex-1 overflow-y-auto p-4 space-y-2">
   {on&&R.peer?.shared?.length>0&&<p className="text-xs text-center text-zinc-500">{t(lang,'shared')}: {R.peer.shared.join(', ')}</p>}
   {on&&R.msgs.length===0&&<div className="flex flex-wrap gap-2">{ICE.map(q=><button key={q} onClick={()=>R.send(q)} className="text-xs rounded-full border border-emerald-500/40 px-3 py-1 hover:bg-emerald-500/10">{q}</button>)}</div>}
   {R.msgs.map((m,i)=><div key={i} className={`flex ${m.me?'justify-end':''}`}><div className={`max-w-[80%] rounded-2xl px-3 py-2 text-sm ${m.me?'bg-emerald-500 text-white':'bg-zinc-200 dark:bg-zinc-800'}`}>{m.text}<div className="text-[10px] opacity-60 mt-0.5">{new Date(m.t).toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'})}</div></div></div>)}
   {R.typing&&<p className="text-xs text-zinc-500">…</p>}<div ref={endRef}/>
  </div>
  <div className="px-3 flex gap-1 overflow-x-auto">{EMO.map(e=><button key={e} onClick={()=>onType(text+e)} className="text-xl">{e}</button>)}</div>
  <form onSubmit={submit} className="p-3 flex gap-2"><input disabled={!on} value={text} onChange={e=>onType(e.target.value)} placeholder={t(lang,'msg')} maxLength={500} className="flex-1 rounded-2xl bg-zinc-200/70 dark:bg-zinc-800 px-4 py-3 text-sm outline-none"/><button disabled={!on} className="btn bg-emerald-500 text-white !px-4">➤</button></form>
 </div>;

 return <div ref={box} className="fixed inset-0 bg-zinc-950 text-white overflow-hidden">
  {mode==='video'&&<Media elRef={remoteEl} stream={R.remote} className={`absolute inset-0 w-full h-full object-cover transition duration-500 ${reveal?'':'blur-3xl'}`}/>}
  {mode==='audio'&&<>
   <Media elRef={remoteEl} stream={R.remote} className="absolute w-0 h-0"/>
   <div className="absolute inset-0 flex items-center justify-center gap-8">
    {[['You',mic],[R.peer?.nick||'…',on]].map(([n,live],i)=><div key={i} className="text-center">
     <div className="relative w-28 h-28 sm:w-36 sm:h-36 rounded-full bg-emerald-500/20 flex items-center justify-center text-4xl">
      {live&&<span className="absolute inset-0 rounded-full bg-emerald-500/30 animate-ping"/>}{i?'🙂':'🎙️'}</div>
     <p className="mt-3 text-sm text-zinc-300">{n}</p></div>)}
   </div>
   <p className="absolute top-20 w-full text-center text-3xl font-bold tabular-nums">{on?mmss:''}</p></>}
  {mode==='text'&&<div className="absolute inset-0 sm:p-6 pb-24 max-w-xl mx-auto">{panel}</div>}

  <div className="absolute top-0 inset-x-0 p-4 flex items-center justify-between pt-[max(1rem,env(safe-area-inset-top))]">
   <div className="glass rounded-full px-4 py-2 text-sm flex items-center gap-2 text-zinc-900 dark:text-zinc-100">
    {on?<><span className={`w-2 h-2 rounded-full ${Q[R.quality]}`} title={R.quality}/>{R.peer?.nick}{mode==='video'&&<span className="tabular-nums text-zinc-500">{mmss}</span>}</>:'Rando'}
    {R.notice&&<span className="text-amber-500">· {R.notice}</span>}</div>
   <div className="flex gap-2">
    {on&&<button onClick={()=>setReport(true)} className="glass btn !py-2 text-zinc-900 dark:text-zinc-100 text-sm">{t(lang,'report')}</button>}
    {mode==='video'&&<button aria-label="Fullscreen" onClick={()=>document.fullscreenElement?document.exitFullscreen():box.current.requestFullscreen()} className="glass btn !py-2 text-zinc-900 dark:text-zinc-100">⛶</button>}
   </div>
  </div>

  <AnimatePresence>{status&&mode!=='text'&&<motion.div key={status} initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}} className="absolute inset-0 flex flex-col items-center justify-center gap-4 bg-zinc-950/70 text-center px-8">
   {R.status==='searching'||R.status==='starting'?<div className="w-14 h-14 rounded-full border-4 border-emerald-500/30 border-t-emerald-500 animate-spin"/>:null}
   <p className="text-lg">{status}</p>
   {R.status==='left'&&<button onClick={R.next} className="btn bg-emerald-500">{t(lang,'findNext')}</button>}
   {R.status==='error'&&<button onClick={onExit} className="btn bg-emerald-500">OK</button>}</motion.div>}</AnimatePresence>
  {mode==='text'&&status&&<p className="absolute top-16 inset-x-0 text-center text-sm text-zinc-300">{status} {R.status==='left'&&<button onClick={R.next} className="underline">{t(lang,'findNext')}</button>}</p>}

  {mode==='video'&&R.local&&<motion.div drag dragConstraints={box} dragMomentum={false} className="absolute bottom-28 right-4 w-28 sm:w-40 aspect-[3/4] rounded-2xl overflow-hidden shadow-2xl border border-white/20 cursor-grab">
   <Media stream={R.local} muted mirror={mirror} className={`w-full h-full object-cover ${cam?'':'opacity-0'}`}/></motion.div>}
  {mode==='video'&&on&&!reveal&&<button onClick={()=>setReveal(true)} className="absolute top-1/2 inset-x-0 mx-auto w-fit glass btn text-zinc-900 dark:text-zinc-100">{t(lang,'tap')}</button>}

  <AnimatePresence>{chat&&mode!=='text'&&<motion.div initial={{opacity:0,y:40}} animate={{opacity:1,y:0}} exit={{opacity:0,y:40}} className="absolute z-10 bottom-0 inset-x-0 h-[55vh] md:inset-x-auto md:right-4 md:top-16 md:bottom-28 md:w-80 md:h-auto">{panel}</motion.div>}</AnimatePresence>

  <div className="absolute bottom-0 inset-x-0 flex justify-center pb-[max(1.25rem,env(safe-area-inset-bottom))] z-20">
   <div className="glass rounded-3xl p-2 flex gap-2 flex-wrap justify-center text-zinc-900 dark:text-zinc-100">
    {mode!=='text'&&<Btn label="Mute (M)" off={!mic} onClick={()=>tog('audio')}>{mic?'🎙️':'🔇'}</Btn>}
    {mode==='video'&&<><Btn label="Camera (V)" off={!cam} onClick={()=>tog('video')}>{cam?'📷':'🚫'}</Btn>
     <Btn label="Switch camera" onClick={R.flipCam}>🔄</Btn><Btn label="Mirror" onClick={()=>setMirror(!mirror)}>🪞</Btn></>}
    <Btn label="Next (N)" accent onClick={R.next}>{t(lang,'next')}</Btn>
    <Btn label="Stop (Esc)" onClick={onExit}>{t(lang,'stop')}</Btn>
    {mode!=='text'&&<Btn label="Chat" onClick={()=>setChat(!chat)}>💬</Btn>}
    {mode!=='text'&&outs.length>1&&<select aria-label="Speaker" onChange={e=>remoteEl.current?.setSinkId?.(e.target.value)} className="rounded-2xl bg-transparent text-xs px-2 max-w-[7rem]">{outs.map(d=><option key={d.deviceId} value={d.deviceId}>{d.label||'Speaker'}</option>)}</select>}
   </div>
  </div>

  <AnimatePresence>{report&&<motion.div initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}} className="absolute inset-0 z-30 bg-black/60 flex items-center justify-center p-5" onClick={()=>setReport(false)}>
   <div className="bg-white dark:bg-zinc-900 text-zinc-900 dark:text-zinc-100 rounded-3xl p-5 w-full max-w-xs space-y-2" onClick={e=>e.stopPropagation()}>
    {REASONS.map(x=><button key={x} className="btn w-full bg-zinc-100 dark:bg-zinc-800 capitalize" onClick={()=>{setReport(false);R.report(x);}}>{x}</button>)}</div></motion.div>}</AnimatePresence>
 </div>;
}
