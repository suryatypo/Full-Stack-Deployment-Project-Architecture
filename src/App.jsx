import { useEffect, useMemo, useState } from "react";
import { Link, NavLink, Route, Routes, useNavigate, useParams } from "react-router-dom";

const money = (value) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(value);

function Header({ cartCount }) {
  return <header className="header"><Link className="logo" to="/">Northstar<span>Market</span></Link><nav><NavLink to="/">Home</NavLink><NavLink to="/shop">Shop</NavLink><NavLink to="/about">About</NavLink></nav><Link className="bag" to="/cart" aria-label={`Cart with ${cartCount} items`}>Bag <b>{cartCount}</b></Link></header>;
}

function Footer() {
  return <footer><div><strong>Northstar Market</strong><p>Considered essentials for modern living.</p></div><div><span>Questions?</span><a href="mailto:hello@northstarmarket.com">hello@northstarmarket.com</a></div><small>© 2026 Northstar Market</small></footer>;
}

function Home({ products }) {
  return <main><section className="hero"><div><p className="eyebrow">The everyday collection</p><h1>Objects for a<br /><em>considered life.</em></h1><p>Useful, beautiful essentials selected for how you live now.</p><Link className="button" to="/shop">Explore the collection →</Link></div><div className="hero-image" role="img" aria-label="Modern interior with a wooden table"><span>New arrival</span></div></section><section className="section"><div className="section-title"><div><p className="eyebrow">Curated for you</p><h2>Featured pieces</h2></div><Link to="/shop">View all →</Link></div><div className="grid">{products.filter((p) => p.featured).map((p) => <ProductCard key={p.id} product={p} />)}</div></section><section className="manifesto"><p>We believe the things you use every day should earn their place — through usefulness, honest materials, and enduring design.</p></section></main>;
}

function ProductCard({ product }) {
  return <Link className="card" to={`/product/${product.id}`}><div className="card-image" style={{ backgroundImage: `url(${product.image})` }}><span>{product.category}</span></div><div className="card-copy"><h3>{product.name}</h3><p>{product.color}</p><strong>{money(product.price)}</strong></div></Link>;
}

function Shop({ products }) {
  const [category, setCategory] = useState("All");
  const [search, setSearch] = useState("");
  const filtered = products.filter((p) => (category === "All" || p.category === category) && `${p.name} ${p.description}`.toLowerCase().includes(search.toLowerCase()));
  return <main className="page"><p className="eyebrow">Shop all</p><h1>Everyday objects,<br /><em>thoughtfully chosen.</em></h1><div className="shop-tools"><div>{["All", "Home", "Carry", "Furniture"].map((c) => <button className={category === c ? "active" : ""} onClick={() => setCategory(c)} key={c}>{c}</button>)}</div><input aria-label="Search products" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search..." /></div><div className="grid">{filtered.map((p) => <ProductCard key={p.id} product={p} />)}</div>{filtered.length === 0 && <p className="empty">No pieces match your search.</p>}</main>;
}

function Product({ products, addToCart }) {
  const { id } = useParams();
  const product = products.find((p) => p.id === id);
  const navigate = useNavigate();
  if (!product) return <main className="page empty">Product not found.</main>;
  return <main className="detail"><div className="detail-image" style={{ backgroundImage: `url(${product.image})` }}></div><div className="detail-copy"><p className="eyebrow">{product.category}</p><h1>{product.name}</h1><strong>{money(product.price)}</strong><p>{product.description}</p><dl><div><dt>Finish</dt><dd>{product.color}</dd></div><div><dt>Shipping</dt><dd>Free over ₹100</dd></div></dl><button className="button" onClick={() => { addToCart(product); navigate("/cart"); }}>Add to bag — {money(product.price)}</button></div></main>;
}

function Cart({ cart, setCart }) {
  const navigate = useNavigate();
  const total = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const change = (id, delta) => setCart((old) => old.map((i) => i.id === id ? { ...i, quantity: Math.max(1, i.quantity + delta) } : i));
  return <main className="page cart-page"><p className="eyebrow">Your selection</p><h1>Shopping bag</h1>{cart.length === 0 ? <div className="empty"><p>Your bag is waiting.</p><Link className="button" to="/shop">Start shopping</Link></div> : <><div className="cart-list">{cart.map((item) => <div className="cart-item" key={item.id}><div style={{ backgroundImage: `url(${item.image})` }} /><div><h3>{item.name}</h3><p>{item.color}</p><button onClick={() => setCart((old) => old.filter((i) => i.id !== item.id))}>Remove</button></div><div className="qty"><button onClick={() => change(item.id, -1)}>−</button><span>{item.quantity}</span><button onClick={() => change(item.id, 1)}>+</button></div><strong>{money(item.price * item.quantity)}</strong></div>)}</div><aside><p>Subtotal</p><h2>{money(total)}</h2><small>Shipping calculated at checkout.</small><button className="button" onClick={() => navigate("/checkout")}>Continue to checkout</button></aside></>}</main>;
}

function Checkout({ cart, setCart }) {
  const [done, setDone] = useState(null);
  const [error, setError] = useState("");
  const [processing, setProcessing] = useState(false);
  const total = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const submit = async (e) => {
    e.preventDefault();
    setProcessing(true); setError("");
    const data = new FormData(e.currentTarget);
    const customer = { name: data.get("name"), email: data.get("email"), address: data.get("address"), city: data.get("city"), zip: data.get("zip") };
    try {
      const paymentResponse = await fetch("/api/payments/fake", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ cardNumber: data.get("card"), expiry: data.get("expiry"), cvv: data.get("cvv"), amount: total }) });
      const paymentData = await paymentResponse.json();
      if (!paymentResponse.ok) throw new Error(paymentData.error || "Payment was declined");
      const response = await fetch("/api/orders", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ customer, items: cart.map(({ id, quantity }) => ({ id, quantity })), payment: paymentData }) });
      if (!response.ok) throw new Error("Could not place your order");
      setDone(await response.json()); setCart([]);
    } catch (err) { setError(err.message); }
    finally { setProcessing(false); }
  };
  if (done) return <main className="page success"><p className="eyebrow">Order confirmed</p><h1>Thank you.</h1><p>Your order <strong>{done.id}</strong> is confirmed. A receipt has been prepared for {done.customer.email}.</p><p>Fake payment transaction: <strong>{done.payment.transactionId}</strong></p><Link className="button" to="/">Return home</Link></main>;
  return <main className="page checkout"><div><p className="eyebrow">Secure checkout</p><h1>Almost yours.</h1><form onSubmit={submit}><label>Full name<input required name="name" /></label><label>Email<input required type="email" name="email" /></label><label>Address<input required name="address" /></label><div className="two"><label>City<input required name="city" /></label><label>ZIP<input required name="zip" /></label></div><div className="payment-box"><p className="eyebrow">Fake payment gateway</p><small>Demo card: 4242 4242 4242 4242 · Any future expiry · Any 3-digit CVV. Card starting 4000 is declined.</small><label>Card number<input required name="card" inputMode="numeric" placeholder="4242 4242 4242 4242" /></label><div className="two"><label>Expiry<input required name="expiry" placeholder="12/30" /></label><label>CVV<input required name="cvv" inputMode="numeric" placeholder="123" /></label></div></div><button className="button" type="submit" disabled={processing}>{processing ? "Processing payment..." : `Pay & place order — ${money(total)}`}</button>{error && <p className="error">{error}</p>}</form></div><aside><h2>Order summary</h2>{cart.map((i) => <p key={i.id}>{i.name} × {i.quantity}<strong>{money(i.price * i.quantity)}</strong></p>)}<hr /><h3>Total <strong>{money(total)}</strong></h3></aside></main>;
}

function About() {
  return <main className="page about"><p className="eyebrow">Our point of view</p><h1>Less, but better.</h1><p>Northstar Market began with a simple question: why should the objects we use every day be anything less than useful, honest, and beautiful?</p><p>We partner with independent makers and responsible studios to bring together a small collection of everyday pieces. Each item is selected for utility, material integrity, and the ability to age well.</p></main>;
}

export default function App() {
  const [products, setProducts] = useState([]);
  const [cart, setCart] = useState(() => JSON.parse(localStorage.getItem("northstar-cart") || "[]"));
  const [loading, setLoading] = useState(true);
  useEffect(() => { fetch("/api/products").then((r) => r.json()).then(setProducts).finally(() => setLoading(false)); }, []);
  useEffect(() => localStorage.setItem("northstar-cart", JSON.stringify(cart)), [cart]);
  const cartCount = useMemo(() => cart.reduce((sum, i) => sum + i.quantity, 0), [cart]);
  const addToCart = (product) => setCart((old) => old.some((i) => i.id === product.id) ? old.map((i) => i.id === product.id ? { ...i, quantity: i.quantity + 1 } : i) : [...old, { ...product, quantity: 1 }]);
  if (loading) return <div className="loading">Northstar Market</div>;
  return <><Header cartCount={cartCount} /><Routes><Route path="/" element={<Home products={products} />} /><Route path="/shop" element={<Shop products={products} />} /><Route path="/product/:id" element={<Product products={products} addToCart={addToCart} />} /><Route path="/cart" element={<Cart cart={cart} setCart={setCart} />} /><Route path="/checkout" element={<Checkout cart={cart} setCart={setCart} />} /><Route path="/about" element={<About />} /><Route path="*" element={<main className="page empty"><h1>Page not found</h1><Link to="/">Return home</Link></main>} /></Routes><Footer /></>;
}
