'use strict';

function immersiveButton(xml){
 const system=(xml.match(/<node\b[^>]*>/g)||[]).filter(n=>/\bpackage="(?:android|com\.android\.systemui)"/.test(n));
 const has=id=>system.some(n=>n.includes('resource-id="android:id/'+id+'"'));
 if(!has('immersive_cling_title')||!has('immersive_cling_description'))return false;
 const buttons=system.filter(n=>/\bresource-id="android:id\/ok"/.test(n)&&/\bclass="android\.widget\.Button"/.test(n)&&/\bclickable="true"/.test(n)&&/\benabled="true"/.test(n));
 if(buttons.length!==1)return false;
 const b=buttons[0].match(/bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"/)?.slice(1).map(Number);
 return b&&b[2]>b[0]&&b[3]>b[1]?b:false;
}

async function confirmImmersiveHint({adb,until,shot,mark,saveXml}){
 // Android 14 reports package "android". Match system resource IDs, not translated text.
 // A true OS touch is necessary: CDP can bypass the overlay.
 const setting=()=>adb('shell','settings','get','secure','immersive_mode_confirmations');
 if(setting()==='confirmed'){mark('system-immersive-hint-already-confirmed');return;}
 shot('system-immersive-hint');
 const bounds=await until(()=>{
  adb('shell','uiautomator','dump','/sdcard/dr-immersive-ui.xml');
  const xml=adb('shell','cat','/sdcard/dr-immersive-ui.xml');
  saveXml(xml);
  return immersiveButton(xml);
 },'Android fullscreen system confirmation button',20000);
 adb('shell','input','tap',String(Math.round((bounds[0]+bounds[2])/2)),String(Math.round((bounds[1]+bounds[3])/2)));
 await until(()=>setting()==='confirmed','Android fullscreen hint dismissed',10000);
 mark('system-immersive-hint-dismissed');
}

module.exports={immersiveButton,confirmImmersiveHint};
