import React, { useState, useEffect } from 'react';
import { HashRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import { Auth } from './components/Auth';
import { Dashboard } from './components/Dashboard';
import { User, UserRole, Subject, Assessment } from './types';
import { 
    getSession, setSession, clearSession, getAllUsers, saveUser, deleteUser,
    getSubjects, saveSubject, getAssessments, saveAssessment, getMarks, saveMark,
    getCOs, saveCO
} from './services/storageService';
import { generateInsights as callGemini } from './services/geminiService';
import { 
    UserPlus, Trash2, BrainCircuit, Search, Layers, Plus, Save, ChevronRight, 
    GraduationCap, BookOpen, AlertCircle, CheckCircle, RefreshCw, XCircle, AlertTriangle
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

// Reliable ID Generator
const generateId = () => Math.random().toString(36).substring(2, 9) + Date.now().toString(36);

// --- HELPER COMPONENTS ---

const DeleteButton = ({ onDelete }: { onDelete: () => void }) => {
    const [confirm, setConfirm] = useState(false);

    useEffect(() => {
        if (confirm) {
            const t = setTimeout(() => setConfirm(false), 3000);
            return () => clearTimeout(t);
        }
    }, [confirm]);

    if (confirm) {
        return (
            <button 
                onClick={(e) => { e.stopPropagation(); onDelete(); }} 
                className="px-3 py-1.5 bg-red-600 text-white rounded-lg text-xs font-bold animate-pulse shadow-[0_0_10px_rgba(239,68,68,0.5)] whitespace-nowrap"
            >
                CONFIRM?
            </button>
        )
    }

    return (
        <button 
            onClick={(e) => { e.stopPropagation(); setConfirm(true); }} 
            className="p-2 hover:bg-red-500/20 rounded-lg text-gray-500 hover:text-red-400 transition-colors"
            title="Delete Record"
        >
            <Trash2 size={16} />
        </button>
    )
}

// --- ENTERPRISE MODULES ---

// 1. STUDENT DIRECTORY MODULE
const StudentManager = () => {
  const [students, setStudents] = useState<User[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [formData, setFormData] = useState({ name: '', email: '', studentId: '' });

  useEffect(() => {
    loadData();
  }, []);

  const loadData = () => {
      const all = getAllUsers();
      setStudents(all.filter(u => u.role === UserRole.STUDENT));
  };

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
        if (!/^[a-zA-Z\s]+$/.test(formData.name)) {
            alert("Name must contain only letters.");
            return;
        }
        
        const newUser: any = {
            id: generateId(),
            name: formData.name,
            email: formData.email,
            role: UserRole.STUDENT,
            studentId: formData.studentId,
            passwordHash: '123456', // Default init password
            createdAt: Date.now(),
            isActive: true
        };
        await saveUser(newUser);
        setStudents(prev => [...prev, newUser]); // Instant update
        setShowForm(false);
        setFormData({ name: '', email: '', studentId: '' });
    } catch (error: any) {
        alert(error.message);
    }
  };

  const handleDelete = async (id: string) => {
      try {
          // Instant UI Update
          setStudents(prev => prev.filter(s => s.id !== id));
          // Async storage update
          await deleteUser(id);
      } catch (error) {
          console.error("Delete failed", error);
          loadData(); // Revert on error
      }
  }

  const filtered = students.filter(s => s.name.toLowerCase().includes(searchTerm.toLowerCase()));

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row justify-between items-center gap-4">
        <div>
            <h2 className="text-2xl font-bold text-white">Student Directory</h2>
            <p className="text-gray-400 text-sm">Manage student access and profiles.</p>
        </div>
        <div className="flex items-center gap-3 w-full md:w-auto">
            <div className="relative flex-1 md:w-64">
                <Search className="absolute left-3 top-2.5 text-gray-500" size={18} />
                <input 
                    className="w-full glass-input pl-10 pr-4 py-2 rounded-lg text-sm"
                    placeholder="Search students..."
                    value={searchTerm}
                    onChange={e => setSearchTerm(e.target.value)}
                />
            </div>
            <button onClick={() => setShowForm(!showForm)} className="flex items-center gap-2 bg-neonBlue text-black px-4 py-2 rounded-lg font-bold hover:bg-cyan-300 transition-colors shadow-[0_0_15px_rgba(0,243,255,0.3)]">
              {showForm ? <XCircle size={18} /> : <UserPlus size={18} />}
              <span className="hidden md:inline">{showForm ? 'Cancel' : 'Enroll New'}</span>
            </button>
        </div>
      </div>

      <AnimatePresence>
        {showForm && (
            <motion.div initial={{opacity: 0, height: 0}} animate={{opacity: 1, height: 'auto'}} exit={{opacity: 0, height: 0}} className="overflow-hidden">
                <div className="glass-panel p-6 rounded-xl border-l-4 border-neonBlue mb-6">
                    <h3 className="text-white font-bold mb-4">Enrollment Form</h3>
                    <form onSubmit={handleAdd} className="grid grid-cols-1 md:grid-cols-4 gap-4">
                        <input placeholder="Full Name" required className="glass-input p-3 rounded-lg" value={formData.name} onChange={e=>setFormData({...formData, name: e.target.value})} />
                        <input placeholder="Email" type="email" required className="glass-input p-3 rounded-lg" value={formData.email} onChange={e=>setFormData({...formData, email: e.target.value})} />
                        <input placeholder="Student ID" required className="glass-input p-3 rounded-lg" value={formData.studentId} onChange={e=>setFormData({...formData, studentId: e.target.value})} />
                        <button type="submit" className="bg-neonBlue/20 border border-neonBlue text-neonBlue font-bold p-3 rounded-lg hover:bg-neonBlue hover:text-black transition-all">Confirm Enrollment</button>
                    </form>
                </div>
            </motion.div>
        )}
      </AnimatePresence>

      <div className="grid gap-3">
        {filtered.map(s => (
            <motion.div 
                key={s.id} 
                initial={{opacity: 0, y: 10}} 
                animate={{opacity: 1, y: 0}} 
                className="glass-panel p-4 rounded-xl flex items-center justify-between hover:bg-white/5 transition-colors group"
            >
                <div className="flex items-center gap-4">
                    <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-gray-800 to-black flex items-center justify-center font-bold text-gray-400 border border-white/10 group-hover:border-neonBlue group-hover:text-neonBlue transition-colors">
                        {s.name.charAt(0)}
                    </div>
                    <div>
                        <h3 className="font-semibold text-white">{s.name}</h3>
                        <p className="text-xs text-gray-500 font-mono">{s['studentId']} • {s.email}</p>
                    </div>
                </div>
                <div className="flex items-center gap-4">
                    <span className="px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider bg-green-500/10 text-green-400 border border-green-500/20">Active</span>
                    <DeleteButton onDelete={() => handleDelete(s.id)} />
                </div>
            </motion.div>
        ))}
        {filtered.length === 0 && <div className="text-center py-10 text-gray-500">No records found.</div>}
      </div>
    </div>
  );
};

// 2. ACADEMICS & GRADEBOOK MODULE
const AcademicManager = () => {
    const [activeTab, setActiveTab] = useState<'subjects' | 'assessments' | 'grading'>('subjects');
    const [subjects, setSubjects] = useState<Subject[]>([]);
    const [assessments, setAssessments] = useState<Assessment[]>([]);
    const [students, setStudents] = useState<User[]>([]);
    const [msg, setMsg] = useState<{type:'success'|'error', text:string}|null>(null);
    
    // Forms
    const [newSub, setNewSub] = useState({ name: '', code: '', credits: 3 });
    const [newAsm, setNewAsm] = useState({ title: '', subjectId: '', type: 'Quiz', totalMarks: 20 });
    const [loading, setLoading] = useState(false);
    
    // Grading
    const [selectedAsmId, setSelectedAsmId] = useState('');
    const [marksInput, setMarksInput] = useState<{[key:string]: string | number}>({}); 

    useEffect(() => {
        setSubjects(getSubjects());
        setAssessments(getAssessments());
        setStudents(getAllUsers().filter(u => u.role === UserRole.STUDENT));
    }, [activeTab]);

    useEffect(() => {
        if(selectedAsmId) {
            const existingMarks = getMarks();
            const map: any = {};
            students.forEach(s => {
                const m = existingMarks.find(mark => mark.studentId === s.id && mark.assessmentId === selectedAsmId);
                if (m) map[s.id] = m.obtainedMarks;
            });
            setMarksInput(map);
        }
    }, [selectedAsmId, students]);

    const showMsg = (text: string) => {
        setMsg({ type: 'success', text });
        setTimeout(() => setMsg(null), 3000);
    }

    const handleAddSubject = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        const sub = { id: generateId(), semester: 1, ...newSub };
        await saveSubject(sub);
        setSubjects(prev => [...prev, sub as any]); 
        setNewSub({ name: '', code: '', credits: 3 });
        showMsg("Subject Added Successfully");
        setLoading(false);
    };

    const handleAddAssessment = async (e: React.FormEvent) => {
        e.preventDefault();
        if(!newAsm.subjectId) {
            alert("Please select a subject first.");
            return;
        }
        setLoading(true);
        const asm = { 
            id: generateId(), 
            date: new Date().toISOString(), 
            mappedCOs: [], 
            ...newAsm 
        };
        await saveAssessment(asm as any);
        setAssessments(prev => [...prev, asm as any]); 
        setNewAsm({ ...newAsm, title: '', totalMarks: 20 });
        showMsg("Assessment Created Successfully");
        setLoading(false);
    };

    const handleSaveMark = async (studentId: string, value: string | number) => {
        try {
            if(!selectedAsmId) return;
            const numericValue = value === '' ? 0 : Number(value);
            
            await saveMark({
                id: `${studentId}-${selectedAsmId}`, 
                studentId,
                assessmentId: selectedAsmId,
                obtainedMarks: numericValue,
                gradedAt: Date.now()
            });
            
             const btn = document.getElementById(`btn-${studentId}`);
             if(btn) {
                 const originalText = btn.innerText;
                 btn.classList.add('bg-green-500', 'text-black', 'border-transparent');
                 btn.innerText = 'Saved';
                 setTimeout(() => {
                     btn.classList.remove('bg-green-500', 'text-black', 'border-transparent');
                     btn.innerText = originalText;
                 }, 1000);
             }
        } catch(e: any) {
            alert(e.message);
        }
    };

    return (
        <div className="space-y-6 relative">
            <h2 className="text-2xl font-bold text-white">Academic Management</h2>
            
            {/* Feedback Toast */}
            <AnimatePresence>
                {msg && (
                    <motion.div initial={{opacity:0, y:-20}} animate={{opacity:1, y:0}} exit={{opacity:0}} className="absolute top-0 right-0 z-50 bg-green-500/20 border border-green-500 text-green-300 px-4 py-2 rounded-lg flex items-center gap-2">
                        <CheckCircle size={16} /> {msg.text}
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Tabs */}
            <div className="flex gap-2 border-b border-white/10 pb-1 overflow-x-auto">
                {['subjects', 'assessments', 'grading'].map(tab => (
                    <button 
                        key={tab}
                        onClick={() => setActiveTab(tab as any)}
                        className={`px-6 py-3 text-sm font-bold uppercase tracking-wider rounded-t-lg transition-colors whitespace-nowrap ${activeTab === tab ? 'bg-neonBlue/10 text-neonBlue border-b-2 border-neonBlue' : 'text-gray-500 hover:text-white'}`}
                    >
                        {tab}
                    </button>
                ))}
            </div>

            {/* Tab Content */}
            <div className="min-h-[400px]">
                {activeTab === 'subjects' && (
                    <div className="space-y-6">
                        <div className="glass-panel p-6 rounded-xl">
                            <h3 className="text-white font-bold mb-4 flex items-center gap-2"><BookOpen size={18} className="text-neonPurple"/> Create Subject</h3>
                            <form onSubmit={handleAddSubject} className="flex flex-col md:flex-row gap-4">
                                <input placeholder="Subject Name" required className="glass-input flex-1 p-3 rounded-lg" value={newSub.name} onChange={e=>setNewSub({...newSub, name: e.target.value})} />
                                <input placeholder="Code (CS101)" required className="glass-input w-full md:w-32 p-3 rounded-lg" value={newSub.code} onChange={e=>setNewSub({...newSub, code: e.target.value})} />
                                <input placeholder="Credits" type="number" required className="glass-input w-full md:w-24 p-3 rounded-lg" value={newSub.credits} onChange={e=>setNewSub({...newSub, credits: parseInt(e.target.value)})} />
                                <button disabled={loading} className="bg-neonPurple hover:bg-fuchsia-500 text-white font-bold px-6 rounded-lg transition-colors py-3 disabled:opacity-50">
                                    {loading ? 'Adding...' : 'Add Subject'}
                                </button>
                            </form>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                            {subjects.map(s => (
                                <div key={s.id} className="glass-panel p-4 rounded-xl border border-white/5 relative overflow-hidden">
                                    <div className="absolute top-0 right-0 p-4 opacity-5"><BookOpen size={60} /></div>
                                    <h4 className="font-bold text-white text-lg">{s.name}</h4>
                                    <p className="text-neonBlue font-mono">{s.code}</p>
                                    <p className="text-gray-500 text-sm mt-2">{s.credits} Credits</p>
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                {activeTab === 'assessments' && (
                    <div className="space-y-6">
                        <div className="glass-panel p-6 rounded-xl">
                            <h3 className="text-white font-bold mb-4 flex items-center gap-2"><Layers size={18} className="text-neonBlue"/> Create Assessment</h3>
                            <form onSubmit={handleAddAssessment} className="grid grid-cols-1 md:grid-cols-5 gap-4">
                                <select 
                                    className="glass-input p-3 rounded-lg md:col-span-1" 
                                    value={newAsm.subjectId} 
                                    onChange={e=>setNewAsm({...newAsm, subjectId: e.target.value})}
                                    required
                                >
                                    <option value="">-- Select Subject --</option>
                                    {subjects.map(s => <option key={s.id} value={s.id}>{s.code} - {s.name}</option>)}
                                </select>
                                <input placeholder="Title (e.g. Quiz 1)" required className="glass-input md:col-span-2 p-3 rounded-lg" value={newAsm.title} onChange={e=>setNewAsm({...newAsm, title: e.target.value})} />
                                <select className="glass-input p-3 rounded-lg" value={newAsm.type} onChange={e=>setNewAsm({...newAsm, type: e.target.value})}>
                                    <option>Quiz</option><option>Assignment</option><option>MidTerm</option><option>Project</option>
                                </select>
                                <input placeholder="Max Marks" type="number" required className="glass-input p-3 rounded-lg" value={newAsm.totalMarks} onChange={e=>setNewAsm({...newAsm, totalMarks: parseInt(e.target.value)})} />
                                <button disabled={loading} className="bg-neonBlue text-black font-bold px-6 py-3 rounded-lg md:col-span-5 hover:bg-cyan-300 shadow-[0_0_15px_rgba(0,243,255,0.3)] disabled:opacity-50">
                                    {loading ? 'Creating...' : 'Create Assessment'}
                                </button>
                            </form>
                            {subjects.length === 0 && <p className="text-red-400 text-sm mt-2 bg-red-500/10 p-2 rounded inline-block">Step 1: Create a Subject above first.</p>}
                        </div>
                        <div className="space-y-2">
                             {assessments.map(a => {
                                 const sub = subjects.find(s => s.id === a.subjectId);
                                 return (
                                     <div key={a.id} className="glass-panel p-4 rounded-lg flex justify-between items-center hover:bg-white/5">
                                         <div>
                                             <h4 className="text-white font-bold">{a.title}</h4>
                                             <p className="text-xs text-gray-400">{sub?.code || 'Unlinked'} • {a.type}</p>
                                         </div>
                                         <div className="bg-white/10 px-3 py-1 rounded text-sm text-white">Max: {a.totalMarks}</div>
                                     </div>
                                 )
                             })}
                             {assessments.length === 0 && <div className="text-gray-500 text-center py-4">No assessments created yet.</div>}
                        </div>
                    </div>
                )}

                {activeTab === 'grading' && (
                    <div className="space-y-6">
                        <div className="glass-panel p-6 rounded-xl mb-6 border-l-4 border-yellow-500">
                            <h3 className="text-white font-bold mb-4">Grading Portal</h3>
                            <div className="flex flex-col md:flex-row gap-4 items-end">
                                <div className="flex-1 w-full">
                                    <label className="text-gray-400 text-sm mb-2 block">Select Assessment to Enter Marks</label>
                                    <select 
                                        className="w-full glass-input p-3 rounded-lg text-lg" 
                                        value={selectedAsmId} 
                                        onChange={e => setSelectedAsmId(e.target.value)}
                                    >
                                        <option value="">-- Choose Assessment --</option>
                                        {assessments.map(a => (
                                            <option key={a.id} value={a.id}>{a.title} ({subjects.find(s=>s.id===a.subjectId)?.code}) - Max: {a.totalMarks}</option>
                                        ))}
                                    </select>
                                </div>
                            </div>
                        </div>

                        {selectedAsmId && (
                            <div className="glass-panel rounded-xl overflow-hidden">
                                <table className="w-full text-left text-gray-300">
                                    <thead className="bg-white/5 text-xs uppercase font-bold text-gray-500">
                                        <tr>
                                            <th className="p-4">Student Name</th>
                                            <th className="p-4">ID</th>
                                            <th className="p-4">Marks Obtained</th>
                                            <th className="p-4 w-32">Action</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-white/5">
                                        {students.map(std => {
                                            const currentVal = marksInput[std.id] ?? '';
                                            const asm = assessments.find(a => a.id === selectedAsmId);
                                            const max = asm ? asm.totalMarks : 0;
                                            
                                            return (
                                                <tr key={std.id} className="hover:bg-white/5 transition-colors">
                                                    <td className="p-4 font-medium text-white">{std.name}</td>
                                                    <td className="p-4 text-xs font-mono text-gray-400">{std['studentId']}</td>
                                                    <td className="p-4">
                                                        <div className="flex items-center gap-2">
                                                            <input 
                                                                type="number" 
                                                                className="bg-black/40 border border-white/20 rounded p-2 w-24 text-white focus:border-neonBlue focus:outline-none" 
                                                                value={currentVal}
                                                                max={max}
                                                                min={0}
                                                                onChange={(e) => setMarksInput({...marksInput, [std.id]: e.target.value})}
                                                                placeholder="-"
                                                            />
                                                            <span className="text-gray-500 text-sm">/ {max}</span>
                                                        </div>
                                                    </td>
                                                    <td className="p-4">
                                                        <button 
                                                            id={`btn-${std.id}`}
                                                            onClick={() => handleSaveMark(std.id, currentVal)}
                                                            className="px-4 py-2 bg-white/10 hover:bg-neonBlue hover:text-black rounded text-sm transition-all font-medium border border-white/10"
                                                        >
                                                            Save
                                                        </button>
                                                    </td>
                                                </tr>
                                            );
                                        })}
                                    </tbody>
                                </table>
                                {students.length === 0 && <div className="p-8 text-center text-gray-500">No students enrolled.</div>}
                            </div>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
};

// 3. OUTCOMES (OBE) MODULE
const OutcomesManager = () => {
    const [cos, setCos] = useState(getCOs());
    const [newCO, setNewCO] = useState({ code: '', description: '', targetLevel: 1 });

    const handleAddCO = async (e: React.FormEvent) => {
        e.preventDefault();
        await saveCO({ id: generateId(), subjectId: 'general', ...newCO });
        setCos(getCOs());
        setNewCO({ code: '', description: '', targetLevel: 1 });
    };

    return (
        <div className="space-y-6">
             <div className="flex justify-between items-end">
                <h2 className="text-2xl font-bold text-white">OBE Outcomes Framework</h2>
             </div>
             <div className="glass-panel p-6 rounded-xl border border-neonPurple/30">
                <h3 className="text-sm font-bold text-neonPurple mb-4 uppercase tracking-widest">Define Course Outcome</h3>
                <form onSubmit={handleAddCO} className="flex flex-col md:flex-row gap-4">
                    <input placeholder="Code (CO1)" className="glass-input w-32 p-3 rounded-lg" value={newCO.code} onChange={e=>setNewCO({...newCO, code: e.target.value})} required />
                    <input placeholder="Description - e.g. Analyze complex algorithms..." className="glass-input flex-1 p-3 rounded-lg" value={newCO.description} onChange={e=>setNewCO({...newCO, description: e.target.value})} required />
                    <select className="glass-input p-3 rounded-lg" value={newCO.targetLevel} onChange={e=>setNewCO({...newCO, targetLevel: parseInt(e.target.value)})}>
                        <option value={1}>L1 (Remember)</option>
                        <option value={2}>L2 (Apply)</option>
                        <option value={3}>L3 (Analyze)</option>
                        <option value={4}>L4 (Evaluate)</option>
                    </select>
                    <button className="bg-neonPurple text-white px-6 rounded-lg font-bold hover:bg-purple-500 shadow-[0_0_15px_rgba(188,19,254,0.3)]">Add Definition</button>
                </form>
             </div>
             
             <div className="grid gap-3">
                {cos.map(co => (
                    <div key={co.id} className="glass-panel p-4 rounded-lg border-l-2 border-neonBlue flex justify-between items-center group hover:pl-6 transition-all">
                        <div>
                            <div className="flex items-center gap-2">
                                <span className="font-bold text-white">{co.code}</span>
                                <span className="px-2 py-0.5 rounded text-[10px] bg-white/10 text-gray-300">Level {co.targetLevel}</span>
                            </div>
                            <p className="text-gray-400 text-sm mt-1">{co.description}</p>
                        </div>
                    </div>
                ))}
             </div>
        </div>
    );
};

// 4. AI INSIGHTS
const AIInsights = () => {
    const [loading, setLoading] = useState(false);
    const [report, setReport] = useState<string | null>(null);

    const runAnalysis = async () => {
        setLoading(true);
        const result = await callGemini();
        setReport(result);
        setLoading(false);
    };

    return (
        <div className="h-full flex flex-col items-center max-w-5xl mx-auto space-y-8">
            <div className="text-center mt-10">
                <motion.div 
                    animate={{ rotate: 360 }}
                    transition={{ duration: 20, repeat: Infinity, ease: "linear" }}
                    className="w-24 h-24 bg-gradient-to-tr from-neonBlue/20 to-neonPurple/20 rounded-full flex items-center justify-center mx-auto mb-6 border border-white/10 backdrop-blur-md"
                >
                    <BrainCircuit size={48} className="text-neonBlue" />
                </motion.div>
                <h2 className="text-4xl font-bold text-white mb-2">Neural Analytics Engine</h2>
                <p className="text-gray-400 max-w-lg mx-auto">
                    Initiate deep-learning scan of current student performance, attainment gaps, and curriculum efficacy.
                </p>
            </div>

            {!report && (
                <button 
                    onClick={runAnalysis} 
                    disabled={loading}
                    className="relative px-8 py-4 bg-white text-black font-bold rounded-xl text-lg hover:scale-105 transition-transform shadow-[0_0_30px_rgba(255,255,255,0.3)] disabled:opacity-50 overflow-hidden group"
                >
                    <span className="relative z-10 flex items-center gap-2">
                        {loading ? 'Processing Data...' : 'Generate Audit Report'}
                        {!loading && <BrainCircuit size={20}/>}
                    </span>
                    <div className="absolute inset-0 bg-gradient-to-r from-neonBlue to-neonPurple opacity-0 group-hover:opacity-100 transition-opacity" />
                </button>
            )}

            {report && (
                <motion.div 
                    initial={{opacity: 0, y: 30}}
                    animate={{opacity: 1, y: 0}}
                    className="w-full glass-panel p-8 rounded-2xl border border-neonBlue/30 shadow-2xl relative"
                >
                    <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-neonBlue to-neonPurple" />
                    <div className="prose prose-invert max-w-none text-gray-300 leading-relaxed" dangerouslySetInnerHTML={{ __html: report }} />
                    <button onClick={() => setReport(null)} className="mt-8 px-4 py-2 border border-white/10 rounded-lg hover:bg-white/5 text-sm">Clear Analysis</button>
                </motion.div>
            )}
        </div>
    );
};

// --- APP ROUTER ---

const App: React.FC = () => {
  const [user, setUser] = useState<User | null>(getSession());
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let timeout: ReturnType<typeof setTimeout>;
    const resetTimer = () => {
      clearTimeout(timeout);
      if (user) {
        timeout = setTimeout(() => {
          handleLogout();
        }, 5 * 60 * 1000); // 5 min session
      }
    };
    window.addEventListener('mousemove', resetTimer);
    window.addEventListener('keydown', resetTimer);
    resetTimer();
    return () => {
      window.removeEventListener('mousemove', resetTimer);
      window.removeEventListener('keydown', resetTimer);
      clearTimeout(timeout);
    };
  }, [user]);

  useEffect(() => {
    const session = getSession();
    if (session) setUser(session);
    setLoading(false);
  }, []);

  const handleLogin = (loggedInUser: User) => {
    setSession(loggedInUser);
    setUser(loggedInUser);
  };

  const handleLogout = () => {
    clearSession();
    setUser(null);
  };

  if (loading) return <div className="h-screen bg-darkBg flex items-center justify-center text-neonBlue">Initializing SLO System...</div>;

  if (!user) return <Auth onLogin={handleLogin} />;

  return (
    <Router>
      <Layout userRole={user.role} onLogout={handleLogout} userName={user.name}>
        <Routes>
          <Route path="/" element={<Dashboard user={user} />} />
          
          {user.role === UserRole.ADMIN && (
            <>
              <Route path="/students" element={<StudentManager />} />
              <Route path="/academics" element={<AcademicManager />} />
              <Route path="/outcomes" element={<OutcomesManager />} />
              <Route path="/insights" element={<AIInsights />} />
            </>
          )}

          {user.role === UserRole.STUDENT && (
             <Route path="/grades" element={<Dashboard user={user} />} />
          )}

          <Route path="*" element={<Navigate to="/" />} />
        </Routes>
      </Layout>
    </Router>
  );
};

export default App;