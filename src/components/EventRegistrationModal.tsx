import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Calendar,
  CheckCircle2,
  ClipboardCheck,
  FileSpreadsheet,
  Loader2,
  MapPin,
  Users,
  X,
} from 'lucide-react';
import {
  JIT_DEPARTMENTS,
  RegistrationForm,
  SrcEvent,
} from '../types';
import { submitStudentRegistration } from '../lib/firestoreService';

interface EventRegistrationModalProps {
  event: SrcEvent | null;
  forms: RegistrationForm[];
  initialFormId?: string;
  isLiveDb: boolean;
  onClose: () => void;
  onOpenAdmin: () => void;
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

export const EventRegistrationModal: React.FC<EventRegistrationModalProps> = ({
  event,
  forms,
  initialFormId,
  isLiveDb,
  onClose,
  onOpenAdmin,
}) => {
  const [selectedFormId, setSelectedFormId] = useState<string>('');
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

  if (!event) return null;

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
        // Seed preview mode before admin initializes Firestore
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
          ? 'Registration could not be saved right now. Please check that the form is open and try again.'
          : 'Unexpected error while submitting registration.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AnimatePresence>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="event-modal-title"
        className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6"
      >
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="absolute inset-0 bg-[#0F172A]/45 backdrop-blur-xs"
        />

        <motion.div
          initial={{ opacity: 0, y: 18, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 12, scale: 0.98 }}
          transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
          className="relative z-10 w-full max-w-4xl max-h-[90vh] bg-white border border-slate-200 rounded-xl shadow-2xl overflow-hidden flex flex-col"
        >
          {/* Header */}
          <div className="px-6 py-5 border-b border-slate-200 flex items-start justify-between gap-4 bg-[#FAFAF8]">
            <div>
              <div className="flex items-center gap-2 text-xs text-slate-500 mb-1.5 flex-wrap">
                <span className="font-medium text-[#9A6B16]">{event.category}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">{formatDate(event.date)}</span>
                <span aria-hidden="true">·</span>
                <span>{isUpcoming ? 'Upcoming Event' : 'Past Event Archive'}</span>
              </div>
              <h2
                id="event-modal-title"
                className="font-serif text-2xl font-medium text-[#171C26] leading-snug"
              >
                {event.title}
              </h2>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close event dialog"
              className="w-10 h-10 rounded-lg border border-slate-200 bg-white flex items-center justify-center text-slate-600 hover:text-[#171C26] hover:border-slate-300 transition-colors shrink-0 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Scrollable Content */}
          <div className="overflow-y-auto flex-1 p-6 lg:p-8 space-y-8">
            {/* Event Overview */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-7 space-y-3">
                <p className="text-sm leading-[1.75] text-slate-700">
                  {event.description}
                </p>
                {event.highlights && event.highlights.length > 0 && (
                  <ul className="pt-2 space-y-1.5">
                    {event.highlights.map((item, i) => (
                      <li
                        key={i}
                        className="flex items-start gap-2 text-xs text-slate-600"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5 text-[#1B3A6B] shrink-0 mt-0.5" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="lg:col-span-5 bg-[#FAFAF8] border border-slate-200 rounded-xl p-5 space-y-3 self-start">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Schedule & Logistics
                </p>
                <div className="space-y-2.5 text-sm text-slate-700">
                  <div className="flex items-start gap-2.5">
                    <Calendar className="w-4 h-4 text-[#1B3A6B] shrink-0 mt-0.5" />
                    <div>
                      <div className="font-medium">{formatDate(event.date)}</div>
                      {event.time && (
                        <div className="text-xs text-slate-500">{event.time}</div>
                      )}
                    </div>
                  </div>
                  <div className="flex items-start gap-2.5">
                    <MapPin className="w-4 h-4 text-[#1B3A6B] shrink-0 mt-0.5" />
                    <div className="text-sm">{event.venue}</div>
                  </div>
                  {event.attendeesCount ? (
                    <div className="flex items-start gap-2.5">
                      <Users className="w-4 h-4 text-[#1B3A6B] shrink-0 mt-0.5" />
                      <div className="text-sm font-mono tabular-nums">
                        {event.attendeesCount}{' '}
                        {isUpcoming ? 'Expected Capacity' : 'Recorded Participants'}
                      </div>
                    </div>
                  ) : null}
                </div>
              </div>
            </div>

            {/* Registration Section for Upcoming Events */}
            {isUpcoming && (
              <div className="pt-6 border-t border-slate-200">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-5">
                  <div>
                    <h3 className="font-serif text-xl font-medium text-[#171C26]">
                      Event Registration Forms
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Choose the registration category that applies to your participation.
                    </p>
                  </div>
                  {activeForm?.googleSheetId && (
                    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-800">
                      <FileSpreadsheet className="w-4 h-4 text-emerald-700" />
                      Linked with Google Sheets
                    </span>
                  )}
                </div>

                {forms.length === 0 ? (
                  <div className="bg-[#FAFAF8] border border-slate-200 rounded-xl p-6 text-center">
                    <p className="text-sm text-slate-600">
                      Registration forms for this event have not been published yet.
                    </p>
                  </div>
                ) : (
                  <>
                    {/* Multi-Form Selector Tabs */}
                    <div
                      role="tablist"
                      aria-label="Available registration forms for this event"
                      className="flex items-center flex-wrap gap-2 mb-6"
                    >
                      {forms.map((form) => {
                        const isSelected = form.id === selectedFormId;
                        return (
                          <button
                            key={form.id}
                            type="button"
                            role="tab"
                            aria-selected={isSelected}
                            onClick={() => {
                              setSelectedFormId(form.id);
                              setReceipt(null);
                            }}
                            className={`px-4 py-2.5 rounded-lg text-left border transition-all duration-150 cursor-pointer ${
                              isSelected
                                ? 'bg-[#1B3A6B] text-white border-[#1B3A6B] shadow-xs'
                                : 'bg-white text-slate-700 border-slate-200 hover:border-[#1B3A6B]/40 hover:bg-slate-50'
                            }`}
                          >
                            <div className="text-xs font-semibold leading-tight">
                              {form.title}
                            </div>
                            <div
                              className={`text-[11px] mt-0.5 ${
                                isSelected ? 'text-white/80' : 'text-slate-500'
                              }`}
                            >
                              {form.formType}
                              {!form.isOpen ? ' · Closed' : ''}
                            </div>
                          </button>
                        );
                      })}
                    </div>

                    {/* Active Form Body or Receipt */}
                    {receipt ? (
                      <motion.div
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="bg-emerald-50/70 border border-emerald-200 rounded-xl p-6 space-y-4"
                      >
                        <div className="flex items-start gap-3">
                          <ClipboardCheck className="w-6 h-6 text-emerald-700 shrink-0 mt-0.5" />
                          <div>
                            <h4 className="font-serif text-lg font-medium text-emerald-950">
                              Registration Submitted Successfully
                            </h4>
                            <p className="text-sm text-emerald-900/90 mt-1">
                              Thank you, <strong>{receipt.studentName}</strong>. Your entry for{' '}
                              <strong>{receipt.formTitle}</strong> has been recorded.
                            </p>
                          </div>
                        </div>

                        <div className="bg-white border border-emerald-200/80 rounded-lg p-4 text-xs space-y-1.5">
                          <div className="flex justify-between">
                            <span className="text-slate-500">Reference ID</span>
                            <span className="font-mono font-medium text-[#171C26]">
                              {receipt.id}
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-slate-500">Storage Status</span>
                            <span className="font-medium text-emerald-800">
                              {receipt.savedMode === 'firestore'
                                ? receipt.webhookForwarded
                                  ? 'Saved to Database & Synced to Google Sheet'
                                  : 'Saved to Database (Queued for Google Sheets Sync)'
                                : 'Demo Preview Mode — Admin can activate live Firestore in Admin Portal'}
                            </span>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-3 pt-1">
                          <button
                            type="button"
                            onClick={() => setReceipt(null)}
                            className="px-4 py-2 text-xs font-medium text-white bg-[#1B3A6B] rounded-lg hover:bg-[#132B52] transition-colors cursor-pointer"
                          >
                            Register Another Participant
                          </button>
                          {receipt.savedMode === 'preview' && (
                            <button
                              type="button"
                              onClick={() => {
                                onClose();
                                onOpenAdmin();
                              }}
                              className="px-4 py-2 text-xs font-medium text-[#1B3A6B] bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors cursor-pointer"
                            >
                              Initialize Live Database in Admin Portal
                            </button>
                          )}
                        </div>
                      </motion.div>
                    ) : activeForm ? (
                      <div className="bg-[#FAFAF8] border border-slate-200 rounded-xl p-6">
                        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 pb-5 mb-5 border-b border-slate-200">
                          <div>
                            <h4 className="font-serif text-lg font-medium text-[#171C26]">
                              {activeForm.title}
                            </h4>
                            {activeForm.description && (
                              <p className="text-xs text-slate-600 mt-1 leading-relaxed max-w-2xl">
                                {activeForm.description}
                              </p>
                            )}
                          </div>
                          <div className="text-xs text-slate-500 shrink-0 sm:text-right space-y-0.5">
                            {activeForm.deadline && (
                              <div className="font-mono tabular-nums">
                                Closes: {activeForm.deadline}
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
                          <div className="py-6 text-center text-sm text-slate-600">
                            This registration form is currently closed for new submissions.
                          </div>
                        ) : (
                          <form onSubmit={handleSubmit} className="space-y-5">
                            {!isLiveDb && (
                              <div className="bg-amber-50 border border-amber-200/80 rounded-lg px-4 py-3 text-xs text-amber-900">
                                Showing curated sample forms. Sign in via{' '}
                                <button
                                  type="button"
                                  onClick={() => {
                                    onClose();
                                    onOpenAdmin();
                                  }}
                                  className="underline font-semibold cursor-pointer"
                                >
                                  Admin Portal
                                </button>{' '}
                                to initialize live Firestore persistence and link Google Sheets.
                              </div>
                            )}

                            {/* Standard Student Fields */}
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                              <div>
                                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                                  Full Name <span className="text-red-600">*</span>
                                </label>
                                <input
                                  type="text"
                                  required
                                  maxLength={120}
                                  value={studentName}
                                  onChange={(e) => setStudentName(e.target.value)}
                                  placeholder="e.g., Tanvi Deshpande"
                                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-[#1B3A6B] focus:ring-2 focus:ring-[#1B3A6B]/15"
                                />
                              </div>

                              <div>
                                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                                  College / Personal Email <span className="text-red-600">*</span>
                                </label>
                                <input
                                  type="email"
                                  required
                                  maxLength={160}
                                  value={email}
                                  onChange={(e) => setEmail(e.target.value)}
                                  placeholder="student@jitnagpur.edu.in"
                                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-[#1B3A6B] focus:ring-2 focus:ring-[#1B3A6B]/15"
                                />
                              </div>

                              <div>
                                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                                  Mobile Number <span className="text-red-600">*</span>
                                </label>
                                <input
                                  type="tel"
                                  required
                                  maxLength={24}
                                  value={phone}
                                  onChange={(e) => setPhone(e.target.value)}
                                  placeholder="+91 98XXXXXXXX"
                                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-[#1B3A6B] focus:ring-2 focus:ring-[#1B3A6B]/15"
                                />
                              </div>

                              <div>
                                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                                  Roll / Enrollment Number <span className="text-red-600">*</span>
                                </label>
                                <input
                                  type="text"
                                  required
                                  maxLength={40}
                                  value={rollNumber}
                                  onChange={(e) => setRollNumber(e.target.value)}
                                  placeholder="e.g., JIT24CS042"
                                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-[#1B3A6B] focus:ring-2 focus:ring-[#1B3A6B]/15"
                                />
                              </div>

                              <div>
                                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                                  Department / School <span className="text-red-600">*</span>
                                </label>
                                <select
                                  value={department}
                                  onChange={(e) => setDepartment(e.target.value)}
                                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-[#1B3A6B] focus:ring-2 focus:ring-[#1B3A6B]/15"
                                >
                                  {JIT_DEPARTMENTS.map((dept) => (
                                    <option key={dept} value={dept}>
                                      {dept}
                                    </option>
                                  ))}
                                </select>
                              </div>

                              <div>
                                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                                  Academic Year <span className="text-red-600">*</span>
                                </label>
                                <select
                                  value={year}
                                  onChange={(e) => setYear(e.target.value)}
                                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-[#1B3A6B] focus:ring-2 focus:ring-[#1B3A6B]/15"
                                >
                                  {ACADEMIC_YEARS.map((yr) => (
                                    <option key={yr} value={yr}>
                                      {yr}
                                    </option>
                                  ))}
                                </select>
                              </div>
                            </div>

                            {/* Dynamic Admin-Configured Custom Fields */}
                            {activeForm.fields.length > 0 && (
                              <div className="pt-4 border-t border-slate-200 space-y-4">
                                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                                  {activeForm.formType} Details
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
                                          <label className="flex items-start gap-2.5 text-sm text-slate-700 cursor-pointer pt-1">
                                            <input
                                              type="checkbox"
                                              checked={Boolean(answers[field.id])}
                                              onChange={(e) =>
                                                setAnswers((prev) => ({
                                                  ...prev,
                                                  [field.id]: e.target.checked,
                                                }))
                                              }
                                              className="mt-1 h-4 w-4 rounded border-slate-300 text-[#1B3A6B] focus:ring-[#1B3A6B]"
                                            />
                                            <span>
                                              {field.label}
                                              {field.required && (
                                                <span className="text-red-600 ml-1">*</span>
                                              )}
                                            </span>
                                          </label>
                                        ) : (
                                          <>
                                            <label className="block text-xs font-medium text-slate-700 mb-1.5">
                                              {field.label}
                                              {field.required && (
                                                <span className="text-red-600 ml-1">*</span>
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
                                                className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-[#1B3A6B] focus:ring-2 focus:ring-[#1B3A6B]/15"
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
                                                className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-[#1B3A6B] focus:ring-2 focus:ring-[#1B3A6B]/15"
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
                                                className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-[#1B3A6B] focus:ring-2 focus:ring-[#1B3A6B]/15"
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
                              <div className="bg-red-50 border border-red-200 text-red-800 text-xs rounded-lg px-4 py-3">
                                {errorMsg}
                              </div>
                            )}

                            <div className="flex items-center justify-end gap-3 pt-2">
                              <button
                                type="button"
                                onClick={onClose}
                                className="px-4 py-2.5 text-sm font-medium text-slate-600 hover:text-[#171C26] transition-colors cursor-pointer"
                              >
                                Cancel
                              </button>
                              <button
                                type="submit"
                                disabled={submitting}
                                className="inline-flex items-center gap-2 px-6 py-2.5 text-sm font-semibold text-white bg-[#1B3A6B] rounded-lg hover:bg-[#132B52] disabled:opacity-60 transition-colors cursor-pointer"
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
                  </>
                )}
              </div>
            )}
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
