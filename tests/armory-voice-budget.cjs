'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict'),c=fs.readFileSync('index.html','utf8');let count=0;
const check=(x,msg)=>{assert(x,msg);count++};
const section=(a,b)=>{const i=c.indexOf(a),j=c.indexOf(b,i+a.length);assert(i>=0&&j>i);return c.slice(i,j)};
new Function('check',section('function admitAudio(','function scoreMix(')+section('const armorySound=','function drawHero(')+`
let audioCtx,effectsGain={},ready=true,fail='',nodes=[];
const audioReady=()=>ready;
const param=()=>({setValueAtTime(){},exponentialRampToValueAtTime(){}});
function context(){
 return {currentTime:0,createGain(){if(fail==='gain')throw Error('gain');return {gain:param(),connect(){},disconnect(){}}},createOscillator(){const o={frequency:param(),connect(){},disconnect(){this.disconnected=true},start(){if(fail==='start')throw Error('start')},stop(){if(fail==='stop')throw Error('stop')}};nodes.push(o);return o}};
}
function tick(t){audioCtx.currentTime=t}
function end(i){nodes[i].onended()}
audioCtx=context();
armoryAudioCue('scar',0,true);tick(.12);armoryAudioCue('scar',1,true);tick(.24);armoryAudioCue('scar',2,true);check(armoryAudioVoices===2);
armoryAudioCue('scar',2,false);check(armoryAudioVoices===3&&armoryVoiceCounts.cast===1&&armoryVoiceCounts.hit===2);
tick(.4);armoryAudioCue('scar',3,false);check(armoryAudioVoices===3);
end(0);end(0);check(armoryAudioVoices===2);
armoryAudioCue('scar',3,false);check(armoryAudioVoices===3);
end(1);end(2);end(3);check(armoryAudioVoices===0);
tick(1);armoryAudioCue('nyx',0);armoryAudioCue('nyx',1);check(armoryAudioVoices===1);
tick(1.08);armoryAudioCue('nyx',1);tick(1.16);armoryAudioCue('nyx',2);check(armoryAudioVoices===2);
armoryAudioCue('nyx',2,true);check(armoryAudioVoices===3);
const previous=nodes.slice(-3);audioCtx=context();armoryAudioCue('golem',1);check(armoryAudioVoices===1);
previous.forEach(n=>n.onended());check(armoryAudioVoices===1);
nodes.at(-1).onended();check(armoryAudioVoices===0);
for(const kind of ['gain','start','stop']){fail=kind;tick(audioCtx.currentTime+.2);armoryAudioCue('scar',0);check(armoryAudioVoices===0);check(nodes.at(-1).disconnected)}
fail='';tick(2);ready=false;armoryAudioCue('scar',0);check(armoryAudioVoices===0);ready=true;
armoryAudioCue('__proto__',0);armoryAudioCue('scar',99);check(armoryAudioVoices===0);
for(const [id,slots] of Object.entries(armorySound))for(let i=0;i<slots.length;i++)for(const hit of [false,true]){tick(audioCtx.currentTime+.2);armoryAudioCue(id,i,hit);const o=nodes.at(-1);check(armoryAudioVoices===1);check(o.type===(hit&&slots[i][0]==='square'?'triangle':slots[i][0]));o.onended();check(armoryAudioVoices===0)}
`)(check);
console.log('Armory audio: '+count+' assertions passed; all 32 weapons, cast/hit reservation, context replacement and failure cleanup.');
