import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  ClipboardCheck,
  FileSpreadsheet,
  Loader2,
  MapPin,
  Users,
} from 'lucide-react';
import {
  JIT_DEPARTMENTS,
  RegistrationForm,
  SrcEvent,
} from '../types';
import { submitStudentRegistration } from '../lib/firestoreService';
import { PageRoute } from '../lib/router';

interface EventDetailPageProps {
  event: SrcEvent | null;
  forms: RegistrationForm[];
  initialFormId?: string;
  isLiveDb: boolean;
  navigate: (route: PageRoute) => void;
}

const ACADEMIC_YEARS = [
  'First Year',
  'Second Year',
  'Third Year',
  'Final Year',
  'MBA First Year',
  'MBA Second Year',
];

function formatDate(dateStr: string): string {
  const d = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString('en-IN', {
    weekday: 'short',
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });
}

const inputBaseClass =
  'w-full min-h-[44px] px-3.5 py-2.5 text-sm bg-[#FAFAF8] dark:bg-[#0D1424] text-[#171C26] dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 border border-slate-200 dark:border-slate-700 rounded-xl focus:bg-white dark:focus:bg-[#162033] focus:outline-none focus:border-[#1B3A6B] dark:focus:border-[#60A5FA] focus:ring-2 focus:ring-[#1B3A6B]/15 dark:focus:ring-sky-500/20 transition-colors';

export const EventDetailPage: React.FC<EventDetailPageProps> = ({
  event,
  forms,
  initialFormId,
  isLiveDb,
  navigate,
}) => {
  const [selectedFormId, setSelectedFormId] = useState<string>('');
  const [imgFailed, setImgFailed] = useState(false);

  const [studentName, setStudentName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [department, setDepartment] = useState(JIT_DEPARTMENTS[0]);
  const [year, setYear] = useState(ACADEMIC_YEARS[1]);
  const [rollNumber, setRollNumber] = useState('');
  const [answers, setAnswers] = useState<Record<string, string | boolean>>({});
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [receipt, setReceipt] = useState<{
    id: string;
    formTitle: string;
    studentName: string;
    savedMode: 'firestore' | 'preview';
    webhookForwarded: boolean;
  } | null>(null);

  useEffect(() => {
    setImgFailed(false);
    if (!event) return;
    const openForms = forms.filter((f) => f.isOpen);
    const preferred =
      forms.find((f) => f.id === initialFormId)?.id ||
      openForms[0]?.id ||
      forms[0]?.id ||
      '';
    setSelectedFormId(preferred);
    setReceipt(null);
    setErrorMsg(null);
  }, [event, forms, initialFormId]);

  useEffect(() => {
    const activeForm = forms.find((f) => f.id === selectedFormId);
    if (!activeForm) return;
    const initial: Record<string, string | boolean> = {};
    for (const field of activeForm.fields) {
      if (field.type === 'checkbox') {
        initial[field.id] = false;
      } else if (field.type === 'select' && field.options && field.options.length > 0) {
        initial[field.id] = field.options[0];
      } else {
        initial[field.id] = '';
      }
    }
    setAnswers(initial);
    setErrorMsg(null);
  }, [selectedFormId, forms]);

  if (!event) {
    return (
      <section className="py-24 bg-[#FAFAF8] dark:bg-[#0A0F1A]">
        <div className="max-w-xl mx-auto px-4 sm:px-6 text-center bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-2xl p-10">
          <h1 className="font-serif text-2xl font-medium text-[#171C26] dark:text-slate-50 mb-2">
            Event Not Found
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300 mb-6">
            The event you are looking for may have been moved or removed.
          </p>
          <button
            type="button"
            onClick={() => navigate({ name: 'upcoming' })}
            className="inline-flex items-center gap-2 min-h-[46px] px-5 py-2.5 text-sm font-medium text-white bg-[#1B3A6B] dark:bg-[#2B5BB5] rounded-xl hover:bg-[#132B52] cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            Return to Upcoming Events
          </button>
        </div>
      </section>
    );
  }

  const activeForm = forms.find((f) => f.id === selectedFormId) || null;
  const isUpcoming = event.status === 'upcoming';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeForm) return;
    setErrorMsg(null);

    if (studentName.trim().length < 2) {
      setErrorMsg('Please enter your full name.');
      return;
    }
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email.trim())) {
      setErrorMsg('Please enter a valid email address.');
      return;
    }
    if (phone.trim().length < 7) {
      setErrorMsg('Please enter a valid contact phone number.');
      return;
    }
    if (rollNumber.trim().length < 1) {
      setErrorMsg('Please enter your JIT roll or enrollment number.');
      return;
    }

    for (const field of activeForm.fields) {
      if (field.required) {
        const val = answers[field.id];
        if (field.type === 'checkbox' && val !== true) {
          setErrorMsg(`Please confirm: "${field.label}"`);
          return;
        }
        if (field.type !== 'checkbox' && (!val || String(val).trim() === '')) {
          setErrorMsg(`Please complete the required field: "${field.label}"`);
          return;
        }
      }
    }

    setSubmitting(true);
    try {
      if (isLiveDb) {
        const result = await submitStudentRegistration(event.id, activeForm, {
          studentName,
          email,
          phone,
          department,
          year,
          rollNumber,
          answers,
        });
        setReceipt({
          id: result.registrationId,
          formTitle: activeForm.title,
          studentName: studentName.trim(),
          savedMode: 'firestore',
          webhookForwarded: result.webhookForwarded,
        });
      } else {
        const previewId = `PREVIEW-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
        setReceipt({
          id: previewId,
          formTitle: activeForm.title,
          studentName: studentName.trim(),
          savedMode: 'preview',
          webhookForwarded: false,
        });
      }

      setStudentName('');
      setEmail('');
      setPhone('');
      setRollNumber('');
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? 'Registration could not be saved right now. Please confirm the form is open and try again.'
          : 'Unexpected error while submitting registration.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-[#FAFAF8] dark:bg-[#0A0F1A] pb-16 sm:pb-24 transition-colors duration-300">
      {/* Top Breadcrumb & Event Header */}
      <section className="pt-8 pb-10 sm:pt-10 sm:pb-12 bg-white dark:bg-[#0D1424] border-b border-slate-200/80 dark:border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <button
            type="button"
            onClick={() =>
              navigate({ name: isUpcoming ? 'upcoming' : 'past-events' })
            }
            className="inline-flex items-center gap-2 min-h-[40px] text-xs font-medium text-slate-600 dark:text-slate-400 hover:text-[#1B3A6B] dark:hover:text-[#60A5FA] mb-5 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>
              Back to {isUpcoming ? 'Upcoming Events' : 'Past Events Archive'}
            </span>
          </button>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
            <div className="lg:col-span-7 flex flex-col justify-between">
              <div>
                <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 mb-3 flex-wrap">
                  <span className="font-semibold text-[#9A6B16] dark:text-[#E2B354]">
                    {event.category}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">
                    {formatDate(event.date)}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>
                    {isUpcoming ? 'Open for Registration' : 'Archived Event'}
                  </span>
                </div>

                <h1 className="font-serif text-3xl lg:text-5xl font-medium text-[#171C26] dark:text-slate-50 leading-[1.12] text-balance mb-5">
                  {event.title}
                </h1>

                <p className="text-[15px] sm:text-base text-slate-600 dark:text-slate-300 leading-[1.75] mb-6">
                  {event.description}
                </p>
              </div>

              {/* Logistics Bar */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-5 border-t border-slate-200 dark:border-slate-800 text-xs">
                <div className="flex items-start gap-2.5">
                  <Calendar className="w-4 h-4 text-[#1B3A6B] dark:text-[#60A5FA] shrink-0 mt-0.5" />
                  <div>
                    <div className="font-semibold text-[#171C26] dark:text-slate-100">
                      {formatDate(event.date)}
                    </div>
                    {event.time && (
                      <div className="text-slate-500 dark:text-slate-400 mt-0.5">
                        {event.time}
                      </div>
                    )}
                  </div>
                </div>
                <div className="flex items-start gap-2.5">
                  <MapPin className="w-4 h-4 text-[#1B3A6B] dark:text-[#60A5FA] shrink-0 mt-0.5" />
                  <div className="text-slate-700 dark:text-slate-200 font-medium">
                    {event.venue}
                  </div>
                </div>
                {event.attendeesCount ? (
                  <div className="flex items-start gap-2.5">
                    <Users className="w-4 h-4 text-[#1B3A6B] dark:text-[#60A5FA] shrink-0 mt-0.5" />
                    <div className="font-mono tabular-nums text-slate-700 dark:text-slate-200">
                      {event.attendeesCount}{' '}
                      {isUpcoming ? 'Expected Capacity' : 'Recorded Attendees'}
                    </div>
                  </div>
                ) : null}
              </div>
            </div>

            <div className="lg:col-span-5">
              <div className="h-full min-h-[240px] sm:min-h-[280px] rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-900">
                {event.coverImage && !imgFailed ? (
                  <img
                    src={event.coverImage}
                    alt={event.title}
                    referrerPolicy="no-referrer"
                    onError={() => setImgFailed(true)}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center bg-gradient-to-br from-[#EEF2F7] to-[#E5EBF3] dark:from-[#162033] dark:to-[#111827]">
                    <span className="font-mono text-xs uppercase tracking-widest text-[#9A6B16] dark:text-[#E2B354] mb-2">
                      {event.category}
                    </span>
                    <span className="font-serif text-xl text-[#1B3A6B] dark:text-[#60A5FA]">
                      {event.title}
                    </span>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Main Content: Highlights + Full Multi-Form Registration Workspace */}
      <section className="pt-10 sm:pt-12 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10">
          {/* Left Rail: Highlights & Tracks */}
          <div className="lg:col-span-4 space-y-6">
            {event.highlights && event.highlights.length > 0 && (
              <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-3.5">
                <h2 className="font-serif text-lg font-medium text-[#171C26] dark:text-slate-50">
                  {isUpcoming ? 'Event Highlights & Tracks' : 'Recorded Outcomes'}
                </h2>
                <ul className="space-y-2.5">
                  {event.highlights.map((item, idx) => (
                    <li
                      key={idx}
                      className="flex items-start gap-2.5 text-sm text-slate-600 dark:text-slate-300 leading-relaxed"
                    >
                      <CheckCircle2 className="w-4 h-4 text-[#1B3A6B] dark:text-[#60A5FA] shrink-0 mt-0.5" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {isUpcoming && forms.length > 0 && (
              <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-3">
                <h2 className="font-serif text-lg font-medium text-[#171C26] dark:text-slate-50">
                  Available Forms ({forms.length})
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Select a registration form attached to this event:
                </p>
                <div className="space-y-2 pt-1">
                  {forms.map((form) => {
                    const active = form.id === selectedFormId;
                    return (
                      <button
                        key={form.id}
                        type="button"
                        onClick={() => {
                          setSelectedFormId(form.id);
                          setReceipt(null);
                        }}
                        className={`w-full min-h-[52px] text-left px-4 py-3 rounded-xl border transition-all cursor-pointer ${
                          active
                            ? 'bg-[#1B3A6B] dark:bg-[#2B5BB5] text-white border-[#1B3A6B] dark:border-[#2B5BB5] shadow-xs'
                            : 'bg-[#FAFAF8] dark:bg-[#0D1424] text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-800 hover:border-[#1B3A6B]/40 dark:hover:border-sky-400/50 hover:bg-white dark:hover:bg-[#162033]'
                        }`}
                      >
                        <div className="text-xs font-semibold leading-snug">
                          {form.title}
                        </div>
                        <div
                          className={`text-[11px] mt-0.5 ${
                            active ? 'text-white/80' : 'text-slate-500 dark:text-slate-400'
                          }`}
                        >
                          {form.formType}
                          {!form.isOpen ? ' · Closed' : ''}
                          {form.googleSheetId ? ' · Sheet Linked' : ''}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Right Main Area: Registration Form or Archive Notice */}
          <div className="lg:col-span-8">
            {!isUpcoming ? (
              <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-2xl p-7 sm:p-8 space-y-4">
                <h2 className="font-serif text-2xl font-medium text-[#171C26] dark:text-slate-50">
                  Archived Event Record
                </h2>
                <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  This event has concluded and is archived in the JIT SRC
                  institutional chronicle. Explore our upcoming calendar to register
                  for active campus competitions, workshops, and volunteering drives.
                </p>
                <div className="pt-2">
                  <button
                    type="button"
                    onClick={() => navigate({ name: 'upcoming' })}
                    className="min-h-[46px] px-5 py-2.5 text-sm font-semibold text-white bg-[#1B3A6B] dark:bg-[#2B5BB5] rounded-xl hover:bg-[#132B52] cursor-pointer"
                  >
                    Browse Upcoming Events
                  </button>
                </div>
              </div>
            ) : forms.length === 0 ? (
              <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-2xl p-10 text-center">
                <h2 className="font-serif text-2xl font-medium text-[#171C26] dark:text-slate-50 mb-2">
                  Registration Opening Soon
                </h2>
                <p className="text-sm text-slate-600 dark:text-slate-300">
                  No registration forms have been attached to this event yet. Admins
                  can add forms in the Admin Portal.
                </p>
              </div>
            ) : receipt ? (
              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-white dark:bg-[#111827] border border-emerald-200 dark:border-emerald-800/70 rounded-2xl p-6 sm:p-8 space-y-5"
              >
                <div className="flex items-start gap-3">
                  <ClipboardCheck className="w-7 h-7 text-emerald-700 dark:text-emerald-400 shrink-0 mt-0.5" />
                  <div>
                    <h2 className="font-serif text-2xl font-medium text-emerald-950 dark:text-emerald-200">
                      Registration Confirmed
                    </h2>
                    <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">
                      Thank you, <strong>{receipt.studentName}</strong>. Your
                      registration for <strong>{receipt.formTitle}</strong> has been
                      received.
                    </p>
                  </div>
                </div>

                <div className="bg-[#FAFAF8] dark:bg-[#0D1424] border border-slate-200 dark:border-slate-800 rounded-xl p-5 text-xs space-y-2.5">
                  <div className="flex justify-between gap-4">
                    <span className="text-slate-500 dark:text-slate-400">Reference ID</span>
                    <span className="font-mono font-semibold text-[#171C26] dark:text-slate-100">
                      {receipt.id}
                    </span>
                  </div>
                  <div className="flex justify-between gap-4">
                    <span className="text-slate-500 dark:text-slate-400">Event</span>
                    <span className="font-medium text-[#171C26] dark:text-slate-100 text-right">
                      {event.title}
                    </span>
                  </div>
                  <div className="flex justify-between gap-4">
                    <span className="text-slate-500 dark:text-slate-400">
                      Google Sheets Sync
                    </span>
                    <span className="font-medium text-emerald-800 dark:text-emerald-400 text-right">
                      {receipt.savedMode === 'firestore'
                        ? receipt.webhookForwarded
                          ? 'Saved to Firestore & Pushed to Google Sheet'
                          : 'Saved to Firestore (Ready for Google Sheets Sync)'
                        : 'Demo Preview — Activate Firestore in Admin Portal'}
                    </span>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setReceipt(null)}
                    className="min-h-[44px] px-5 py-2.5 text-xs font-semibold text-white bg-[#1B3A6B] dark:bg-[#2B5BB5] rounded-xl hover:bg-[#132B52] cursor-pointer"
                  >
                    Submit Another Registration
                  </button>
                  {receipt.savedMode === 'preview' && (
                    <button
                      type="button"
                      onClick={() => navigate({ name: 'admin' })}
                      className="min-h-[44px] px-4 py-2.5 text-xs font-medium text-[#1B3A6B] dark:text-[#60A5FA] bg-white dark:bg-[#162033] border border-slate-200 dark:border-slate-700 rounded-xl hover:bg-slate-50 cursor-pointer"
                    >
                      Open Admin Portal to Initialize Database
                    </button>
                  )}
                </div>
              </motion.div>
            ) : activeForm ? (
              <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-2xl p-6 sm:p-7 lg:p-8">
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 pb-6 mb-6 border-b border-slate-200 dark:border-slate-800">
                  <div>
                    <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 mb-1.5 flex-wrap">
                      <span className="font-semibold text-[#1B3A6B] dark:text-[#60A5FA]">
                        {activeForm.formType}
                      </span>
                      {activeForm.googleSheetId && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="inline-flex items-center gap-1 font-medium text-emerald-700 dark:text-emerald-400">
                            <FileSpreadsheet className="w-3.5 h-3.5" />
                            Linked with Google Sheets
                          </span>
                        </>
                      )}
                    </div>
                    <h2 className="font-serif text-2xl font-medium text-[#171C26] dark:text-slate-50">
                      {activeForm.title}
                    </h2>
                    {activeForm.description && (
                      <p className="text-sm text-slate-600 dark:text-slate-300 mt-1.5 leading-relaxed">
                        {activeForm.description}
                      </p>
                    )}
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 shrink-0 sm:text-right space-y-1">
                    {activeForm.deadline && (
                      <div className="font-mono tabular-nums">
                        Deadline: {activeForm.deadline}
                      </div>
                    )}
                    {activeForm.maxCapacity ? (
                      <div className="font-mono tabular-nums">
                        Capacity: {activeForm.maxCapacity}
                      </div>
                    ) : null}
                  </div>
                </div>

                {!activeForm.isOpen ? (
                  <div className="py-10 text-center text-sm text-slate-600 dark:text-slate-300">
                    This registration form is currently closed for new entries.
                  </div>
                ) : (
                  <form onSubmit={handleSubmit} className="space-y-6">
                    {!isLiveDb && (
                      <div className="bg-amber-50 dark:bg-amber-950/40 border border-amber-200/80 dark:border-amber-800/70 rounded-xl px-4 py-3 text-xs text-amber-900 dark:text-amber-200">
                        Preview mode active. Visit the{' '}
                        <button
                          type="button"
                          onClick={() => navigate({ name: 'admin' })}
                          className="underline font-semibold cursor-pointer"
                        >
                          Admin Portal
                        </button>{' '}
                        to initialize live Firestore storage and link Google Sheets.
                      </div>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                          Full Name <span className="text-red-500">*</span>
                        </label>
                        <input
                          type="text"
                          required
                          maxLength={120}
                          value={studentName}
                          onChange={(e) => setStudentName(e.target.value)}
                          placeholder="e.g., Tanvi Deshpande"
                          className={inputBaseClass}
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                          College / Personal Email <span className="text-red-500">*</span>
                        </label>
                        <input
                          type="email"
                          required
                          maxLength={160}
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder="student@jitnagpur.edu.in"
                          className={inputBaseClass}
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                          Mobile Number <span className="text-red-500">*</span>
                        </label>
                        <input
                          type="tel"
                          required
                          maxLength={24}
                          value={phone}
                          onChange={(e) => setPhone(e.target.value)}
                          placeholder="+91 98XXXXXXXX"
                          className={inputBaseClass}
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                          Roll / Enrollment Number <span className="text-red-500">*</span>
                        </label>
                        <input
                          type="text"
                          required
                          maxLength={40}
                          value={rollNumber}
                          onChange={(e) => setRollNumber(e.target.value)}
                          placeholder="e.g., JIT24CS042"
                          className={inputBaseClass}
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                          Department / School <span className="text-red-500">*</span>
                        </label>
                        <select
                          value={department}
                          onChange={(e) => setDepartment(e.target.value)}
                          className={inputBaseClass}
                        >
                          {JIT_DEPARTMENTS.map((dept) => (
                            <option key={dept} value={dept}>
                              {dept}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                          Academic Year <span className="text-red-500">*</span>
                        </label>
                        <select
                          value={year}
                          onChange={(e) => setYear(e.target.value)}
                          className={inputBaseClass}
                        >
                          {ACADEMIC_YEARS.map((yr) => (
                            <option key={yr} value={yr}>
                              {yr}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    {activeForm.fields.length > 0 && (
                      <div className="pt-5 border-t border-slate-200 dark:border-slate-800 space-y-4">
                        <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                          {activeForm.formType} Information
                        </p>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          {activeForm.fields.map((field) => {
                            const fullWidth =
                              field.type === 'textarea' ||
                              field.type === 'checkbox';
                            return (
                              <div
                                key={field.id}
                                className={fullWidth ? 'sm:col-span-2' : ''}
                              >
                                {field.type === 'checkbox' ? (
                                  <label className="flex items-start gap-3 min-h-[44px] text-sm text-slate-700 dark:text-slate-200 cursor-pointer pt-1">
                                    <input
                                      type="checkbox"
                                      checked={Boolean(answers[field.id])}
                                      onChange={(e) =>
                                        setAnswers((prev) => ({
                                          ...prev,
                                          [field.id]: e.target.checked,
                                        }))
                                      }
                                      className="mt-1 h-4 w-4 rounded border-slate-300 dark:border-slate-600 text-[#1B3A6B]"
                                    />
                                    <span>
                                      {field.label}
                                      {field.required && (
                                        <span className="text-red-500 ml-1">*</span>
                                      )}
                                    </span>
                                  </label>
                                ) : (
                                  <>
                                    <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                                      {field.label}
                                      {field.required && (
                                        <span className="text-red-500 ml-1">*</span>
                                      )}
                                    </label>
                                    {field.type === 'select' ? (
                                      <select
                                        required={field.required}
                                        value={String(answers[field.id] ?? '')}
                                        onChange={(e) =>
                                          setAnswers((prev) => ({
                                            ...prev,
                                            [field.id]: e.target.value,
                                          }))
                                        }
                                        className={inputBaseClass}
                                      >
                                        {(field.options || []).map((opt) => (
                                          <option key={opt} value={opt}>
                                            {opt}
                                          </option>
                                        ))}
                                      </select>
                                    ) : field.type === 'textarea' ? (
                                      <textarea
                                        rows={3}
                                        required={field.required}
                                        maxLength={500}
                                        placeholder={field.placeholder || ''}
                                        value={String(answers[field.id] ?? '')}
                                        onChange={(e) =>
                                          setAnswers((prev) => ({
                                            ...prev,
                                            [field.id]: e.target.value,
                                          }))
                                        }
                                        className={inputBaseClass}
                                      />
                                    ) : (
                                      <input
                                        type={field.type}
                                        required={field.required}
                                        maxLength={200}
                                        placeholder={field.placeholder || ''}
                                        value={String(answers[field.id] ?? '')}
                                        onChange={(e) =>
                                          setAnswers((prev) => ({
                                            ...prev,
                                            [field.id]: e.target.value,
                                          }))
                                        }
                                        className={inputBaseClass}
                                      />
                                    )}
                                  </>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {errorMsg && (
                      <div className="bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800 text-red-800 dark:text-red-200 text-xs rounded-xl px-4 py-3">
                        {errorMsg}
                      </div>
                    )}

                    <div className="flex items-center justify-end pt-2">
                      <button
                        type="submit"
                        disabled={submitting}
                        className="btn-sheen w-full sm:w-auto min-h-[48px] inline-flex items-center justify-center gap-2 px-7 py-3 text-sm font-semibold text-white bg-[#1B3A6B] dark:bg-[#2B5BB5] rounded-xl hover:bg-[#132B52] dark:hover:bg-[#3B6FD4] disabled:opacity-60 transition-colors cursor-pointer"
                      >
                        {submitting && (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        )}
                        <span>Submit Registration</span>
                      </button>
                    </div>
                  </form>
                )}
              </div>
            ) : null}
          </div>
        </div>
      </section>
    </div>
  );
};
