'use client';
import { useEffect, useState } from 'react';
import { createClient } from '@/utils/supabase/client';
import { useRouter } from 'next/navigation';

export default function FacultyDashboard() {
  const [pendingPasses, setPendingPasses] = useState<any[]>([]);
  const [approvedPasses, setApprovedPasses] = useState<any[]>([]);
  const [facultyId, setFacultyId] = useState<string | null>(null);
  const supabase = createClient();
  const router = useRouter();

  useEffect(() => {
    const getUser = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) setFacultyId(user.id);
    };
    getUser();
  }, [supabase]);

  useEffect(() => {
    if (!facultyId) return;

    const fetchPasses = async () => {
      // 1. Fetch ALL passes assigned to this faculty member
      const { data, error } = await supabase
        .from('passes')
        .select(`
          id, unique_code, scheduled_time, status,
          visitors ( full_name, gov_id_number )
        `)
        .eq('host_id', facultyId)
        .order('scheduled_time', { ascending: true });
      
      if (data) {
        // 2. Split them into two separate lists for our two columns!
        setPendingPasses(data.filter(p => p.status === 'pending'));
        setApprovedPasses(data.filter(p => p.status === 'approved'));
      }
    };
    
    fetchPasses();

    // 3. Upgraded Real-time listener: Listen to ALL changes (inserts AND updates)
    const channel = supabase
      .channel('realtime-passes')
      .on('postgres_changes', { 
        event: '*', 
        schema: 'public', 
        table: 'passes',
        filter: `host_id=eq.${facultyId}` 
      }, () => {
        fetchPasses(); // Re-fetch immediately when anything changes
      })
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [facultyId, supabase]);

  const updatePassStatus = async (passId: string, newStatus: 'approved' | 'rejected') => {
    const { error } = await supabase
      .from('passes')
      .update({ status: newStatus })
      .eq('id', passId);
      
    if (error) {
      alert('Error updating pass: ' + error.message);
    }
    // Note: We don't even need to manually update the state array here anymore!
    // Our upgraded real-time listener will instantly catch the database update and refresh the lists.
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    router.push('/login');
  };

  return (
    <div className="p-8 max-w-6xl mx-auto text-black">
      <div className="flex justify-between items-center mb-8 border-b pb-4">
        <h1 className="text-3xl font-bold">Faculty Dashboard</h1>
        <button 
          onClick={handleLogout}
          className="bg-red-600 text-white px-4 py-2 rounded hover:bg-red-700 font-medium transition"
        >
          Log Out
        </button>
      </div>
      
      {/* TWO COLUMN GRID LAYOUT */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        
        {/* LEFT COLUMN: PENDING */}
        <div>
          <h2 className="text-xl font-semibold mb-4 border-b pb-2 text-yellow-600">Action Required (Pending)</h2>
          {pendingPasses.length === 0 ? (
            <p className="text-gray-500 bg-gray-50 p-6 rounded text-center border">No pending requests.</p>
          ) : (
            <div className="space-y-4">
              {pendingPasses.map((pass) => (
                <div key={pass.id} className="p-4 border rounded-lg shadow-sm bg-white border-yellow-200">
                  <div className="mb-4">
                    <p className="font-bold text-lg">Visitor: {pass.visitors?.full_name}</p>
                    <p className="text-sm text-gray-600">Gov ID: {pass.visitors?.gov_id_number}</p>
                    <p className="text-sm text-gray-600">Time: {new Date(pass.scheduled_time).toLocaleString()}</p>
                  </div>
                  <div className="flex gap-2">
                    <button 
                      onClick={() => updatePassStatus(pass.id, 'approved')}
                      className="flex-1 bg-green-600 text-white px-4 py-2 rounded hover:bg-green-700 font-medium transition"
                    >
                      Approve
                    </button>
                    <button 
                      onClick={() => updatePassStatus(pass.id, 'rejected')}
                      className="flex-1 bg-red-100 text-red-700 px-4 py-2 rounded hover:bg-red-200 font-medium transition"
                    >
                      Reject
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* RIGHT COLUMN: UPCOMING MEETINGS */}
        <div>
          <h2 className="text-xl font-semibold mb-4 border-b pb-2 text-green-600">Upcoming Meetings (Approved)</h2>
          {approvedPasses.length === 0 ? (
            <p className="text-gray-500 bg-gray-50 p-6 rounded text-center border">No approved visitors yet.</p>
          ) : (
            <div className="space-y-4">
              {approvedPasses.map((pass) => (
                <div key={pass.id} className="p-4 border rounded-lg shadow-sm bg-green-50 border-green-200">
                  <div>
                    <p className="font-bold text-lg text-green-800">Visitor: {pass.visitors?.full_name}</p>
                    <p className="text-sm text-green-700 font-mono mt-1">
                      Pass Code: <span className="bg-white px-2 py-0.5 rounded border">{pass.unique_code}</span>
                    </p>
                    <p className="text-sm text-green-700 mt-1">Time: {new Date(pass.scheduled_time).toLocaleString()}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

      </div>
    </div>
  );
}