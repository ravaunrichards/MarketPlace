import { useEffect, useState } from 'react'
import { supabase } from './lib/supabase'
type Application={id:string;applicant_user_id:string;store_name:string;store_slug:string;business_type:string;country_code:string;status:string}
export default function AdminSellerQueue(){
 const [rows,setRows]=useState<Application[]>([]),[notice,setNotice]=useState(''),[busy,setBusy]=useState('')
 async function load(){if(!supabase)return;const {data,error}=await supabase.from('marketplace_seller_applications').select('id,applicant_user_id,store_name,store_slug,business_type,country_code,status').in('status',['pending','needs_information']).order('created_at',{ascending:true});if(error)setNotice('Seller applications could not be loaded.');else setRows((data??[]) as Application[])}
 useEffect(()=>{void load()},[])
 async function decide(id:string,decision:'approved'|'rejected'|'needs_information'){
  if(!supabase)return;setBusy(id);const {error}=await supabase.rpc('marketplace_admin_review_seller_application',{p_application_id:id,p_decision:decision,p_reviewer_note:''});
  setNotice(error?'Decision failed. Verify administrator authorization and store URL availability.':decision==='approved'?'Seller approved and storefront provisioned.':'Application decision saved.');await load();setBusy('')
 }
 return <div className="admin-queue"><h4>Seller applications awaiting review</h4>{notice&&<p role="status">{notice}</p>}{rows.length===0?<p>No seller applications are waiting for review.</p>:rows.map(row=><div className="admin-application" key={row.id}><span><strong>{row.store_name}</strong><small>{row.store_slug} · {row.business_type} · {row.country_code}</small></span><div><button disabled={busy===row.id} onClick={()=>void decide(row.id,'approved')}>Approve &amp; activate</button><button disabled={busy===row.id} onClick={()=>void decide(row.id,'needs_information')}>Request info</button><button disabled={busy===row.id} onClick={()=>void decide(row.id,'rejected')}>Reject</button></div></div>)}</div>
}
