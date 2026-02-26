'use client';
import Link from 'next/link';
import { useRouter, usePathname } from 'next/navigation';
import { createClient } from '@/utils/supabase/client';
import { useEffect, useState } from 'react';

export default function Navbar() {
  const router = useRouter();
  const pathname = usePathname();
  const supabase = createClient();
  const [userRole, setUserRole] = useState<string | null>(null);

  useEffect(() => {
    const fetchUser = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        const { data } = await supabase.from('profiles').select('role').eq('id', user.id).single();
        if (data) setUserRole(data.role);
      }
    };
    fetchUser();
  }, [pathname, supabase]); // Re-run when the route changes

  const handleLogout = async () => {
    await supabase.auth.signOut();
    setUserRole(null);
    router.push('/login');
  };

  // Don't show Navbar on login or signup pages
  if (pathname === '/login' || pathname === '/signup') return null;

  return (
    <nav className="bg-white border-b border-slate-200 shadow-sm sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16 items-center">
          
          {/* Logo / Brand */}
          <div className="flex-shrink-0 flex items-center gap-2">
            <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
              <span className="text-white font-bold text-xl">G</span>
            </div>
            <span className="font-bold text-xl tracking-tight text-slate-800">GatePass<span className="text-blue-600">Pro</span></span>
          </div>

          {/* Dynamic Links based on Role */}
          {userRole && (
            <div className="flex items-center gap-6">
              {userRole === 'student' && (
                <>
                  <Link href="/student/request" className="text-sm font-medium text-slate-600 hover:text-blue-600 transition">Request Pass</Link>
                  <Link href="/student/dashboard" className="text-sm font-medium text-slate-600 hover:text-blue-600 transition">My Passes</Link>
                </>
              )}
              {userRole === 'faculty' && (
                <Link href="/faculty/dashboard" className="text-sm font-medium text-slate-600 hover:text-blue-600 transition">Dashboard</Link>
              )}
              {userRole === 'security' && (
                <Link href="/security/scanner" className="text-sm font-medium text-slate-600 hover:text-blue-600 transition">Scanner</Link>
              )}
              
              {/* Logout Button */}
              <button 
                onClick={handleLogout}
                className="ml-4 bg-slate-100 text-slate-700 px-4 py-2 rounded-lg text-sm font-semibold hover:bg-slate-200 hover:text-red-600 transition"
              >
                Sign Out
              </button>
            </div>
          )}

        </div>
      </div>
    </nav>
  );
}