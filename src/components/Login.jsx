 // components/Login.jsx
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { signInWithEmailAndPassword } from 'firebase/auth';
import { auth } from '../firebase';
import {
  Eye as EyeIcon,
  EyeOff as EyeOffIcon,
  Lock as LockIcon,
  Mail as MailIcon,
  AlertCircle as AlertCircleIcon,
  ShoppingBag,
  Shield,
  BarChart3,
  Users,
  Package,
  LogIn,
  ArrowLeft
} from 'lucide-react';

// ==================== STABLE LOGIN FORM COMPONENT ====================
const LoginForm = ({ email, setEmail, password, setPassword, showPassword, setShowPassword, error, loading, onSubmit }) => {
  return (
    <div className="w-full">
      <div className="text-center mb-6">
        <h2 className="text-2xl font-bold text-gray-800">Welcome Back</h2>
        <p className="text-gray-500 text-sm mt-1">Sign in to your admin account</p>
      </div>

      {error && (
        <div className="mb-5 p-3 bg-red-50 border border-red-200 rounded-xl animate-shake">
          <div className="flex items-center gap-2 text-red-600 text-sm">
            <AlertCircleIcon size={16} />
            <p className="font-medium">{error}</p>
          </div>
        </div>
      )}

      <form onSubmit={onSubmit} className="space-y-4">
        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-1">
            Email Address
          </label>
          <div className="relative group">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <MailIcon size={18} className="text-gray-400 group-focus-within:text-blue-500 transition-colors" />
            </div>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 bg-white border border-gray-300 rounded-lg text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              placeholder="admin@pos.com"
              required
              autoComplete="email"
            />
          </div>
        </div>

        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-1">
            Password
          </label>
          <div className="relative group">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <LockIcon size={18} className="text-gray-400 group-focus-within:text-blue-500 transition-colors" />
            </div>
            <input
              type={showPassword ? "text" : "password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full pl-10 pr-12 py-2.5 bg-white border border-gray-300 rounded-lg text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              placeholder="••••••••"
              required
              autoComplete="current-password"
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-400 hover:text-gray-600"
            >
              {showPassword ? <EyeOffIcon size={18} /> : <EyeIcon size={18} />}
            </button>
          </div>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full py-2.5 bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-semibold rounded-lg shadow-md hover:shadow-lg transition-all disabled:opacity-70"
        >
          {loading ? (
            <div className="flex items-center justify-center gap-2">
              <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
              <span>Authenticating...</span>
            </div>
          ) : (
            'Access Dashboard'
          )}
        </button>
      </form>

      <div className="mt-6 pt-4 border-t border-gray-200">
        <div className="flex items-start gap-2">
          <div className="text-green-500 mt-0.5 flex-shrink-0">
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
            </svg>
          </div>
          <p className="text-xs text-gray-500">
            This POS dashboard is strictly private. All access is logged and monitored.
          </p>
        </div>
      </div>
    </div>
  );
};

// ==================== STABLE BRANDING COMPONENT ====================
const BrandingContent = ({ logoUrl }) => {
  const features = [
    { icon: <ShoppingBag size={20} />, text: 'Point of Sale' },
    { icon: <Package size={20} />, text: 'Inventory Management' },
    { icon: <BarChart3 size={20} />, text: 'Sales Analytics' },
    { icon: <Users size={20} />, text: 'Customer Tracking' },
    { icon: <Shield size={20} />, text: 'Secure Admin Access' },
  ];

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center gap-3 mb-8">
        <img src={logoUrl} alt="Logo" className="w-12 h-12 object-contain rounded-xl shadow-lg" />
        <div>
          <h1 className="text-2xl font-bold text-white">Jim's Store</h1>
          <p className="text-blue-200 text-sm">Complete POS Solution</p>
        </div>
      </div>
      
      <div className="flex-1 space-y-6">
        <h2 className="text-3xl font-bold text-white leading-tight">
          Manage Your Business<br />
          <span className="text-blue-300">Effortlessly</span>
        </h2>
        <p className="text-blue-100 text-base">
          Streamline sales, track inventory, and monitor profits – all in one powerful dashboard.
        </p>
        
        <div className="grid grid-cols-2 gap-3 pt-4">
          {features.map((feature, idx) => (
            <div key={idx} className="flex items-center gap-2 text-white/80 text-sm">
              <div className="p-1.5 bg-white/10 rounded-lg">{feature.icon}</div>
              <span className="text-sm font-medium">{feature.text}</span>
            </div>
          ))}
        </div>
      </div>
      
      <div className="mt-8 text-white/60 text-xs">
        <p>© 2026 Jim's Store – Secure POS Platform</p>
      </div>
    </div>
  );
};

// ==================== MAIN LOGIN COMPONENT ====================
const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [showLoginForm, setShowLoginForm] = useState(false);
  const navigate = useNavigate();

  const logoUrl = "https://firebasestorage.googleapis.com/v0/b/mr-jim-bfcfa.firebasestorage.app/o/ChatGPT%20Image%20Apr%2011%2C%202026%2C%2012_46_40%20PM.png?alt=media&token=e4cce0ce-f60a-459f-a3e8-67b480d4e25c";
  const leftBgImage = "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTQxHCPO7srqMLPdheU2FsTTVSX0HaNHTrRIw&s";

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      await signInWithEmailAndPassword(auth, email, password);
      navigate('/dashboard');
    } catch (err) {
      switch (err.code) {
        case 'auth/user-not-found':
        case 'auth/wrong-password':
          setError('Incorrect login details');
          break;
        case 'auth/too-many-requests':
          setError('Access temporarily blocked. Try again later.');
          break;
        default:
          setError('Access denied. Please check your credentials.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      {/* Desktop layout (lg and above) */}
      <div className="hidden lg:flex min-h-screen">
        <div 
          className="w-1/2 p-10 flex flex-col justify-between relative overflow-hidden"
          style={{
            backgroundImage: `linear-gradient(rgba(0, 0, 0, 0.75), rgba(0, 0, 0, 0.75)), url(${leftBgImage})`,
            backgroundSize: 'cover',
            backgroundPosition: 'center',
          }}
        >
          <BrandingContent logoUrl={logoUrl} />
        </div>
        <div className="w-1/2 flex items-center justify-center p-8 bg-gray-50">
          <div className="w-full max-w-md">
            <LoginForm
              email={email}
              setEmail={setEmail}
              password={password}
              setPassword={setPassword}
              showPassword={showPassword}
              setShowPassword={setShowPassword}
              error={error}
              loading={loading}
              onSubmit={handleSubmit}
            />
          </div>
        </div>
      </div>

      {/* Mobile layout - simple toggle without 3D flip */}
      <div className="lg:hidden min-h-screen bg-gray-50 flex items-center justify-center p-4">
        {!showLoginForm ? (
          // Branding view
          <div 
            className="w-full max-w-md rounded-2xl overflow-hidden shadow-xl"
            style={{
              backgroundImage: `linear-gradient(rgba(0, 0, 0, 0.8), rgba(0, 0, 0, 0.8)), url(${leftBgImage})`,
              backgroundSize: 'cover',
              backgroundPosition: 'center',
            }}
          >
            <div className="p-6 min-h-[500px] flex flex-col">
              <div className="flex items-center gap-3 mb-6">
                <img src={logoUrl} alt="Logo" className="w-10 h-10 object-contain rounded-lg" />
                <div>
                  <h1 className="text-xl font-bold text-white">Jim's Store</h1>
                  <p className="text-blue-200 text-xs">Complete POS Solution</p>
                </div>
              </div>
              <div className="flex-1">
                <h2 className="text-2xl font-bold text-white leading-tight mb-3">
                  Manage Your Business<br />
                  <span className="text-blue-300">Effortlessly</span>
                </h2>
                <p className="text-blue-100 text-sm mb-6">
                  Streamline sales, track inventory, and monitor profits – all in one powerful dashboard.
                </p>
                {/* Features list for mobile */}
                <div className="grid grid-cols-2 gap-2 mb-6">
                  {[
                    { icon: <ShoppingBag size={16} />, text: 'POS' },
                    { icon: <Package size={16} />, text: 'Inventory' },
                    { icon: <BarChart3 size={16} />, text: 'Analytics' },
                    { icon: <Users size={16} />, text: 'Customers' },
                  ].map((feature, idx) => (
                    <div key={idx} className="flex items-center gap-2 text-white/80 text-xs">
                      <div className="p-1 bg-white/10 rounded-md">{feature.icon}</div>
                      <span>{feature.text}</span>
                    </div>
                  ))}
                </div>
              </div>
              <button
                onClick={() => setShowLoginForm(true)}
                className="w-full py-2.5 bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-semibold rounded-lg shadow-md flex items-center justify-center gap-2"
              >
                <LogIn size={18} /> Sign In
              </button>
              <p className="text-white/40 text-xs text-center mt-4">© 2026 Jim's Store</p>
            </div>
          </div>
        ) : (
          // Login form view
          <div className="w-full max-w-md bg-white rounded-2xl shadow-xl p-6">
            <button
              onClick={() => setShowLoginForm(false)}
              className="mb-4 text-gray-500 hover:text-gray-700 flex items-center gap-1 text-sm"
            >
              <ArrowLeft size={16} /> Back
            </button>
            <LoginForm
              email={email}
              setEmail={setEmail}
              password={password}
              setPassword={setPassword}
              showPassword={showPassword}
              setShowPassword={setShowPassword}
              error={error}
              loading={loading}
              onSubmit={handleSubmit}
            />
          </div>
        )}
      </div>

      <style>{`
        @keyframes shake {
          0%, 100% { transform: translateX(0); }
          25% { transform: translateX(-4px); }
          75% { transform: translateX(4px); }
        }
        .animate-shake {
          animation: shake 0.25s ease-in-out;
        }
      `}</style>
    </>
  );
};

export default Login;