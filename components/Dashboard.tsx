import React, { useEffect, useState } from 'react';
import { UserRole, User } from '../types';
import { getAllUsers, getMarks, getAssessments, getSubjects, getStudentPerformance } from '../services/storageService';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, 
  RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar, LineChart, Line, Legend
} from 'recharts';
import { TrendingUp, Users, Award, AlertTriangle, Layers, BookOpen, Clock, Download, Activity } from 'lucide-react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';

interface DashboardProps {
  user: User;
}

export const Dashboard: React.FC<DashboardProps> = ({ user }) => {
  const navigate = useNavigate();
  const [stats, setStats] = useState<any>(null);
  const [chartData, setChartData] = useState<any[]>([]);
  const [progressData, setProgressData] = useState<any[]>([]);
  const [attainmentData, setAttainmentData] = useState<any[]>([]);

  useEffect(() => {
    // Real Data Calculation - NO DUMMY DATA
    const users = getAllUsers();
    const marks = getMarks();
    const assessments = getAssessments();
    const subjects = getSubjects();
    
    if (user.role === UserRole.ADMIN) {
      const studentCount = users.filter(u => u.role === UserRole.STUDENT).length;
      const totalMarks = marks.reduce((sum, m) => sum + m.obtainedMarks, 0);
      const avgScore = marks.length ? (totalMarks / marks.length).toFixed(1) : "0.0";
      
      setStats({
        totalStudents: studentCount,
        totalSubjects: subjects.length,
        avgScore: avgScore,
        assessments: assessments.length
      });

      // Chart: Avg Performance per Subject
      const data = subjects.map(sub => {
        const subAssessments = assessments.filter(a => a.subjectId === sub.id);
        const subAssessmentIds = subAssessments.map(a => a.id);
        const subMarks = marks.filter(m => subAssessmentIds.includes(m.assessmentId));
        
        let percentage = 0;
        if (subMarks.length > 0) {
           const totalPossible = subMarks.reduce((acc, mark) => {
               const asm = subAssessments.find(a => a.id === mark.assessmentId);
               return acc + (asm ? asm.totalMarks : 0);
           }, 0);
           const totalObtained = subMarks.reduce((acc, m) => acc + m.obtainedMarks, 0);
           percentage = totalPossible ? (totalObtained / totalPossible) * 100 : 0;
        }

        return {
            name: sub.code,
            score: parseFloat(percentage.toFixed(1)),
            full: 100
        };
      }).filter(d => d.score > 0); 

      setChartData(data);

    } else {
      // Student View
      const myPerf = getStudentPerformance(user.id);
      // Calculate overall stats
      const totalObtained = myPerf.reduce((sum, p) => sum + p!.obtained, 0);
      const totalPossible = myPerf.reduce((sum, p) => sum + p!.total, 0);
      const percentage = totalPossible ? ((totalObtained / totalPossible) * 100).toFixed(1) : "0.0";

      setStats({
        assessmentsTaken: myPerf.length,
        average: percentage,
        credits: subjects.reduce((sum, s) => sum + s.credits, 0) // Real credit sum
      });

      // 1. Basic Chart Data (Bar/Radar source)
      setChartData(myPerf.map(p => ({
        subject: p!.subjectCode,
        assessment: p!.assessment,
        obtained: p!.obtained,
        total: p!.total,
        score: parseFloat(p!.percentage.toFixed(1)),
        fullMark: 100
      })));

      // 2. Progress Trend Data (Line Chart)
      // Sort by date or just index for now if dates are close
      const sorted = [...myPerf].sort((a, b) => new Date(a!.date).getTime() - new Date(b!.date).getTime());
      setProgressData(sorted.map((p, i) => ({
          name: `A${i+1}`,
          title: p?.assessment,
          score: parseFloat(p!.percentage.toFixed(1))
      })));

      // 3. Attainment Data (Radar Chart for Subjects/Skills)
      // Aggregate scores by subject
      const subMap: any = {};
      myPerf.forEach(p => {
          if(!subMap[p!.subjectCode]) subMap[p!.subjectCode] = { total: 0, obtained: 0, count: 0 };
          subMap[p!.subjectCode].total += p!.total;
          subMap[p!.subjectCode].obtained += p!.obtained;
          subMap[p!.subjectCode].count++;
      });
      
      setAttainmentData(Object.keys(subMap).map(code => ({
          subject: code,
          A: 100, // max
          value: parseFloat(((subMap[code].obtained / subMap[code].total) * 100).toFixed(1))
      })));
    }
  }, [user]);

  const generatePDF = () => {
      const doc = new jsPDF();
      
      doc.setFontSize(20);
      doc.setTextColor(0, 0, 0);
      doc.text("Student Learning Outcome - Official Report", 14, 22);
      
      doc.setFontSize(11);
      doc.setTextColor(100);
      doc.text(`Student: ${user.name}`, 14, 32);
      doc.text(`Email: ${user.email}`, 14, 38);
      doc.text(`Generated: ${new Date().toLocaleString()}`, 14, 44);

      if (chartData.length > 0) {
          autoTable(doc, {
              startY: 50,
              head: [['Subject', 'Assessment', 'Marks Obtained', 'Total Marks', 'Percentage']],
              body: chartData.map(row => [
                  row.subject,
                  row.assessment,
                  row.obtained,
                  row.total,
                  row.score.toFixed(1) + '%'
              ]),
              theme: 'grid',
              headStyles: { fillColor: [0, 243, 255], textColor: 0 }, // Neon blue equivalent
              styles: { fontSize: 10 }
          });
      } else {
          doc.text("No grades available yet.", 14, 60);
      }

      doc.save(`SLO_Report_${user.name}.pdf`);
  };

  if (!stats) return <div className="p-20 text-center text-neonBlue animate-pulse">Synchronizing Data...</div>;

  const StatCard = ({ title, value, icon: Icon, color, delay }: any) => (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay }}
      className="glass-panel p-6 rounded-2xl relative overflow-hidden group hover:border-white/20 transition-all"
    >
      <div className={`absolute -right-6 -top-6 p-8 rounded-full opacity-10 group-hover:opacity-20 transition-opacity bg-gradient-to-br ${color} blur-xl`} />
      <div className="relative z-10 flex justify-between items-start">
        <div>
            <p className="text-gray-400 text-xs font-bold uppercase tracking-widest mb-1">{title}</p>
            <h3 className="text-4xl font-bold text-white tracking-tight">{value}</h3>
        </div>
        <div className={`p-3 rounded-lg bg-white/5 border border-white/10 ${color.replace('from-', 'text-').split(' ')[0]}`}>
            <Icon size={24} />
        </div>
      </div>
    </motion.div>
  );

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row justify-between items-end gap-4">
        <div>
            <h2 className="text-3xl font-bold text-white mb-2">
                {user.role === UserRole.ADMIN ? 'Command Center' : `Welcome, ${user.name}`}
            </h2>
            <p className="text-gray-400">System Status: <span className="text-green-400 font-mono">ONLINE</span></p>
        </div>
        <div className="flex items-center gap-4">
            {user.role === UserRole.STUDENT && (
                <button 
                    onClick={generatePDF}
                    className="flex items-center gap-2 px-4 py-2 bg-neonBlue/20 text-neonBlue border border-neonBlue rounded-lg hover:bg-neonBlue hover:text-black transition-all font-bold shadow-[0_0_10px_rgba(0,243,255,0.2)]"
                >
                    <Download size={18} /> Download Report
                </button>
            )}
            <div className="text-right hidden md:block">
                <p className="text-3xl font-mono text-white/20 font-bold">{new Date().toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</p>
            </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard 
            title={user.role === UserRole.ADMIN ? "Total Students" : "Assessments Taken"} 
            value={user.role === UserRole.ADMIN ? stats.totalStudents : stats.assessmentsTaken} 
            icon={Users} 
            color="from-neonBlue to-blue-600"
            delay={0.1}
        />
        <StatCard 
            title={user.role === UserRole.ADMIN ? "Avg Class Score" : "Overall Grade"} 
            value={user.role === UserRole.ADMIN ? `${stats.avgScore}` : `${stats.average}%`} 
            icon={TrendingUp} 
            color="from-green-400 to-emerald-600"
            delay={0.2}
        />
        <StatCard 
            title={user.role === UserRole.ADMIN ? "Subjects Active" : "Total Credits"} 
            value={user.role === UserRole.ADMIN ? stats.totalSubjects : stats.credits} 
            icon={BookOpen} 
            color="from-purple-500 to-pink-500"
            delay={0.3}
        />
        <StatCard 
            title={user.role === UserRole.ADMIN ? "Total Assessments" : "Study Hours"} 
            value={user.role === UserRole.ADMIN ? stats.assessments : "0"} 
            icon={Layers} 
            color="from-orange-400 to-red-500"
            delay={0.4}
        />
      </div>

      {/* Analytics Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        
        {/* Main Bar Chart (Common) */}
        <motion.div 
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.4 }}
            className="glass-panel p-6 rounded-2xl min-h-[400px]"
        >
          <div className="flex justify-between items-center mb-8">
             <h3 className="text-xl font-bold text-white flex items-center gap-2">
                <Award className="text-neonBlue" />
                Performance Metrics
             </h3>
             {chartData.length === 0 && <span className="text-xs text-yellow-400 px-2 py-1 bg-yellow-400/10 rounded">No data available</span>}
          </div>

          <div className="h-[300px] w-full">
            {chartData.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={chartData}>
                        <defs>
                            <linearGradient id="barGradient" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="5%" stopColor="#00f3ff" stopOpacity={0.8}/>
                                <stop offset="95%" stopColor="#00f3ff" stopOpacity={0}/>
                            </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" vertical={false} />
                        <XAxis dataKey={user.role === UserRole.ADMIN ? "name" : "assessment"} stroke="#94a3b8" tick={{fill: '#94a3b8', fontSize: 10}} />
                        <YAxis stroke="#94a3b8" tick={{fill: '#94a3b8'}} />
                        <Tooltip 
                            contentStyle={{ backgroundColor: '#0f111a', borderColor: '#334155', color: '#fff', borderRadius: '8px' }} 
                            cursor={{fill: 'rgba(255,255,255,0.05)'}}
                        />
                        <Bar dataKey="score" fill="url(#barGradient)" radius={[4, 4, 0, 0]} barSize={40} name="Score %" />
                    </BarChart>
                </ResponsiveContainer>
            ) : (
                <div className="h-full flex flex-col items-center justify-center text-gray-500 border-2 border-dashed border-gray-800 rounded-xl">
                    <Clock size={40} className="mb-4 opacity-50" />
                    <p>No analytics generated yet.</p>
                </div>
            )}
          </div>
        </motion.div>

        {/* Student Specific Extra Charts */}
        {user.role === UserRole.STUDENT && (
            <div className="space-y-8">
                 {/* Progress Line Chart */}
                 <motion.div 
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.5 }}
                    className="glass-panel p-6 rounded-2xl min-h-[250px]"
                 >
                    <h3 className="text-lg font-bold text-white mb-6 flex items-center gap-2"><Activity size={18} className="text-neonPink"/> Progress Trend</h3>
                    <div className="h-[200px] w-full">
                         {progressData.length > 0 ? (
                             <ResponsiveContainer width="100%" height="100%">
                                <LineChart data={progressData}>
                                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                                    <XAxis dataKey="title" stroke="#94a3b8" tick={{fontSize: 10}} interval="preserveStartEnd" />
                                    <YAxis stroke="#94a3b8" domain={[0, 100]} />
                                    <Tooltip contentStyle={{ backgroundColor: '#0f111a', borderColor: '#334155' }} />
                                    <Line type="monotone" dataKey="score" stroke="#ff0055" strokeWidth={3} dot={{r: 4}} activeDot={{r: 8}} />
                                </LineChart>
                             </ResponsiveContainer>
                         ) : <div className="text-center text-gray-500 pt-10">No trend data.</div>}
                    </div>
                 </motion.div>

                 {/* Outcome Radar Chart */}
                 <motion.div 
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.6 }}
                    className="glass-panel p-6 rounded-2xl min-h-[300px]"
                 >
                    <h3 className="text-lg font-bold text-white mb-6 flex items-center gap-2"><Layers size={18} className="text-neonPurple"/> Outcome Attainment</h3>
                    <div className="h-[250px] w-full">
                        {attainmentData.length > 0 ? (
                            <ResponsiveContainer width="100%" height="100%">
                                <RadarChart cx="50%" cy="50%" outerRadius="80%" data={attainmentData}>
                                    <PolarGrid stroke="rgba(255,255,255,0.1)" />
                                    <PolarAngleAxis dataKey="subject" tick={{ fill: '#94a3b8', fontSize: 10 }} />
                                    <PolarRadiusAxis angle={30} domain={[0, 100]} stroke="transparent"/>
                                    <Radar name="Attainment" dataKey="value" stroke="#bc13fe" fill="#bc13fe" fillOpacity={0.4} />
                                    <Tooltip contentStyle={{ backgroundColor: '#0f111a', borderColor: '#334155' }} />
                                </RadarChart>
                            </ResponsiveContainer>
                        ) : <div className="text-center text-gray-500 pt-10">No outcome data.</div>}
                    </div>
                 </motion.div>
            </div>
        )}

        {/* Live Feed for Admin */}
        {user.role === UserRole.ADMIN && (
             <motion.div 
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.5 }}
                className="glass-panel p-6 rounded-2xl"
            >
                <h3 className="text-xl font-bold text-white mb-6">Live Feed</h3>
                <div className="space-y-4">
                    {chartData.length === 0 && (
                        <div className="p-4 rounded-xl bg-yellow-500/10 border border-yellow-500/20 flex gap-3">
                            <AlertTriangle className="text-yellow-500 shrink-0" size={20} />
                            <div>
                                <p className="text-sm font-bold text-yellow-500">System Empty</p>
                                <p className="text-xs text-yellow-200/70 mt-1">Start by adding students and subjects to generate real data.</p>
                            </div>
                        </div>
                    )}
                    <div className="flex gap-4 items-start p-3 rounded-lg hover:bg-white/5 transition-colors group cursor-pointer">
                        <div className="w-8 h-8 rounded-full bg-green-500/20 flex items-center justify-center text-green-400 mt-1 group-hover:bg-green-500/30 transition-colors">
                            <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse"></div>
                        </div>
                        <div>
                            <p className="text-sm font-medium text-gray-200">System Operational</p>
                            <p className="text-xs text-gray-500">All analytics modules active.</p>
                        </div>
                        <span className="ml-auto text-[10px] text-gray-600">Now</span>
                    </div>
                </div>
            </motion.div>
        )}
      </div>
      
      {/* Student Detail Table */}
      {user.role === UserRole.STUDENT && chartData.length > 0 && (
          <div className="glass-panel p-6 rounded-2xl">
              <h3 className="text-xl font-bold text-white mb-4">Detailed Assessment Record</h3>
              <div className="overflow-x-auto">
                  <table className="w-full text-left text-gray-300">
                      <thead className="bg-white/5 text-xs uppercase font-bold text-gray-500">
                          <tr>
                              <th className="p-4">Subject</th>
                              <th className="p-4">Assessment</th>
                              <th className="p-4">Marks Obtained</th>
                              <th className="p-4">Total Marks</th>
                              <th className="p-4">Performance</th>
                          </tr>
                      </thead>
                      <tbody className="divide-y divide-white/5">
                          {chartData.map((row, idx) => (
                              <tr key={idx} className="hover:bg-white/5 transition-colors">
                                  <td className="p-4 font-bold text-white">{row.subject}</td>
                                  <td className="p-4">{row.assessment}</td>
                                  <td className="p-4 font-mono text-neonBlue">{row.obtained}</td>
                                  <td className="p-4 font-mono">{row.total}</td>
                                  <td className="p-4">
                                      <div className="flex items-center gap-2">
                                          <div className="w-24 h-2 bg-gray-800 rounded-full overflow-hidden">
                                              <div className="h-full bg-gradient-to-r from-neonBlue to-purple-500" style={{ width: `${row.score}%` }}></div>
                                          </div>
                                          <span className="text-xs font-bold">{row.score}%</span>
                                      </div>
                                  </td>
                              </tr>
                          ))}
                      </tbody>
                  </table>
              </div>
          </div>
      )}
    </div>
  );
};