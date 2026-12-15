"use client";

import { Search } from "lucide-react";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { useLanguage } from "@/components/i18n/LanguageProvider";
import { searchInputClass } from "@/components/ui/styles";
import { SEARCH_MAX_LENGTH } from "@/lib/input-limits";
import type { EmployeeIdentity } from "@/types/feedback-reward";

export default function EmployeeFilter({ employees, initialEmployeeId = "", initialSearch = "" }: { employees: EmployeeIdentity[]; initialEmployeeId?: string; initialSearch?: string }) {
  const { language } = useLanguage();
  const id = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const initialEmployee = employees.find((employee) => employee.id === initialEmployeeId);
  const [selectedId, setSelectedId] = useState(initialEmployeeId);
  const [text, setText] = useState(initialEmployee ? `${initialEmployee.full_name} · ${initialEmployee.employee_id}` : initialSearch);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const options = useMemo(() => {
    const term = selectedId ? "" : text.trim().toLocaleLowerCase();
    return employees.filter((employee) => `${employee.full_name} ${employee.employee_id}`.toLocaleLowerCase().includes(term));
  }, [employees, selectedId, text]);

  useEffect(() => {
    const form = inputRef.current?.form;
    if (!form) return;
    const reset = () => { setSelectedId(""); setText(""); setOpen(false); setActive(-1); };
    form.addEventListener("reset", reset);
    return () => form.removeEventListener("reset", reset);
  }, []);
  useEffect(() => {
    if (!open || active < 0) return;
    const list = listRef.current;
    const option = list?.children[active] as HTMLElement | undefined;
    if (!list || !option) return;
    if (option.offsetTop < list.scrollTop) list.scrollTop = option.offsetTop;
    else if (option.offsetTop + option.offsetHeight > list.scrollTop + list.clientHeight) list.scrollTop = option.offsetTop + option.offsetHeight - list.clientHeight;
  }, [active, open]);
  function choose(index: number) {
    const employee = options[index];
    if (!employee) return;
    setSelectedId(employee.id);
    setText(`${employee.full_name} · ${employee.employee_id}`);
    setOpen(false);
    setActive(-1);
  }

  return <div className="relative min-w-0">
    <input type="hidden" name="employee_id" value={selectedId} />
    <input type="hidden" name="search" value={selectedId ? "" : text} />
    <Search size={16} aria-hidden="true" className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
    <input ref={inputRef} role="combobox" aria-autocomplete="list" aria-expanded={open} aria-controls={id} aria-activedescendant={open && active >= 0 && active < options.length ? `${id}-${active}` : undefined} autoComplete="off" maxLength={SEARCH_MAX_LENGTH} className={`${searchInputClass} font-normal`} placeholder={language === "id" ? "Cari nama atau ID pegawai" : "Search employee name or ID"} value={text} onFocus={() => { setOpen(true); setActive(-1); }} onBlur={() => { setOpen(false); setActive(-1); }} onChange={(event) => { setSelectedId(""); setText(event.target.value); setOpen(true); setActive(-1); }} onKeyDown={(event) => {
      if (event.key === "ArrowDown" || event.key === "ArrowUp") { event.preventDefault(); setOpen(true); setActive((current) => options.length ? Math.max(0, Math.min(options.length - 1, current + (event.key === "ArrowDown" ? 1 : -1))) : -1); }
      else if (event.key === "Enter" && open && active >= 0) { event.preventDefault(); choose(active); }
      else if (event.key === "Escape" && open) { event.preventDefault(); setOpen(false); }
    }} />
    {open && <ul ref={listRef} id={id} role="listbox" className="absolute z-30 mt-1 max-h-60 w-full overflow-y-auto rounded-xl border border-slate-200 bg-white py-1 shadow-lg">{options.length ? options.map((employee, index) => <li key={employee.id} id={`${id}-${index}`} role="option" aria-selected={employee.id === selectedId} onMouseDown={(event) => event.preventDefault()} onClick={() => choose(index)} onMouseEnter={() => setActive(index)} className={`cursor-pointer px-4 py-2 text-sm [overflow-wrap:anywhere] ${active === index ? "bg-blue-50 text-blue-800" : "text-slate-700"}`}>{employee.full_name} · {employee.employee_id}</li>) : <li role="presentation" className="px-4 py-3 text-sm text-slate-500">{language === "id" ? "Pegawai tidak ditemukan." : "No employees found."}</li>}</ul>}
  </div>;
}
