import React, { useState } from 'react';
import { supabase } from '../utils/supabaseClient';

export function Auth({ onLogin }) {
  const [loading, setLoading] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) alert(error.message);
    else onLogin(data.user);
    setLoading(false);
  };
  
  const handleSignUp = async (e) => {
    e.preventDefault();
    setLoading(true);
    const { data, error } = await supabase.auth.signUp({ email, password });
    if (error) alert(error.message);
    else alert('Signup successful. Please login.');
    setLoading(false);
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-[60vh]">
      <div className="bg-slate-800 p-8 rounded-2xl w-96 shadow-2xl border border-slate-700">
        <h2 className="text-3xl font-extrabold mb-6 text-center text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-blue-500">
          Grammar Bricks
        </h2>
        <form className="flex flex-col gap-4">
          <input 
            type="email" 
            placeholder="Email" 
            value={email} 
            onChange={e => setEmail(e.target.value)} 
            className="p-3 rounded-lg bg-slate-900 border border-slate-600 text-white focus:outline-none focus:border-blue-500" 
          />
          <input 
            type="password" 
            placeholder="Password" 
            value={password} 
            onChange={e => setPassword(e.target.value)} 
            className="p-3 rounded-lg bg-slate-900 border border-slate-600 text-white focus:outline-none focus:border-blue-500" 
          />
          <div className="flex gap-4 mt-4">
            <button 
              onClick={handleLogin} 
              disabled={loading} 
              className="flex-1 bg-blue-600 hover:bg-blue-500 p-3 rounded-lg font-bold transition-colors disabled:opacity-50"
            >
              Login
            </button>
            <button 
              onClick={handleSignUp} 
              disabled={loading} 
              className="flex-1 bg-slate-700 hover:bg-slate-600 p-3 rounded-lg font-bold transition-colors disabled:opacity-50"
            >
              Sign Up
            </button>
          </div>
          <button
            onClick={(e) => { e.preventDefault(); onLogin({ id: 'admin-123', email: 'admin@test.com' }); }}
            className="mt-2 w-full bg-emerald-600 hover:bg-emerald-500 p-3 rounded-lg font-bold transition-colors"
          >
            Admin Bypass (Test Mode)
          </button>
        </form>
      </div>
    </div>
  );
}
