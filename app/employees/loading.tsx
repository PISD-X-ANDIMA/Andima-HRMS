import { EmployeeDirectorySkeleton } from "@/components/hrms/Skeleton";

// BUG-D3-044: the directory used the generic table skeleton from app/loading.tsx,
// which does not look like the card directory it turns into.
export default function EmployeesLoading() {
  return <EmployeeDirectorySkeleton />;
}
