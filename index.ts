import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, apikey, content-type", "Access-Control-Allow-Methods": "POST, OPTIONS" };
const challenges: Record<string,{tests:{stdin:string;expected:string}[];reward:number}> = {
  "hello": { tests:[{stdin:"",expected:"Hello from CodeNova 3D!"}], reward:10 },
  "sum-two": { tests:[{stdin:"2 3",expected:"5"},{stdin:"10 20",expected:"30"}], reward:20 },
  "array-sum": { tests:[{stdin:"4\n1 2 3 4",expected:"10"},{stdin:"3\n5 5 5",expected:"15"}], reward:30 }
};
const languageIds: Record<string,number> = { c:50, cpp:54, java:62 };
const norm=(s:string|null)=> (s||"").replace(/\r/g,"").trim().split(/\s+/).join(" ");
Deno.serve(async (req)=>{
 if(req.method==="OPTIONS") return new Response("ok",{headers:cors});
 if(req.method!=="POST") return Response.json({error:"Method not allowed"},{status:405,headers:cors});
 try{
  const auth=req.headers.get("Authorization")||"";
  const userClient=createClient(Deno.env.get("SUPABASE_URL")!,Deno.env.get("SUPABASE_ANON_KEY")!,{global:{headers:{Authorization:auth}}});
  const {data:{user},error:authError}=await userClient.auth.getUser();
  if(authError||!user) return Response.json({error:"Please sign in."},{status:401,headers:cors});
  const body=await req.json();
  const language=String(body.language||""); const source=String(body.source_code||""); const challengeId=String(body.challenge_id||"");
  if(!languageIds[language]) return Response.json({error:"Unsupported language."},{status:400,headers:cors});
  if(!source.trim()||source.length>20000) return Response.json({error:"Source code must be 1–20,000 characters."},{status:400,headers:cors});
  const challenge=challenges[challengeId];
  if(!challenge) return Response.json({error:"Unknown challenge."},{status:400,headers:cors});
  const judgeUrl=(Deno.env.get("JUDGE0_URL")||"https://ce.judge0.com").replace(/\/$/,"");
  const judgeKey=Deno.env.get("JUDGE0_API_KEY");
  async function execute(stdin:string){
    const headers:Record<string,string>={"Content-Type":"application/json"};
    if(judgeKey) headers["X-RapidAPI-Key"]=judgeKey;
    const host=Deno.env.get("JUDGE0_RAPIDAPI_HOST"); if(host) headers["X-RapidAPI-Host"]=host;
    const created=await fetch(`${judgeUrl}/submissions?base64_encoded=false&wait=true`,{method:"POST",headers,body:JSON.stringify({source_code:source,language_id:languageIds[language],stdin,cpu_time_limit:2,wall_time_limit:5,memory_limit:128000})});
    if(!created.ok) throw new Error("Compiler service error ("+created.status+"). Check Judge0 configuration.");
    const data=await created.json();
    if(data.status?.id===1||data.status?.id===2) throw new Error("Compiler queue is still processing; please try again.");
    return data;
  }
  const results=[]; let passed=true; let display="";
  for(const test of challenge.tests){
    const result=await execute(test.stdin);
    const status=result.status?.description||"Unknown";
    const out=norm(result.stdout);
    const ok=status==="Accepted"&&out===norm(test.expected);
    if(!ok) passed=false;
    display += `Status: ${status}\nOutput: ${result.stdout||result.compile_output||result.stderr||result.message||"(no output)"}\n`;
    results.push({status,passed:ok});
  }
  let awarded=0;
  if(passed){
    const admin=createClient(Deno.env.get("SUPABASE_URL")!,Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
    const {data,error}=await admin.rpc("award_verified_challenge",{p_challenge_id:challengeId,p_coins:challenge.reward});
    if(error) throw new Error("Reward could not be saved: "+error.message);
    awarded=data?.awarded?challenge.reward:0;
  }
  return Response.json({passed,output:display,results,coins_awarded:awarded,status:passed?"Accepted":"Tests failed"},{headers:cors});
 }catch(e){return Response.json({error:e instanceof Error?e.message:"Unexpected server error"},{status:500,headers:cors});}
});
