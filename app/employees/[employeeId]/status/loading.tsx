import { PageSkeleton } from "@/components/hrms/Skeleton";

// BUG-D3-044: this page is a form, so it loads with the form skeleton at the
// form's width, not the table skeleton.
export default function EmployeeStatusLoading() {
  return <PageSkeleton withTopBar layout="form" bodyClassName="mx-auto max-w-4xl" />;
}
