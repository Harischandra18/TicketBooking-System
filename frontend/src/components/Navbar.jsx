import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

function Navbar() {
  const { user, logout } = useAuth();

  return (
    <nav className="fixed w-full top-0 z-50 bg-brand-dark/80 backdrop-blur-md border-b border-neutral-800/50">
      <div className="max-w-7xl mx-auto px-6 lg:px-8">
        <div className="flex justify-between items-center h-20">
          <Link to="/" className="text-2xl font-extrabold tracking-tight text-white flex items-center gap-2">
            brand<span className="text-brand-red">.</span>
          </Link>
          
          <div className="flex items-center gap-6 font-medium text-sm">
            {user ? (
              <>
                {user.role === 'CUSTOMER' && (
                  <>
                    <Link to="/" className="text-gray-400 hover:text-white transition-colors">Events</Link>
                    <Link to="/bookings" className="text-gray-400 hover:text-white transition-colors">My Bookings</Link>
                    <Link to="/waitlist" className="text-gray-400 hover:text-white transition-colors">Waitlist</Link>
                  </>
                )}
                {user.role === 'ORGANISER' && (
                  <>
                    <Link to="/" className="text-gray-400 hover:text-white transition-colors">Events</Link>
                    <Link to="/organiser" className="text-gray-400 hover:text-white transition-colors">Dashboard</Link>
                  </>
                )}
                {user.role === 'ADMIN' && (
                  <>
                    <Link to="/" className="text-gray-400 hover:text-white transition-colors">Events</Link>
                    <Link to="/admin" className="text-gray-400 hover:text-white transition-colors">Admin</Link>
                  </>
                )}
                <div className="flex items-center gap-4 ml-2 pl-6 border-l border-neutral-800">
                  <div className="flex items-center gap-3 bg-neutral-900 rounded-full py-1.5 px-4 border border-neutral-800 cursor-default">
                    <div className="w-6 h-6 rounded-full bg-brand-red flex items-center justify-center text-white font-bold text-xs">
                      {user.name.charAt(0).toUpperCase()}
                    </div>
                    <span className="text-white text-xs">{user.name}</span>
                  </div>
                  <button onClick={logout} className="text-xs text-neutral-400 hover:text-white transition-colors">
                    Logout
                  </button>
                </div>
              </>
            ) : (
              <div className="flex items-center gap-4">
                <Link to="/login" className="text-gray-300 hover:text-white transition-colors px-4 py-2">Log in</Link>
                <Link to="/register" className="bg-white hover:bg-gray-200 text-black px-6 py-2.5 rounded-full font-bold transition-all transform hover:scale-105">Sign up</Link>
              </div>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
}

export default Navbar;
