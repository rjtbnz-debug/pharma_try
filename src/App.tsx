import type { CSSProperties } from 'react';
import { BrowserRouter, NavLink, Route, Routes } from 'react-router-dom';
import { OrdersPage } from './pages/OrdersPage';
import { OrderDetailPage } from './pages/OrderDetailPage';
import { InventoryPage } from './pages/InventoryPage';
import { useCartStore } from './store/cartStore';

const navLinkStyle: CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  gap: '0.35rem',
};

function Shell() {
  const cartItems = useCartStore((state) => state.items.length);

  return (
    <div className="app-shell">
      <header className="app-header">
        <h1>PharmaTrack</h1>
        <span className="badge">Cart {cartItems}</span>
      </header>
      <main className="app-content">
        <Routes>
          <Route path="/" element={<OrdersPage />} />
          <Route path="/orders/:orderId" element={<OrderDetailPage />} />
          <Route path="/inventory" element={<InventoryPage />} />
        </Routes>
      </main>
      <nav className="bottom-nav" aria-label="Primary">
        <NavLink to="/" style={navLinkStyle} className={({ isActive }) => (isActive ? 'active' : '')} end>
          <span role="img" aria-label="Orders">
            📦
          </span>
          <span>Orders</span>
        </NavLink>
        <NavLink to="/inventory" style={navLinkStyle} className={({ isActive }) => (isActive ? 'active' : '')}>
          <span role="img" aria-label="Inventory">
            📊
          </span>
          <span>Inventory</span>
        </NavLink>
      </nav>
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <Shell />
    </BrowserRouter>
  );
}
