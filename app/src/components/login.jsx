import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { account } from '../App.jsx'; // Ensure your Appwrite account is exported here
import { Lock, Mail, Eye, EyeOff, ArrowRight, ShieldCheck } from 'lucide-react';
import logo from '../assets/logo.jpg';

const Login = () => {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");

  const handleLogin = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    setError("");

    try {
      // Appwrite Login Logic
      await account.createEmailPasswordSession(email, password);
      navigate('/admin'); // Redirect to your news management area
    } catch (err) {
      setError(err.message || "Invalid credentials. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-zinc-950 flex items-center justify-center px-4 transition-colors">
      <div className="max-w-md w-full">
        
        {/* LOGO & HEADER */}
        <div className="text-center mb-10">
          <img 
            src={logo} 
            alt="CheckUpdate" 
            className="h-10 w-auto mx-auto mb-6 grayscale dark:invert transition-all" 
          />
          <h1 className="text-2xl font-black text-gray-900 dark:text-white uppercase italic tracking-tighter">
            Staff Portal
          </h1>
          <p className="text-[10px] text-gray-400 dark:text-zinc-600 font-bold uppercase tracking-[0.3em] mt-2">
            Authorized Access Only
          </p>
        </div>

        {/* LOGIN CARD */}
        <div className="bg-white dark:bg-zinc-900 p-8 rounded-[2rem] border border-gray-100 dark:border-zinc-800 shadow-2xl shadow-black/5">
          <form onSubmit={handleLogin} className="space-y-5">
            
            {/* EMAIL FIELD */}
            <div className="space-y-2">
              <label className="text-[9px] font-black uppercase tracking-widest text-gray-400 dark:text-zinc-500 ml-1">
                Email Address
              </label>
              <div className="relative group">
                <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-300 group-focus-within:text-red-600 transition-colors" size={18} />
                <input 
                  type="email" 
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@checkupdate.com"
                  className="w-full bg-gray-50 dark:bg-zinc-800 dark:text-white pl-12 pr-4 py-4 rounded-2xl text-sm font-bold outline-none border border-transparent focus:border-red-600 transition-all"
                />
              </div>
            </div>

            {/* PASSWORD FIELD */}
            <div className="space-y-2">
              <label className="text-[9px] font-black uppercase tracking-widest text-gray-400 dark:text-zinc-500 ml-1">
                Password
              </label>
              <div className="relative group">
                <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-300 group-focus-within:text-red-600 transition-colors" size={18} />
                <input 
                  type={showPassword ? "text" : "password"}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full bg-gray-50 dark:bg-zinc-800 dark:text-white pl-12 pr-12 py-4 rounded-2xl text-sm font-bold outline-none border border-transparent focus:border-red-600 transition-all"
                />
                <button 
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-300 hover:text-gray-600 dark:hover:text-white transition-colors"
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            {/* ERROR MESSAGE */}
            {error && (
              <div className="bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 text-[11px] font-bold p-4 rounded-xl border border-red-100 dark:border-red-900/30">
                {error}
              </div>
            )}

            {/* SUBMIT BUTTON */}
            <button 
              type="submit" 
              disabled={isLoading}
              className="w-full bg-red-600 hover:bg-black dark:hover:bg-white dark:hover:text-black text-white py-4 rounded-2xl font-black text-[11px] uppercase tracking-[0.2em] transition-all flex items-center justify-center gap-3 active:scale-[0.98] shadow-lg shadow-red-500/20 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isLoading ? (
                <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <>Secure Login <ArrowRight size={16} /></>
              )}
            </button>
          </form>
        </div>

        {/* FOOTER HINT */}
        <div className="mt-8 flex items-center justify-center gap-2 text-[9px] font-black uppercase tracking-widest text-gray-400 dark:text-zinc-600">
          <ShieldCheck size={14} />
          <span>Encrypted Session • Node 17-G</span>
        </div>

        <button 
          onClick={() => navigate('/')}
          className="w-full mt-6 text-[10px] font-black uppercase tracking-widest text-gray-400 hover:text-red-600 transition-colors"
        >
          Back to Public Newsroom
        </button>
      </div>
    </div>
  );
};

export default Login;