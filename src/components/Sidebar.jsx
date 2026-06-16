 import React from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { signOut } from 'firebase/auth';
import { auth } from '../firebase';
import {
  LayoutDashboard as DashboardIcon,
  Package as PackageIcon,
  ShoppingCart as SalesIcon,
  Receipt as ExpensesIcon,
  BarChart3 as ReportIcon,
  LogOut as LogOutIcon,
  Menu as MenuIcon,
  X as CloseIcon,
  ChevronLeft as ChevronLeftIcon,
  ChevronRight as ChevronRightIcon,
  Bell as BellIcon
} from 'lucide-react';

const Sidebar = ({ collapsed, setCollapsed, mobileMenuOpen, setMobileMenuOpen }) => {
  const location = useLocation();
  const navigate = useNavigate();

  const menuItems = [
    { path: '/dashboard', label: 'Dashboard', icon: <DashboardIcon size={20} /> },
    { path: '/products', label: 'Products', icon: <PackageIcon size={20} /> },
    { path: '/orders', label: 'Sales', icon: <SalesIcon size={20} /> },
    { path: '/expenses', label: 'Expenses', icon: <ExpensesIcon size={20} /> },
    { path: '/report', label: 'Report', icon: <ReportIcon size={20} /> },
  ];

  const handleLogout = async () => {
    try {
      await signOut(auth);
      navigate('/login');
    } catch (error) {
      console.error('Error logging out:', error);
    }
  };

  const LogoImage = ({ className }) => (
    <img 
      src="https://firebasestorage.googleapis.com/v0/b/mr-jim-bfcfa.firebasestorage.app/o/ChatGPT%20Image%20Apr%2011%2C%202026%2C%2012_46_40%20PM.png?alt=media&token=e4cce0ce-f60a-459f-a3e8-67b480d4e25c"
      alt="POS Logo"
      className={className}
    />
  );

  return (
    <>
      {/* Mobile Menu Button */}
      <button
        onClick={() => setMobileMenuOpen(true)}
        className="lg:hidden fixed top-4 left-4 z-50 p-2 bg-white shadow-md rounded-lg text-gray-700"
      >
        <MenuIcon size={24} />
      </button>

      {/* Mobile Overlay */}
      {mobileMenuOpen && (
        <div
          className="lg:hidden fixed inset-0 bg-black/30 z-40"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* Mobile Sidebar - Light Theme */}
      <div className={`
        lg:hidden fixed inset-y-0 left-0 w-64 bg-white border-r border-gray-200 z-40
        transform transition-transform duration-300
        ${mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'}
      `}>
        <div className="flex flex-col h-full">
          <div className="relative p-4 border-b border-gray-200">
            <button
              onClick={() => setMobileMenuOpen(false)}
              className="absolute top-3 right-3 p-2 hover:bg-gray-100 rounded-lg z-10"
            >
              <CloseIcon size={20} className="text-gray-500" />
            </button>
            <div className="flex flex-col items-center pt-2">
              <LogoImage className="w-14 h-14 object-contain mb-3" />
              <h1 className="text-xl font-bold text-gray-800">POS System</h1>
              <p className="text-xs text-gray-500 mt-1">Admin Panel</p>
            </div>
          </div>

          <div className="flex-1 p-4 space-y-2 overflow-y-auto">
            {menuItems.map((item) => (
              <Link
                key={item.path}
                to={item.path}
                onClick={() => setMobileMenuOpen(false)}
                className={`flex items-center gap-3 px-4 py-3 rounded-lg transition-all duration-200 ${
                  location.pathname === item.path
                    ? 'bg-blue-50 text-blue-600 border-l-4 border-blue-500'
                    : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50'
                }`}
              >
                <div className={location.pathname === item.path ? 'text-blue-500' : 'text-gray-400'}>
                  {item.icon}
                </div>
                <span className="font-medium whitespace-nowrap">{item.label}</span>
              </Link>
            ))}
          </div>

          <div className="p-4 border-t border-gray-200">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-8 h-8 bg-gradient-to-r from-blue-600 to-cyan-500 rounded-full flex items-center justify-center">
                <span className="text-white font-bold">A</span>
              </div>
              <div className="flex-1">
                <p className="text-sm font-medium text-gray-800">Admin</p>
                <p className="text-xs text-gray-500">Full Access</p>
              </div>
              <BellIcon size={18} className="text-gray-400" />
            </div>
            <button
              onClick={handleLogout}
              className="flex items-center gap-3 w-full px-4 py-3 text-red-600 hover:text-red-700 hover:bg-red-50 rounded-lg transition-colors"
            >
              <LogOutIcon size={18} />
              <span>Logout</span>
            </button>
          </div>
        </div>
      </div>

      {/* Desktop Sidebar - Light Theme */}
      <div className={`
        hidden lg:flex flex-col h-screen bg-white border-r border-gray-200
        ${collapsed ? 'w-20' : 'w-64'} transition-all duration-300
      `}>
        <div className={`relative border-b border-gray-200 ${collapsed ? 'py-4' : 'pt-6 pb-4'}`}>
          {!collapsed ? (
            <>
              <button
                onClick={() => setCollapsed(true)}
                className="absolute top-3 right-3 p-2 hover:bg-gray-100 rounded-lg transition-colors"
                aria-label="Collapse sidebar"
              >
                <ChevronLeftIcon size={20} className="text-gray-500" />
              </button>
              <div className="flex flex-col items-center px-2">
                <LogoImage className="w-14 h-14 object-contain mb-3" />
                <h1 className="text-xl font-bold text-gray-800">POS System</h1>
                <p className="text-xs text-gray-500 mt-1">Admin Panel</p>
              </div>
            </>
          ) : (
            <div className="flex flex-col items-center justify-center">
              <button
                onClick={() => setCollapsed(false)}
                className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
                aria-label="Expand sidebar"
              >
                <ChevronRightIcon size={18} className="text-gray-500" />
              </button>
            </div>
          )}
        </div>

        <div className="flex-1 p-4 space-y-2 overflow-y-auto">
          {menuItems.map((item) => (
            <Link
              key={item.path}
              to={item.path}
              className={`flex items-center gap-3 px-4 py-3 rounded-lg transition-all duration-200 ${
                location.pathname === item.path
                  ? 'bg-blue-50 text-blue-600'
                  : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50'
              } ${collapsed ? 'justify-center' : ''}`}
              title={collapsed ? item.label : ''}
            >
              <div className={location.pathname === item.path ? 'text-blue-500' : 'text-gray-400'}>
                {item.icon}
              </div>
              {!collapsed && <span className="font-medium whitespace-nowrap">{item.label}</span>}
            </Link>
          ))}
        </div>

        <div className={`p-4 border-t border-gray-200 ${collapsed ? 'text-center' : ''}`}>
          {!collapsed ? (
            <>
              <div className="flex items-center gap-3 mb-4">
                <div className="w-8 h-8 bg-gradient-to-r from-blue-600 to-cyan-500 rounded-full flex items-center justify-center">
                  <span className="text-white font-bold">A</span>
                </div>
                <div className="flex-1">
                  <p className="text-sm font-medium text-gray-800">Admin</p>
                  <p className="text-xs text-gray-500">Full Access</p>
                </div>
                <BellIcon size={18} className="text-gray-400" />
              </div>
              <button
                onClick={handleLogout}
                className="flex items-center gap-3 w-full px-4 py-3 text-red-600 hover:text-red-700 hover:bg-red-50 rounded-lg transition-colors"
              >
                <LogOutIcon size={18} />
                <span>Logout</span>
              </button>
            </>
          ) : (
            <div className="space-y-4">
              <div className="w-10 h-10 bg-gradient-to-r from-blue-600 to-cyan-500 rounded-full flex items-center justify-center mx-auto">
                <span className="text-white font-bold text-sm">A</span>
              </div>
              <button
                onClick={handleLogout}
                className="p-3 text-red-600 hover:text-red-700 hover:bg-red-50 rounded-lg transition-colors mx-auto block"
                title="Logout"
              >
                <LogOutIcon size={20} />
              </button>
            </div>
          )}
        </div>
      </div>
    </>
  );
};

export default Sidebar;