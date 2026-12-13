import {useEffect,useRef,useState} from 'react';
import {io} from 'socket.io-client';
const SERVER=import.meta.env.VITE_SERVER_URL||'http://localhost:4000';
export const SERVER_URL=SERVER;
const rtcConfig=()=>{const s=[{urls:(import.meta.env.VITE_STUN_URLS||'stun:stun.l.google.com:19302').split(',')}];
 if(import.meta.env.VITE_TURN_URL)s.push({urls:import.meta.env.VITE_TURN_URL,username:import.meta.env.VITE_TURN_USER,credential:import.meta.env.VITE_TURN_CRED});
 return {iceServers:s};};
const mediaError=e=>({NotAllowedError:'Camera or mic access is blocked. Allow it in your browser settings, then try again.',NotFoundError:'No camera or microphone found. Connect one, then try again.',NotReadableError:'Another app is using your camera or mic. Close it, then try again.'}[e.name]||'Could not access your camera or mic.');

export function useRando({mode,interests,nick,lang,sameLang,onCue}){
 const [status,setStatus]=useState('starting');
 const [error,setError]=useState('');
 const [notice,setNotice]=useState('');
 const [peer,setPeer]=useState(null);
 const [msgs,setMsgs]=useState([]);
 const [typing,setTyping]=useState(false);
 const [quality,setQuality]=useState('good');
 const [local,setLocal]=useState(null);
 const [remote,setRemote]=useState(null);
 const r=useRef({facing:'user'}).current;

 const closePc=()=>{r.pc?.close();r.pc=null;clearInterval(r.q);setRemote(null);};
 const makePc=(initiator)=>{
  const pc=new RTCPeerConnection(rtcConfig());r.pc=pc;
  r.stream?.getTracks().forEach(t=>pc.addTrack(t,r.stream));
  pc.ontrack=e=>setRemote(e.streams[0]);
  pc.onicecandidate=e=>e.candidate&&r.sock.emit('signal',{to:r.peerId,data:{ice:e.candidate}});
  pc.onconnectionstatechange=()=>{if(pc.connectionState==='failed'&&initiator)pc.restartIce();};
  if(initiator)pc.onnegotiationneeded=async()=>{
   await pc.setLocalDescription(await pc.createOffer());
   r.sock.emit('signal',{to:r.peerId,data:{sdp:pc.localDescription}});};
  r.q=setInterval(async()=>{ // connection quality from RTT + packet loss
   let rtt=0,lost=0,got=0;
   (await pc.getStats()).forEach(s=>{
    if(s.type==='candidate-pair'&&s.state==='succeeded'&&s.currentRoundTripTime!=null)rtt=s.currentRoundTripTime;
    if(s.type==='inbound-rtp'){lost+=s.packetsLost||0;got+=s.packetsReceived||0;}});
   const lr=lost/Math.max(1,lost+got);
   setQuality(rtt>.4||lr>.08?'poor':rtt>.2||lr>.03?'average':'good');},3000);
 };

 useEffect(()=>{
  let dead=false;
  (async()=>{
   try{
    if(mode!=='text'){
     r.stream=await navigator.mediaDevices.getUserMedia({audio:true,video:mode==='video'?{facingMode:'user'}:false});
     setLocal(r.stream);}
   }catch(e){setError(mediaError(e));setStatus('error');return;}
   if(dead){r.stream?.getTracks().forEach(t=>t.stop());return;}
   const sock=io(SERVER,{reconnection:true});r.sock=sock;
   sock.on('connect',()=>{closePc();r.peerId=null;setPeer(null);setMsgs([]);setStatus('searching');
    sock.emit('join',{mode,interests,nick,lang,sameLang});});
   sock.io.on('reconnect_attempt',()=>setStatus('reconnecting'));
   sock.on('matched',({peerId,nick,initiator,shared})=>{
    closePc();r.peerId=peerId;setPeer({nick,shared});setMsgs([]);setStatus('connected');onCue('match');
    if(mode!=='text')makePc(initiator);});
   sock.on('peer-left',()=>{closePc();r.peerId=null;setTyping(false);setStatus('left');onCue('left');});
   sock.on('signal',async({from,data})=>{
    const pc=r.pc;if(!pc||from!==r.peerId)return;
    if(data.sdp){await pc.setRemoteDescription(data.sdp);
     if(data.sdp.type==='offer'){await pc.setLocalDescription(await pc.createAnswer());
      sock.emit('signal',{to:from,data:{sdp:pc.localDescription}});}}
    else if(data.ice){try{await pc.addIceCandidate(data.ice);}catch{}}});
   sock.on('chat',m=>setMsgs(x=>[...x,{...m,me:false}]));
   sock.on('typing',setTyping);
   sock.on('notice',n=>{setNotice(n);setTimeout(()=>setNotice(''),2500);});
  })();
  return()=>{dead=true;closePc();r.sock?.disconnect();r.stream?.getTracks().forEach(t=>t.stop());};
 },[]);

 const next=()=>{closePc();r.peerId=null;setPeer(null);setMsgs([]);setTyping(false);setStatus('searching');r.sock?.emit('next');};
 return {status,error,notice,peer,msgs,typing,quality,local,remote,next,
  send:(text)=>{if(!r.peerId||!text.trim())return;r.sock.emit('chat',text);setMsgs(x=>[...x,{text,t:Date.now(),me:true}]);},
  typingNow:(v)=>r.sock?.emit('typing',v),
  report:(reason)=>{r.sock.emit('report',reason);next();},
  flipCam:async()=>{
   r.facing=r.facing==='user'?'environment':'user';
   try{const s=await navigator.mediaDevices.getUserMedia({video:{facingMode:r.facing}});const t=s.getVideoTracks()[0];
    r.pc?.getSenders().find(x=>x.track?.kind==='video')?.replaceTrack(t);
    r.stream.getVideoTracks().forEach(o=>{o.stop();r.stream.removeTrack(o);});r.stream.addTrack(t);
    setLocal(new MediaStream(r.stream.getTracks()));}catch{}}};
}
