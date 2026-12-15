"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import type { EmployeeIdentity } from "@/types/feedback-reward";
import { inputClass } from "@/components/ui/styles";

export default function EmployeePicker({ employees, value, onChange, language }: { employees: EmployeeIdentity[]; value: string; onChange: (value: string) => void; language: "id" | "en" }) {
  const listId = useId();
  const selected = employees.find((employee) => employee.id === value);
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const listRef = useRef<HTMLUListElement>(null);
  const matches = useMemo(() => {
    const term = query.trim().toLocaleLowerCase();
    return employees.filter((employee) => `${employee.full_name} ${employee.employee_id}`.toLocaleLowerCase().includes(term));
  }, [employees, query]);
  useEffect(() => {
    if (!open || active < 0) return;
    const list = listRef.current;
    const option = list?.children[active] as HTMLElement | undefined;
    if (!list || !option) return;
    if (option.offsetTop < list.scrollTop) list.scrollTop = option.offsetTop;
    else if (option.offsetTop + option.offsetHeight > list.scrollTop + list.clientHeight) list.scrollTop = option.offsetTop + option.offsetHeight - list.clientHeight;
  }, [active, open]);
  function choose(index: number) {
    const employee = matches[index];
    if (!employee) return;
    onChange(employee.id);
    setQuery("");
    setOpen(false);
    setActive(-1);
  }
  return <div className="relative min-w-0">
    <input role="combobox" aria-autocomplete="list" aria-expanded={open} aria-controls={listId} aria-activedescendant={open && active >= 0 && active < matches.length ? `${listId}-${active}` : undefined} autoComplete="off" className={inputClass("font-normal")} placeholder={language === "id" ? "Cari nama atau ID pegawai" : "Search employee name or ID"} value={open ? query : selected ? `${selected.full_name} · ${selected.employee_id}` : query} onFocus={() => { setOpen(true); setQuery(""); }} onBlur={() => { setOpen(false); setActive(-1); setQuery(""); }} onChange={(event) => { setQuery(event.target.value); onChange(""); setOpen(true); setActive(-1); }} onKeyDown={(event) => {
      if (event.key === "ArrowDown" || event.key === "ArrowUp") { event.preventDefault(); setOpen(true); setActive((current) => matches.length ? Math.max(0, Math.min(matches.length - 1, current + (event.key === "ArrowDown" ? 1 : -1))) : -1); }
      else if (event.key === "Enter" && open && active >= 0) { event.preventDefault(); choose(active); }
      else if (event.key === "Escape" && open) { event.preventDefault(); setOpen(false); }
    }} />
    {open && <ul ref={listRef} id={listId} role="listbox" className="absolute z-30 mt-1 max-h-60 w-full overflow-y-auto rounded-xl border border-slate-200 bg-white py-1 shadow-lg">{matches.length ? matches.map((employee, index) => <li id={`${listId}-${index}`} key={employee.id} role="option" aria-selected={employee.id === value} onMouseDown={(event) => event.preventDefault()} onClick={() => choose(index)} onMouseEnter={() => setActive(index)} className={`cursor-pointer px-4 py-2 text-sm [overflow-wrap:anywhere] ${active === index ? "bg-blue-50 text-blue-800" : "text-slate-700"}`}>{employee.full_name} · {employee.employee_id}</li>) : <li role="presentation" className="px-4 py-3 text-sm text-slate-500">{language === "id" ? "Pegawai tidak ditemukan." : "No employees found."}</li>}</ul>}
  </div>;
}
