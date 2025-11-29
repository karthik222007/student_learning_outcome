import React, { useState } from 'react';
import { UserRole } from '../types';
import { saveUser, getAllUsers } from '../services/storageService';
import { motion } from 'framer-motion';
import { ShieldCheck, Mail, Lock, User, ArrowRight, AlertOctagon } from 'lucide-react';
import { v4 as uuidv4 } from 'uuid';

const generateId = () => Math.random().toString(36).substring(2, 15);

interface AuthProps {
  onLogin: (user: any) => void;
}

export const Auth: React.FC<AuthProps> = ({ onLogin }) => {
  const [isLogin, setIsLogin] = useState(true);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    role: UserRole.STUDENT
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const validate = () => {
    if (!isLogin) {
      if (!formData.name.trim()) {
        setError('Name is required.');
        return false;
      }
      if (!/^[a-zA-Z\s]+$/.test(formData.name)) {
        setError('Security Policy: Name must contain alphabets only (No numbers/symbols).');
        return false;
      }
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      setError('Invalid email format.');
      return false;
    }
    if (formData.password.length < 6) {
      setError('Password must be at least 6 characters long.');
      return false;
    }
    return true;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    
    if (!validate()) return;

    setLoading(true);
    await new Promise(r => setTimeout(r, 800)); // Artificial delay for effect

    try {
      const users = getAllUsers();
      
      if (isLogin) {
        const user = users.find(u => u.email === formData.email && u.passwordHash === formData.password);
        if (user) {
          onLogin(user);
        } else {
          setError('Access Denied: Invalid credentials.');
        }
      } else {
        const newUser = {
          id: generateId(),
          name: formData.name,
          email: formData.email,
          role: formData.role,
          passwordHash: formData.password,
          createdAt: Date.now(),
          ...(formData.role === UserRole.STUDENT ? {
             studentId: `S${new Date().getFullYear()}${(users.length + 1).toString().padStart(4, '0')}`,
             semester: 1,
             batch: new Date().getFullYear().toString(),
             isActive: true
          } : {})
        };
        await saveUser(newUser as any);
        onLogin(newUser);
      }
    } catch (err: any) {
      setError(err.message || 'System Error.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-darkBg relative overflow-hidden">
      {/* Dynamic Background */}
      <div className="absolute top-0 left-0 w-full h-full">
          <div className="absolute top-[20%] left-[25%] w-[30rem] h-[30rem] bg-neonBlue/10 rounded-full blur-[100px] animate-pulse-slow"></div>
          <div className="absolute bottom-[20%] right-[25%] w-[30rem] h-[30rem] bg-neonPurple/10 rounded-full blur-[100px] animate-pulse-slow" style={{ animationDelay: '2s' }}></div>
      </div>

      <motion.div 
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="glass-panel p-10 rounded-3xl w-full max-w-lg relative z-10 shadow-2xl border border-white/10 backdrop-blur-xl"
      >
        <div className="text-center mb-10">
          <div className="inline-flex p-4 rounded-2xl bg-gradient-to-tr from-neonBlue/20 to-neonPurple/20 mb-6 border border-white/5 shadow-[0_0_20px_rgba(0,243,255,0.1)]">
            <ShieldCheck className="text-white w-10 h-10" />
          </div>
          <h2 className="text-4xl font-bold text-white mb-2 tracking-tight">{isLogin ? 'Secure Login' : 'Register ID'}</h2>
          <p className="text-gray-400 text-sm uppercase tracking-widest">Student Learning Outcome Portal</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          {!isLogin && (
             <div className="group">
               <div className="relative">
                 <User className="absolute left-4 top-3.5 text-gray-500 group-focus-within:text-neonBlue transition-colors" size={20} />
                 <input
                    type="text"
                    placeholder="Full Legal Name"
                    className="w-full glass-input rounded-xl pl-12 pr-4 py-3.5 transition-all"
                    value={formData.name}
                    onChange={e => setFormData({...formData, name: e.target.value})}
                  />
               </div>
             </div>
          )}
          
          <div className="group">
            <div className="relative">
                <Mail className="absolute left-4 top-3.5 text-gray-500 group-focus-within:text-neonBlue transition-colors" size={20} />
                <input
                    type="email"
                    placeholder="Institutional Email"
                    className="w-full glass-input rounded-xl pl-12 pr-4 py-3.5 transition-all"
                    value={formData.email}
                    onChange={e => setFormData({...formData, email: e.target.value})}
                />
            </div>
          </div>

          <div className="group">
             <div className="relative">
                <Lock className="absolute left-4 top-3.5 text-gray-500 group-focus-within:text-neonBlue transition-colors" size={20} />
                <input
                    type="password"
                    placeholder="Password"
                    className="w-full glass-input rounded-xl pl-12 pr-4 py-3.5 transition-all"
                    value={formData.password}
                    onChange={e => setFormData({...formData, password: e.target.value})}
                />
             </div>
          </div>

          {!isLogin && (
            <div className="grid grid-cols-2 gap-4">
              <button
                type="button"
                onClick={() => setFormData({...formData, role: UserRole.STUDENT})}
                className={`py-3 rounded-xl border transition-all font-medium ${
                    formData.role === UserRole.STUDENT 
                    ? 'bg-neonBlue/20 border-neonBlue text-neonBlue shadow-[0_0_15px_rgba(0,243,255,0.2)]' 
                    : 'bg-white/5 border-transparent text-gray-400 hover:bg-white/10'
                }`}
              >
                Student
              </button>
              <button
                type="button"
                onClick={() => setFormData({...formData, role: UserRole.ADMIN})}
                className={`py-3 rounded-xl border transition-all font-medium ${
                    formData.role === UserRole.ADMIN 
                    ? 'bg-neonPurple/20 border-neonPurple text-neonPurple shadow-[0_0_15px_rgba(188,19,254,0.2)]' 
                    : 'bg-white/5 border-transparent text-gray-400 hover:bg-white/10'
                }`}
              >
                Admin (Teacher)
              </button>
            </div>
          )}

          {error && (
            <motion.div 
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                className="p-4 rounded-xl bg-red-500/10 border border-red-500/20 flex items-center gap-3 text-red-200 text-sm"
            >
              <AlertOctagon size={18} className="text-red-500" />
              {error}
            </motion.div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-4 rounded-xl bg-gradient-to-r from-neonBlue to-blue-600 text-white font-bold tracking-wide shadow-lg shadow-neonBlue/20 hover:shadow-neonBlue/40 transition-all transform hover:scale-[1.01] active:scale-95 flex items-center justify-center gap-2 disabled:opacity-70"
          >
            {loading ? (
                <span className="animate-pulse">Authenticating...</span>
            ) : (
                <>
                    {isLogin ? 'Access Portal' : 'Create Profile'} <ArrowRight size={20} />
                </>
            )}
          </button>
        </form>

        <div className="mt-8 text-center pt-6 border-t border-white/5">
          <button
            onClick={() => {
                setIsLogin(!isLogin);
                setError('');
                setFormData({ name: '', email: '', password: '', role: UserRole.STUDENT });
            }}
            className="text-gray-400 hover:text-white text-sm transition-colors hover:underline underline-offset-4"
          >
            {isLogin ? "New user? Initialize registration" : "Already registered? Login here"}
          </button>
        </div>
      </motion.div>
    </div>
  );
};