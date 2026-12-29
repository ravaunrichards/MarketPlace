import { useEffect, useMemo, useState } from 'react'
import { isSupabaseConfigured, supabase } from './lib/supabase'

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
type CartItem = { quantity: number }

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

export default function App() {
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('All')
  const [cartCount, setCartCount] = useState(0)
  const [notice, setNotice] = useState('')
  const [products, setProducts] = useState<Product[]>(sampleProducts)
  const [loading, setLoading] = useState(isSupabaseConfigured)
  const [catalogMessage, setCatalogMessage] = useState(isSupabaseConfigured ? 'Loading live listings…' : 'Preview catalogue — sample listings only.')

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
          return { id: item.id, name: item.title, category: item.category, seller: store?.display_name ?? 'Marketplace seller',
            price: item.price_minor / (10 ** (new Intl.NumberFormat('en-US', { style: 'currency', currency: item.currency_code }).resolvedOptions().maximumFractionDigits ?? 2)), currency: item.currency_code, badge: 'Active listing',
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
    let active = true
    async function loadCart() {
      if (!supabase) return
      const { data: authData } = await supabase.auth.getUser()
      if (!active || !authData.user) return
      const { data: cart, error: cartError } = await supabase.from('marketplace_carts')
        .select('id').eq('status', 'active').maybeSingle()
      if (!active || cartError || !cart) return
      const { data: items, error } = await supabase.from('marketplace_cart_items')
        .select('quantity').eq('cart_id', cart.id).returns<CartItem[]>()
      if (!active || error) return
      setCartCount((items ?? []).reduce((total, item) => total + item.quantity, 0))
    }
    void loadCart()
    return () => { active = false }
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
        setNotice(error.message.includes('unavailable') ? 'This listing is no longer available.' : 'We could not update your basket. Please try again.')
        return
      }
      setCartCount((count) => count + 1)
      setNotice(product ? `${product.name} added to your basket.` : 'Added to your basket.')
      return
    }
    setCartCount((count) => count + 1)
    setNotice(product ? `${product.name} added to your preview basket. Checkout is not enabled.` : 'Added to preview basket.')
  }

  return (
    <div className="app-shell">
      <div className="announcement">A world of discovery, all in one marketplace <span>Explore the new way to shop ↗</span></div>
      <header className="topbar">
        <a className="brand" href="/" aria-label="TIKORA Marketplace home"><span className="brand-mark">T</span><span>TIKORA<span className="brand-light"> MARKETPLACE</span></span></a>
        <label className="searchbox"><span aria-hidden="true">⌕</span><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search products, stores and more" aria-label="Search products and stores" /></label>
        <nav className="top-actions" aria-label="Main navigation"><a href="#discover">Discover</a><a href="#sell">Sell on TIKORA</a><button className="basket" type="button" aria-label={`Basket with ${cartCount} items`} onClick={() => setNotice(isSupabaseConfigured ? `Your basket contains ${cartCount} item(s). Secure checkout is not available yet.` : `Preview basket contains ${cartCount} sample item(s). Checkout is not enabled.`)}>Bag <span>{cartCount}</span></button></nav>
      </header>
      <main>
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
        <section className="seller-banner" id="sell"><div><span className="eyebrow">YOUR BUSINESS, YOUR NEXT CHAPTER</span><h2>Bring your store<br />to a bigger world.</h2><p>Give your products and services a place to be discovered.</p></div><a href="#discover">Seller onboarding is coming soon ↗</a></section>
      </main>
      <footer><a className="brand footer-brand" href="/"><span className="brand-mark">T</span><span>TIKORA<span className="brand-light"> MARKETPLACE</span></span></a><span>© 2026 TIKORA Marketplace · Early access</span><span className="preview-label">No live checkout or payment processing</span></footer>
    </div>
  )
}
