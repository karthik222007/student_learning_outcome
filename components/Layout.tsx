import React, { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { UserRole } from '../types';
import { 
  LayoutDashboard, 
  Users, 
  GraduationCap, 
  FileBarChart, 
  LogOut, 
  Menu, 
  X, 
  BrainCircuit,
  Layers,
  ClipboardCheck
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

interface LayoutProps {
  children: React.ReactNode;
  userRole: UserRole;
  onLogout: () => void;
  userName: string;
}

const Layout: React.FC<LayoutProps> = ({ children, userRole, onLogout, userName }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const menuItems = [
    { label: 'Dashboard', icon: LayoutDashboard, path: '/' },
    { label: 'Student Directory', icon: Users, path: '/students', role: UserRole.ADMIN },
    { label: 'Academic & Gradebook', icon: Layers, path: '/academics', role: UserRole.ADMIN },
    { label: 'OBE Outcomes', icon: GraduationCap, path: '/outcomes', role: UserRole.ADMIN },
    { label: 'AI Intelligence', icon: BrainCircuit, path: '/insights', role: UserRole.ADMIN },
    { label: 'My Report Card', icon: FileBarChart, path: '/grades', role: UserRole.STUDENT },
  ];

  const filteredMenu = menuItems.filter(item => !item.role || item.role === userRole);

  const Sidebar = () => (
    <div className="flex flex-col h-full bg-transparent">
      <div className="p-8 flex items-center gap-3">
        <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-neonBlue to-neonPurple flex items-center justify-center shadow-[0_0_15px_rgba(0,243,255,0.4)]">
             <ClipboardCheck className="text-white" size={24} />
        </div>
        <div>
            <h1 className="text-lg font-bold text-white tracking-wider leading-none">STUDENT</h1>
            <p className="text-[10px] text-neonBlue tracking-[0.2em] uppercase mt-1">Learning Outcome</p>
        </div>
      </div>
      
      <nav className="flex-1 px-4 space-y-3 mt-4">
        {filteredMenu.map((item) => {
          const isActive = location.pathname === item.path;
          return (
            <button
              key={item.path}
              onClick={() => {
                navigate(item.path);
                setIsMobileMenuOpen(false);
              }}
              className={`relative w-full flex items-center gap-4 px-6 py-4 rounded-xl transition-all duration-300 group overflow-hidden ${
                isActive 
                  ? 'bg-gradient-to-r from-neonBlue/10 to-transparent text-white border-l-2 border-neonBlue' 
                  : 'text-gray-400 hover:text-white hover:bg-white/5'
              }`}
            >
              <item.icon className={`w-5 h-5 z-10 ${isActive ? 'text-neonBlue drop-shadow-[0_0_5px_rgba(0,243,255,0.8)]' : 'group-hover:text-neonBlue transition-colors'}`} />
              <span className="font-medium z-10 tracking-wide">{item.label}</span>
              
              {/* Active Glow Effect */}
              {isActive && (
                 <motion.div 
                    layoutId="activeGlow"
                    className="absolute inset-0 bg-neonBlue/5 z-0"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                 />
              )}
            </button>
          );
        })}
      </nav>

      <div className="p-6 mt-auto">
        <div className="glass-panel p-4 rounded-xl mb-4 flex items-center gap-3 border border-white/5">
            <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-gray-700 to-gray-900 flex items-center justify-center border border-white/10 shadow-inner">
                <span className="text-sm font-bold text-white">{userName.charAt(0).toUpperCase()}</span>
            </div>
            <div className="overflow-hidden">
                <p className="text-sm font-bold text-white truncate">{userName}</p>
                <p className="text-xs text-neonBlue uppercase tracking-wider font-semibold">{userRole}</p>
            </div>
        </div>
        <button
          onClick={onLogout}
          className="w-full flex items-center gap-2 justify-center px-4 py-3 rounded-xl bg-red-500/10 text-red-400 hover:bg-red-500/20 hover:text-red-200 transition-all border border-red-500/20 hover:shadow-[0_0_15px_rgba(239,68,68,0.2)]"
        >
          <LogOut size={18} />
          <span className="font-semibold">Sign Out</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex h-screen overflow-hidden bg-darkBg text-white selection:bg-neonBlue/30 selection:text-white">
      {/* Background Animated Blobs */}
      <div className="fixed top-[-20%] left-[-10%] w-[50%] h-[50%] rounded-full bg-purple-900/10 blur-[150px] pointer-events-none animate-pulse-slow" />
      <div className="fixed bottom-[-20%] right-[-10%] w-[50%] h-[50%] rounded-full bg-blue-900/10 blur-[150px] pointer-events-none animate-pulse-slow" style={{ animationDelay: '2s' }} />

      {/* Desktop Sidebar */}
      <motion.aside 
        initial={{ x: -100, opacity: 0 }}
        animate={{ x: 0, opacity: 1 }}
        className="hidden md:block w-72 glass-panel m-4 rounded-3xl h-[calc(100vh-2rem)] border border-white/5 shadow-2xl relative z-20"
      >
        <Sidebar />
      </motion.aside>

      {/* Mobile Header */}
      <div className="md:hidden fixed top-0 left-0 right-0 z-50 glass-panel border-b border-white/10 p-4 flex justify-between items-center backdrop-blur-xl">
        <div className="flex items-center gap-2">
            <ClipboardCheck className="text-neonBlue" size={24} />
            <span className="text-sm font-bold text-white tracking-wider">STUDENT LEARNING OUTCOME</span>
        </div>
        <button onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)} className="text-white p-2 rounded-lg hover:bg-white/10">
          {isMobileMenuOpen ? <X /> : <Menu />}
        </button>
      </div>

      <AnimatePresence>
        {isMobileMenuOpen && (
          <motion.div
            initial={{ x: -100 + '%' }}
            animate={{ x: 0 }}
            exit={{ x: -100 + '%' }}
            transition={{ type: "spring", damping: 25, stiffness: 200 }}
            className="fixed inset-y-0 left-0 z-40 w-72 glass-panel md:hidden border-r border-white/10"
          >
            <Sidebar />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Content Area */}
      <main className="flex-1 overflow-y-auto p-4 md:p-8 pt-24 md:pt-8 relative z-10 scroll-smooth">
        <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="max-w-7xl mx-auto pb-10"
        >
            {children}
        </motion.div>
      </main>
    </div>
  );
};

export default Layout;