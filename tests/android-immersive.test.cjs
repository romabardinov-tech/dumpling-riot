'use strict';
const assert=require('node:assert/strict');
const {immersiveButton,confirmImmersiveHint}=require('../scripts/android-immersive.cjs');

// Reduced fixture from API 34 CI runs of 0.82.12 and 0.82.19.
const xml='<hierarchy><node package="android"><node package="android" resource-id="android:id/immersive_cling_title" text="Viewing full screen"/><node package="android" resource-id="android:id/immersive_cling_description"/><node package="android" resource-id="android:id/ok" class="android.widget.Button" enabled="true" clickable="true" bounds="[1123,464][1354,590]" text="Got it"/></node></hierarchy>';
const bounds=[1123,464,1354,590];
assert.deepEqual(immersiveButton(xml),bounds);
assert.deepEqual(immersiveButton(xml.replace('Got it','Понятно')),bounds);
assert.deepEqual(immersiveButton(xml.replaceAll('package="android"','package="com.android.systemui"')),bounds);
assert.equal(immersiveButton(xml.replace('immersive_cling_title','other_dialog')),false);
assert.equal(immersiveButton(xml.replace('enabled="true"','enabled="false"')),false);
assert.equal(immersiveButton(xml.replace('clickable="true"','clickable="false"')),false);
assert.equal(immersiveButton(xml.replace('1354,590','1123,590')),false);
assert.equal(immersiveButton(xml.replace(/<node[^>]*resource-id="android:id\/ok"[^>]*\/>/,'$&$&')),false);
assert.equal(immersiveButton('<hierarchy/>'),false);

async function scenario(initial,dump,tapChangesSetting){
 let status=initial;const taps=[],marks=[],shots=[],dumps=[];
 const confirm=()=>confirmImmersiveHint({
  adb:(...args)=>{
   if(args[1]==='settings') {assert.deepEqual(args,['shell','settings','get','secure','immersive_mode_confirmations']);return status;}
   if(args[1]==='cat')return dump;
   if(args[1]==='input'){taps.push(args);if(tapChangesSetting)status='confirmed';}
  },
  until:async (fn,label)=>{const a=await fn();if(!a)throw Error(label);return a;},
  shot:x=>shots.push(x),mark:x=>marks.push(x),saveXml:x=>dumps.push(x)
 });
 if(initial==='confirmed'){
  await confirm();assert.deepEqual(taps,[]);assert.deepEqual(shots,[]);assert.deepEqual(marks,['system-immersive-hint-already-confirmed']);
 }else if(dump!==xml){
  await assert.rejects(confirm(),/confirmation button/);assert.deepEqual(taps,[]);assert.deepEqual(marks,[]);
 }else{
  if(tapChangesSetting){await confirm();assert.deepEqual(marks,['system-immersive-hint-dismissed']);}
  else {await assert.rejects(confirm(),/hint dismissed/);assert.deepEqual(marks,[]);}
  assert.deepEqual(taps,[['shell','input','tap','1239','527']]);
  assert.deepEqual(shots,['system-immersive-hint']);assert.deepEqual(dumps,[xml]);
 }
}
(async()=>{
 await scenario('null',xml,true);
 await scenario('null',xml,false);
 await scenario('null','<hierarchy/>',false);
 await scenario('confirmed',xml,false);
 console.log('Android immersive QA: observed IDs, localization, unique button, OS tap and confirmation paths passed.');
})().catch(err=>{console.error(err);process.exitCode=1;});
