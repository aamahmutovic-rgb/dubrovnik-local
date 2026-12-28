// Small client for the booking database. https://elwxronepyprghbufvwr.supabase.co and sb_publishable_BtAnP9_2dLWfp5Bdyzqt6w_f4rUr509 are filled in by tools/booking.py from data/site.json.
// The key is meant to be public: what it can reach is decided by the functions in booking/db/.
const DLE=(()=>{
  const API="https://elwxronepyprghbufvwr.supabase.co",KEY="sb_publishable_BtAnP9_2dLWfp5Bdyzqt6w_f4rUr509",K="dle_session";
  let s=null;try{s=JSON.parse(localStorage.getItem(K))}catch(e){}
  const save=d=>{s=d&&d.access_token?{a:d.access_token,r:d.refresh_token,x:Date.now()+(d.expires_in||3600)*1000,id:d.user?d.user.id:s&&s.id}:null;
    try{s?localStorage.setItem(K,JSON.stringify(s)):localStorage.removeItem(K)}catch(e){}};
  async function call(path,body,{auth=true,raw}={}){
    if(auth&&s&&s.x<Date.now()+60000)await refresh();
    const h={apikey:KEY,"Content-Type":raw?raw.type:"application/json"};if(auth&&s)h.Authorization="Bearer "+s.a;
    const r=await fetch(API+path,{method:"POST",headers:h,body:raw||JSON.stringify(body||{})});
    const t=await r.text();let d=null;try{d=t?JSON.parse(t):null}catch(e){}
    if(!r.ok){if(r.status===401&&auth&&s)save(null);const e=new Error(d&&(d.error_code||d.message||d.msg)||"error");e.known=r.status<500&&!!d;throw e}
    return d}
  let busy=null; // one refresh at a time, because a refresh token works once
  const refresh=()=>busy=busy||call("/auth/v1/token?grant_type=refresh_token",{refresh_token:s.r},{auth:false}).then(save,()=>save(null)).finally(()=>{busy=null});
  return{signedIn:()=>!!s,userId:()=>s&&s.id,
    rpc:(n,b)=>call("/rest/v1/rpc/"+n,b),
    signUp:async(email,password)=>{const d=await call("/auth/v1/signup?redirect_to="+encodeURIComponent(location.href.split("#")[0]),{email,password},{auth:false});if(d.access_token)save(d);return!!d.access_token},
    signIn:async(email,password)=>save(await call("/auth/v1/token?grant_type=password",{email,password},{auth:false})),
    signOut:async()=>{try{await call("/auth/v1/logout")}catch(e){}save(null)},
    photo:p=>API+"/storage/v1/object/public/dle-photos/"+p,
    upload:(p,f)=>call("/storage/v1/object/dle-photos/"+p,null,{raw:f})}})();
