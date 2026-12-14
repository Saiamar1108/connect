export type Role = "student" | "success_coach" | "hod" | "vc";
export type Status = "OPEN" | "IN_PROGRESS" | "RESOLVED" | "ESCALATED";

export const STATUSES: Status[] = ["OPEN", "IN_PROGRESS", "RESOLVED", "ESCALATED"];

export const CATEGORIES = [
  "Academic Issues",
  "Attendance",
  "Examination",
  "Results",
  "Faculty Related",
  "Fees",
  "Hostel",
  "Transport",
  "Infrastructure",
  "Other",
] as const;
export type Category = (typeof CATEGORIES)[number];

export type Department = { id: number; code: string; name: string };

export type Profile = {
  id: string;
  full_name: string;
  email: string;
  student_id: string | null;
  phone: string | null;
  department_id: number | null;
  year: number | null;
  role: Role;
  created_at: string;
  departments?: Pick<Department, "code" | "name"> | null;
};

export type Grievance = {
  id: string;
  ticket_number: string;
  student_id: string;
  department_id: number | null;
  assigned_coach_id: string | null;
  category: Category;
  subject: string;
  description: string;
  contact_phone: string | null;
  year: number | null;
  attachment_path: string | null;
  attachment_name: string | null;
  status: Status;
  escalated_to: "HOD" | "VC" | null;
  created_at: string;
  updated_at: string;
};

export type GrievanceRow = Grievance & {
  student: { full_name: string; student_id: string | null; email: string; phone: string | null } | null;
  coach: { full_name: string } | null;
  department: { code: string; name: string } | null;
};

export type Message = {
  id: string;
  grievance_id: string;
  author_id: string;
  author_name: string;
  author_role: Role;
  message: string;
  created_at: string;
};

export type HistoryEntry = {
  id: string;
  grievance_id: string;
  changed_by_name: string;
  old_status: Status | null;
  new_status: Status;
  note: string | null;
  created_at: string;
};

export const ROLE_LABEL: Record<Role, string> = {
  student: "Student",
  success_coach: "Success Coach",
  hod: "Head of Department",
  vc: "Vice Chancellor",
};

export const STATUS_LABEL: Record<Status, string> = {
  OPEN: "Open",
  IN_PROGRESS: "In Progress",
  RESOLVED: "Resolved",
  ESCALATED: "Escalated",
};

// Select string used for ticket lists (joins are filtered by RLS).
export const GRIEVANCE_SELECT =
  "*, student:profiles!grievances_student_id_fkey(full_name, student_id, email, phone), coach:profiles!grievances_assigned_coach_id_fkey(full_name), department:departments(code, name)";
