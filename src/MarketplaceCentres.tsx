import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { isSupabaseConfigured, supabase } from './lib/supabase'
import MarketCenter from './MarketCenter'
type Mode='buyer'|'seller'
type Address={id:string;recipient_name:string;phone:string;address_line1:string;address_line2:string;city:string;parish_region:string;postal_code:string;country_code:string;is_default:boolean}
type Store={id:string;display_name:string;slug:string;status:string;currency_code:string}
type Application={id:string;store_name:string;status:string;reviewer_note:string}
type SellerListing={id:string;title:string;kind:string;category:string;status:string;price_minor:number;inventory_quantity:number|null;currency_code:string;created_at:string}
type BuyerOrder={id:string;status:string;currency_code:string;total_minor:number;created_at:string}
export default function MarketplaceCentres({initialMode}:{initialMode?:Mode}={}){
 const [mode,setMode]=useState<Mode>('buyer'),[admin,setAdmin]=useState(false),[preview,setPreview]=useState<Mode>(initialMode??'buyer')
 const [userId,setUserId]=useState(''),[ready,setReady]=useState(false),[message,setMessage]=useState('')
 const [stores,setStores]=useState<Store[]>([]),[application,setApplication]=useState<Application|null>(null),[addresses,setAddresses]=useState<Address[]>([]),[sellerListings,setSellerListings]=useState<SellerListing[]>([]),[buyerOrders,setBuyerOrders]=useState<BuyerOrder[]>([]),[stockEdits,setStockEdits]=useState<Record<string,string>>({})
 const [storeName,setStoreName]=useState(''),[storeSlug,setStoreSlug]=useState(''),[businessType,setBusinessType]=useState('individual'),[country,setCountry]=useState('JM')
 const [listingTitle,setListingTitle]=useState(''),[listingCategory,setListingCategory]=useState('General'),[listingPrice,setListingPrice]=useState(''),[listingKind,setListingKind]=useState('product'),[listingInventory,setListingInventory]=useState('1')
 const [addr,setAddr]=useState({recipient_name:'',phone:'',address_line1:'',address_line2:'',city:'',parish_region:'',postal_code:'',country_code:'JM'})
 async function load(){
  if(!supabase){setReady(true);return}
  const {data}=await supabase.auth.getUser();if(!data.user){setReady(true);setMessage('Sign in with your TIKORA account to manage Marketplace.');return}
  const uid=data.user.id;setUserId(uid)
  const {data:adminCheck}=await supabase.rpc('is_tikora_admin')
  const isAdmin=adminCheck===true;setAdmin(isAdmin)
  const [p,s,a,ad,orders]=await Promise.all([
   supabase.from('marketplace_profiles').select('active_mode').eq('user_id',uid).maybeSingle(),
   supabase.from('marketplace_stores').select('id,display_name,slug,status,currency_code').eq('owner_user_id',uid),
   supabase.from('marketplace_seller_applications').select('id,store_name,status,reviewer_note').eq('applicant_user_id',uid).order('created_at',{ascending:false}).limit(1).maybeSingle(),
   supabase.from('marketplace_buyer_addresses').select('*').eq('buyer_user_id',uid).order('is_default',{ascending:false}),
   supabase.from('marketplace_orders').select('id,status,currency_code,total_minor,created_at').eq('buyer_user_id',uid).order('created_at',{ascending:false}).limit(30)
  ])
  const ownedStores=(s.data??[]) as Store[]
  const selectedMode=!isAdmin&&initialMode?initialMode:(p.data?.active_mode==='seller'?'seller':'buyer')
  setMode(selectedMode)
  if(!isAdmin&&initialMode&&p.data?.active_mode!==initialMode){const {error:modeError}=await supabase.from('marketplace_profiles').upsert({user_id:uid,active_mode:initialMode},{onConflict:'user_id'});if(modeError)setMessage('The Marketplace view opened, but the active mode could not be saved.')}
  setStores(ownedStores);setApplication(a.data as Application|null);setAddresses((ad.data??[]) as Address[]);setBuyerOrders((orders.data??[]) as BuyerOrder[])
  if(ownedStores.length){const {data:ownedListings}=await supabase.from('marketplace_listings').select('id,title,kind,category,status,price_minor,inventory_quantity,currency_code,created_at').in('store_id',ownedStores.map(x=>x.id)).order('created_at',{ascending:false}).limit(100);setSellerListings((ownedListings??[]) as SellerListing[])}else setSellerListings([])
  setReady(true)
 }
 useEffect(()=>{void load();if(!supabase)return;const {data}=supabase.auth.onAuthStateChange(()=>{queueMicrotask(()=>{void load()})});return()=>data.subscription.unsubscribe()},[])
 async function switchMode(next:Mode){
  if(!supabase||!userId){setMessage('Sign in to switch Marketplace modes.');return}
  const {error}=await supabase.from('marketplace_profiles').upsert({user_id:userId,active_mode:next},{onConflict:'user_id'})
  if(error){setMessage('Mode could not be changed. Please try again.');return}setMode(next);setMessage(next==='seller'?'Seller Centre activated.':'Buyer experience activated.')
 }
 async function apply(event:FormEvent){
  event.preventDefault();if(!supabase||!userId)return
  const {error}=await supabase.from('marketplace_seller_applications').insert({applicant_user_id:userId,store_name:storeName.trim(),store_slug:storeSlug.trim().toLowerCase(),business_type:businessType,country_code:country,description:''})
  if(error){setMessage(error.code==='23505'?'You already have an application awaiting review.':'Application failed. Check the store name and URL.');return}
  setMessage('Seller application submitted for administrator review.');setStoreName('');setStoreSlug('');await load()
 }
 async function createListing(event:FormEvent){
  event.preventDefault();if(!supabase)return
  const store=stores.find(s=>s.status==='active');if(!store){setMessage('An active approved storefront is required.');return}
  const price=Number(listingPrice);if(!Number.isFinite(price)||price<0){setMessage('Enter a valid non-negative price.');return}
  const inventory=Number(listingInventory);if(listingKind==='product'&&(!Number.isSafeInteger(inventory)||inventory<0)){setMessage('Enter a valid whole-number stock quantity.');return}
  const fractionDigits=new Intl.NumberFormat('en-US',{style:'currency',currency:store.currency_code}).resolvedOptions().maximumFractionDigits??2
  const slug=listingTitle.trim().toLowerCase().normalize('NFKD').replace(/[\\u0300-\\u036f]/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')+'-'+Date.now().toString(36)
  const {error}=await supabase.from('marketplace_listings').insert({store_id:store.id,kind:listingKind,status:'draft',title:listingTitle.trim(),slug,category:listingCategory.trim()||'General',currency_code:store.currency_code,price_minor:Math.round(price*(10**fractionDigits)),inventory_quantity:listingKind==='product'?inventory:null})
  if(error){setMessage('Listing could not be saved. Check the title and try again.');return}
  setListingTitle('');setListingPrice('');setListingInventory('1');setMessage('Draft listing saved. Marketplace moderation is required before buyers can purchase it.')
 }
 async function saveAddress(event:FormEvent){
  event.preventDefault();if(!supabase||!userId)return
  const {error}=await supabase.from('marketplace_buyer_addresses').insert({...addr,buyer_user_id:userId,is_default:addresses.length===0})
  if(error){setMessage('Address could not be saved. Check required fields.');return}
  setAddr({recipient_name:'',phone:'',address_line1:'',address_line2:'',city:'',parish_region:'',postal_code:'',country_code:'JM'});setMessage('Shipping address saved.');await load()
 }
 async function saveListingStock(item:SellerListing){
  if(!supabase)return
  if(item.status==='active'){setMessage('Pause this listing before changing stock. Re-approval is required after editing.');return}
  const raw=stockEdits[item.id]??String(item.inventory_quantity??0),quantity=Number(raw)
  if(!Number.isSafeInteger(quantity)||quantity<0){setMessage('Stock quantity must be a whole number of zero or more.');return}
  const {error}=await supabase.from('marketplace_listings').update({inventory_quantity:quantity}).eq('id',item.id)
  setMessage(error?'Stock could not be updated.':'Stock quantity updated. Re-submit the paused listing for administrator approval.')
  await load()
 }
 async function pauseListing(id:string){
  if(!supabase)return
  const {error}=await supabase.from('marketplace_listings').update({status:'paused'}).eq('id',id)
  setMessage(error?'Listing could not be paused.':'Listing paused and hidden from buyers.')
  await load()
 }
 async function removeAddress(id:string){if(!supabase)return;const {error}=await supabase.from('marketplace_buyer_addresses').delete().eq('id',id);setMessage(error?'Address could not be removed.':'Address removed.');await load()}
 if(!ready)return <section className="centres-shell"><p>Loading Marketplace account…</p></section>
 if(!isSupabaseConfigured||!userId)return <section className="centres-shell"><div className="centres-intro"><span className="eyebrow">YOUR MARKETPLACE ACCOUNT</span><h2>Buyer and seller, one TIKORA account.</h2><p>{!isSupabaseConfigured?'Account controls appear when the approved TIKORA Supabase connection is configured.':message}</p></div></section>
 const view=admin?preview:mode
 return <section id="seller-centre" className="centres-shell" aria-label="Marketplace account centre">
  <div className="centres-heading"><div><span className="eyebrow">TIKORA MARKETPLACE</span><h2>{admin?'Marketplace Admin Centre':mode==='buyer'?'Buyer Centre':'Seller Centre'}</h2><p>One TIKORA identity, separate experiences and secure permissions.</p></div>
   <div className="mode-switch">{!admin&&<><button className={mode==='buyer'?'selected':''} onClick={()=>void switchMode('buyer')}>Buyer</button><button className={mode==='seller'?'selected':''} onClick={()=>void switchMode('seller')}>Seller</button></>}{admin&&<button className="admin-mode selected" onClick={()=>setPreview('buyer')}>Admin Centre</button>}</div>
  </div>
  {message&&<p className="centre-notice" role="status">{message}</p>}
  {admin&&<div className="admin-tools"><strong>Administrator interface switching</strong><div><button onClick={()=>setPreview('buyer')}>View Buyer Interface</button><button onClick={()=>setPreview('seller')}>View Seller Interface</button></div><p>Safe preview only: this does not impersonate a customer, access private user data, or bypass authorization.</p></div>}
  {view==='buyer'?<div className="centre-grid">
   <article className="centre-card"><span className="eyebrow">BUYER ACCOUNT</span><h3>Shipping addresses</h3><p>Save multiple delivery addresses for faster checkout.</p>
    <form className="centre-form" onSubmit={saveAddress}>
     <input required placeholder="Recipient name" value={addr.recipient_name} onChange={e=>setAddr({...addr,recipient_name:e.target.value})}/><input required placeholder="Phone number" value={addr.phone} onChange={e=>setAddr({...addr,phone:e.target.value})}/>
     <input required placeholder="Address line 1" value={addr.address_line1} onChange={e=>setAddr({...addr,address_line1:e.target.value})}/><input placeholder="Address line 2 (optional)" value={addr.address_line2} onChange={e=>setAddr({...addr,address_line2:e.target.value})}/>
     <div className="centre-form-row"><input required placeholder="City / town" value={addr.city} onChange={e=>setAddr({...addr,city:e.target.value})}/><input placeholder="Parish / region" value={addr.parish_region} onChange={e=>setAddr({...addr,parish_region:e.target.value})}/></div>
     <div className="centre-form-row"><input placeholder="Postal code" value={addr.postal_code} onChange={e=>setAddr({...addr,postal_code:e.target.value})}/><input required maxLength={2} placeholder="Country code" value={addr.country_code} onChange={e=>setAddr({...addr,country_code:e.target.value.toUpperCase()})}/></div>
     <button className="centre-primary">Save shipping address</button>
    </form><div className="saved-addresses">{addresses.map(a=><div key={a.id}><span><strong>{a.recipient_name}{a.is_default?' · Default':''}</strong><small>{a.address_line1}, {a.city}, {a.country_code}</small></span><button onClick={()=>void removeAddress(a.id)}>Remove</button></div>)}</div>
   </article>
   <article className="centre-card"><span className="eyebrow">SHOPPING TOOLS</span><h3>Your buyer workspace</h3><ul><li>Browse products, goods and services.</li><li>Manage your saved basket and delivery addresses.</li><li>Review order history and fulfilment tracking.</li><li>Request returns and open order disputes.</li><li>Manage wishlists and verified-purchase reviews.</li></ul><div className="buyer-order-list"><h4>Recent orders</h4>{buyerOrders.length?buyerOrders.map(order=><div key={order.id}><span><strong>Order {order.id.slice(0,8).toUpperCase()}</strong><small>{new Date(order.created_at).toLocaleDateString()} · {order.status.replaceAll('_',' ')}</small></span><strong>{new Intl.NumberFormat(undefined,{style:'currency',currency:order.currency_code}).format(order.total_minor/(10**(new Intl.NumberFormat(undefined,{style:'currency',currency:order.currency_code}).resolvedOptions().maximumFractionDigits??2)))}</strong></div>):<p>No orders yet. Your purchases will appear here after secure checkout is enabled.</p>}</div><p className="centre-muted">Checkout, payments, refunds and shipping labels remain disabled until trusted server workflows and provider integrations are verified.</p></article>
  </div>:<div className="centre-grid">
   <article className="centre-card"><span className="eyebrow">SELLER CENTRE</span><h3>Your storefronts</h3>{stores.length?stores.map(s=><div className="store-row" key={s.id}><strong>{s.display_name}</strong><span>{s.slug} · {s.status}</span><small>{s.currency_code}</small></div>):<p>No active seller stores are connected to this account.</p>}<h3 className="centre-subheading">Your listings</h3>{sellerListings.length?sellerListings.map(item=><div className="store-row" key={item.id}><span><strong>{item.title}</strong><small>{item.kind} · {item.category} · {item.status} · {item.kind==='product'?'Stock: '+(item.inventory_quantity??0):'Service'}</small></span><span><strong>{new Intl.NumberFormat(undefined,{style:'currency',currency:item.currency_code}).format(item.price_minor/(10**(new Intl.NumberFormat(undefined,{style:'currency',currency:item.currency_code}).resolvedOptions().maximumFractionDigits??2)))}</strong>{item.status==='active'&&<button onClick={()=>void pauseListing(item.id)}>Pause</button>}{item.kind==='product'&&<><input aria-label={'Stock quantity for '+item.title} type="number" min="0" step="1" disabled={item.status==='active'} value={stockEdits[item.id]??String(item.inventory_quantity??0)} onChange={e=>setStockEdits(old=>({...old,[item.id]:e.target.value}))}/><button disabled={item.status==='active'} onClick={()=>void saveListingStock(item)}>Save stock</button></>}</span></div>):<p>No listings yet. Create your first product or service draft.</p>}</article>
   <article className="centre-card"><span className="eyebrow">SELLER ONBOARDING</span><h3>Apply to open a store</h3>{application?<p>Your application for <strong>{application.store_name}</strong> is <strong>{application.status}</strong>. {application.reviewer_note}</p>:<form className="centre-form" onSubmit={apply}><input required minLength={2} maxLength={120} placeholder="Store or business name" value={storeName} onChange={e=>setStoreName(e.target.value)}/><input required pattern="[a-z0-9]+(-[a-z0-9]+)*" placeholder="store-url (lowercase)" value={storeSlug} onChange={e=>setStoreSlug(e.target.value)}/><select value={businessType} onChange={e=>setBusinessType(e.target.value)}><option value="individual">Individual seller</option><option value="business">Registered business</option></select><input required maxLength={2} value={country} onChange={e=>setCountry(e.target.value.toUpperCase())} placeholder="Country code"/><button className="centre-primary">Submit seller application</button></form>}<p className="centre-muted">Store approval and activation require the authorized provisioning workflow.</p></article>
   <article className="centre-card"><span className="eyebrow">CATALOG MANAGEMENT</span><h3>Add a product or service</h3>{stores.some(s=>s.status==='active')?<form className="centre-form" onSubmit={createListing}><select value={listingKind} onChange={e=>setListingKind(e.target.value)}><option value="product">Physical good / product</option><option value="service">Service</option></select><input required minLength={3} maxLength={180} placeholder="Listing title" value={listingTitle} onChange={e=>setListingTitle(e.target.value)}/><input required placeholder="Category" value={listingCategory} onChange={e=>setListingCategory(e.target.value)}/><input required type="number" min="0" step="0.01" placeholder="Price in store currency" value={listingPrice} onChange={e=>setListingPrice(e.target.value)}/>{listingKind==='product'&&<input required type="number" min="0" step="1" placeholder="Available stock quantity" value={listingInventory} onChange={e=>setListingInventory(e.target.value)}/>}<button className="centre-primary">Save draft listing</button></form>:<p>Apply for a seller account and wait for store approval to add listings.</p>}<p className="centre-muted">New listings are saved as drafts. Administrator moderation is required before public sale. Product stock starts at zero.</p></article>
  </div>}
  {admin&&<MarketCenter />}
 </section>
}
