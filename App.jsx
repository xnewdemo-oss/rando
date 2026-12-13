import {useEffect,useState} from 'react';
import {motion,AnimatePresence} from 'framer-motion';
import Room from './Room';
import {t} from './i18n';
import {SERVER_URL} from './useRando';

const A=['Silent','Cosmic','Mellow','Swift','Quiet','Brave','Lunar'],B=['Fox','Otter','Panda','Falcon','Koala','Tiger','Heron'];
const makeNick=()=>A[Math.random()*A.length|0]+B[Math.random()*B.length|0]+(10+Math.random()*90|0);
const MODES=[['video','🎥'],['audio','🎙️'],['text','💬']];

export default function App(){
 const [dark,setDark]=useState(matchMedia('(prefers-color-scheme: dark)').matches);
 const [lang,setLang]=useState(navigator.language.startsWith('hi')?'hi':'en');
 const [mode,setMode]=useState('video');
 const [room,setRoom]=useState(false);
 const [tags,setTags]=useState([]);const [tag,setTag]=useState('');
 const [sameLang,setSameLang]=useState(false);const [blur,setBlur]=useState(true);
 const [ok,setOk]=useState(()=>localStorage.getItem('rando-ok')==='1');
 const [online,setOnline]=useState(null);
 const [nick]=useState(makeNick);
 useEffect(()=>{document.documentElement.classList.toggle('dark',dark);},[dark]);
 useEffect(()=>{if(room)return;const g=()=>fetch(SERVER_URL+'/online').then(r=>r.json()).then(d=>setOnline(d.online)).catch(()=>{});g();const i=setInterval(g,10000);return()=>clearInterval(i);},[room]);

 if(room)return <Room mode={mode} onExit={()=>setRoom(false)} settings={{interests:tags,nick,lang,sameLang,blur}}/>;
 const addTag=e=>{if(e.key==='Enter'&&tag.trim()){setTags([...new Set([...tags,tag.trim().toLowerCase()])].slice(0,8));setTag('');}};
 return <main className="min-h-screen flex flex-col items-center justify-center px-5 py-10">
  <div className="fixed top-4 right-4 flex gap-2">
   <button className="glass btn !py-2" onClick={()=>setLang(lang==='en'?'hi':'en')}>{lang==='en'?'हिं':'EN'}</button>
   <button className="glass btn !py-2" aria-label="Toggle theme" onClick={()=>setDark(!dark)}>{dark?'☀️':'🌙'}</button>
  </div>
  <motion.div initial={{opacity:0,y:12}} animate={{opacity:1,y:0}} className="w-full max-w-md text-center">
   <h1 className="text-5xl font-extrabold tracking-tight">Rando<span className="text-emerald-500">.</span></h1>
   <p className="mt-2 text-zinc-500">{t(lang,'tagline')}</p>
   <div className="mt-8 grid grid-cols-3 gap-3">
    {MODES.map(([m,i])=><button key={m} onClick={()=>setMode(m)} className={`rounded-2xl p-5 border transition active:scale-95 ${mode===m?'border-emerald-500 bg-emerald-500/10 shadow-lg':'border-black/10 dark:border-white/10 bg-white dark:bg-zinc-900'}`}>
     <div className="text-3xl">{i}</div><div className="mt-2 text-sm font-semibold">{t(lang,m)}</div></button>)}
   </div>
   <div className="mt-5 rounded-2xl border border-black/10 dark:border-white/10 bg-white dark:bg-zinc-900 p-3 text-left">
    <div className="flex flex-wrap gap-2">
     {tags.map(x=><button key={x} onClick={()=>setTags(tags.filter(y=>y!==x))} className="rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 px-3 py-1 text-sm">{x} ×</button>)}
     <input value={tag} onChange={e=>setTag(e.target.value)} onKeyDown={addTag} placeholder={t(lang,'interests')} className="flex-1 min-w-[10rem] bg-transparent outline-none py-1 text-sm"/>
    </div>
   </div>
   <div className="mt-3 space-y-2 text-sm text-left text-zinc-500">
    <label className="flex gap-2 items-center"><input type="checkbox" checked={sameLang} onChange={e=>setSameLang(e.target.checked)}/>{t(lang,'same')}</label>
    {mode==='video'&&<label className="flex gap-2 items-center"><input type="checkbox" checked={blur} onChange={e=>setBlur(e.target.checked)}/>{t(lang,'blur')}</label>}
   </div>
   <button disabled={!ok} onClick={()=>setRoom(true)} className="btn w-full mt-6 bg-emerald-500 text-white text-lg shadow-lg shadow-emerald-500/30 disabled:opacity-40">{t(lang,'start')}</button>
   <p className="mt-4 text-sm text-zinc-500">{online!=null&&<><span className="inline-block w-2 h-2 rounded-full bg-emerald-500 mr-2"/>{online} {t(lang,'online')}</>}</p>
  </motion.div>
  <AnimatePresence>{!ok&&<motion.div initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}} className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-5">
   <div className="glass rounded-3xl p-6 max-w-sm text-center !bg-white dark:!bg-zinc-900">
    <p className="text-sm leading-relaxed">{t(lang,'rules')}</p>
    <button className="btn mt-5 w-full bg-emerald-500 text-white" onClick={()=>{localStorage.setItem('rando-ok','1');setOk(true);}}>{t(lang,'agree')}</button>
   </div></motion.div>}</AnimatePresence>
 </main>;
}
