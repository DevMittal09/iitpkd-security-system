'use client';
import { useEffect, useState } from 'react';
import { createClient } from '@/utils/supabase/client';
import QRCode from 'react-qr-code';

export default function StudentDashboard() {
  const [myPasses, setMyPasses] = useState<any[]>([]);
  const supabase = createClient();

  useEffect(() => {
    const fetchPasses = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      const { data } = await supabase.from('passes').select(`*, visitors(*), profiles!passes_host_id_fkey(full_name)`)
        .eq('requester_id', user.id).order('scheduled_time', { ascending: false });
      if (data) setMyPasses(data);
    };
    fetchPasses();
  }, [supabase]);

  return (
    <div className="max-w-5xl mx-auto">
      <header className="flex justify-between items-end mb-10">
        <div>
          <h1 className="text-4xl font-extrabold text-slate-900 tracking-tight">My Passes</h1>
          <p className="text-slate-500 mt-1">Track and manage your visitor gate entries.</p>
        </div>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
        {myPasses.map((pass) => (
          <div key={pass.id} className="card relative overflow-hidden flex flex-col items-center">
            {/* Ticket Header Decor */}
            <div className={`absolute top-0 left-0 right-0 h-2 ${
              pass.status === 'approved' ? 'bg-green-500' : pass.status === 'pending' ? 'bg-yellow-500' : 'bg-red-500'
            }`} />

            <span className={`self-end text-[10px] font-bold uppercase tracking-widest px-2 py-1 rounded mb-4 ${
              pass.status === 'approved' ? 'bg-green-100 text-green-700' : 'bg-yellow-100 text-yellow-700'
            }`}>
              {pass.status}
            </span>

            {pass.status === 'approved' ? (
              <div className="p-3 bg-white border border-slate-100 rounded-xl shadow-inner mb-6">
                <QRCode value={pass.unique_code} size={140} />
              </div>
            ) : (
              <div className="w-full h-32 flex items-center justify-center bg-slate-50 border-2 border-dashed border-slate-200 rounded-xl mb-6">
                <p className="text-slate-400 text-xs italic">Awaiting Approval</p>
              </div>
            )}

            <h3 className="text-xl font-bold text-slate-800">{pass.visitors?.full_name}</h3>
            <p className="text-sm text-slate-500 mb-4">Host: {pass.profiles?.full_name}</p>

            <div className="w-full grid grid-cols-2 gap-2 border-t border-slate-100 pt-4 text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
              <div>
                <p className="text-slate-400">Date</p>
                <p className="text-slate-800">{new Date(pass.scheduled_time).toLocaleDateString()}</p>
              </div>
              <div className="text-right">
                <p className="text-slate-400">Code</p>
                <p className="text-slate-800 font-mono">{pass.unique_code}</p>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}