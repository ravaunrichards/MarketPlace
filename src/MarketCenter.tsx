import { useEffect, useState } from 'react'
import AdminSellerQueue from './AdminSellerQueue'
import { supabase } from './lib/supabase'

type Tab='overview'|'sellers'|'customers'|'catalog'|'orders'|'disputes'|'returns'|'payouts'|'payments'|'shipping'
type Listing={id:string;title:string;kind:string;category:string;status:string;price_minor:number;currency_code:string;store_id:string;marketplace_stores:{display_name:string}|{display_name:string}[]|null}
type Order={id:string;status:string;currency_code:string;total_minor:number;created_at:string;buyer_user_id:string}
type Dispute={id:string;order_id:string;reason:string;details:string;status:string;resolution:string;created_at:string;opened_by:string}
type Payout={id:string;store_id:string;amount_minor:number;currency_code:string;status:string;created_at:string}
type ReturnRow={id:string;order_id:string;order_item_id:string;buyer_user_id:string;reason:string;details:string;status:string;resolution:string;created_at:string}
type StoreRecord={id:string;owner_user_id:string;slug:string;display_name:string;status:string;country_code:string|null;currency_code:string;created_at:string}
type Customer={user_id:string;display_name:string;phone:string;active_mode:string;created_at:string}
type CustomerAddress={id:string;buyer_user_id:string;recipient_name:string;phone:string;address_line1:string;address_line2:string;city:string;parish_region:string;postal_code:string;country_code:string;is_default:boolean}
type Provider={provider_id:string;enabled:boolean;activation_status:string;credentials_configured:boolean;last_test_status:string;verified_at:string|null;adapter_available:boolean}
type ShippingProvider={id:string;provider_key:string;provider_name:string;provider_type:string;adapter_status:string;enabled:boolean;last_test_status:string;verified_at:string|null;supported_countries:string[]}
const money=(amount:number,currency:string)=>{try{const digits=new Intl.NumberFormat(undefined,{style:'currency',currency}).resolvedOptions().maximumFractionDigits??2;return new Intl.NumberFormat(undefined,{style:'currency',currency}).format(amount/(10**digits))}catch{return (amount/100).toFixed(2)+' '+currency}}
const shortId=(id:string)=>id.slice(0,8).toUpperCase()
const status=(value:string)=><span className={'market-status '+value.replaceAll('_',' ')}>{value.replaceAll('_',' ')}</span>
export default function MarketCenter(){
 const [tab,setTab]=useState<Tab>('overview'),[busy,setBusy]=useState(''),[notice,setNotice]=useState(''),[error,setError]=useState('')
 const [stats,setStats]=useState({pendingSellers:0,activeStores:0,draftListings:0,activeListings:0,orders:0,openDisputes:0,pendingReturns:0,pendingPayouts:0,customers:0})
 const [listings,setListings]=useState<Listing[]>([]),[orders,setOrders]=useState<Order[]>([]),[disputes,setDisputes]=useState<Dispute[]>([]),[returns,setReturns]=useState<ReturnRow[]>([]),[payouts,setPayouts]=useState<Payout[]>([]),[stores,setStores]=useState<StoreRecord[]>([]),[customers,setCustomers]=useState<Customer[]>([]),[customerAddresses,setCustomerAddresses]=useState<CustomerAddress[]>([])
 const [providers,setProviders]=useState<Provider[]>([]),[merchant,setMerchant]=useState<{primary_merchant:string;backup_merchant:string;checkout_behavior:string;custom_merchant_name:string|null}|null>(null)
 const [shippingProviders,setShippingProviders]=useState<ShippingProvider[]>([]),[resolution,setResolution]=useState<Record<string,string>>({})
 const tabs:[Tab,string][]=[['overview','Overview'],['sellers','Sellers'],['customers','Customers'],['catalog','Catalog'],['orders','Orders'],['disputes','Disputes'],['returns','Returns'],['payouts','Payouts'],['payments','Payments'],['shipping','Shipping']]
 async function load(){
  if(!supabase)return
  setError('')
  const [pendingSellers,activeStores,customerCount,draftListings,activeListings,orderCount,openDisputes,pendingReturns,pendingPayouts,storeRows,customerRows,addressRows,listingRows,orderRows,disputeRows,returnRows,payoutRows,merchantRow,providerRows,shippingRows]=await Promise.all([
   supabase.from('marketplace_seller_applications').select('id',{count:'exact',head:true}).in('status',['pending','needs_information']),
   supabase.from('marketplace_stores').select('id',{count:'exact',head:true}).eq('status','active'),
   supabase.from('marketplace_profiles').select('user_id',{count:'exact',head:true}),
   supabase.from('marketplace_listings').select('id',{count:'exact',head:true}).eq('status','draft'),
   supabase.from('marketplace_listings').select('id',{count:'exact',head:true}).eq('status','active'),
   supabase.from('marketplace_orders').select('id',{count:'exact',head:true}),
   supabase.from('marketplace_disputes').select('id',{count:'exact',head:true}).in('status',['open','investigating']),
   supabase.from('marketplace_return_requests').select('id',{count:'exact',head:true}).in('status',['requested','approved','item_received']),
   supabase.from('marketplace_payout_records').select('id',{count:'exact',head:true}).in('status',['pending','processing']),
   supabase.from('marketplace_stores').select('id,owner_user_id,slug,display_name,status,country_code,currency_code,created_at').order('created_at',{ascending:false}).limit(100),
   supabase.from('marketplace_profiles').select('user_id,display_name,phone,active_mode,created_at').order('created_at',{ascending:false}).limit(100),
   supabase.from('marketplace_buyer_addresses').select('id,buyer_user_id,recipient_name,phone,address_line1,address_line2,city,parish_region,postal_code,country_code,is_default').order('is_default',{ascending:false}).limit(300),
   supabase.from('marketplace_listings').select('id,title,kind,category,status,price_minor,currency_code,store_id,marketplace_stores(display_name)').order('created_at',{ascending:false}).limit(80),
   supabase.from('marketplace_orders').select('id,status,currency_code,total_minor,created_at,buyer_user_id').order('created_at',{ascending:false}).limit(80),
   supabase.from('marketplace_disputes').select('id,order_id,reason,details,status,resolution,created_at,opened_by').order('created_at',{ascending:false}).limit(80),
   supabase.from('marketplace_return_requests').select('id,order_id,order_item_id,buyer_user_id,reason,details,status,resolution,created_at').order('created_at',{ascending:false}).limit(80),
   supabase.from('marketplace_payout_records').select('id,store_id,amount_minor,currency_code,status,created_at').order('created_at',{ascending:false}).limit(80),
   supabase.from('payment_merchant_settings').select('primary_merchant,backup_merchant,checkout_behavior,custom_merchant_name').eq('id',true).maybeSingle(),
   supabase.from('payment_provider_activation').select('provider_id,enabled,activation_status,credentials_configured,last_test_status,verified_at,adapter_available').order('provider_id'),
   supabase.from('marketplace_shipping_provider_registry').select('id,provider_key,provider_name,provider_type,adapter_status,enabled,last_test_status,verified_at,supported_countries').order('provider_name')
  ])
  const failed=[storeRows,customerRows,addressRows,listingRows,orderRows,disputeRows,returnRows,payoutRows,providerRows,shippingRows].filter(x=>x.error)
  if(failed.length)setError('Some Market Center records could not be loaded. Verify Marketplace administrator access and refresh.')
  setStats({pendingSellers:pendingSellers.count??0,activeStores:activeStores.count??0,draftListings:draftListings.count??0,activeListings:activeListings.count??0,orders:orderCount.count??0,openDisputes:openDisputes.count??0,pendingReturns:pendingReturns.count??0,pendingPayouts:pendingPayouts.count??0,customers:customerCount.count??0})
  setStores((storeRows.data??[]) as StoreRecord[]);setCustomers((customerRows.data??[]) as Customer[]);setCustomerAddresses((addressRows.data??[]) as CustomerAddress[])
  setListings((listingRows.data??[]) as Listing[]);setOrders((orderRows.data??[]) as Order[]);setDisputes((disputeRows.data??[]) as Dispute[]);setReturns((returnRows.data??[]) as ReturnRow[]);setPayouts((payoutRows.data??[]) as Payout[])
  setMerchant(merchantRow.data as typeof merchant);setProviders((providerRows.data??[]) as Provider[]);setShippingProviders((shippingRows.data??[]) as ShippingProvider[])
 }
 useEffect(()=>{void load()},[])
 async function setStoreStatus(row:StoreRecord,next:'active'|'suspended'){
  if(!supabase)return
  setBusy(row.id);setNotice('');setError('')
  const {error}=await supabase.rpc('marketplace_admin_set_store_status',{p_store_id:row.id,p_decision:next,p_reviewer_note:''})
  if(error)setError('Storefront status update failed. Check the seller approval state.')
  else setNotice(next==='suspended'?'Storefront suspended. Its listings are no longer available to buyers.':'Storefront reactivated.')
  await load();setBusy('')
 }
 async function moderateListing(id:string,next:'active'|'paused'){
  if(!supabase)return
  setBusy(id);setNotice('');setError('')
  const {error}=await supabase.rpc('marketplace_admin_moderate_listing',{p_listing_id:id,p_decision:next,p_reviewer_note:''})
  if(error)setError('Listing moderation failed. The storefront may not be active.')
  else setNotice(next==='active'?'Listing approved and published.':'Listing paused and hidden from buyers.')
  await load();setBusy('')
 }
 async function reviewDispute(row:Dispute,next:'investigating'|'resolved'|'rejected'){
  if(!supabase)return
  setBusy(row.id);setNotice('');setError('')
  const note=(resolution[row.id]??'').trim()
  if(next==='resolved'&&!note){setError('Add a resolution note before resolving a dispute.');setBusy('');return}
  const {error}=await supabase.rpc('marketplace_admin_review_dispute',{p_dispute_id:row.id,p_decision:next,p_resolution:note})
  if(error)setError('Dispute update failed. No refund or payment action was performed.')
  else setNotice('Dispute status updated. Any refund must still be separately verified and executed by the trusted payment workflow.')
  await load();setBusy('')
 }
 async function reviewReturn(row:ReturnRow,next:'approved'|'rejected'|'item_received'|'closed'){
  if(!supabase)return
  setBusy(row.id);setNotice('');setError('')
  const note=(resolution[row.id]??'').trim()
  const {error}=await supabase.rpc('marketplace_admin_review_return_request',{p_request_id:row.id,p_decision:next,p_resolution:note})
  if(error)setError('Return request update failed. No refund was issued.')
  else setNotice('Return request status updated. Refund execution remains a separate verified payment action.')
  await load();setBusy('')
 }
 return <section className="market-center">
  <header className="market-center-head"><div><span className="eyebrow">TIKORA MARKETPLACE · ADMINISTRATION</span><h3>Market Center</h3><p>Central operational controls across buyers, sellers, catalog, orders, payments and logistics.</p></div><button type="button" onClick={()=>void load()} disabled={Boolean(busy)}>Refresh data</button></header>
  <nav className="market-center-tabs" aria-label="Market Center sections">{tabs.map(([key,label])=><button key={key} type="button" className={tab===key?'active':''} onClick={()=>setTab(key)}>{label}</button>)}</nav>
  {error&&<p className="market-alert" role="alert">{error}</p>}{notice&&<p className="market-notice" role="status">{notice}</p>}
  {tab==='overview'&&<><div className="market-kpis">{[['Seller applications',stats.pendingSellers],['Active stores',stats.activeStores],['Draft listings',stats.draftListings],['Active listings',stats.activeListings],['Orders',stats.orders],['Open disputes',stats.openDisputes],['Open returns',stats.pendingReturns],['Customers',stats.customers],['Pending payouts',stats.pendingPayouts]].map(([label,value])=><article key={label}><span>{label}</span><strong>{value}</strong></article>)}</div><div className="market-admin-guidance"><strong>Operational safeguards</strong><p>Marketplace admin can review and moderate records across all tenants. Payment capture, refunds, inventory reservation, shipping labels and seller payouts remain restricted to verified server-side provider workflows.</p></div><AdminSellerQueue/></>}
  {tab==='sellers'&&<><h4>Seller applications</h4><AdminSellerQueue/><p className="market-help">Approval creates the seller storefront and owner membership atomically. Seller verification integrations are separate from initial application review.</p></>}
  {tab==='sellers'&&<><h4>Seller storefronts</h4><p className="market-help">Suspend an active store or reactivate a suspended store with an approved seller application. All status changes are audited.</p><div className="market-table-wrap"><table><thead><tr><th>Storefront</th><th>Owner account</th><th>Country / currency</th><th>Status</th><th>Controls</th></tr></thead><tbody>{stores.map(row=><tr key={row.id}><td><strong>{row.display_name}</strong><small>{row.slug} · {shortId(row.id)}</small></td><td>{shortId(row.owner_user_id)}</td><td>{row.country_code??'—'} · {row.currency_code}</td><td>{status(row.status)}</td><td>{row.status==='active'?<button disabled={busy===row.id} onClick={()=>void setStoreStatus(row,'suspended')}>Suspend</button>:row.status==='suspended'?<button disabled={busy===row.id} onClick={()=>void setStoreStatus(row,'active')}>Reactivate</button>:<span className="market-help">No action</span>}</td></tr>)}</tbody></table>{stores.length===0&&<p className="market-help">No seller storefronts.</p>}</div><h4>Seller applications</h4><AdminSellerQueue/></>}
  {tab==='customers'&&<><h4>Buyer accounts and delivery addresses</h4><p className="market-help">Restricted administrator view. Shipping addresses are shown only to authorized Marketplace administrators for support and fulfilment.</p><div className="market-table-wrap"><table><thead><tr><th>Buyer</th><th>Mode</th><th>Phone</th><th>Saved addresses</th><th>Account created</th></tr></thead><tbody>{customers.map(row=>{const addresses=customerAddresses.filter(a=>a.buyer_user_id===row.user_id);return <tr key={row.user_id}><td><strong>{row.display_name||'Marketplace buyer'}</strong><small>{shortId(row.user_id)}</small></td><td>{row.active_mode}</td><td>{row.phone||'—'}</td><td>{addresses.length?addresses.map(address=><details key={address.id}><summary>{address.is_default?'Default address':'Saved address'} · {address.city}, {address.country_code}</summary><small>{address.recipient_name} · {address.phone}<br/>{address.address_line1} {address.address_line2}<br/>{address.city}, {address.parish_region} {address.postal_code}<br/>{address.country_code}</small></details>):'None'}</td><td>{new Date(row.created_at).toLocaleDateString()}</td></tr>})}</tbody></table>{customers.length===0&&<p className="market-help">No Marketplace buyer profiles.</p>}</div></>}
  {tab==='catalog'&&<><h4>Product and service moderation</h4><p className="market-help">Draft listings are not visible to buyers. Publishing is allowed only after the store is active. Pausing hides a listing without deleting seller content.</p><div className="market-table-wrap"><table><thead><tr><th>Listing</th><th>Store</th><th>Type</th><th>Price</th><th>Status</th><th>Moderation</th></tr></thead><tbody>{listings.map(row=>{const store=Array.isArray(row.marketplace_stores)?row.marketplace_stores[0]:row.marketplace_stores;return <tr key={row.id}><td><strong>{row.title}</strong><small>{row.category} · {shortId(row.id)}</small></td><td>{store?.display_name??'Store'}</td><td>{row.kind}</td><td>{money(row.price_minor,row.currency_code)}</td><td>{status(row.status)}</td><td><div className="market-row-actions"><button disabled={busy===row.id||row.status==='active'} onClick={()=>void moderateListing(row.id,'active')}>Approve</button><button disabled={busy===row.id||row.status==='paused'} onClick={()=>void moderateListing(row.id,'paused')}>Pause</button></div></td></tr>})}</tbody></table>{listings.length===0&&<p className="market-help">No listings to review.</p>}</div></>}
  {tab==='orders'&&<><h4>Marketplace orders</h4><p className="market-help">Administrative visibility is read-only here. Orders are created and status transitions are performed by trusted checkout, payment and fulfilment services.</p><div className="market-table-wrap"><table><thead><tr><th>Order</th><th>Buyer account</th><th>Total</th><th>Status</th><th>Placed</th></tr></thead><tbody>{orders.map(row=><tr key={row.id}><td>{shortId(row.id)}</td><td>{shortId(row.buyer_user_id)}</td><td>{money(row.total_minor,row.currency_code)}</td><td>{status(row.status)}</td><td>{new Date(row.created_at).toLocaleString()}</td></tr>)}</tbody></table>{orders.length===0&&<p className="market-help">No Marketplace orders have been placed.</p>}</div></>}
  {tab==='disputes'&&<><h4>Buyer and seller disputes</h4><p className="market-help">Record a resolution and update case status. This does not automatically refund a payment or change an order's financial settlement.</p><div className="market-table-wrap"><table><thead><tr><th>Case</th><th>Reason</th><th>Status</th><th>Resolution note</th><th>Actions</th></tr></thead><tbody>{disputes.map(row=><tr key={row.id}><td>{shortId(row.id)}<small>Order {shortId(row.order_id)}</small></td><td>{row.reason}<small>{row.details}</small></td><td>{status(row.status)}</td><td><input aria-label={'Resolution note for '+shortId(row.id)} value={resolution[row.id]??row.resolution??''} onChange={e=>setResolution(old=>({...old,[row.id]:e.target.value}))}/></td><td><div className="market-row-actions"><button disabled={busy===row.id} onClick={()=>void reviewDispute(row,'investigating')}>Investigate</button><button disabled={busy===row.id} onClick={()=>void reviewDispute(row,'resolved')}>Resolve</button><button disabled={busy===row.id} onClick={()=>void reviewDispute(row,'rejected')}>Reject</button></div></td></tr>)}</tbody></table>{disputes.length===0&&<p className="market-help">No disputes have been opened.</p>}</div></>}
  {tab==='returns'&&<><h4>Returns and exchanges</h4><p className="market-help">Review return requests and record receiving/closure. This panel does not issue a refund or move money; verified refund execution remains separate.</p><div className="market-table-wrap"><table><thead><tr><th>Request</th><th>Order item</th><th>Reason</th><th>Status</th><th>Resolution</th><th>Actions</th></tr></thead><tbody>{returns.map(row=><tr key={row.id}><td>{shortId(row.id)}<small>Buyer {shortId(row.buyer_user_id)}</small></td><td>{shortId(row.order_item_id)}<small>Order {shortId(row.order_id)}</small></td><td>{row.reason}<small>{row.details}</small></td><td>{status(row.status)}</td><td><input aria-label={'Resolution note for return '+shortId(row.id)} value={resolution[row.id]??row.resolution??''} onChange={e=>setResolution(old=>({...old,[row.id]:e.target.value}))}/></td><td><div className="market-row-actions"><button disabled={busy===row.id} onClick={()=>void reviewReturn(row,'approved')}>Approve</button><button disabled={busy===row.id} onClick={()=>void reviewReturn(row,'rejected')}>Reject</button><button disabled={busy===row.id} onClick={()=>void reviewReturn(row,'item_received')}>Received</button><button disabled={busy===row.id} onClick={()=>void reviewReturn(row,'closed')}>Close</button></div></td></tr>)}</tbody></table>{returns.length===0&&<p className="market-help">No return requests have been submitted.</p>}</div></>}
  {tab==='payouts'&&<><h4>Seller payout records</h4><p className="market-help">Read-only settlement visibility. No payout is initiated from Market Center; payout execution remains in the verified PayHarbor provider workflow.</p><div className="market-table-wrap"><table><thead><tr><th>Payout</th><th>Store</th><th>Amount</th><th>Status</th><th>Created</th></tr></thead><tbody>{payouts.map(row=><tr key={row.id}><td>{shortId(row.id)}</td><td>{shortId(row.store_id)}</td><td>{money(row.amount_minor,row.currency_code)}</td><td>{status(row.status)}</td><td>{new Date(row.created_at).toLocaleDateString()}</td></tr>)}</tbody></table>{payouts.length===0&&<p className="market-help">No payout records.</p>}</div></>}
  {tab==='payments'&&<><h4>Merchant &amp; Payments connection</h4><p className="market-help">Marketplace reads the existing TIKORA Merchant &amp; Payments configuration. Provider selection and credential changes remain in the original payment administration system.</p><div className="market-admin-guidance"><strong>Primary merchant</strong><p>{merchant?.primary_merchant??'Not available'} · Backup: {merchant?.backup_merchant??'Not available'} · Behavior: {merchant?.checkout_behavior??'Not available'}</p><strong>Provider readiness</strong><div className="market-provider-list">{providers.map(p=><div key={p.provider_id}><b>{p.provider_id}</b><span>{p.enabled?'Enabled':'Disabled'} · {p.activation_status.replaceAll('_',' ')} · {p.last_test_status.replaceAll('_',' ')}</span><small>{p.adapter_available?'Adapter available':'Adapter not implemented'}{p.verified_at?' · Verified':' · Not verified'}</small></div>)}</div></div><p className="market-help">No Marketplace payment provider is enabled by this screen. A provider must have a dedicated Marketplace adapter, verified credentials, passed tests and approved Merchant &amp; Payments activation.</p></>}
  {tab==='shipping'&&<><h4>Shipping and logistics providers</h4><p className="market-help">Aggregator-ready provider registry. Carrier credentials must be stored as server-side secret references; never enter API keys into Marketplace tables or browser settings.</p><div className="market-provider-list">{shippingProviders.map(p=><div key={p.id}><b>{p.provider_name}</b><span>{p.provider_type} · {p.enabled?'Enabled':'Disabled'} · {p.adapter_status.replaceAll('_',' ')}</span><small>{p.provider_key} · {p.supported_countries.join(', ')||'Country coverage not set'} · {p.last_test_status}</small></div>)}{shippingProviders.length===0&&<p className="market-help">No shipping provider adapters have been registered. Marketplace remains carrier-neutral; connect an aggregator or approved local carrier before generating live rates or labels.</p>}</div></>}
 </section>
}
