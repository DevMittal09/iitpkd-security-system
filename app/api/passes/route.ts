import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { createClient } from '@/utils/supabase/server';
import { createClient as createAdminClient } from '@supabase/supabase-js';
import { nanoid } from 'nanoid';
import QRCode from 'qrcode';

export async function POST(request: Request) {
  try {
    // 1. Secure the route
    const cookieStore = await cookies();
    const supabaseAuth = createClient(cookieStore);
    
    const { data: { user }, error: authError } = await supabaseAuth.auth.getUser();
    
    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized: Please log in first' }, { status: 401 });
    }

    // 2. Parse the data
    const data = await request.json();
    const { visitor_name, visitor_id, host_id, pass_type, scheduled_time, gov_id_number } = data;

    // 3. Create Admin Client
    const supabaseAdmin = createAdminClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!
    );

    // 4. Blacklist Check
    if (gov_id_number) {
      const { data: blacklisted } = await supabaseAdmin
        .from('blacklist')
        .select('*')
        .eq('gov_id_number', gov_id_number)
        .maybeSingle();
      
      if (blacklisted) return NextResponse.json({ error: 'Visitor is blacklisted' }, { status: 403 });
    }

    // 5. Generate Code & Expiry
    const unique_code = nanoid(8).toUpperCase(); 
    const expires_at = new Date(new Date(scheduled_time).getTime() + 12 * 60 * 60 * 1000);

    // 6. SMART VISITOR CHECK: Find existing or create new
    let finalVisitorId = visitor_id;
    
    if (!finalVisitorId && gov_id_number) {
      const { data: existingVisitor } = await supabaseAdmin
        .from('visitors')
        .select('id')
        .eq('gov_id_number', gov_id_number)
        .maybeSingle(); 

      if (existingVisitor) {
        finalVisitorId = existingVisitor.id; // Use existing!
      } else {
        const { data: newVisitor, error: visitorError } = await supabaseAdmin
          .from('visitors')
          .insert([{ full_name: visitor_name, gov_id_number, phone: 'N/A' }])
          .select()
          .single();
          
        if (visitorError) throw visitorError;
        finalVisitorId = newVisitor.id; // Use brand new!
      }
    }

    // Safety catch
    if (!finalVisitorId) {
       return NextResponse.json({ error: 'Could not resolve visitor ID' }, { status: 400 });
    }

    // 7. Insert the Pass
    const { data: pass, error: passError } = await supabaseAdmin
      .from('passes')
      .insert([{
        requester_id: user.id, 
        visitor_id: finalVisitorId,
        host_id,
        pass_type,
        scheduled_time,
        expires_at,
        unique_code,
        status: pass_type === 'walk_in' ? 'approved' : 'pending' 
      }])
      .select()
      .single();

    if (passError) throw passError;

    // 8. Generate QR Code
    const qrDataUrl = await QRCode.toDataURL(unique_code);

    return NextResponse.json({ pass, qrDataUrl });
  } catch (error: any) {
    console.error("API ROUTE ERROR:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}