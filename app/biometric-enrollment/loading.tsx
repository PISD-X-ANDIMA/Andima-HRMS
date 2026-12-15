import { BiometricWorkspaceSkeleton } from "@/components/hrms/Skeleton";

// BUG-D3-044: same layout as the registration workspace (header card, round
// camera, start button) instead of the generic table skeleton.
export default function BiometricEnrollmentLoading() {
  return <BiometricWorkspaceSkeleton />;
}
