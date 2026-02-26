'use client';
import { useRef, useState, useCallback } from 'react';
import Webcam from 'react-webcam';
import { createClient } from '@/utils/supabase/client';

export default function WalkInEntry() {
  const webcamRef = useRef<Webcam>(null);
  const [imgSrc, setImgSrc] = useState<string | null>(null);
  const [govId, setGovId] = useState('');
  const supabase = createClient();

  const capture = useCallback(() => {
    const imageSrc = webcamRef.current?.getScreenshot();
    setImgSrc(imageSrc || null);
  }, [webcamRef]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!imgSrc) return alert('Please capture a photo');

    // Convert base64 to Blob for Supabase Storage
    const res = await fetch(imgSrc);
    const blob = await res.blob();
    const fileName = `visitor_${Date.now()}.jpg`;

    // 1. Upload Photo
    const { data: uploadData, error: uploadError } = await supabase.storage
      .from('visitor_photos')
      .upload(fileName, blob);

    if (uploadError) return alert('Photo upload failed');

    // 2. Add Visitor to DB
    // ... (Call to your API or direct Supabase insert here)
    alert('Visitor Captured and Pass Created!');
  };

  return (
    <div className="p-4 border rounded-lg max-w-md mx-auto shadow-sm">
      <h2 className="text-xl font-bold mb-4">New Walk-In Visitor</h2>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="flex flex-col items-center border p-2 rounded bg-gray-50">
          {!imgSrc ? (
            <Webcam audio={false} ref={webcamRef} screenshotFormat="image/jpeg" className="w-full rounded" />
          ) : (
            <img src={imgSrc} alt="Captured" className="w-full rounded" />
          )}
          <button 
            type="button" 
            onClick={imgSrc ? () => setImgSrc(null) : capture}
            className="mt-2 bg-blue-600 text-white px-4 py-2 rounded"
          >
            {imgSrc ? 'Retake Photo' : 'Capture Photo'}
          </button>
        </div>

        <input 
          type="text" placeholder="Gov ID Number" required
          value={govId} onChange={(e) => setGovId(e.target.value)}
          className="w-full p-2 border rounded"
        />
        {/* Add inputs for Name, Phone, Host Faculty ID here */}

        <button type="submit" className="w-full bg-green-600 text-white p-2 rounded">
          Submit & Generate Pass
        </button>
      </form>
    </div>
  );
}