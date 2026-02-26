import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { createClient } from '@/utils/supabase/server';

export default async function SignUpPage({
  searchParams,
}: {
  searchParams: Promise<{ message: string }>;
}) {
  const { message } = await searchParams;

  const signUp = async (formData: FormData) => {
    'use server';

    const email = formData.get('email') as string;
    const password = formData.get('password') as string;
    const fullName = formData.get('full_name') as string;
    const role = formData.get('role') as string; // 'student' or 'faculty'
    
    const cookieStore = await cookies();
    const supabase = createClient(cookieStore);

    // 1. Create the user in Supabase Auth
    const { data, error: signUpError } = await supabase.auth.signUp({
      email,
      password,
    });

    if (signUpError) {
      return redirect(`/signup?message=${signUpError.message}`);
    }

    // 2. Insert their profile data (Name and Role) into the database
    if (data.user) {
      const { error: profileError } = await supabase
        .from('profiles')
        .insert([
          { id: data.user.id, full_name: fullName, role: role }
        ]);
        
      if (profileError) {
        console.error("Profile error:", profileError.message);
        // Fallback error handling
      }
    }

    // Redirect to login after successful creation
    return redirect('/login?message=Account created successfully! Please log in.');
  };

  return (
    <div className="flex-1 flex flex-col w-full px-8 sm:max-w-md mx-auto justify-center gap-2 mt-20">
      <form className="animate-in flex-1 flex flex-col w-full justify-center gap-2" action={signUp}>
        <h2 className="text-2xl font-bold mb-4 text-center">Create an Account</h2>
        
        <label className="text-md font-medium" htmlFor="full_name">Full Name</label>
        <input
          className="rounded-md px-4 py-2 border mb-4 text-black"
          name="full_name" placeholder="John Doe" required
        />

        <label className="text-md font-medium" htmlFor="email">Email</label>
        <input
          className="rounded-md px-4 py-2 border mb-4 text-black"
          name="email" placeholder="you@example.com" required type="email"
        />

        <label className="text-md font-medium" htmlFor="password">Password</label>
        <input
          className="rounded-md px-4 py-2 border mb-4 text-black"
          type="password" name="password" placeholder="••••••••" required
        />

        <label className="text-md font-medium" htmlFor="role">I am a:</label>
        <select name="role" className="rounded-md px-4 py-2 border mb-6 text-black" required>
          <option value="student">Student</option>
          <option value="faculty">Faculty</option>
          <option value="security">Security Guard</option>
        </select>

        <button className="bg-green-600 text-white font-semibold rounded-md px-4 py-2 mb-2 hover:bg-green-700 transition">
          Sign Up
        </button>
        
        {message && (
          <p className="mt-4 p-4 bg-red-100 text-red-600 text-center rounded-md font-medium">
            {message}
          </p>
        )}
      </form>
    </div>
  );
}