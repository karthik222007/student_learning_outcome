export enum UserRole {
  ADMIN = 'ADMIN', // Teacher/Admin
  STUDENT = 'STUDENT'
}

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  passwordHash: string; 
  createdAt: number;
}

export interface StudentProfile extends User {
  studentId: string; // e.g., 2024001
  semester: number;
  batch: string;
  isActive: boolean;
}

export interface Subject {
  id: string;
  name: string;
  code: string; // e.g., CS101
  credits: number;
  semester: number;
}

export interface CourseOutcome {
  id: string;
  code: string; // e.g., CO1
  description: string;
  subjectId: string; // Link CO to a subject
  targetLevel: number; // 1-3 (Bloom's Taxonomy)
}

export interface ProgramOutcome {
  id: string;
  code: string; // e.g., PO1
  description: string;
}

export interface Assessment {
  id: string;
  title: string;
  subjectId: string;
  type: 'Quiz' | 'Assignment' | 'MidTerm' | 'EndTerm' | 'Project';
  totalMarks: number;
  mappedCOs: string[]; // IDs of COs addressed
  date: string;
}

export interface StudentMark {
  id: string;
  assessmentId: string;
  studentId: string;
  obtainedMarks: number; // Must be <= totalMarks of assessment
  feedback?: string;
  gradedAt: number;
}

export interface AppState {
  currentUser: User | null;
}