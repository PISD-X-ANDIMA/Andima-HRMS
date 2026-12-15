'use client';

import React, { useState, useRef, FormEvent, ChangeEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { createClient } from '@/utils/supabase/client';
import { useGreeting } from '@/lib/greeting';

interface FieldErrors {
  fullName?: string;
  email?: string;
  password?: string;
  phone?: string;
  employmentStatus?: string;
  positionId?: string;
  departementId?: string;
}

// Departemen & jabatan sesuai d3_departments / d3_positions di database (urutan & tampilan mengikuti register Andima-MID).
const B2_DEPARTMENTS = [
  { id: '6e116b24-22fe-4b8f-be7e-2159b99022bd', name: 'Human Capital & Culture' },
  { id: '8113ab6f-d5cc-4c94-bbf6-e08047931fab', name: 'Information Technology' },
  { id: '1653db5f-2b64-418f-b28b-68cb7b9dae8e', name: 'Finance, Accounting & Tax' },
  { id: '97ac5d35-5da2-4f5d-9d36-78500f403cc7', name: 'Commercial & Customer Success' },
] as const;

/** General Director (DIR-GEN) berlaku global; seperti MID, bisa dipilih untuk HCC, FAT, dan COM. */
const DIRECTOR_POSITION_ID = '4acac2d4-8441-4cd8-bcd3-cf3ce4ca0ee0';
const DIRECTOR_DEPARTMENTS: readonly string[] = [
  '6e116b24-22fe-4b8f-be7e-2159b99022bd',
  '1653db5f-2b64-418f-b28b-68cb7b9dae8e',
  '97ac5d35-5da2-4f5d-9d36-78500f403cc7',
];

const B2_POSITIONS = [
  { id: '446c8f5a-e923-4668-924d-75e28002fa03', name: 'HR Manager', departmentId: '6e116b24-22fe-4b8f-be7e-2159b99022bd' },
  { id: '7f6c629b-2300-4229-8c24-9df137c3cff2', name: 'Associate Officer', departmentId: '6e116b24-22fe-4b8f-be7e-2159b99022bd' },
  { id: '265c9357-105c-437c-a244-6897122f17c1', name: 'Information Technology', departmentId: '8113ab6f-d5cc-4c94-bbf6-e08047931fab' },
  { id: '69530b28-b35f-4559-afe5-72c0dde0110d', name: 'Director of Finance, Accounting & Digital Transformation', departmentId: '1653db5f-2b64-418f-b28b-68cb7b9dae8e' },
  { id: '8669bd7b-bad6-497e-8bbd-39039949224a', name: 'Accounting Associate', departmentId: '1653db5f-2b64-418f-b28b-68cb7b9dae8e' },
  { id: '8b14d133-0c6c-4867-a807-373cf462e5fe', name: 'Manager of Accounting', departmentId: '1653db5f-2b64-418f-b28b-68cb7b9dae8e' },
  { id: '4b7c8e36-f133-4e2b-9b98-c1a1554d1545', name: 'Cash Manager', departmentId: '1653db5f-2b64-418f-b28b-68cb7b9dae8e' },
  { id: 'a8be934a-5d25-46cc-94c7-3be79e3ba035', name: 'Cash Associate', departmentId: '1653db5f-2b64-418f-b28b-68cb7b9dae8e' },
  { id: '67a8e1ba-daa7-4230-9c82-8dfef7e8fd15', name: 'Tax Manager', departmentId: '1653db5f-2b64-418f-b28b-68cb7b9dae8e' },
  { id: '44f4f4b2-edb9-46c8-933d-9c0dc0fd3646', name: 'Tax Associate', departmentId: '1653db5f-2b64-418f-b28b-68cb7b9dae8e' },
  { id: 'bc015ef6-0515-4875-a15d-0f38dbf3d2c3', name: 'Sales Executive', departmentId: '97ac5d35-5da2-4f5d-9d36-78500f403cc7' },
  { id: '48e90a83-86bd-4bd9-8b34-0fe7da11cc18', name: 'Manager of Customer Success', departmentId: '97ac5d35-5da2-4f5d-9d36-78500f403cc7' },
  { id: 'ba43f1eb-7e99-4a85-8471-9d3e54e526b9', name: 'Sales Administration Associate', departmentId: '97ac5d35-5da2-4f5d-9d36-78500f403cc7' },
  { id: '2f1901c6-0617-45ba-852f-9556ed957f21', name: 'Field Agent', departmentId: '97ac5d35-5da2-4f5d-9d36-78500f403cc7' },
] as const;

function positionsForDepartment(departmentId: string) {
  const positions: { id: string; name: string }[] = [];
  if (!departmentId || DIRECTOR_DEPARTMENTS.includes(departmentId)) positions.push({ id: DIRECTOR_POSITION_ID, name: 'Director' });
  for (const position of B2_POSITIONS) {
    if (!departmentId || position.departmentId === departmentId) positions.push(position);
  }
  return positions;
}

export default function RegisterPage() {
  const router = useRouter();
  const greeting = useGreeting();
  const [fullName, setFullName] = useState<string>('');
  const [email, setEmail] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [phone, setPhone] = useState<string>('');
  const [employmentStatus, setEmploymentStatus] = useState<string>('');
  const [positionId, setPositionId] = useState<string>('');
  const [departementId, setDepartementId] = useState<string>('');
  const [isLoading, setIsLoading] = useState<boolean>(false);

  const submitting = useRef(false);

  // States Error UI
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [generalError, setGeneralError] = useState<string>('');
  const [successMessage, setSuccessMessage] = useState<string>('');

  const availablePositions = positionsForDepartment(departementId);

  const generateNextEmployeeId = async (supabase: ReturnType<typeof createClient>): Promise<string> => {
    const { data, error } = await supabase
      .from('b2_register')
      .select('employee_id')
      .like('employee_id', 'AND-%')
      .order('created_at', { ascending: false })
      .limit(1);

    if (error) throw new Error('Gagal menyiapkan ID registrasi: ' + error.message);
    if (!data?.length) return 'AND-001';

    const match = /^AND-(\d+)$/.exec(data[0].employee_id ?? '');
    if (!match) throw new Error('Format ID registrasi terakhir tidak valid. Hubungi administrator.');
    return `AND-${String(Number(match[1]) + 1).padStart(3, '0')}`;
  };

    const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
      e.preventDefault();

      if (submitting.current || successMessage) return;

      setFieldErrors({});
      setGeneralError('');
      setSuccessMessage('');

      const errors: FieldErrors = {};
      const nameRegex = /^[a-zA-Z\s]+$/;
      const emailLower = email.trim().toLowerCase();

      if (!fullName.trim()) errors.fullName = 'Full name is required.';
      else if (!nameRegex.test(fullName.trim())) errors.fullName = 'Full name must contain letters and spaces only.';

      if (!emailLower) errors.email = 'Email address is required.';
      else if (!/^[^\s@]+@andima\.co\.id$/.test(emailLower)) errors.email = 'Email address must use the domain @andima.co.id';

      const hasLetter = /[a-zA-Z]/.test(password);
      const hasNumber = /[0-9]/.test(password);
      const hasSpecialChar = /[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password);
      if (!password) errors.password = 'Password is required.';
      else if (password.length < 10 || !hasLetter || !hasNumber || !hasSpecialChar) {
        errors.password = 'Password must include at least 10 characters, letters, numbers, and special characters.';
      }

      if (!/^\d+$/.test(phone.trim())) errors.phone = 'Phone number must contain numbers only.';
      else if (phone.trim().length > 12) errors.phone = 'Phone number cannot exceed 12 digits.';
      if (!employmentStatus) errors.employmentStatus = 'Please select employment status.';
      if (!positionId) errors.positionId = 'Please select a position.';
      if (!departementId) errors.departementId = 'Please select a department.';

      if (Object.keys(errors).length > 0) {
        setFieldErrors(errors);
        return;
      }

      submitting.current = true;
      setIsLoading(true);

      try {
        const supabase = createClient();
        const employeeId = await generateNextEmployeeId(supabase);
        const emailRedirectTo = new URL('/auth/confirm?next=/login', window.location.origin).toString();
        const { data: authData, error: authError } = await supabase.auth.signUp({
          email: emailLower,
          password,
          options: {
            emailRedirectTo,
            // Versi web gabungan: data profil ikut dikirim dan disimpan langsung ke b2_register oleh /api/db/auth/v1/signup.
            data: {
              full_name: fullName.trim(),
              position_id: positionId,
              employee_id: employeeId,
              phone: phone.trim(),
              employment_status: employmentStatus,
              departement_id: departementId,
            },
          },
        });

        if (authError) throw new Error('Registration failed: ' + authError.message);
        if (!authData.user || authData.user.identities?.length === 0) {
          throw new Error('Email ini sudah terdaftar. Gunakan halaman Login.');
        }

        // Baris b2_register sudah dibuat oleh signUp (lihat lib/db/auth.ts), jadi tidak perlu insert terpisah.

        setSuccessMessage(`Registration successful! Your ID is ${employeeId}. Redirecting to login page...`);
        window.setTimeout(() => router.replace('/login'), 1500);
      } catch (error: unknown) {
        setGeneralError(error instanceof Error ? error.message : 'Terjadi kesalahan saat registrasi.');
      } finally {
        submitting.current = false;
        setIsLoading(false);
      }
    };
  return (
    <main className="relative h-dvh w-full overflow-x-hidden overflow-y-auto bg-[#07111F] text-[#172033] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
      {/* CONTAINER FORM REGISTRASI */}
      <div className="w-full min-h-full lg:w-1/2 min-w-0 flex flex-col justify-center p-4 sm:p-8 lg:p-10 relative z-10">
        <div className="w-full max-w-2xl shrink-0 mx-auto p-6 sm:p-9 rounded-3xl bg-gradient-to-b from-white/85 via-white/70 to-white/60 backdrop-blur-2xl border border-white/80 shadow-[0_20px_50px_rgba(7,17,31,0.5),inset_0_2px_4px_rgba(255,255,255,0.9)] relative overflow-hidden">

          {/* Header (sapaan seperti register MID) */}
          <div className="mb-7 text-left relative z-10">
            <h2 className="font-[family-name:var(--font-poppins)] text-xl sm:text-2xl font-bold text-[#0D1B2A] tracking-tight">
              {/* Empty until the browser knows its local hour; the nbsp keeps the line height. */}
              {greeting ? `${greeting},` : '\u00a0'}
            </h2>
            <p className="font-[family-name:var(--font-inter)] text-sm text-[#334155] mt-1.5 font-medium">
              Please register with your identity.
            </p>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} noValidate className="space-y-3.5 sm:space-y-4 w-full relative z-10">

            {/* Full Name */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[#172033] mb-1">
                Full Name
              </label>
              <input
                type="text"
                placeholder="Enter your full name"
                value={fullName}
                onChange={(e: ChangeEvent<HTMLInputElement>) => {
                  setFullName(e.target.value);
                  if (fieldErrors.fullName) setFieldErrors((prev) => ({ ...prev, fullName: undefined }));
                }}
                className={`w-full px-4 py-3 rounded-2xl bg-white/90 text-[#172033] placeholder-[#172033]/50 text-sm focus:outline-none border shadow-sm transition-all ${
                  fieldErrors.fullName ? 'border-red-500 focus:ring-2 focus:ring-red-500/30' : 'border-[#172033]/15 focus:border-[#3B6FF5] focus:ring-2 focus:ring-[#3B6FF5]/30'
                }`}
              />
              {fieldErrors.fullName && <p className="text-red-600 text-xs font-semibold mt-1 ml-1">{fieldErrors.fullName}</p>}
            </div>

            {/* Email Address */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[#172033] mb-1">
                Email Address
              </label>
              <input
                type="text"
                placeholder="username@andima.co.id"
                value={email}
                onChange={(e: ChangeEvent<HTMLInputElement>) => {
                  setEmail(e.target.value);
                  if (fieldErrors.email) setFieldErrors((prev) => ({ ...prev, email: undefined }));
                }}
                className={`w-full px-4 py-3 rounded-2xl bg-white/90 text-[#172033] placeholder-[#172033]/50 text-sm focus:outline-none border shadow-sm transition-all ${
                  fieldErrors.email ? 'border-red-500 focus:ring-2 focus:ring-red-500/30' : 'border-[#172033]/15 focus:border-[#3B6FF5] focus:ring-2 focus:ring-[#3B6FF5]/30'
                }`}
              />
              {fieldErrors.email && <p className="text-red-600 text-xs font-semibold mt-1 ml-1">{fieldErrors.email}</p>}
            </div>

            {/* Password */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[#172033] mb-1">
                Password
              </label>
              <div className="relative w-full">
                <input
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Min. 10 chars (letters, numbers, symbols)"
                  value={password}
                  onChange={(e: ChangeEvent<HTMLInputElement>) => {
                    setPassword(e.target.value);
                    if (fieldErrors.password) setFieldErrors((prev) => ({ ...prev, password: undefined }));
                  }}
                  className={`w-full pl-4 pr-12 py-3 rounded-2xl bg-white/90 text-[#172033] placeholder-[#172033]/50 text-sm focus:outline-none border shadow-sm transition-all ${
                    fieldErrors.password ? 'border-red-500 focus:ring-2 focus:ring-red-500/30' : 'border-[#172033]/15 focus:border-[#3B6FF5] focus:ring-2 focus:ring-[#3B6FF5]/30'
                  }`}
                />
                <button
                  type="button"
                  onMouseDown={() => setShowPassword(true)}
                  onMouseUp={() => setShowPassword(false)}
                  onMouseLeave={() => setShowPassword(false)}
                  onTouchStart={() => setShowPassword(true)}
                  onTouchEnd={() => setShowPassword(false)}
                  tabIndex={-1}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-[#172033]/60 hover:text-[#172033] p-1 transition-colors focus:outline-none select-none cursor-pointer"
                >
                  {showPassword ? (
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.8} stroke="currentColor" className="w-5 h-5 text-[#172033]">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M2.036 12.322a1.012 1.012 0 010-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.573 16.49 16.638 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178z" />
                      <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                    </svg>
                  ) : (
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.8} stroke="currentColor" className="w-5 h-5 text-[#172033]">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M3.98 8.223A10.477 10.477 0 001.934 12C3.226 16.338 7.244 19.5 12 19.5c.993 0 1.953-.138 2.863-.395M6.228 6.228A10.45 10.45 0 0112 4.5c4.756 0 8.773 3.162 10.065 7.498a10.523 10.523 0 01-4.293 5.774M6.228 6.228L3 3m3.228 3.228l3.65 3.65m7.894 7.894L21 21m-3.228-3.228l-3.65-3.65m0 0a3 3 0 10-4.243-4.243m4.242 4.242L9.88 9.88" />
                    </svg>
                  )}
                </button>
              </div>
              {fieldErrors.password && <p className="text-red-600 text-xs font-semibold mt-1 ml-1">{fieldErrors.password}</p>}
            </div>

            {/* Phone Number */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[#172033] mb-1">
                Phone Number
              </label>
              <input
                type="text"
                placeholder="Max. 12 digits (e.g. 08123456789)"
                value={phone}
                onChange={(e: ChangeEvent<HTMLInputElement>) => {
                  setPhone(e.target.value);
                  if (fieldErrors.phone) setFieldErrors((prev) => ({ ...prev, phone: undefined }));
                }}
                className={`w-full px-4 py-3 rounded-2xl bg-white/90 text-[#172033] placeholder-[#172033]/50 text-sm focus:outline-none border shadow-sm transition-all ${
                  fieldErrors.phone ? 'border-red-500 focus:ring-2 focus:ring-red-500/30' : 'border-[#172033]/15 focus:border-[#3B6FF5] focus:ring-2 focus:ring-[#3B6FF5]/30'
                }`}
              />
              {fieldErrors.phone && <p className="text-red-600 text-xs font-semibold mt-1 ml-1">{fieldErrors.phone}</p>}
            </div>

            {/* Employment Status */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[#172033] mb-1">
                Employment Status
              </label>
              <select
                value={employmentStatus}
                onChange={(e: ChangeEvent<HTMLSelectElement>) => {
                  setEmploymentStatus(e.target.value);
                  if (fieldErrors.employmentStatus) setFieldErrors((prev) => ({ ...prev, employmentStatus: undefined }));
                }}
                className={`w-full px-4 py-3 rounded-2xl bg-white/90 text-[#172033] text-sm focus:outline-none border shadow-sm transition-all ${
                  fieldErrors.employmentStatus ? 'border-red-500 focus:ring-2 focus:ring-red-500/30' : 'border-[#172033]/15 focus:border-[#3B6FF5] focus:ring-2 focus:ring-[#3B6FF5]/30'
                }`}
              >
                <option value="">Select Status</option>
                <option value="probation">Probation</option>
                <option value="permanent">Permanent</option>
              </select>
              {fieldErrors.employmentStatus && <p className="text-red-600 text-xs font-semibold mt-1 ml-1">{fieldErrors.employmentStatus}</p>}
            </div>

            {/* Grid Department & Position (urutan MID: departemen dulu) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {/* Department */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-[#172033] mb-1">
                  Department
                </label>
                <select
                  value={departementId}
                  onChange={(e: ChangeEvent<HTMLSelectElement>) => {
                    const nextDepartmentId = e.target.value;
                    setDepartementId(nextDepartmentId);
                    setPositionId((currentPositionId) =>
                      positionsForDepartment(nextDepartmentId).some((position) => position.id === currentPositionId) ? currentPositionId : '');
                    if (fieldErrors.departementId) setFieldErrors((prev) => ({ ...prev, departementId: undefined }));
                  }}
                  className={`w-full px-4 py-3 rounded-2xl bg-white/90 text-[#172033] text-sm focus:outline-none border shadow-sm transition-all ${
                    fieldErrors.departementId ? 'border-red-500 focus:ring-2 focus:ring-red-500/30' : 'border-[#172033]/15 focus:border-[#3B6FF5] focus:ring-2 focus:ring-[#3B6FF5]/30'
                  }`}
                >
                  <option value="">Select Department</option>
                  {B2_DEPARTMENTS.map((department) => <option key={department.id} value={department.id}>{department.name}</option>)}
                </select>
                {fieldErrors.departementId && <p className="text-red-600 text-xs font-semibold mt-1 ml-1">{fieldErrors.departementId}</p>}
              </div>
              {/* Position */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-[#172033] mb-1">
                  Position
                </label>
                <select
                  value={positionId}
                  onChange={(e: ChangeEvent<HTMLSelectElement>) => {
                    setPositionId(e.target.value);
                    if (fieldErrors.positionId) setFieldErrors((prev) => ({ ...prev, positionId: undefined }));
                  }}
                  className={`w-full px-4 py-3 rounded-2xl bg-white/90 text-[#172033] text-sm focus:outline-none border shadow-sm transition-all ${
                    fieldErrors.positionId ? 'border-red-500 focus:ring-2 focus:ring-red-500/30' : 'border-[#172033]/15 focus:border-[#3B6FF5] focus:ring-2 focus:ring-[#3B6FF5]/30'
                  }`}
                >
                  <option value="">Select Position</option>
                  {availablePositions.map((position) => <option key={position.id} value={position.id}>{position.name}</option>)}
                </select>
                {fieldErrors.positionId && <p className="text-red-600 text-xs font-semibold mt-1 ml-1">{fieldErrors.positionId}</p>}
              </div>

            </div>

            {/* Error / Success Banner */}
            {generalError && (
              <div role="alert" className="p-3 rounded-2xl bg-red-500/10 border border-red-500/30 text-red-600 text-xs sm:text-sm font-semibold">
                {generalError}
              </div>
            )}

            {successMessage && (
              <div role="status" className="p-3 rounded-2xl bg-[#16A37A]/15 border border-[#16A37A]/30 text-[#16A37A] text-xs sm:text-sm font-semibold">
                {successMessage}
              </div>
            )}

            {/* Submit Button */}
            <button
              type="submit"
              disabled={isLoading || Boolean(successMessage)}
              className={`w-full py-3.5 px-6 text-[#172033] font-extrabold rounded-2xl text-sm sm:text-base tracking-wider uppercase transition-all mt-4 shadow-[0_6px_24px_rgba(59,111,245,0.4)] ${
                isLoading
                  ? 'bg-gray-400 cursor-not-allowed opacity-70'
                  : 'bg-[#3B6FF5] hover:bg-[#2B5CE5] active:scale-[0.99] cursor-pointer'
              }`}
            >
              {successMessage ? 'Tersimpan' : isLoading ? 'Processing...' : 'Register'}
            </button>
          </form>

          {/* Login Link */}
          <div className="text-center text-xs sm:text-sm text-[#172033] pt-4 relative z-15 font-medium">
            Already have an account?{' '}
            <Link
              href="/login"
              className="font-bold text-[#172033] hover:opacity-80 underline transition-opacity"
            >
              Login
            </Link>
          </div>
        </div>
      </div>

      {/* BRAND (logo + nama perusahaan) di kanan, seperti register MID */}
      <div className="hidden md:flex absolute top-1/2 -translate-y-1/2 right-8 lg:right-16 xl:right-24 z-20 pointer-events-none flex-col items-end text-right max-w-lg">
        <div className="w-32 sm:w-40 lg:w-48 mb-4">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="https://hebbkx1anhila5yf.public.blob.vercel-storage.com/Logo-ANDIMA-wzx4gpZx20EFE5IYcH3jqabixELIo3.png"
            alt="Logo ANDIMA"
            width={400}
            height={246}
            className="w-full h-auto object-contain drop-shadow-lg"
          />
        </div>
        <h1 className="font-[family-name:var(--font-poppins)] text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-wider text-white drop-shadow-md leading-tight">
          PT. ANDIMA<br />
          <span className="font-[family-name:var(--font-poppins)] text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-wider text-white drop-shadow-md leading-tight">
            TRANSPORTINDO
          </span>
        </h1>
      </div>

      {/* BACKGROUND IMAGE LOGISTICS */}
      <div className="fixed inset-0 z-0 pointer-events-none">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="https://images.unsplash.com/photo-1578575437130-527eed3abbec?q=80&w=1600&auto=format&fit=crop"
          alt="Cargo Ship Logistics"
          className="w-full h-full object-cover object-right opacity-60"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#0D1B2A] via-[#0D1B2A]/85 via-40% to-transparent pointer-events-none" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#07111F] via-transparent to-transparent pointer-events-none" />
      </div>
    </main>
  );
}
