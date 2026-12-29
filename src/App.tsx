import { useMemo, useState } from 'react'

type Product = {
  id: number
  name: string
  category: string
  seller: string
  price: number
  currency: string
  badge: string
  gradient: string
  symbol: string
}

const products: Product[] = [
  { id: 1, name: 'Studio Wireless Headphones', category: 'Electronics', seller: 'Northstar Audio', price: 129, currency: 'USD', badge: 'Bestseller', gradient: 'violet', symbol: '◖))' },
  { id: 2, name: 'Everyday Carry Backpack', category: 'Fashion', seller: 'Field & Form', price: 84, currency: 'USD', badge: 'Popular', gradient: 'sand', symbol: '▤' },
  { id: 3, name: 'Minimal Ceramic Set', category: 'Home', seller: 'Clay House Studio', price: 58, currency: 'USD', badge: 'Handmade', gradient: 'rose', symbol: '◒' },
  { id: 4, name: 'Performance Running Shoes', category: 'Sports', seller: 'Stride Supply', price: 112, currency: 'USD', badge: 'New arrival', gradient: 'mint', symbol: '⌁' },
  { id: 5, name: 'Smart Desk Light', category: 'Electronics', seller: 'Luma Works', price: 69, currency: 'USD', badge: 'Editor pick', gradient: 'blue', symbol: '☼' },
  { id: 6, name: 'Botanical Skin Care Kit', category: 'Beauty', seller: 'Root Rituals', price: 42, currency: 'USD', badge: 'Clean beauty', gradient: 'leaf', symbol: '✳' },
]

const categories = ['All', 'Electronics', 'Fashion', 'Home', 'Sports', 'Beauty']

export default function App() {
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('All')
  const [cart, setCart] = useState<number[]>([])
  const [notice, setNotice] = useState('')

  const visibleProducts = useMemo(() => products.filter((product) => {
    const matchesCategory = category === 'All' || product.category === category
    const text = `${product.name} ${product.seller} ${product.category}`.toLowerCase()
    return matchesCategory && text.includes(query.trim().toLowerCase())
  }), [category, query])

  function addToCart(id: number) {
    setCart((items) => [...items, id])
    const product = products.find((item) => item.id === id)
    setNotice(product ? `${product.name} added to your demo basket.` : 'Added to demo basket.')
  }

  return (
    <div className="app-shell">
      <div className="announcement">A world of discovery, all in one marketplace <span>Explore the new way to shop ↗</span></div>
      <header className="topbar">
        <a className="brand" href="/" aria-label="TIKORA Marketplace home"><span className="brand-mark">T</span><span>TIKORA<span className="brand-light"> MARKETPLACE</span></span></a>
        <label className="searchbox"><span aria-hidden="true">⌕</span><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search products, stores and more" aria-label="Search products and stores" /></label>
        <nav className="top-actions" aria-label="Main navigation"><a href="#discover">Discover</a><a href="#sell">Sell on TIKORA</a><button className="basket" type="button" aria-label={`Demo basket with ${cart.length} items`}>Bag <span>{cart.length}</span></button></nav>
      </header>

      <main>
        <section className="hero">
          <div className="hero-copy"><span className="eyebrow">THE WORLD, WITHIN REACH</span><h1>Good finds.<br /><em>Great possibilities.</em></h1><p>Explore distinctive products, independent brands and everyday essentials from sellers around the world.</p><a className="primary-cta" href="#discover">Explore marketplace <span>↗</span></a><div className="hero-footnote">One destination. Countless discoveries.</div></div>
          <div className="hero-art" aria-label="Abstract marketplace collection artwork"><div className="orbit orbit-one" /><div className="orbit orbit-two" /><div className="hero-orb orb-a">✳</div><div className="hero-orb orb-b">◒</div><div className="hero-orb orb-c">⌁</div><div className="hero-caption">DISCOVER<br /><strong>WHAT'S NEXT</strong></div><div className="hero-index">01 / 06</div></div>
        </section>

        <section className="trust-strip" aria-label="Marketplace principles"><div><span>✦</span><p><strong>Made for discovery</strong><small>Products and services in one place</small></p></div><div><span>◎</span><p><strong>Seller-first commerce</strong><small>Built for businesses of every size</small></p></div><div><span>↗</span><p><strong>Designed to go global</strong><small>Local experiences, worldwide ambition</small></p></div></section>

        <section className="catalog" id="discover">
          <div className="section-heading"><div><span className="eyebrow">CURATED FOR YOU</span><h2>Discover something new</h2><p>Explore a sample of what the TIKORA Marketplace experience is designed to offer.</p></div><span className="result-count">{visibleProducts.length} items</span></div>
          <div className="category-row" aria-label="Filter by category">{categories.map((item) => <button key={item} type="button" className={category === item ? 'category active' : 'category'} onClick={() => setCategory(item)} aria-pressed={category === item}>{item}</button>)}</div>
          {notice && <p className="notice" role="status">{notice}</p>}
          <div className="product-grid">{visibleProducts.map((product) => <article className="product-card" key={product.id}><div className={`product-art ${product.gradient}`}><span className="product-badge">{product.badge}</span><span className="product-symbol" aria-hidden="true">{product.symbol}</span><button className="favorite" type="button" aria-label={`Save ${product.name} (demo only)`}>♡</button></div><div className="product-meta"><span>{product.category}</span><span>Sample listing</span></div><h3>{product.name}</h3><p className="seller-name">by {product.seller}</p><div className="product-bottom"><strong>{new Intl.NumberFormat('en-US', { style: 'currency', currency: product.currency, maximumFractionDigits: 0 }).format(product.price)}</strong><button type="button" onClick={() => addToCart(product.id)}>Add <span>+</span></button></div></article>)}</div>
          {visibleProducts.length === 0 && <div className="empty-state"><span>⌕</span><h3>No matching finds</h3><p>Try another search or choose a different category.</p><button type="button" onClick={() => { setQuery(''); setCategory('All') }}>Clear filters</button></div>}
        </section>

        <section className="seller-banner" id="sell"><div><span className="eyebrow">YOUR BUSINESS, YOUR NEXT CHAPTER</span><h2>Bring your store<br />to a bigger world.</h2><p>Give your products and services a place to be discovered.</p></div><a href="mailto:marketplace@tikora.example?subject=Marketplace%20seller%20interest">Explore selling on TIKORA ↗</a></section>
      </main>
      <footer><a className="brand footer-brand" href="/"><span className="brand-mark">T</span><span>TIKORA<span className="brand-light"> MARKETPLACE</span></span></a><span>© 2026 TIKORA Marketplace · Experience preview</span><span className="preview-label">Preview catalogue · No live checkout</span></footer>
    </div>
  )
}