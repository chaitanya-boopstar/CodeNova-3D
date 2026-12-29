const examples={
c:{
hello:'#include <stdio.h>\nint main(void) {\n    printf("Hello from CodeNova 3D!\\n");\n    return 0;\n}',
array:'#include <stdio.h>\nint main(void) {\n    int values[] = {10, 20, 30, 40};\n    for (int i = 0; i < 4; i++) printf("values[%d] = %d\\n", i, values[i]);\n    return 0;\n}',
loop:'#include <stdio.h>\nint main(void) {\n    int values[] = {3, 6, 9, 12}, total = 0;\n    for (int i = 0; i < 4; i++) total += values[i];\n    printf("Total = %d\\n", total);\n    return 0;\n}'},
cpp:{
hello:'#include <iostream>\nint main() {\n    std::cout << "Hello from CodeNova 3D!" << std::endl;\n    return 0;\n}',
array:'#include <iostream>\nint main() {\n    int values[] = {10, 20, 30, 40};\n    for (int i = 0; i < 4; i++) std::cout << "values[" << i << "] = " << values[i] << std::endl;\n    return 0;\n}',
loop:'#include <iostream>\nint main() {\n    int values[] = {3, 6, 9, 12}, total = 0;\n    for (int value : values) total += value;\n    std::cout << "Total = " << total << std::endl;\n    return 0;\n}'},
java:{
hello:'public class Main {\n    public static void main(String[] args) {\n        System.out.println("Hello from CodeNova 3D!");\n    }\n}',
array:'public class Main {\n    public static void main(String[] args) {\n        int[] values = {10, 20, 30, 40};\n        for (int i = 0; i < values.length; i++) System.out.println("values[" + i + "] = " + values[i]);\n    }\n}',
loop:'public class Main {\n    public static void main(String[] args) {\n        int[] values = {3, 6, 9, 12}; int total = 0;\n        for (int value : values) total += value;\n        System.out.println("Total = " + total);\n    }\n}'}};
const $=id=>document.getElementById(id),lang=$('language'),sample=$('sample'),code=$('code');
function load(){code.value=examples[lang.value][sample.value];$('lineinfo').textContent='Example loaded · '+lang.value.toUpperCase();}
lang.addEventListener('change',load);$('load').addEventListener('click',load);
$('run').addEventListener('click',async()=>{if(!supabase||!currentUser){$('output').textContent='Please create an account or sign in before running code.';document.getElementById('accountPanel').scrollIntoView({behavior:'smooth'});return;}const btn=$('run');btn.disabled=true;$('runstate').textContent='Compiling…';$('output').textContent='Submitting your program to the secure compiler…';try{const {data:{session}}=await supabase.auth.getSession();const res=await fetch(SUPABASE_URL+'/functions/v1/run-code',{method:'POST',headers:{'Content-Type':'application/json','Authorization':'Bearer '+session.access_token,'apikey':SUPABASE_ANON_KEY},body:JSON.stringify({language:lang.value,source_code:code.value,challenge_id:document.getElementById('challenge').value})});const result=await res.json();if(!res.ok)throw new Error(result.error||'Compiler request failed');$('output').textContent=result.output||result.message||'No output';$('runstate').textContent=result.passed?'Accepted · reward '+result.coins_awarded+' coins':(result.status||'Finished');if(result.passed){await refreshAccount();document.getElementById('rewardMessage').textContent='Challenge passed! +'+result.coins_awarded+' coins added.';}}catch(e){$('output').textContent=e.message;$('runstate').textContent='Error';}finally{btn.disabled=false;}});
$('download').addEventListener('click',()=>{const blob=new Blob([code.value],{type:'text/plain'});const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=lang.value==='java'?'Main.java':lang.value==='cpp'?'main.cpp':'main.c';a.click();URL.revokeObjectURL(a.href);});
let vals=[10,20,30,40],selected=0;
function render(){const cells=$('cells'),rows=$('rows');cells.innerHTML='';rows.innerHTML='';$('count').textContent=vals.length+' CELLS';vals.forEach((v,i)=>{const c=document.createElement('button');c.className='cell'+(i===selected?' active':'');c.innerHTML=`<small>array[${i}]</small><b></b><em>offset +${i*4} B</em>`;c.querySelector('b').textContent=v;c.onclick=()=>{selected=i;render()};cells.append(c);const row=document.createElement('div');row.className='inspectrow';const l=document.createElement('span');l.textContent=`Index ${i} · offset ${i*4} bytes`;const b=document.createElement('b');b.textContent=v;row.append(l,b);rows.append(row);});}
$('visualize').onclick=()=>{const parts=$('values').value.split(',').map(x=>x.trim());if(!parts.length||parts.some(x=>!/^[-+]?\d+$/.test(x))||parts.length>10){$('output').textContent='Enter 1–10 whole numbers separated by commas (example: 10, 20, 30, 40).';return;}vals=parts.map(Number);selected=0;render();};
load();render();
// Nova Rewards demo economy. Rewards are local to this browser only.
const rewardState={coins:100,xp:0,claimed:[],owned:[]};
const rewardNotice=document.getElementById('rewardNotice');
function refreshRewards(){
 document.getElementById('coinBalance').textContent=rewardState.coins;
 document.getElementById('xpValue').textContent=rewardState.xp+' XP';
 const levels=[['BEGINNER',0,100],['LEARNER',100,300],['CODER',300,700],['PROGRAMMER',700,1500],['EXPERT',1500,3000],['MASTER',3000,5000],['NOVA LEGEND',5000,5000]];
 let current=levels[0];for(const l of levels){if(rewardState.xp>=l[1])current=l;}
 document.getElementById('levelLabel').textContent='LEVEL '+(levels.indexOf(current)+1)+' · '+current[0];
 const next=levels[Math.min(levels.indexOf(current)+1,levels.length-1)];
 document.getElementById('xpFill').style.width=(current===next?100:Math.min(100,(rewardState.xp-current[1])/(next[1]-current[1])*100))+'%';
 document.getElementById('xpNext').textContent=current===next?'Maximum level reached':`${rewardState.xp-current[1]} / ${next[1]-current[1]} XP toward ${next[0]}`;
 document.getElementById('missionCount').textContent=rewardState.claimed.length+' / 3';
 document.querySelectorAll('.claim').forEach(b=>{b.disabled=rewardState.claimed.includes(b.dataset.reward);if(b.disabled)b.textContent='Completed ✓';});
 document.querySelectorAll('.buy').forEach(b=>{const owned=rewardState.owned.includes(b.dataset.item);b.disabled=owned||rewardState.coins<Number(b.dataset.cost);b.textContent=owned?'Unlocked ✓':`Unlock · ${b.dataset.cost} 🪙`;});
}
document.querySelectorAll('.claim').forEach(b=>b.addEventListener('click',()=>{if(rewardState.claimed.includes(b.dataset.reward))return;rewardState.claimed.push(b.dataset.reward);rewardState.coins+=Number(b.dataset.reward);rewardState.xp+=Number(b.dataset.xp);refreshRewards();rewardNotice.textContent=`Mission completed! +${b.dataset.reward} coins and +${b.dataset.xp} XP.`;}));
document.querySelectorAll('.buy').forEach(b=>b.addEventListener('click',()=>{const cost=Number(b.dataset.cost);if(rewardState.coins<cost||rewardState.owned.includes(b.dataset.item))return;rewardState.coins-=cost;rewardState.owned.push(b.dataset.item);refreshRewards();rewardNotice.textContent=`Unlocked ${b.dataset.item}!`; }));
refreshRewards();

// Supabase account and wallet integration. Add your project URL and anon key below.
import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';
const SUPABASE_URL = 'https://hodtwbsjpdpqnozrzime.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_1seKJyRjpj94-lF3ERGuug_jD5jznJD';
const configured = !SUPABASE_URL.startsWith('PASTE_') && !SUPABASE_ANON_KEY.startsWith('PASTE_');
const authBtn=document.getElementById('authBtn'),logoutBtn=document.getElementById('logoutBtn');
const authForms=document.getElementById('authForms'),playerInfo=document.getElementById('playerInfo');
const authMessage=document.getElementById('authMessage'),accountStatus=document.getElementById('accountStatus');
const wallet=document.getElementById('wallet');
let supabase=null, currentUser=null;
if(configured){
  supabase=createClient(SUPABASE_URL,SUPABASE_ANON_KEY);
  supabase.auth.onAuthStateChange((_event,session)=>{currentUser=session?.user||null;refreshAccount();});
  const {data:{session}}=await supabase.auth.getSession();currentUser=session?.user||null;
  await refreshAccount();
}else{
  authMessage.textContent='Account setup is not finished yet. Follow the Supabase setup in README.md, then add your project URL and public anon key to app.js.';
  authBtn.disabled=true;authBtn.textContent='Setup needed';
}
async function refreshAccount(){1
 if(!supabase)return;1
 authForms.hidden=!!currentUser;playerInfo.hidden=!currentUser;authBtn.hidden=!!currentUser;logoutBtn.hidden=!currentUser;
 accountStatus.textContent=currentUser?'SIGNED IN':'NOT SIGNED IN';
 if(!currentUser){wallet.textContent='🪙 0';return;}
 document.getElementById('playerEmail').textContent=currentUser.email||'Nova player';
 const {data,error}=await supabase.from('profiles').select('coins').eq('id',currentUser.id).single();
 if(error){document.getElementById('rewardMessage').textContent='Wallet loading error: '+error.message;return;}
 wallet.textContent='🪙 '+data.coins;
}
async function authAction(kind){
 if(!supabase)return;
 const email=document.getElementById('email').value.trim(),password=document.getElementById('password').value;
 if(!email||password.length<8){authMessage.textContent='Enter a valid email and a password with at least 8 characters.';return;}
 authMessage.textContent='Please wait…';
 const result=kind==='signup'?await supabase.auth.signUp({email,password}):await supabase.auth.signInWithPassword({email,password});
 authMessage.textContent=result.error?result.error.message:(kind==='signup'?'Account created. Check your email if confirmation is enabled.':'Signed in successfully.');
 if(!result.error&&result.data.session){currentUser=result.data.user;await refreshAccount();}
}
document.getElementById('signupBtn').onclick=()=>authAction('signup');
document.getElementById('loginBtn').onclick=()=>authAction('login');
authBtn.onclick=()=>document.getElementById('accountPanel').scrollIntoView({behavior:'smooth'});
logoutBtn.onclick=async()=>{await supabase.auth.signOut();currentUser=null;await refreshAccount();};
document.getElementById('dailyBtn').onclick=async()=>{
 if(!supabase||!currentUser)return;
 const btn=document.getElementById('dailyBtn');btn.disabled=true;
 const {data,error}=await supabase.rpc('claim_daily_login');
 document.getElementById('rewardMessage').textContent=error?error.message:(data?.message||'Daily reward processed.');
 await refreshAccount();btn.disabled=false;
};
