/* VCS INTERVIEW DESK: reusable frontend for unlisted Sinner of the Month interviews.
   Configured per guest through window.VCS_INTERVIEW. Does not publish answers.
   Keeps the legacy Mr. Satan localStorage key so existing drafts survive. */
(function(){
'use strict';
const cfg=window.VCS_INTERVIEW;
if(!cfg || !Array.isArray(cfg.questions) || !cfg.questions.length)return;

const $=id=>document.getElementById(id);
const questions=cfg.questions.slice();
const allMode=cfg.mode!=='step';
const voiceEnabled=!!cfg.voice;
const key=cfg.storageKey||'vcs-interview-'+cfg.slug+'-v2';
const dbName='vcs-interview-private-audio-v2';
const databaseStore='recordings';
const textareas=new Map();
const controls=new Map();
let state=load();
let recorder=null,stream=null,recordIndex=-1,recordStarted=0,recordChunks=[];
let recordingTimer=null,dbPromise=null,saveTimeout=null;
let packageInFlight=false;
let reviewAudioUrls=[];
function clearReviewAudio(){for(const url of reviewAudioUrls)URL.revokeObjectURL(url);reviewAudioUrls=[];}
let audioBusy=false; // permission prompt, recorder finalization, or deletion

function pad(n){return String(n).padStart(2,'0');}
function humanBytes(n){return n>1048576?(n/1048576).toFixed(1)+' MB':Math.max(1,Math.round(n/1024))+' KB';}
function load(){
 const empty={step:0,answers:questions.map(()=>({text:'',audio:null}))};
 try{
   const raw=JSON.parse(localStorage.getItem(key)||'null');
   if(!raw)return empty;
   const source=Array.isArray(raw)?raw:raw.answers;
   if(Array.isArray(source))source.slice(0,questions.length).forEach((entry,i)=>{
     if(typeof entry==='string')empty.answers[i].text=entry;
     else if(entry && typeof entry==='object'){
       empty.answers[i].text=typeof entry.text==='string'?entry.text:'';
       empty.answers[i].audio=entry.audio&&typeof entry.audio==='object'?entry.audio:null;
     }
   });
   if(Number.isFinite(raw.step))empty.step=Math.min(questions.length-1,Math.max(0,raw.step));
   else if(Number.isFinite(raw.index))empty.step=Math.min(questions.length-1,Math.max(0,raw.index));
 }catch(err){console.warn('Interview draft could not be read.',err);}
 return empty;
}
function save(){
 clearTimeout(saveTimeout);
 try{
   localStorage.setItem(key,JSON.stringify(state));
   return true;
 }catch(err){
   const message=$('globalSaveStatus');
   if(message){message.textContent='Storage unavailable. Download a backup before leaving.';message.classList.add('error');}
   return false;
 }
}
function scheduleSave(){
 clearTimeout(saveTimeout);
 saveTimeout=setTimeout(()=>{save();setSavedLabels();updateProgress();},180);
}
function setSavedLabels(){
 document.querySelectorAll('.save-mark').forEach(el=>{
   if(!el.classList.contains('error'))el.textContent='Saved on this device';
 });
}
function updateProgress(){
 const done=state.answers.filter(a=>a.text.trim() || a.audio).length;
 $('progressText').textContent=pad(done)+' OF '+pad(questions.length)+' ANSWERED';
 $('progressFill').style.width=(done/questions.length*100)+'%';
 $('globalSaveStatus').textContent=done+' of '+questions.length+' answered · draft stored on this device';
}
function el(tag,cls,content){
 const node=document.createElement(tag);
 if(cls)node.className=cls;
 if(content!==undefined)node.textContent=content;
 return node;
}
function newQuestion(i){
 const section=el('section','question-block');
 section.id='question-'+pad(i+1);
 const num=el('div','q-number',pad(i+1));num.appendChild(el('small','', 'Question'));
 const content=el('div','q-copy');
 const label=el('label','',questions[i]);
 label.htmlFor='answer-'+pad(i+1);
 const textarea=el('textarea','answer-field');
 textarea.id=label.htmlFor;
 textarea.dataset.question=String(i);
 textarea.placeholder='Your answer goes here…';
 textarea.value=state.answers[i].text||'';
 textarea.setAttribute('autocomplete','off');
 textarea.setAttribute('spellcheck','true');
 textarea.addEventListener('input',()=>{
   state.answers[i].text=textarea.value;
   const status=content.querySelector('.save-mark');
   if(status)status.textContent='Saving…';
   scheduleSave();
 });
 textarea.addEventListener('blur',()=>{state.answers[i].text=textarea.value;save();setSavedLabels();updateProgress();});
 const status=el('div','save-mark','Saved on this device');
 content.appendChild(label);content.appendChild(textarea);content.appendChild(status);
 textareas.set(i,textarea);
 if(voiceEnabled)content.appendChild(voiceCard(i));
 section.appendChild(num);section.appendChild(content);
 return section;
}
function voiceCard(i){
 const wrap=el('section','voice-panel');
 wrap.appendChild(el('p','voice-title','Optional voice response'));
 wrap.appendChild(el('p','', 'Record, listen back, replace or delete. Audio stays on this device until you submit or export.'));
 const group=el('div','voice-controls');
 const record=el('button','button plain','Record voice');
 record.type='button';
 record.setAttribute('aria-label','Record voice for question '+(i+1));
 record.addEventListener('click',()=>{if(recorder && recorder.state==='recording'){if(recordIndex===i)stopRecord();return;}if(!audioBusy)startRecord(i);});
 const audio=el('audio','');audio.controls=true;audio.preload='metadata';audio.hidden=true;
 const remove=el('button','text-button','Delete recording');
 remove.type='button';remove.hidden=true;remove.setAttribute('aria-label','Delete recording for question '+(i+1));
 remove.addEventListener('click',()=>deleteRecord(i));
 const meta=el('span','record-status','No recording');meta.setAttribute('role','status');
 group.appendChild(record);group.appendChild(audio);group.appendChild(remove);group.appendChild(meta);
 wrap.appendChild(group);
 controls.set(i,{record,audio,remove,meta});
 updateVoice(i);
 return wrap;
}
async function openDb(){
 if(dbPromise)return dbPromise;
 dbPromise=new Promise((resolve,reject)=>{
   if(!('indexedDB' in window)){reject(new Error('Audio storage is unavailable.'));return;}
   const req=indexedDB.open(dbName,1);
   req.onupgradeneeded=()=>{if(!req.result.objectStoreNames.contains(databaseStore))req.result.createObjectStore(databaseStore);};
   req.onsuccess=()=>resolve(req.result);
   req.onerror=()=>reject(req.error||new Error('Cannot open audio storage.'));
 });
 return dbPromise;
}
function audioKey(i){return cfg.slug+':'+pad(i+1);}
async function storageAudio(type,i,value){
 const db=await openDb();
 return new Promise((resolve,reject)=>{
   const tx=db.transaction(databaseStore,type==='get'?'readonly':'readwrite');
   const st=tx.objectStore(databaseStore);
   const req=type==='get'?st.get(audioKey(i)):type==='put'?st.put(value,audioKey(i)):st.delete(audioKey(i));
   tx.oncomplete=()=>resolve(req.result||null);
   tx.onabort=()=>reject(tx.error||new Error('Audio storage transaction aborted.'));
   tx.onerror=()=>reject(tx.error||req.error);
 });
}
async function updateVoice(i){
 const c=controls.get(i);
 if(!c)return;
 c.record.textContent='Record voice';
 if(c.objectUrl){URL.revokeObjectURL(c.objectUrl);c.objectUrl=null;}
 c.audio.hidden=true;c.remove.hidden=true;
 c.audio.removeAttribute('src');
 c.meta.textContent=state.answers[i].audio?'Loading recorded answer…':'No recording';
 if(!state.answers[i].audio)return;
 try{
   const blob=await storageAudio('get',i);
   if(!blob){c.meta.textContent='Audio missing on this device. Delete or record again.';c.remove.hidden=false;return;}
   if(c.objectUrl){URL.revokeObjectURL(c.objectUrl);c.objectUrl=null;}
   c.objectUrl=URL.createObjectURL(blob);
   c.audio.src=c.objectUrl;c.audio.hidden=false;c.remove.hidden=false;
   c.record.textContent='Record again';
   c.meta.textContent='Saved · '+humanBytes(blob.size);
 }catch(err){c.meta.textContent='Audio storage unavailable; try again before submitting.';c.remove.hidden=false;}
}
function syncAudioControls(){
 for(const [i,c] of controls){c.record.disabled=audioBusy||(!!recorder&&recordIndex!==i);c.remove.disabled=audioBusy||!!recorder;}
 $('reviewInterview').disabled=audioBusy||!!recorder;
}
async function startRecord(i){
 if(audioBusy||recorder)return;
 if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia||!window.MediaRecorder){
   setVoiceStatus(i,'Voice recording is unavailable in this browser. Use written answers.');return;
 }
 audioBusy=true;syncAudioControls();setVoiceStatus(i,'Requesting microphone…');
 try{
   stream=await navigator.mediaDevices.getUserMedia({audio:true});
   const mime=['audio/webm;codecs=opus','audio/mp4','audio/webm','audio/ogg'].find(v=>MediaRecorder.isTypeSupported&&MediaRecorder.isTypeSupported(v));
   recorder=new MediaRecorder(stream,mime?{mimeType:mime}:undefined);
   recordChunks=[];recordIndex=i;recordStarted=Date.now();
   recorder.ondataavailable=e=>{if(e.data&&e.data.size)recordChunks.push(e.data);};
   recorder.onstop=finishRecord;
   recorder.onerror=()=>{clearInterval(recordingTimer);cleanupStream();audioBusy=false;syncAudioControls();setVoiceStatus(i,'Recording failed. Your previous answer is unchanged.');};
   recorder.start(300);
   audioBusy=false;syncAudioControls();
   const c=controls.get(i);
   c.record.textContent='Stop recording';
   setVoiceStatus(i,'Recording…');
   clearInterval(recordingTimer);
   recordingTimer=setInterval(()=>{const secs=Math.floor((Date.now()-recordStarted)/1000);setVoiceStatus(i,'Recording '+Math.floor(secs/60)+':'+pad(secs%60));},700);
 }catch(err){
   setVoiceStatus(i,err.name==='NotAllowedError'?'Microphone access not granted.':'Unable to start microphone.');
   cleanupStream();audioBusy=false;syncAudioControls();
 }
}
function stopRecord(){if(recorder&&recorder.state==='recording'){audioBusy=true;syncAudioControls();recorder.stop();}}
async function finishRecord(){
 clearInterval(recordingTimer);
 const i=recordIndex,type=(recorder&&recorder.mimeType)||'audio/webm';
 const durationMs=Math.max(0,Date.now()-recordStarted);
 const blob=new Blob(recordChunks,{type});
 cleanupStream();
 if(i<0||!blob.size){setVoiceStatus(i,'Nothing recorded.');audioBusy=false;syncAudioControls();return;}
 try{
   await storageAudio('put',i,blob);
   state.answers[i].audio={type:blob.type,size:blob.size,durationMs};
   save();updateProgress();
   await updateVoice(i);
 }catch(err){setVoiceStatus(i,'Could not save audio. Your previous recording is unchanged. Try again.');}
 finally{audioBusy=false;syncAudioControls();}
}
function cleanupStream(){
 if(stream){stream.getTracks().forEach(t=>t.stop());stream=null;}
 recorder=null;recordChunks=[];recordIndex=-1;
}
function setVoiceStatus(i,message){const c=controls.get(i);if(c)c.meta.textContent=message;}
async function deleteRecord(i){
 if(audioBusy||recorder)return;
 audioBusy=true;syncAudioControls();
 try{await storageAudio('delete',i);state.answers[i].audio=null;save();updateProgress();await updateVoice(i);}
 catch(err){setVoiceStatus(i,'Could not delete recording. Please try again.');}
 finally{audioBusy=false;syncAudioControls();}
}
function clearDisplayedQuestions(){for(const item of controls.values()){if(item.objectUrl)URL.revokeObjectURL(item.objectUrl);}controls.clear();textareas.clear();$('interviewQuestions').textContent='';}
function render(){
 clearDisplayedQuestions();
 const target=$('interviewQuestions');
 if(allMode){
   questions.forEach((_,i)=>target.appendChild(newQuestion(i)));
   $('stepNavigation').hidden=true;
 }else{
   target.appendChild(newQuestion(state.step));
   $('stepNavigation').hidden=false;
   $('prevQuestion').disabled=state.step===0;
   $('nextQuestion').textContent=state.step===questions.length-1?'Review answers':'Save & next';
   $('currentQuestion').textContent='QUESTION '+pad(state.step+1)+' / '+pad(questions.length);
 }
 updateProgress();
}
function flushInputs(){
 for(const [i,textarea] of textareas)state.answers[i].text=textarea.value;
 save();updateProgress();
}
function jumpToEdit(i){
 clearReviewAudio();
 $('reviewPanel').hidden=true;$('activeForm').hidden=false;
 if(!allMode){state.step=i;save();render();}
 else render();
 const field=$('answer-'+pad(i+1));
 if(field){field.scrollIntoView({behavior:'smooth',block:'center'});field.focus({preventScroll:true});}
}
function review(){
 flushInputs();
 if(audioBusy||recorder){setVoiceStatus(recordIndex,'Stop and save your recording before reviewing.');return;}
 clearReviewAudio();const list=$('reviewItems');list.textContent='';
 questions.forEach((q,i)=>{
   const item=el('article','review-item');
   item.appendChild(el('div','review-index',pad(i+1)));
   const body=el('div');
   body.appendChild(el('h3','',q));
   body.appendChild(el('p',state.answers[i].text.trim()?'': 'review-empty',state.answers[i].text.trim()||'No written response'));
   if(state.answers[i].audio){
     body.appendChild(el('p','has-voice','Recorded voice answer attached'));
     const playback=el('audio','');playback.controls=true;playback.preload='metadata';playback.setAttribute('aria-label','Listen to question '+(i+1));body.appendChild(playback);
     storageAudio('get',i).then(blob=>{if(blob&&playback.isConnected){const url=URL.createObjectURL(blob);playback.src=url;reviewAudioUrls.push(url);}else if(!blob&&playback.isConnected)body.appendChild(el('p','review-empty','Recording missing; edit this answer before submitting.'));}).catch(()=>{});
   }
   const button=el('button','text-button','Edit answer');
   button.type='button';button.addEventListener('click',()=>jumpToEdit(i));
   body.appendChild(button);item.appendChild(body);list.appendChild(item);
 });
 $('activeForm').hidden=true;$('reviewPanel').hidden=false;
 const svc=window.VCSInterviewDelivery;
 const connected=!!(svc&&svc.configured&&svc.configured());
 const configured=!cfg.testOnly&&svc&&svc.ready&&svc.ready();
 $('sendInterview').disabled=!configured;
 $('sendInterview').textContent=configured?'Submit completed interview':
   cfg.testOnly?'Test mode: submission disabled':
   connected?'Personal invitation required':'Email delivery not connected';
 $('deliveryNote').textContent=configured
 ?'Submit privately archives your interview and sends its attachment to the editor. The receiver will issue a receipt when the email provider accepts it. Inbox delivery is confirmed separately.'
 :cfg.testOnly
 ?'This is a harmless QA page: submission is disabled. Download a local test export to verify file packaging.'
 :connected
 ?'Only personal invitation links can submit. Open the complete link sent by the editor, including the invitation token, or download your interview and email it manually.'
 :'Automatic email delivery is awaiting verified setup. Download your interview and email it to satanica.lux@vicecitysinner.com. No answers are uploaded automatically.';
 window.scrollTo({top:0,behavior:'smooth'});
}
function makeText(){
 const lines=['THE VICE CITY SINNER','SINNER OF THE MONTH / '+cfg.name.toUpperCase(),cfg.subtitle||'',
   'Exported: '+new Date().toISOString(),''];
 questions.forEach((q,i)=>{
   lines.push('QUESTION '+pad(i+1),q,'',state.answers[i].text.trim()||'[No written answer]');
   if(state.answers[i].audio)lines.push('[Voice recording: question '+pad(i+1)+']');
   lines.push('','------------------------------------','');
 });
 return lines.join('\n');
}
/* Offline-capable standard ZIP writer: stores UTF-8 text/JSON and recorded audio.
   No remote ZIP service, no compression or dependency. */
function crc32(bytes){
 let crc=-1;
 for(let j=0;j<bytes.length;j++){
   crc^=bytes[j];
   for(let k=0;k<8;k++)crc=(crc>>>1)^(-(crc&1)&0xEDB88320);
 }
 return (crc^-1)>>>0;
}
function putU16(v,i,n){v.setUint16(i,n,true);}
function putU32(v,i,n){v.setUint32(i,n>>>0,true);}
async function buildZip(entries){
 const encoder=new TextEncoder();
 const locals=[],centrals=[];
 let offset=0,totalCentral=0;
 for(const entry of entries){
   const name=encoder.encode(entry.name);
   const bytes=entry.blob instanceof Blob?new Uint8Array(await entry.blob.arrayBuffer()):encoder.encode(String(entry.blob));
   const crc=crc32(bytes),size=bytes.byteLength;
   const local=new Uint8Array(30+name.length),l=new DataView(local.buffer);
   putU32(l,0,0x04034b50);putU16(l,4,20);putU16(l,6,2048);putU16(l,8,0);
   putU32(l,14,crc);putU32(l,18,size);putU32(l,22,size);putU16(l,26,name.length);
   local.set(name,30);locals.push(local,bytes);
   const central=new Uint8Array(46+name.length),c=new DataView(central.buffer);
   putU32(c,0,0x02014b50);putU16(c,4,20);putU16(c,6,20);putU16(c,8,2048);
   putU32(c,16,crc);putU32(c,20,size);putU32(c,24,size);
   putU16(c,28,name.length);putU32(c,42,offset);central.set(name,46);
   centrals.push(central);totalCentral+=central.length;offset+=local.length+size;
 }
 const end=new Uint8Array(22),e=new DataView(end.buffer);
 putU32(e,0,0x06054b50);putU16(e,8,entries.length);putU16(e,10,entries.length);
 putU32(e,12,totalCentral);putU32(e,16,offset);
 return new Blob([...locals,...centrals,end],{type:'application/zip'});
}
async function createExport(){
 flushInputs();
 const base=(cfg.exportBase||cfg.slug).replace(/[^a-zA-Z0-9_-]/g,'-');
 if(!voiceEnabled)return new File([makeText()],base+'.txt',{type:'text/plain'});
 const entries=[{name:base+'.txt',blob:makeText()},
   {name:base+'.json',blob:JSON.stringify({guest:cfg.name,exportedAt:new Date().toISOString(),questions:questions.map((question,i)=>({question,answer:state.answers[i].text,audio:!!state.answers[i].audio}))},null,2)}];
 for(let i=0;i<questions.length;i++){
   const audio=state.answers[i].audio;
   if(!audio)continue;
   const blob=await storageAudio('get',i);
   if(!blob)throw new Error('A recorded answer is missing. Check question '+(i+1)+' before exporting.');
   const type=(blob.type||audio.type||'').toLowerCase();
   const ext=type.includes('mp4')?'m4a':type.includes('ogg')?'ogg':type.includes('wav')?'wav':type.includes('mpeg')?'mp3':'webm';
   entries.push({name:'audio/question-'+pad(i+1)+'.'+ext,blob});
 }
 entries.push({name:'README.txt',blob:'Vice City Sinner private interview package. Contains written answers and any recorded voice responses.\n'});
 const zip=await buildZip(entries);
 return new File([zip],base+'.zip',{type:'application/zip'});
}
function report(message,success){
 const el=$('deliveryStatus');
 el.textContent=message;
 el.classList.toggle('success',!!success);
}
async function exportLocally(){
 if(packageInFlight)return;
 packageInFlight=true;$('downloadInterview').disabled=true;
 try{
   report('Preparing your private file…');
   const file=await createExport();
   window.VCSInterviewDelivery.download(file);
   report('Downloaded: '+file.name+'. This is a local backup, not an email submission.',true);
 }catch(err){console.error(err);report(err.message||'Could not build export.',false);}
 finally{packageInFlight=false;$('downloadInterview').disabled=false;}
}
async function sendToEditor(){
 if(packageInFlight)return;
 if(cfg.testOnly||!window.VCSInterviewDelivery||!window.VCSInterviewDelivery.ready()){report('Email service not configured for this interview. Download your file.');return;}
 packageInFlight=true;$('sendInterview').disabled=true;
 try{
   report('Sending your completed interview…');
   const file=await createExport();
   const result=await window.VCSInterviewDelivery.submit(file,'Sinner of the Month: '+cfg.name,'Completed interview for '+cfg.name,{backup:true});
   if(result&&result.accepted){
     report('Your interview was privately archived and the mail service accepted the attachment. Receipt: '+(result.receiptId||'available in archive')+'. This is not proof of final inbox delivery.',true);
   }else report('Delivery was not accepted. Your local answers are safe. Download your file.',false);
 }catch(err){console.error(err);report('Delivery was not confirmed. '+(err.message||'Please download your file.'),false);}
 finally{packageInFlight=false;$('sendInterview').disabled=false;}
}

$('reviewInterview').addEventListener('click',review);
$('reviewBack').addEventListener('click',()=>{
 clearReviewAudio();
 $('reviewPanel').hidden=true;$('activeForm').hidden=false;
 render();window.scrollTo({top:0,behavior:'smooth'});
});
$('downloadInterview').addEventListener('click',exportLocally);
$('sendInterview').addEventListener('click',sendToEditor);
$('prevQuestion').addEventListener('click',()=>{
 if(audioBusy||recorder){setVoiceStatus(recordIndex,'Stop your recording before leaving this question.');return;}
 flushInputs();if(state.step>0)state.step--;save();render();
 const item=$('activeForm');item.scrollIntoView({behavior:'smooth'});
});
$('nextQuestion').addEventListener('click',()=>{
 if(audioBusy||recorder){setVoiceStatus(recordIndex,'Stop your recording before continuing.');return;}
 flushInputs();
 if(state.step<questions.length-1){state.step++;save();render();$('activeForm').scrollIntoView({behavior:'smooth'});}
 else review();
});
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')flushInputs();});
window.addEventListener('pagehide',flushInputs);
render();
})();