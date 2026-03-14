import { useState, useEffect } from 'react';
import { Outlet, useNavigate, useLocation, Link } from 'react-router-dom';
import { signOut, auth } from '../firebase';
import { useAuth } from '../context/AuthContext';
import { getLowStock } from '../services/api';
import toast from 'react-hot-toast';

const nav = [
  { path: '/dashboard', label: 'Dashboard', icon: '📊' },
  { path: '/products', label: 'Products', icon: '📦' },
  { path: '/receipts', label: 'Receipts', icon: '📥' },
  { path: '/deliveries', label: 'Delivery Orders', icon: '📤' },
  { path: '/transfers', label: 'Transfers', icon: '🔄' },
  { path: '/adjustments', label: 'Inventory Adjustments', icon: '✏️' },
  { path: '/history', label: 'Move History', icon: '📋' },
  { path: '/settings', label: 'Settings', icon: '⚙️' },
];

const titles = {
  '/dashboard': 'Dashboard',
  '/products': 'Products',
  '/receipts': 'Receipts',
  '/deliveries': 'Deliveries',
  '/transfers': 'Transfers',
  '/adjustments': 'Adjustments',
  '/history': 'Move History',
  '/settings': 'Settings',
};

function getPageTitle(pathname) {
  if (pathname.startsWith('/products/') && pathname !== '/products') return 'Product Detail';
  return titles[pathname] || 'CoreInventory';
}

export default function Layout() {
  const navigate = useNavigate();
  const location = useLocation();
  const { currentUser } = useAuth();
  const userName = currentUser?.displayName || currentUser?.email?.split('@')[0] || 'User';
  const userEmail = currentUser?.email || '';
  const [search, setSearch] = useState('');
  const [lowStockCount, setLowStockCount] = useState(0);
  const [lowStockList, setLowStockList] = useState([]);
  const [showNotifications, setShowNotifications] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  useEffect(() => {
    getLowStock()
      .then((list) => {
        setLowStockCount(list.length);
        setLowStockList(list);
      })
      .catch(() => {});
  }, [location.pathname]);

  const handleSearch = (e) => {
    e.preventDefault();
    if (search.trim()) navigate(`/products?q=${encodeURIComponent(search.trim())}`);
  };

  const handleLogout = async () => {
    try {
      await signOut(auth);
      navigate('/login');
      toast.success('Logged out');
    } catch (err) {
      toast.error(err?.message || 'Logout failed');
    }
  };

  const pathname = location.pathname;

  return (
    <div className="flex min-h-screen bg-slate-100">
      <aside
        className={`bg-slate-900 text-white flex flex-col transition-all duration-200 ${
          sidebarCollapsed ? 'w-20' : 'w-64'
        }`}
      >
        <div className="p-4 flex items-center justify-between border-b border-slate-700">
          {!sidebarCollapsed && <span className="font-bold text-lg">CoreInventory</span>}
          <button
            type="button"
            onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
            className="p-1 rounded hover:bg-slate-700"
            aria-label="Toggle sidebar"
          >
            {sidebarCollapsed ? '→' : '←'}
          </button>
        </div>
        <nav className="flex-1 p-2 space-y-1 overflow-y-auto">
          {nav.map((item) => {
            const isActive = pathname === item.path || (item.path !== '/products' && pathname.startsWith(item.path));
            return (
              <Link
                key={item.path}
                to={item.path}
                className={`flex items-center gap-3 px-3 py-2 rounded-lg transition-colors ${
                  isActive ? 'bg-slate-700 text-white' : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                }`}
              >
                <span className="text-xl">{item.icon}</span>
                {!sidebarCollapsed && <span>{item.label}</span>}
              </Link>
            );
          })}
        </nav>
        <div className="p-3 border-t border-slate-700">
          <div className={`flex items-center gap-2 ${sidebarCollapsed ? 'justify-center' : ''}`}>
            <div className="w-8 h-8 rounded-full bg-slate-600 flex items-center justify-center text-sm font-medium flex-shrink-0">
              {userName.charAt(0).toUpperCase()}
            </div>
            {!sidebarCollapsed && (
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium truncate">{userName}</p>
                <p className="text-xs text-slate-400 truncate">{userEmail}</p>
              </div>
            )}
          </div>
          {!sidebarCollapsed && (
            <button
              type="button"
              onClick={handleLogout}
              className="mt-2 w-full py-1.5 text-sm rounded bg-slate-700 hover:bg-slate-600"
            >
              Logout
            </button>
          )}
        </div>
      </aside>

      <main className="flex-1 flex flex-col min-w-0">
        <header className="bg-white border-b border-slate-200 px-4 py-3 flex items-center gap-4 flex-wrap">
          <h1 className="text-xl font-semibold text-slate-900">{getPageTitle(pathname)}</h1>
          <form onSubmit={handleSearch} className="flex-1 min-w-[200px] max-w-md">
            <input
              type="search"
              placeholder="Search products by name or SKU..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-slate-900 focus:border-transparent"
            />
          </form>
          <div className="relative">
            <button
              type="button"
              onClick={() => setShowNotifications(!showNotifications)}
              className="relative p-2 rounded-lg hover:bg-slate-100"
              aria-label="Notifications"
            >
              🔔
              {lowStockCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 bg-red-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center">
                  {lowStockCount > 9 ? '9+' : lowStockCount}
                </span>
              )}
            </button>
            {showNotifications && (
              <>
                <div className="fixed inset-0 z-10" onClick={() => setShowNotifications(false)} aria-hidden="true" />
                <div className="absolute right-0 mt-1 w-72 bg-white border border-slate-200 rounded-lg shadow-lg z-20 py-2 max-h-80 overflow-y-auto">
                  <p className="px-3 py-1 text-sm font-medium text-slate-700">Low stock</p>
                  {lowStockList.length === 0 ? (
                    <p className="px-3 py-2 text-sm text-slate-500">No low stock items</p>
                  ) : (
                    <ul className="text-sm">
                      {lowStockList.slice(0, 10).map((p) => (
                        <li key={p.id} className="px-3 py-1.5 hover:bg-slate-50">
                          <Link to={`/products/${p.id}`} onClick={() => setShowNotifications(false)}>
                            {p.name} ({p.sku}) — {p.total_qty ?? 0} &lt; {p.reorder_point}
                          </Link>
                        </li>
                      ))}
                      {lowStockList.length > 10 && (
                        <li className="px-3 py-1.5 text-slate-500">
                          <Link to="/products" onClick={() => setShowNotifications(false)}>
                            View all...
                          </Link>
                        </li>
                      )}
                    </ul>
                  )}
                </div>
              </>
            )}
          </div>
        </header>

        <div className="flex-1 p-4 overflow-auto">
          <Outlet />
        </div>
      </main>
    </div>
  );
}