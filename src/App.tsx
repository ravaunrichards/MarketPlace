import { useEffect, useMemo, useState } from 'react'
import { isSupabaseConfigured, supabase } from './lib/supabase'
import MarketplaceCentres from './MarketplaceCentres'
export { setMarketplaceSupabaseClient } from './lib/supabase'
export type MarketplaceInitialScreen = 'marketplace' | 'buyer-centre' | 'seller-centre'
type MarketplaceAppProps = { screen?: MarketplaceInitialScreen }
import { shoppingDestinationCategories, shoppingDestinations } from './shopping-destinations'

type Product = {
  id: string | number
  name: string
  category: string
  seller: string
  price: number
  currency: string
  badge: string
  gradient: string
  symbol: string
}
type MarketplaceListing = {
  id: string
  title: string
  category: string
  currency_code: string
  price_minor: number
  marketplace_stores: { display_name: string } | { display_name: string }[] | null
}
type CartListing = {
  title: string
  price_minor: number
  currency_code: string
  marketplace_stores: { display_name: string } | { display_name: string }[] | null
}
type CartLine = { id: string; listing_id: string; quantity: number; marketplace_listings: CartListing | CartListing[] | null }

const sampleProducts: Product[] = [
  { id: 1, name: 'Studio Wireless Headphones', category: 'Electronics', seller: 'Northstar Audio', price: 129, currency: 'USD', badge: 'Sample', gradient: 'violet', symbol: '◖))' },
  { id: 2, name: 'Everyday Carry Backpack', category: 'Fashion', seller: 'Field & Form', price: 84, currency: 'USD', badge: 'Sample', gradient: 'sand', symbol: '▤' },
  { id: 3, name: 'Minimal Ceramic Set', category: 'Home', seller: 'Clay House Studio', price: 58, currency: 'USD', badge: 'Sample', gradient: 'rose', symbol: '◒' },
  { id: 4, name: 'Performance Running Shoes', category: 'Sports', seller: 'Stride Supply', price: 112, currency: 'USD', badge: 'Sample', gradient: 'mint', symbol: '⌁' },
  { id: 5, name: 'Smart Desk Light', category: 'Electronics', seller: 'Luma Works', price: 69, currency: 'USD', badge: 'Sample', gradient: 'blue', symbol: '☼' },
  { id: 6, name: 'Botanical Skin Care Kit', category: 'Beauty', seller: 'Root Rituals', price: 42, currency: 'USD', badge: 'Sample', gradient: 'leaf', symbol: '✳' },
]
const categories = ['All', 'Electronics', 'Fashion', 'Home', 'Sports', 'Beauty']
const gradients = ['violet', 'sand', 'rose', 'mint', 'blue', 'leaf']
const symbols = ['◖))', '▤', '◒', '⌁', '☼', '✳']
const currencyAmount = (minor: number, currency: string) => new Intl.NumberFormat('en-US', { style: 'currency', currency }).format(minor / (10 ** (new Intl.NumberFormat('en-US', { style: 'currency', currency }).resolvedOptions().maximumFractionDigits ?? 2)))

export default function App({ screen = 'marketplace' }: MarketplaceAppProps = {}) {
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('All')
  const [cartCount, setCartCount] = useState(0)
  const [notice, setNotice] = useState('')
  const [products, setProducts] = useState<Product[]>(sampleProducts)
  const [loading, setLoading] = useState(isSupabaseConfigured)
  const [catalogMessage, setCatalogMessage] = useState(isSupabaseConfigured ? 'Loading live listings…' : 'Preview catalogue — sample listings only.')
  const [cartOpen, setCartOpen] = useState(false)
  const [cartLines, setCartLines] = useState<CartLine[]>([])
  const [cartLoading, setCartLoading] = useState(false)
  const [cartError, setCartError] = useState('')
  const [cartBusy, setCartBusy] = useState<string | null>(null)

  async function refreshCart() {
    if (!supabase) return
    setCartLoading(true)
    setCartError('')
    const { data: authData, error: authError } = await supabase.auth.getUser()
    if (authError || !authData.user) {
      setCartLines([])
      setCartCount(0)
      setCartError('Sign in to view your saved Marketplace basket.')
      setCartLoading(false)
      return
    }
    const { data: cart, error: cartErrorResult } = await supabase.from('marketplace_carts')
      .select('id').eq('status', 'active').maybeSingle()
    if (cartErrorResult) {
      setCartError('Your basket could not be loaded. Please try again.')
      setCartLoading(false)
      return
    }
    if (!cart) {
      setCartLines([])
      setCartCount(0)
      setCartLoading(false)
      return
    }
    const { data: items, error } = await supabase.from('marketplace_cart_items')
      .select('id,listing_id,quantity,marketplace_listings(title,price_minor,currency_code,marketplace_stores(display_name))')
      .eq('cart_id', cart.id).returns<CartLine[]>()
    if (error) {
      setCartError('Your basket could not be loaded. Please try again.')
    } else {
      const validItems = items ?? []
      setCartLines(validItems)
      setCartCount(validItems.reduce((total, item) => total + item.quantity, 0))
    }
    setCartLoading(false)
  }

  useEffect(() => {
    let active = true
    async function loadCatalog() {
      if (!supabase) return
      setLoading(true)
      const { data, error } = await supabase.from('marketplace_listings')
        .select('id,title,category,currency_code,price_minor,marketplace_stores(display_name)')
        .eq('status', 'active').limit(60).returns<MarketplaceListing[]>()
      if (!active) return
      if (error) {
        setCatalogMessage('Live catalogue is not available. Check the Marketplace database migration and public listing policies.')
        setProducts([])
      } else {
        const rows = (data ?? []).map((item, index) => {
          const store = Array.isArray(item.marketplace_stores) ? item.marketplace_stores[0] : item.marketplace_stores
          const fractionDigits = new Intl.NumberFormat('en-US', { style: 'currency', currency: item.currency_code }).resolvedOptions().maximumFractionDigits ?? 2
          return { id: item.id, name: item.title, category: item.category, seller: store?.display_name ?? 'Marketplace seller',
            price: item.price_minor / (10 ** fractionDigits), currency: item.currency_code, badge: 'Active listing',
            gradient: gradients[index % gradients.length], symbol: symbols[index % symbols.length] }
        })
        setProducts(rows)
        setCatalogMessage(rows.length ? 'Live listings from TIKORA Marketplace.' : 'No active listings are available yet.')
      }
      setLoading(false)
    }
    void loadCatalog()
    return () => { active = false }
  }, [])

  useEffect(() => {
    if (isSupabaseConfigured) void refreshCart()
  }, [])

  const visibleProducts = useMemo(() => products.filter((product) => {
    const matchesCategory = category === 'All' || product.category.toLowerCase() === category.toLowerCase()
    const text = `${product.name} ${product.seller} ${product.category}`.toLowerCase()
    return matchesCategory && text.includes(query.trim().toLowerCase())
  }), [category, products, query])

  async function addToCart(id: string | number) {
    const product = products.find((item) => item.id === id)
    if (isSupabaseConfigured && supabase) {
      const { data: authData, error: authError } = await supabase.auth.getUser()
      if (authError || !authData.user) {
        setNotice('Sign in to your TIKORA account to save items to your Marketplace basket.')
        return
      }
      if (typeof id !== 'string') {
        setNotice('Sample listings are for preview only and cannot be added to a live basket.')
        return
      }
      const { error } = await supabase.rpc('marketplace_add_to_cart', { p_listing_id: id, p_quantity: 1 })
      if (error) {
        const message = error.message.toLowerCase()
        setNotice(message.includes('stock') ? 'Only the remaining available stock can be added to your basket.' : message.includes('unavailable') ? 'This listing is no longer available.' : 'We could not update your basket. Please try again.')
        return
      }
      await refreshCart()
      setNotice(product ? `${product.name} added to your basket.` : 'Added to your basket.')
      return
    }
    setCartCount((count) => count + 1)
    setNotice(product ? `${product.name} added to your preview basket. Checkout is not enabled.` : 'Added to preview basket.')
  }

  async function changeQuantity(line: CartLine, quantity: number) {
    if (!supabase || quantity < 1 || quantity > 99) return
    setCartBusy(line.id)
    const { error } = await supabase.from('marketplace_cart_items').update({ quantity }).eq('id', line.id)
    await refreshCart()
    if (error) setCartError(error.message.toLowerCase().includes('stock') ? 'Only the remaining available stock can be added to your basket.' : 'The quantity could not be changed. The listing may no longer be available.')
    setCartBusy(null)
  }

  async function removeLine(line: CartLine) {
    if (!supabase) return
    setCartBusy(line.id)
    const { error } = await supabase.from('marketplace_cart_items').delete().eq('id', line.id)
    await refreshCart()
    if (error) setCartError('This item could not be removed. Please refresh and try again.')
    setCartBusy(null)
  }

  const cartSubtotals = useMemo(() => {
    const totals = new Map<string, number>()
    for (const line of cartLines) {
      const listing = Array.isArray(line.marketplace_listings) ? line.marketplace_listings[0] : line.marketplace_listings
      if (!listing) continue
      totals.set(listing.currency_code, (totals.get(listing.currency_code) ?? 0) + listing.price_minor * line.quantity)
    }
    return [...totals.entries()]
  }, [cartLines])

  return (
    <div className="app-shell">
      <div className="announcement">A world of discovery, all in one marketplace <span>Explore the new way to shop ↗</span></div>
      <header className="topbar">
        <a className="brand" href="/" aria-label="TIKORA Marketplace home"><span className="brand-mark">T</span><span>TIKORA<span className="brand-light"> MARKETPLACE</span></span></a>
        <label className="searchbox"><span aria-hidden="true">⌕</span><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search products, stores and more" aria-label="Search products and stores" /></label>
        <nav className="top-actions" aria-label="Main navigation">{screen==='marketplace'?<><a href="#discover">Discover</a><a href="#shopping-destination">Shopping Destination</a><a href="#sell">Sell on TIKORA</a></>:<a href="#seller-centre">Account Centre</a>}<button className="basket" type="button" aria-label={`Basket with ${cartCount} items`} onClick={() => { setCartOpen(true); if (supabase) void refreshCart() }}>Bag <span>{cartCount}</span></button></nav>
      </header>
      <main>
        {screen==='marketplace' && <>
        <section className="hero">
          <div className="hero-copy"><span className="eyebrow">THE WORLD, WITHIN REACH</span><h1>Good finds.<br /><em>Great possibilities.</em></h1><p>Explore distinctive products, independent brands and everyday essentials from sellers around the world.</p><a className="primary-cta" href="#discover">Explore marketplace <span>↗</span></a><div className="hero-footnote">One destination. Countless discoveries.</div></div>
          <div className="hero-art" aria-label="Abstract marketplace collection artwork"><div className="orbit orbit-one" /><div className="orbit orbit-two" /><div className="hero-orb orb-a">✳</div><div className="hero-orb orb-b">◒</div><div className="hero-orb orb-c">⌁</div><div className="hero-caption">DISCOVER<br /><strong>WHAT'S NEXT</strong></div><div className="hero-index">01 / 06</div></div>
        </section>
        <section className="trust-strip" aria-label="Marketplace principles"><div><span>✦</span><p><strong>Made for discovery</strong><small>Products and services in one place</small></p></div><div><span>◎</span><p><strong>Seller-first commerce</strong><small>Built for businesses of every size</small></p></div><div><span>↗</span><p><strong>Designed to go global</strong><small>Local experiences, worldwide ambition</small></p></div></section>
        <section className="catalog" id="discover">
          <div className="section-heading"><div><span className="eyebrow">CURATED FOR YOU</span><h2>Discover something new</h2><p>{catalogMessage}</p></div><span className="result-count">{loading ? 'Loading…' : `${visibleProducts.length} items`}</span></div>
          <div className="category-row" aria-label="Filter by category">{categories.map((item) => <button key={item} type="button" className={category === item ? 'category active' : 'category'} onClick={() => setCategory(item)} aria-pressed={category === item}>{item}</button>)}</div>
          {notice && <p className="notice" role="status">{notice}</p>}
          <div className="product-grid">{visibleProducts.map((product) => <article className="product-card" key={product.id}><div className={`product-art ${product.gradient}`}><span className="product-badge">{product.badge}</span><span className="product-symbol" aria-hidden="true">{product.symbol}</span><button className="favorite" type="button" aria-label={`Save ${product.name} (not enabled)`}>♡</button></div><div className="product-meta"><span>{product.category}</span><span>{isSupabaseConfigured ? 'Marketplace listing' : 'Sample listing'}</span></div><h3>{product.name}</h3><p className="seller-name">by {product.seller}</p><div className="product-bottom"><strong>{new Intl.NumberFormat('en-US', { style: 'currency', currency: product.currency, maximumFractionDigits: 2 }).format(product.price)}</strong><button type="button" onClick={() => void addToCart(product.id)}>Add <span>+</span></button></div></article>)}</div>
          {!loading && visibleProducts.length === 0 && <div className="empty-state"><span>⌕</span><h3>No matching finds</h3><p>Try another search or choose a different category.</p><button type="button" onClick={() => { setQuery(''); setCategory('All') }}>Clear filters</button></div>}
        </section>
        <section className="shopping-destination" id="shopping-destination">
          <div className="section-heading"><div><span className="eyebrow">TIKORA SHOPPING DESTINATION</span><h2>Explore the world beyond TIKORA</h2><p>One curated directory for external stores, apps, finance-market information, tickets, travel, groceries and courier services.</p></div><span className="result-count">{shoppingDestinations.length} destinations</span></div>
          <div className="destination-category-list">
            {shoppingDestinationCategories.map((group) => <section className="destination-group" key={group}>
              <div className="destination-group-heading"><h3>{group}</h3><span>{shoppingDestinations.filter((item) => item.category === group).length} links</span></div>
              <div className="destination-grid">
                {shoppingDestinations.filter((item) => item.category === group).map((item) => <article className="destination-card" key={item.id}>
                  <div className="destination-card-mark" aria-hidden="true">{item.name.slice(0,1)}</div>
                  <div className="destination-card-copy"><h4>{item.name}</h4><p>{item.description}</p><small>{item.availability}</small><a href={item.url} target="_blank" rel="noreferrer noopener">Visit official website <span aria-hidden="true">↗</span></a></div>
                </article>)}
              </div>
            </section>)}
          </div>
          <p className="destination-disclaimer">These links open external websites. TIKORA does not process the external order or payment, guarantee product availability, or control delivery, returns, customs, pricing or third-party terms. Availability depends on each provider and destination.</p>
        </section>
        <section className="seller-banner" id="sell"><div><span className="eyebrow">YOUR BUSINESS, YOUR NEXT CHAPTER</span><h2>Bring your store<br />to a bigger world.</h2><p>Give your products and services a place to be discovered.</p></div><a href="#discover">Seller onboarding is coming soon ↗</a></section>
        </>}
        <MarketplaceCentres initialMode={screen==='buyer-centre'?'buyer':screen==='seller-centre'?'seller':undefined} />
      </main>
      {cartOpen && <div className="cart-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setCartOpen(false) }}>
        <section className="cart-panel" role="dialog" aria-modal="true" aria-labelledby="cart-title">
          <div className="cart-header"><div><span className="eyebrow">YOUR SHOPPING</span><h2 id="cart-title">Your basket <span>{cartCount}</span></h2></div><button type="button" className="cart-close" aria-label="Close basket" onClick={() => setCartOpen(false)}>×</button></div>
          {!isSupabaseConfigured ? <div className="cart-empty"><h3>Preview basket</h3><p>Items added in preview mode are temporary. Sign-in and secure checkout are not enabled in this preview.</p></div> :
            cartLoading ? <p className="cart-feedback">Loading your saved basket…</p> :
            cartError ? <p className="cart-feedback" role="status">{cartError}</p> :
            cartLines.length === 0 ? <div className="cart-empty"><h3>Your basket is waiting</h3><p>Explore the marketplace and add something you love.</p><button type="button" onClick={() => setCartOpen(false)}>Continue discovering</button></div> :
            <div className="cart-content">
              <div className="cart-lines">{cartLines.map((line) => {
                const listing = Array.isArray(line.marketplace_listings) ? line.marketplace_listings[0] : line.marketplace_listings
                if (!listing) return null
                const store = Array.isArray(listing.marketplace_stores) ? listing.marketplace_stores[0] : listing.marketplace_stores
                return <article className="cart-line" key={line.id}>
                  <div className="cart-line-art">T</div><div className="cart-line-info"><h3>{listing.title}</h3><p>{store?.display_name ?? 'Marketplace seller'}</p><strong>{currencyAmount(listing.price_minor, listing.currency_code)}</strong>
                    <div className="quantity-control"><button type="button" aria-label={`Decrease ${listing.title} quantity`} disabled={cartBusy === line.id || line.quantity <= 1} onClick={() => void changeQuantity(line, line.quantity - 1)}>−</button><span>{line.quantity}</span><button type="button" aria-label={`Increase ${listing.title} quantity`} disabled={cartBusy === line.id || line.quantity >= 999} onClick={() => void changeQuantity(line, line.quantity + 1)}>+</button><button type="button" className="remove-line" disabled={cartBusy === line.id} onClick={() => void removeLine(line)}>Remove</button></div>
                  </div><strong className="cart-line-total">{currencyAmount(listing.price_minor * line.quantity, listing.currency_code)}</strong>
                </article>
              })}</div>
              <div className="cart-summary"><span>Estimated subtotal</span>{cartSubtotals.map(([currency, total]) => <strong key={currency}>{currencyAmount(total, currency)}</strong>)}<p>Shipping, taxes and final totals are calculated at secure checkout. Checkout is not available yet.</p><button type="button" disabled>Checkout coming soon</button></div>
            </div>}
          <p className="cart-disclaimer">Adding items does not reserve inventory or create an order.</p>
        </section>
      </div>}
      <footer><a className="brand footer-brand" href="/"><span className="brand-mark">T</span><span>TIKORA<span className="brand-light"> MARKETPLACE</span></span></a><span>© 2026 TIKORA Marketplace · Early access</span><span className="preview-label">No live checkout or payment processing</span></footer>
    </div>
  )
}
