import { User, Subject, CourseOutcome, ProgramOutcome, Assessment, StudentMark, UserRole } from '../types';

const KEYS = {
  USERS: 'lumina_users',
  SUBJECTS: 'lumina_subjects',
  COS: 'lumina_cos',
  POS: 'lumina_pos',
  ASSESSMENTS: 'lumina_assessments',
  MARKS: 'lumina_marks',
  SESSION: 'lumina_session'
};

// --- Helpers ---
const load = (key: string) => JSON.parse(localStorage.getItem(key) || '[]');
const save = (key: string, data: any) => localStorage.setItem(key, JSON.stringify(data));

// --- Auth & Users ---

export const getSession = (): User | null => {
  const session = localStorage.getItem(KEYS.SESSION);
  return session ? JSON.parse(session) : null;
};

export const setSession = (user: User) => localStorage.setItem(KEYS.SESSION, JSON.stringify(user));
export const clearSession = () => localStorage.removeItem(KEYS.SESSION);

export const getAllUsers = (): User[] => load(KEYS.USERS);

export const saveUser = async (user: User): Promise<void> => {
  const users = getAllUsers();
  if (users.some(u => u.email === user.email && u.id !== user.id)) {
    throw new Error("This email is already registered.");
  }
  const idx = users.findIndex(u => u.id === user.id);
  if (idx >= 0) users[idx] = user; else users.push(user);
  save(KEYS.USERS, users);
};

export const deleteUser = async (id: string): Promise<void> => {
    const users = getAllUsers();
    const newUsers = users.filter(u => u.id !== id);
    save(KEYS.USERS, newUsers);
    
    // Cleanup related data (marks)
    const marks = getMarks().filter(m => m.studentId !== id);
    save(KEYS.MARKS, marks);
};

// --- Academic Data ---

// Subjects
export const getSubjects = (): Subject[] => load(KEYS.SUBJECTS);
export const saveSubject = async (sub: Subject) => {
    const list = getSubjects();
    const idx = list.findIndex(s => s.id === sub.id);
    if (idx >= 0) list[idx] = sub; else list.push(sub);
    save(KEYS.SUBJECTS, list);
};

// Outcomes
export const getCOs = (): CourseOutcome[] => load(KEYS.COS);
export const saveCO = async (co: CourseOutcome) => {
    const list = getCOs();
    const idx = list.findIndex(c => c.id === co.id);
    if (idx >= 0) list[idx] = co; else list.push(co);
    save(KEYS.COS, list);
};

export const getPOs = (): ProgramOutcome[] => load(KEYS.POS);
export const savePO = async (po: ProgramOutcome) => {
    const list = getPOs();
    const idx = list.findIndex(p => p.id === po.id);
    if (idx >= 0) list[idx] = po; else list.push(po);
    save(KEYS.POS, list);
};

// Assessments
export const getAssessments = (): Assessment[] => load(KEYS.ASSESSMENTS);
export const saveAssessment = async (asm: Assessment) => {
    const list = getAssessments();
    const idx = list.findIndex(a => a.id === asm.id);
    if (idx >= 0) list[idx] = asm; else list.push(asm);
    save(KEYS.ASSESSMENTS, list);
};

// Marks
export const getMarks = (): StudentMark[] => load(KEYS.MARKS);
export const saveMark = async (mark: StudentMark) => {
    const list = getMarks();
    // Validate bounds
    const assessment = getAssessments().find(a => a.id === mark.assessmentId);
    if (assessment && mark.obtainedMarks > assessment.totalMarks) {
        throw new Error(`Marks cannot exceed total (${assessment.totalMarks})`);
    }
    
    const idx = list.findIndex(m => m.id === mark.id || (m.studentId === mark.studentId && m.assessmentId === mark.assessmentId));
    if (idx >= 0) {
        // Update existing mark
        list[idx] = { ...list[idx], ...mark }; 
    } else {
        list.push(mark);
    }
    save(KEYS.MARKS, list);
};

// --- Analytics Logic ---

export const getStudentPerformance = (studentId: string) => {
  const marks = getMarks().filter(m => m.studentId === studentId);
  const assessments = getAssessments();
  const subjects = getSubjects();
  
  return marks.map(m => {
    const assessment = assessments.find(a => a.id === m.assessmentId);
    if (!assessment) return null;
    const subject = subjects.find(s => s.id === assessment.subjectId);
    return {
      assessment: assessment.title,
      subject: subject?.name || 'Unknown',
      subjectCode: subject?.code || '',
      type: assessment.type,
      total: assessment.totalMarks,
      obtained: m.obtainedMarks,
      percentage: (m.obtainedMarks / assessment.totalMarks) * 100,
      date: assessment.date
    };
  }).filter(Boolean);
};

export const getAllDataForAI = () => {
    return {
        timestamp: new Date().toISOString(),
        summary: {
            students: getAllUsers().filter(u => u.role === UserRole.STUDENT).length,
            subjects: getSubjects().length,
            assessments: getAssessments().length,
        },
        courseOutcomes: getCOs(),
        assessments: getAssessments(),
        recentPerformance: getMarks().slice(-100).map(m => ({
            score: m.obtainedMarks,
            assessmentId: m.assessmentId
        }))
    };
};