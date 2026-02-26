'use client';
import { useEffect, useState } from 'react';
import { createClient } from '@/utils/supabase/client';
import { useRouter } from 'next/navigation';
import { Scanner } from '@yudiel/react-qr-scanner';

export default function SecurityScanner() {
  const [isAuthorized, setIsAuthorized] = useState(false);
  const [guardId, setGuardId] = useState<string | null>(null);
  const [scannedPass, setScannedPass] = useState<any>(null);
  const [scanMessage, setScanMessage] = useState<{ text: string, type: 'error' | 'success' | 'info' } | null>(null);
  const [scanningEnabled, setScanningEnabled] = useState(true);
  
  const supabase = createClient();
  const router = useRouter();

  // 1. SECURITY CHECK: Verify they are actually a guard
  useEffect(() => {
    const checkSecurityRole = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return router.push('/login');

      const { data: profile } = await supabase
        .from('profiles')
        .select('role')
        .eq('id', user.id)
        .single();

      if (profile?.role === 'security') {
        setIsAuthorized(true);
        setGuardId(user.id);
      } else {
        alert('UNAUTHORIZED: Only Security Guards can access this page.');
        router.push('/login');
      }
    };
    checkSecurityRole();
  }, [router, supabase]);

  // 2. PROCESS THE QR SCAN
  const handleScan = async (result: any) => {
    if (!result || !result[0] || !scanningEnabled) return;
    
    setScanningEnabled(false); // Pause scanner to prevent double-scanning
    const code = result[0].rawValue;
    setScanMessage({ text: 'Verifying pass...', type: 'info' });

    // Fetch pass details
    const { data: pass, error } = await supabase
      .from('passes')
      .select(`
        id, status, scheduled_time, expires_at, unique_code,
        visitors ( full_name, gov_id_number ),
        profiles!passes_host_id_fkey ( full_name )
      `)
      .eq('unique_code', code)
      .single();

    if (error || !pass) {
      setScanMessage({ text: 'INVALID QR CODE: Pass not found.', type: 'error' });
      return;
    }

    if (pass.status !== 'approved') {
      setScanMessage({ text: `ACCESS DENIED: Pass status is ${pass.status.toUpperCase()}`, type: 'error' });
      return;
    }

    if (new Date() > new Date(pass.expires_at)) {
      setScanMessage({ text: 'ACCESS DENIED: This pass has expired.', type: 'error' });
      return;
    }

    // Pass is valid! Show details for manual confirmation
    setScannedPass(pass);
    setScanMessage({ text: 'Pass is Valid! Please verify visitor ID.', type: 'success' });
  };

  // 3. ADMIT VISITOR & LOG ENTRY
  const handleAdmitVisitor = async () => {
    if (!scannedPass || !guardId) return;

    // A. Mark pass as used (so they can't screenshot and share it)
    await supabase.from('passes').update({ status: 'used' }).eq('id', scannedPass.id);

    // B. Log the entry
    await supabase.from('gate_logs').insert([{
      pass_id: scannedPass.id,
      security_guard_id: guardId,
      entry_time: new Date().toISOString()
    }]);

    alert('Visitor Admitted & Logged successfully!');
    resetScanner();
  };

  const resetScanner = () => {
    setScannedPass(null);
    setScanMessage(null);
    setScanningEnabled(true);
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    router.push('/login');
  };

  if (!isAuthorized) return <div className="p-10 text-center text-black">Verifying Security Credentials...</div>;

  return (
    <div className="max-w-md mx-auto mt-10 p-6 bg-white border rounded-lg shadow-lg text-black">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-bold text-red-700">Gate Scanner</h2>
        <button onClick={handleLogout} className="text-sm font-semibold text-red-600 underline">Log Out</button>
      </div>
      
      {/* SCANNER WINDOW */}
      {!scannedPass ? (
        <div className="overflow-hidden rounded-lg border-4 border-gray-800 bg-black relative">
          <Scanner 
            onScan={handleScan} 
            formats={['qr_code']}
            paused={!scanningEnabled}
          />
          {/* Overlay to show scanning status */}
          <div className="absolute bottom-0 w-full bg-black/70 text-white text-center p-2 text-sm font-medium">
            Align QR Code in frame
          </div>
        </div>
      ) : (
        /* VISITOR DETAILS TICKET */
        <div className="border-2 border-green-600 rounded-lg p-6 bg-green-50 shadow-inner">
          <div className="bg-green-600 text-white text-center font-bold text-xl py-2 rounded mb-4 tracking-widest uppercase">
            Approved
          </div>
          
          <h3 className="text-2xl font-bold text-center mb-1">{scannedPass.visitors?.full_name}</h3>
          <p className="text-center text-gray-600 font-mono mb-4 border-b border-green-200 pb-4">ID: {scannedPass.visitors?.gov_id_number}</p>
          
          <div className="space-y-2 text-sm text-gray-800 mb-6">
            <p><strong>Host:</strong> {scannedPass.profiles?.full_name}</p>
            <p><strong>Time:</strong> {new Date(scannedPass.scheduled_time).toLocaleString()}</p>
            <p><strong>Code:</strong> {scannedPass.unique_code}</p>
          </div>

          <button 
            onClick={handleAdmitVisitor}
            className="w-full bg-green-600 text-white p-4 rounded-lg font-bold text-lg hover:bg-green-700 transition shadow-md"
          >
            CONFIRM & OPEN GATE
          </button>
        </div>
      )}

      {/* MESSAGES & CONTROLS */}
      {scanMessage && (
        <div className={`mt-4 p-3 rounded text-center font-bold ${
          scanMessage.type === 'error' ? 'bg-red-100 text-red-700 border border-red-300' :
          scanMessage.type === 'success' ? 'bg-green-100 text-green-700 border border-green-300' :
          'bg-blue-100 text-blue-700'
        }`}>
          {scanMessage.text}
        </div>
      )}

      {!scanningEnabled && !scannedPass && (
        <button onClick={resetScanner} className="mt-4 w-full bg-gray-200 text-gray-800 p-2 rounded font-bold hover:bg-gray-300">
          Scan Again
        </button>
      )}
    </div>
  );
}