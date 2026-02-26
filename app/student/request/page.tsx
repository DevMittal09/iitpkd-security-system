'use client';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/utils/supabase/client';

export default function StudentRequestPage() {
  const router = useRouter();
  const supabase = createClient();
  const [loading, setLoading] = useState(false);
  const [facultyList, setFacultyList] = useState<any[]>([]);
  const [formData, setFormData] = useState({ visitor_name: '', host_id: '', scheduled_time: '', gov_id_number: '' });

  useEffect(() => {
    const fetchFaculty = async () => {
      const { data } = await supabase.from('profiles').select('id, full_name').eq('role', 'faculty');
      if (data) setFacultyList(data);
    };
    fetchFaculty();
  }, [supabase]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const response = await fetch('/api/passes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...formData, pass_type: 'student_request' }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error);
      alert('Request Submitted!');
      router.push('/student/dashboard');
    } catch (error: any) {
      alert(error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto">
      <div className="card">
        <div className="border-b border-slate-100 pb-4 mb-6">
          <h2 className="text-2xl font-bold text-slate-800">New Visitor Request</h2>
          <p className="text-slate-500 text-sm">Fill in the details below to request a gate pass.</p>
        </div>

        <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="md:col-span-2">
            <label className="block text-sm font-semibold text-slate-700 mb-1">Visitor's Full Name</label>
            <input type="text" required className="input-field" value={formData.visitor_name}
              onChange={(e) => setFormData({...formData, visitor_name: e.target.value})} />
          </div>

          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1">Host Faculty</label>
            <select required className="input-field" value={formData.host_id}
              onChange={(e) => setFormData({...formData, host_id: e.target.value})}>
              <option value="">Select Faculty</option>
              {facultyList.map(f => <option key={f.id} value={f.id}>{f.full_name}</option>)}
            </select>
          </div>

          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1">Visitor Gov ID</label>
            <input type="text" required className="input-field" value={formData.gov_id_number}
              onChange={(e) => setFormData({...formData, gov_id_number: e.target.value})} />
          </div>

          <div className="md:col-span-2">
            <label className="block text-sm font-semibold text-slate-700 mb-1">Scheduled Arrival</label>
            <input type="datetime-local" required className="input-field" value={formData.scheduled_time}
              onChange={(e) => setFormData({...formData, scheduled_time: e.target.value})} />
          </div>

          <div className="md:col-span-2 pt-4">
            <button type="submit" disabled={loading} className="btn-primary">
              {loading ? 'Processing...' : 'Submit Pass Request'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}