import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { User } from 'firebase/auth';
import {
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Database,
  Download,
  ExternalLink,
  FileSpreadsheet,
  Loader2,
  LogOut,
  Plus,
  RefreshCw,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import {
  AccentTone,
  COUNCIL_WINGS,
  CouncilWing,
  EVENT_CATEGORIES,
  EventCategory,
  EventStatus,
  FORM_TYPE_SUGGESTIONS,
  FormFieldDefinition,
  FormFieldType,
  RegistrationForm,
  SrcEvent,
  StudentRegistration,
  TeamMember,
} from '../types';
import { COVER_IMAGE_PRESETS } from '../data/seedData';
import {
  BOOTSTRAPPED_ADMIN_EMAIL,
  connectGoogleSheetsSignIn,
  disconnectGoogleSheets,
  getSheetsAccessToken,
  signInAdmin,
  signOutAdmin,
} from '../lib/firebase';
import {
  checkIsAdminUser,
  createEventDoc,
  createRegistrationFormDoc,
  createTeamMemberDoc,
  deleteEventDoc,
  deleteRegistrationDoc,
  deleteRegistrationFormDoc,
  deleteTeamMemberDoc,
  fetchRegistrationsForForm,
  markRegistrationsSheetSynced,
  seedDefaultDataToFirestore,
  updateEventDoc,
  updateRegistrationFormDoc,
  updateTeamMemberDoc,
} from '../lib/firestoreService';
import {
  appendRegistrationsToSheet,
  APPS_SCRIPT_TEMPLATE,
  buildSheetHeaders,
  createRegistrationSpreadsheet,
  extractSpreadsheetId,
  getSpreadsheetMetadata,
  registrationToRow,
} from '../lib/googleSheets';
import { GoogleSignInButton } from './GoogleSignInButton';

interface AdminPortalModalProps {
  open: boolean;
  embedded?: boolean;
  adminUser: User | null;
  isLiveDb: boolean;
  events: SrcEvent[];
  formsByEvent: Record<string, RegistrationForm[]>;
  team: TeamMember[];
  onClose: () => void;
  onRefreshData: () => Promise<void>;
}

type AdminTab = 'events' | 'registrations' | 'council';

interface ConfirmDialogState {
  title: string;
  description: string;
  confirmLabel: string;
  tone?: 'primary' | 'danger';
  onConfirm: () => Promise<void>;
}

const EMPTY_EVENT_DRAFT = {
  title: '',
  category: 'Technical' as EventCategory,
  status: 'upcoming' as EventStatus,
  date: new Date().toISOString().slice(0, 10),
  time: '10:00 AM – 04:00 PM',
  venue: 'JIT Main Auditorium, Nagpur',
  summary: '',
  description: '',
  coverImage: COVER_IMAGE_PRESETS[0].url,
  highlightsText: '',
  attendeesCount: 200,
  featured: false,
};

const EMPTY_FORM_DRAFT = {
  title: '',
  formType: 'Participant Entry',
  description: '',
  isOpen: true,
  deadline: '',
  maxCapacity: 150,
  fields: [] as FormFieldDefinition[],
  googleSheetId: '',
  googleSheetName: '',
  googleSheetUrl: '',
  appsScriptWebhookUrl: '',
};

const EMPTY_TEAM_DRAFT = {
  name: '',
  post: '',
  wing: 'Executive Council' as CouncilWing,
  department: 'Computer Science & Engineering',
  year: 'Third Year (B.Tech)',
  bio: '',
  order: 13,
  initials: '',
  accentTone: 'navy' as AccentTone,
};

export const AdminPortalModal: React.FC<AdminPortalModalProps> = ({
  open,
  embedded = false,
  adminUser,
  isLiveDb,
  events,
  formsByEvent,
  team,
  onClose,
  onRefreshData,
}) => {
  const [activeTab, setActiveTab] = useState<AdminTab>('events');
  const [isAuthorizedAdmin, setIsAuthorizedAdmin] = useState(false);
  const [checkingAuth, setCheckingAuth] = useState(false);
  const [authBusy, setAuthBusy] = useState(false);
  const [statusNotice, setStatusNotice] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  // Google Sheets OAuth state
  const [sheetsConnected, setSheetsConnected] = useState<boolean>(
    Boolean(getSheetsAccessToken())
  );
  const [sheetsEmail, setSheetsEmail] = useState<string | null>(null);
  const [sheetsBusy, setSheetsBusy] = useState(false);

  // Event & Multi-Form Builder state
  const [selectedEventId, setSelectedEventId] = useState<string | null>(null);
  const [editingEventId, setEditingEventId] = useState<string | null>(null);
  const [eventDraft, setEventDraft] = useState(EMPTY_EVENT_DRAFT);
  const [showEventEditor, setShowEventEditor] = useState(false);
  const [savingEvent, setSavingEvent] = useState(false);

  // Registration Form Builder state
  const [showFormEditor, setShowFormEditor] = useState(false);
  const [editingFormId, setEditingFormId] = useState<string | null>(null);
  const [formDraft, setFormDraft] = useState(EMPTY_FORM_DRAFT);
  const [savingForm, setSavingForm] = useState(false);
  const [sheetLinkInput, setSheetLinkInput] = useState('');
  const [availableTabs, setAvailableTabs] = useState<string[]>([]);
  const [showWebhookSnippet, setShowWebhookSnippet] = useState(false);
  const [copiedSnippet, setCopiedSnippet] = useState(false);

  // Registrations Inspector state
  const [regEventId, setRegEventId] = useState<string>('');
  const [regFormId, setRegFormId] = useState<string>('');
  const [registrations, setRegistrations] = useState<StudentRegistration[]>([]);
  const [loadingRegs, setLoadingRegs] = useState(false);

  // Council Team Manager state
  const [editingMemberId, setEditingMemberId] = useState<string | null>(null);
  const [teamDraft, setTeamDraft] = useState(EMPTY_TEAM_DRAFT);
  const [savingTeam, setSavingTeam] = useState(false);

  // Seed state
  const [seeding, setSeeding] = useState(false);

  // Explicit Confirmation Dialog (MANDATORY before Workspace API mutations / deletions)
  const [confirmDialog, setConfirmDialog] = useState<ConfirmDialogState | null>(
    null
  );
  const [confirmBusy, setConfirmBusy] = useState(false);

  useEffect(() => {
    let active = true;
    async function verify() {
      if (!adminUser) {
        setIsAuthorizedAdmin(false);
        return;
      }
      setCheckingAuth(true);
      try {
        const ok = await checkIsAdminUser();
        if (active) setIsAuthorizedAdmin(ok);
      } finally {
        if (active) setCheckingAuth(false);
      }
    }
    void verify();
    return () => {
      active = false;
    };
  }, [adminUser]);

  useEffect(() => {
    if (!selectedEventId && events.length > 0) {
      setSelectedEventId(events[0].id);
    }
    if (!regEventId && events.length > 0) {
      const firstUpcoming = events.find((e) => e.status === 'upcoming') || events[0];
      setRegEventId(firstUpcoming.id);
    }
  }, [events, selectedEventId, regEventId]);

  useEffect(() => {
    const formsForSelected = formsByEvent[regEventId] || [];
    if (formsForSelected.length > 0) {
      if (!formsForSelected.some((f) => f.id === regFormId)) {
        setRegFormId(formsForSelected[0].id);
      }
    } else {
      setRegFormId('');
      setRegistrations([]);
    }
  }, [regEventId, formsByEvent, regFormId]);

  const loadRegistrations = async (eventId: string, formId: string) => {
    if (!eventId || !formId || !isLiveDb || !isAuthorizedAdmin) {
      setRegistrations([]);
      return;
    }
    setLoadingRegs(true);
    try {
      const list = await fetchRegistrationsForForm(eventId, formId);
      setRegistrations(list);
    } catch (err) {
      setStatusNotice({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to load registrations.',
      });
    } finally {
      setLoadingRegs(false);
    }
  };

  useEffect(() => {
    if (activeTab === 'registrations' && regEventId && regFormId && isAuthorizedAdmin && isLiveDb) {
      void loadRegistrations(regEventId, regFormId);
    }
  }, [activeTab, regEventId, regFormId, isAuthorizedAdmin, isLiveDb]);

  if (!open) return null;

  const selectedEvent = events.find((e) => e.id === selectedEventId) || null;
  const selectedEventForms = selectedEvent ? formsByEvent[selectedEvent.id] || [] : [];

  const handleAdminSignIn = async () => {
    setAuthBusy(true);
    setStatusNotice(null);
    try {
      await signInAdmin();
    } catch (err) {
      setStatusNotice({
        type: 'error',
        text: err instanceof Error ? err.message : 'Sign-in cancelled or failed.',
      });
    } finally {
      setAuthBusy(false);
    }
  };

  const handleConnectSheets = async () => {
    setSheetsBusy(true);
    setStatusNotice(null);
    try {
      const result = await connectGoogleSheetsSignIn();
      setSheetsConnected(true);
      setSheetsEmail(result.user.email);
      setStatusNotice({
        type: 'success',
        text: `Google Sheets connected as ${result.user.email}. You can now create, link, and sync spreadsheets.`,
      });
    } catch (err) {
      setStatusNotice({
        type: 'error',
        text:
          err instanceof Error
            ? err.message
            : 'Could not connect Google Sheets. Please try again.',
      });
    } finally {
      setSheetsBusy(false);
    }
  };

  const handleDisconnectSheets = async () => {
    await disconnectGoogleSheets();
    setSheetsConnected(false);
    setSheetsEmail(null);
  };

  const handleSeedDatabase = async () => {
    setSeeding(true);
    setStatusNotice(null);
    try {
      await seedDefaultDataToFirestore();
      await onRefreshData();
      setStatusNotice({
        type: 'success',
        text: 'Default JIT SRC events, registration forms, and council directory have been initialized in Firestore.',
      });
    } catch (err) {
      setStatusNotice({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed to initialize database.',
      });
    } finally {
      setSeeding(false);
    }
  };

  // --- Event CRUD ---
  const openCreateEvent = () => {
    setEditingEventId(null);
    setEventDraft(EMPTY_EVENT_DRAFT);
    setShowEventEditor(true);
    setShowFormEditor(false);
  };

  const openEditEvent = (ev: SrcEvent) => {
    setEditingEventId(ev.id);
    setEventDraft({
      title: ev.title,
      category: ev.category,
      status: ev.status,
      date: ev.date,
      time: ev.time || '',
      venue: ev.venue,
      summary: ev.summary,
      description: ev.description,
      coverImage: ev.coverImage || COVER_IMAGE_PRESETS[0].url,
      highlightsText: (ev.highlights || []).join('\n'),
      attendeesCount: ev.attendeesCount || 0,
      featured: ev.featured,
    });
    setShowEventEditor(true);
    setShowFormEditor(false);
  };

  const handleSaveEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingEvent(true);
    setStatusNotice(null);
    try {
      const highlights = eventDraft.highlightsText
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean)
        .slice(0, 8);

      const payload = {
        title: eventDraft.title,
        category: eventDraft.category,
        status: eventDraft.status,
        date: eventDraft.date,
        time: eventDraft.time,
        venue: eventDraft.venue,
        summary: eventDraft.summary,
        description: eventDraft.description,
        coverImage: eventDraft.coverImage,
        highlights,
        attendeesCount: Number(eventDraft.attendeesCount) || 0,
        featured: eventDraft.featured,
      };

      let targetId = editingEventId;
      if (editingEventId && isLiveDb) {
        await updateEventDoc(editingEventId, payload);
      } else {
        targetId = await createEventDoc(payload);
      }

      await onRefreshData();
      if (targetId) setSelectedEventId(targetId);
      setShowEventEditor(false);
      setStatusNotice({
        type: 'success',
        text: editingEventId ? 'Event updated successfully.' : 'New event published to JIT SRC portal.',
      });
    } catch (err) {
      setStatusNotice({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to save event.',
      });
    } finally {
      setSavingEvent(false);
    }
  };

  const requestDeleteEvent = (ev: SrcEvent) => {
    setConfirmDialog({
      title: `Delete "${ev.title}"?`,
      description:
        'This removes the event from the public JIT SRC portal. This action cannot be undone.',
      confirmLabel: 'Delete Event',
      tone: 'danger',
      onConfirm: async () => {
        await deleteEventDoc(ev.id);
        await onRefreshData();
        setSelectedEventId(null);
        setStatusNotice({ type: 'success', text: `Deleted event "${ev.title}".` });
      },
    });
  };

  // --- Multi-Form Builder CRUD ---
  const openCreateForm = () => {
    setEditingFormId(null);
    setFormDraft({
      ...EMPTY_FORM_DRAFT,
      fields: [
        {
          id: 'participation_track',
          label: 'Participation Track / Category',
          type: 'text',
          required: true,
          placeholder: 'e.g., Solo Entry or Team Lead',
        },
      ],
    });
    setSheetLinkInput('');
    setAvailableTabs([]);
    setShowFormEditor(true);
    setShowEventEditor(false);
  };

  const openEditForm = (form: RegistrationForm) => {
    setEditingFormId(form.id);
    setFormDraft({
      title: form.title,
      formType: form.formType,
      description: form.description || '',
      isOpen: form.isOpen,
      deadline: form.deadline || '',
      maxCapacity: form.maxCapacity || 0,
      fields: form.fields.map((f) => ({ ...f, options: f.options ? [...f.options] : undefined })),
      googleSheetId: form.googleSheetId || '',
      googleSheetName: form.googleSheetName || '',
      googleSheetUrl: form.googleSheetUrl || '',
      appsScriptWebhookUrl: form.appsScriptWebhookUrl || '',
    });
    setSheetLinkInput(form.googleSheetUrl || form.googleSheetId || '');
    setAvailableTabs(form.googleSheetName ? [form.googleSheetName] : []);
    setShowFormEditor(true);
    setShowEventEditor(false);
  };

  const addCustomField = () => {
    if (formDraft.fields.length >= 25) return;
    const nextIdx = formDraft.fields.length + 1;
    setFormDraft((prev) => ({
      ...prev,
      fields: [
        ...prev.fields,
        {
          id: `custom_field_${nextIdx}_${Date.now().toString(36).slice(-3)}`,
          label: '',
          type: 'text',
          required: false,
          placeholder: '',
        },
      ],
    }));
  };

  const updateCustomField = (
    idx: number,
    patch: Partial<FormFieldDefinition>
  ) => {
    setFormDraft((prev) => {
      const next = [...prev.fields];
      next[idx] = { ...next[idx], ...patch };
      return { ...prev, fields: next };
    });
  };

  const removeCustomField = (idx: number) => {
    setFormDraft((prev) => ({
      ...prev,
      fields: prev.fields.filter((_, i) => i !== idx),
    }));
  };

  const moveCustomField = (idx: number, dir: -1 | 1) => {
    setFormDraft((prev) => {
      const target = idx + dir;
      if (target < 0 || target >= prev.fields.length) return prev;
      const copy = [...prev.fields];
      const [item] = copy.splice(idx, 1);
      copy.splice(target, 0, item);
      return { ...prev, fields: copy };
    });
  };

  const handleSaveForm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedEvent) return;
    setSavingForm(true);
    setStatusNotice(null);
    try {
      const validFields = formDraft.fields
        .filter((f) => f.label.trim().length > 0)
        .map((f, i) => ({
          ...f,
          id:
            f.id ||
            f.label
              .toLowerCase()
              .replace(/[^a-z0-9]+/g, '_')
              .slice(0, 40) ||
            `field_${i + 1}`,
          options:
            f.type === 'select'
              ? (f.options || []).map((o) => o.trim()).filter(Boolean)
              : undefined,
        }));

      const payload = {
        title: formDraft.title,
        formType: formDraft.formType,
        description: formDraft.description,
        isOpen: formDraft.isOpen,
        deadline: formDraft.deadline,
        maxCapacity: Number(formDraft.maxCapacity) || 0,
        fields: validFields,
        googleSheetId: formDraft.googleSheetId,
        googleSheetName: formDraft.googleSheetName,
        googleSheetUrl: formDraft.googleSheetUrl,
        appsScriptWebhookUrl: formDraft.appsScriptWebhookUrl,
      };

      if (editingFormId && isLiveDb) {
        await updateRegistrationFormDoc(selectedEvent.id, editingFormId, payload);
      } else {
        await createRegistrationFormDoc(selectedEvent.id, payload);
      }

      await onRefreshData();
      setShowFormEditor(false);
      setStatusNotice({
        type: 'success',
        text: editingFormId
          ? 'Registration form updated.'
          : `New registration form added under "${selectedEvent.title}".`,
      });
    } catch (err) {
      setStatusNotice({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to save registration form.',
      });
    } finally {
      setSavingForm(false);
    }
  };

  const requestDeleteForm = (form: RegistrationForm) => {
    if (!selectedEvent) return;
    setConfirmDialog({
      title: `Delete form "${form.title}"?`,
      description:
        'Students will no longer be able to register using this form. This cannot be undone.',
      confirmLabel: 'Delete Form',
      tone: 'danger',
      onConfirm: async () => {
        await deleteRegistrationFormDoc(selectedEvent.id, form.id);
        await onRefreshData();
        setStatusNotice({ type: 'success', text: `Deleted form "${form.title}".` });
      },
    });
  };

  // --- Google Sheets Create / Link / Sync (with Mandatory Confirmation Dialogs) ---
  const requestCreateGoogleSheetForForm = () => {
    if (!selectedEvent) return;
    const token = getSheetsAccessToken();
    if (!token) {
      setStatusNotice({
        type: 'error',
        text: 'Please connect Google Sheets first using the Sign in with Google button.',
      });
      return;
    }

    const previewTitle = formDraft.title.trim() || 'New Registration Form';
    setConfirmDialog({
      title: 'Create a new Google Sheet?',
      description: `This will create a new Google Spreadsheet titled "JIT SRC — ${selectedEvent.title.slice(
        0,
        45
      )} — ${previewTitle.slice(
        0,
        40
      )}" in your Google Drive with column headers matching this registration form.`,
      confirmLabel: 'Create Google Sheet',
      tone: 'primary',
      onConfirm: async () => {
        const tempForm: RegistrationForm = {
          id: editingFormId || 'draft',
          eventId: selectedEvent.id,
          title: previewTitle,
          formType: formDraft.formType,
          isOpen: formDraft.isOpen,
          fields: formDraft.fields.filter((f) => f.label.trim().length > 0),
        };
        const meta = await createRegistrationSpreadsheet(
          selectedEvent.title,
          tempForm,
          token
        );
        setFormDraft((prev) => ({
          ...prev,
          googleSheetId: meta.spreadsheetId,
          googleSheetName: meta.tabs[0],
          googleSheetUrl: meta.spreadsheetUrl,
        }));
        setSheetLinkInput(meta.spreadsheetUrl);
        setAvailableTabs(meta.tabs);
        setStatusNotice({
          type: 'success',
          text: `Created Google Sheet "${meta.title}" and configured column headers. Save the form to persist the link.`,
        });
      },
    });
  };

  const handleInspectExistingSheet = async () => {
    const token = getSheetsAccessToken();
    if (!token) {
      setStatusNotice({
        type: 'error',
        text: 'Connect Google Sheets first to verify and fetch tabs from your spreadsheet.',
      });
      return;
    }
    const id = extractSpreadsheetId(sheetLinkInput);
    if (!id) {
      setStatusNotice({
        type: 'error',
        text: 'Please paste a valid Google Sheets URL or Spreadsheet ID.',
      });
      return;
    }
    setSheetsBusy(true);
    setStatusNotice(null);
    try {
      const meta = await getSpreadsheetMetadata(id, token);
      setAvailableTabs(meta.tabs);
      setFormDraft((prev) => ({
        ...prev,
        googleSheetId: meta.spreadsheetId,
        googleSheetName: meta.tabs[0],
        googleSheetUrl: meta.spreadsheetUrl,
      }));
      setStatusNotice({
        type: 'success',
        text: `Linked "${meta.title}" (${meta.tabs.length} tab${
          meta.tabs.length === 1 ? '' : 's'
        } detected). Choose a target tab and save the form.`,
      });
    } catch (err) {
      setStatusNotice({
        type: 'error',
        text:
          err instanceof Error
            ? err.message
            : 'Unable to fetch spreadsheet metadata.',
      });
    } finally {
      setSheetsBusy(false);
    }
  };

  const requestSyncRegistrationsToSheet = () => {
    const activeEvent = events.find((e) => e.id === regEventId);
    const activeForm = (formsByEvent[regEventId] || []).find(
      (f) => f.id === regFormId
    );
    if (!activeEvent || !activeForm) return;

    const token = getSheetsAccessToken();
    if (!token) {
      setStatusNotice({
        type: 'error',
        text: 'Please sign in with Google Sheets above before syncing submissions.',
      });
      return;
    }
    if (!activeForm.googleSheetId) {
      setStatusNotice({
        type: 'error',
        text: 'This registration form does not have a linked Google Sheet yet. Edit the form under Events & Forms to create or link one.',
      });
      return;
    }

    const pending = registrations.filter((r) => !r.sheetSynced);
    if (pending.length === 0) {
      setStatusNotice({
        type: 'success',
        text: 'All student registrations for this form are already synced to Google Sheets.',
      });
      return;
    }

    const targetTab = activeForm.googleSheetName || 'Registrations';
    setConfirmDialog({
      title: `Sync ${pending.length} registration${pending.length === 1 ? '' : 's'} to Google Sheets?`,
      description: `This will append ${pending.length} unsynced student submission${
        pending.length === 1 ? '' : 's'
      } from "${activeForm.title}" into tab "${targetTab}" of spreadsheet ${activeForm.googleSheetId}.`,
      confirmLabel: `Append ${pending.length} Row${pending.length === 1 ? '' : 's'}`,
      tone: 'primary',
      onConfirm: async () => {
        const result = await appendRegistrationsToSheet(
          activeForm.googleSheetId!,
          targetTab,
          activeForm,
          pending,
          token
        );
        await markRegistrationsSheetSynced(
          activeEvent.id,
          activeForm.id,
          pending.map((r) => r.id)
        );
        await loadRegistrations(activeEvent.id, activeForm.id);
        setStatusNotice({
          type: 'success',
          text: `Synced ${result.updatedRows} row(s) to Google Sheets tab "${targetTab}".`,
        });
      },
    });
  };

  const handleExportCsv = () => {
    const activeForm = (formsByEvent[regEventId] || []).find(
      (f) => f.id === regFormId
    );
    if (!activeForm || registrations.length === 0) return;

    const headers = buildSheetHeaders(activeForm);
    const rows = registrations.map((r) => registrationToRow(r, activeForm));
    const escapeCell = (val: string) =>
      `"${String(val ?? '').replace(/"/g, '""')}"`;

    const csv = [headers, ...rows]
      .map((line) => line.map(escapeCell).join(','))
      .join('\n');

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${activeForm.id}-registrations.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // --- Team Member CRUD ---
  const handleSaveTeamMember = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingTeam(true);
    setStatusNotice(null);
    try {
      const computedInitials =
        teamDraft.initials.trim() ||
        teamDraft.name
          .trim()
          .split(/\s+/)
          .slice(0, 2)
          .map((p) => p[0])
          .join('')
          .toUpperCase();

      const payload = {
        name: teamDraft.name,
        post: teamDraft.post,
        wing: teamDraft.wing,
        department: teamDraft.department,
        year: teamDraft.year,
        bio: teamDraft.bio,
        order: Number(teamDraft.order) || 10,
        initials: computedInitials || 'JR',
        accentTone: teamDraft.accentTone,
      };

      if (editingMemberId && isLiveDb) {
        await updateTeamMemberDoc(editingMemberId, payload);
      } else {
        await createTeamMemberDoc(payload);
      }
      await onRefreshData();
      setEditingMemberId(null);
      setTeamDraft({ ...EMPTY_TEAM_DRAFT, order: team.length + 2 });
      setStatusNotice({
        type: 'success',
        text: editingMemberId
          ? 'Council member updated.'
          : 'New council member added to JIT SRC directory.',
      });
    } catch (err) {
      setStatusNotice({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to save team member.',
      });
    } finally {
      setSavingTeam(false);
    }
  };

  const requestDeleteMember = (member: TeamMember) => {
    setConfirmDialog({
      title: `Remove ${member.name}?`,
      description: `Remove ${member.name} (${member.post}) from the JIT SRC council directory?`,
      confirmLabel: 'Remove Member',
      tone: 'danger',
      onConfirm: async () => {
        await deleteTeamMemberDoc(member.id);
        await onRefreshData();
        setStatusNotice({
          type: 'success',
          text: `Removed ${member.name} from the council directory.`,
        });
      },
    });
  };

  const activeRegForm = (formsByEvent[regEventId] || []).find(
    (f) => f.id === regFormId
  );
  const pendingSyncCount = registrations.filter((r) => !r.sheetSynced).length;

  return (
    <AnimatePresence>
      <div
        role={embedded ? undefined : 'dialog'}
        aria-modal={embedded ? undefined : true}
        aria-label="JIT SRC Admin Portal"
        className={
          embedded
            ? 'max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 lg:py-10'
            : 'fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5'
        }
      >
        {!embedded && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-[#0F172A]/50 backdrop-blur-xs"
          />
        )}

        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 10 }}
          transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
          className={
            embedded
              ? 'relative w-full min-h-[78vh] bg-[#FAFAF8] border border-slate-200 rounded-xl shadow-sm overflow-hidden flex flex-col'
              : 'relative z-10 w-full max-w-6xl h-[90vh] bg-[#FAFAF8] border border-slate-200 rounded-xl shadow-2xl overflow-hidden flex flex-col'
          }
        >
          {/* Top Bar */}
          <div className="px-6 py-4 bg-white border-b border-slate-200 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-9 h-9 rounded-lg bg-[#1B3A6B] text-white flex items-center justify-center shrink-0">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <h1 className="font-serif text-lg sm:text-xl font-semibold text-[#171C26] truncate">
                  JIT SRC Administration Console
                </h1>
                <p className="text-xs text-slate-500 truncate">
                  Manage events, multi-track registration forms, Google Sheets sync, and council posts
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3 shrink-0">
              {adminUser && (
                <button
                  type="button"
                  onClick={() => void signOutAdmin()}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-600 border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Sign Out</span>
                </button>
              )}
              {embedded ? (
                <button
                  type="button"
                  onClick={onClose}
                  className="px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 cursor-pointer whitespace-nowrap"
                >
                  Back to Home
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close Admin Portal"
                  className="w-9 h-9 rounded-lg border border-slate-200 flex items-center justify-center text-slate-600 hover:bg-slate-50 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              )}
            </div>
          </div>

          {/* Auth Gate or Workspace */}
          {!adminUser ? (
            <div className="flex-1 flex items-center justify-center p-8">
              <div className="max-w-md w-full bg-white border border-slate-200 rounded-xl p-8 text-center space-y-5">
                <h3 className="font-serif text-2xl font-medium text-[#171C26]">
                  Council Admin Sign-In
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed">
                  Sign in with your verified Google administrator account to publish
                  SRC events, attach custom registration forms, and connect Google Sheets.
                </p>
                <div className="flex justify-center pt-1">
                  <GoogleSignInButton
                    label={authBusy ? 'Signing in...' : 'Sign in with Google'}
                    onClick={() => void handleAdminSignIn()}
                    disabled={authBusy}
                  />
                </div>
                <p className="text-xs text-slate-400">
                  Authorized administrator account: {BOOTSTRAPPED_ADMIN_EMAIL}
                </p>
                {statusNotice && (
                  <div className="text-xs bg-red-50 border border-red-200 text-red-800 rounded-lg p-3">
                    {statusNotice.text}
                  </div>
                )}
              </div>
            </div>
          ) : checkingAuth ? (
            <div className="flex-1 flex items-center justify-center">
              <Loader2 className="w-6 h-6 animate-spin text-[#1B3A6B]" />
            </div>
          ) : !isAuthorizedAdmin ? (
            <div className="flex-1 flex items-center justify-center p-8">
              <div className="max-w-md w-full bg-white border border-slate-200 rounded-xl p-8 text-center space-y-4">
                <h3 className="font-serif text-xl font-medium text-[#171C26]">
                  Administrator Access Required
                </h3>
                <p className="text-sm text-slate-600">
                  Signed in as <strong>{adminUser.email}</strong>, which is not
                  listed as a JIT SRC administrator. Please sign in with{' '}
                  <strong>{BOOTSTRAPPED_ADMIN_EMAIL}</strong>.
                </p>
                <button
                  type="button"
                  onClick={() => void signOutAdmin()}
                  className="px-4 py-2 text-sm font-medium text-white bg-[#1B3A6B] rounded-lg hover:bg-[#132B52] cursor-pointer"
                >
                  Switch Account
                </button>
              </div>
            </div>
          ) : (
            <div className="flex-1 flex flex-col overflow-hidden">
              {/* Sub-Navigation & Google Sheets Status Strip */}
              <div className="px-6 py-3 bg-white border-b border-slate-200 flex flex-wrap items-center justify-between gap-4">
                <div
                  role="tablist"
                  className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg"
                >
                  {(
                    [
                      { id: 'events', label: 'Events & Forms Builder' },
                      { id: 'registrations', label: 'Registrations & Sheets Sync' },
                      { id: 'council', label: 'Council Directory' },
                    ] as const
                  ).map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={activeTab === tab.id}
                      onClick={() => {
                        setActiveTab(tab.id);
                        setStatusNotice(null);
                      }}
                      className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                        activeTab === tab.id
                          ? 'bg-white text-[#171C26] shadow-xs'
                          : 'text-slate-600 hover:text-[#171C26]'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>

                {/* Google Sheets Connection Control */}
                <div className="flex items-center gap-3">
                  {sheetsConnected ? (
                    <div className="flex items-center gap-2.5 text-xs">
                      <span className="inline-flex items-center gap-1.5 font-medium text-emerald-800">
                        <FileSpreadsheet className="w-4 h-4 text-emerald-700" />
                        Google Sheets Connected{sheetsEmail ? ` (${sheetsEmail})` : ''}
                      </span>
                      <button
                        type="button"
                        onClick={() => void handleDisconnectSheets()}
                        className="text-slate-500 hover:text-slate-800 underline cursor-pointer"
                      >
                        Disconnect
                      </button>
                    </div>
                  ) : (
                    <GoogleSignInButton
                      label={sheetsBusy ? 'Connecting...' : 'Connect Google Sheets'}
                      onClick={() => void handleConnectSheets()}
                      disabled={sheetsBusy}
                    />
                  )}
                </div>
              </div>

              {/* Notice & Seed Banner */}
              <div className="px-6 pt-4 space-y-3">
                {!isLiveDb && (
                  <div className="bg-[#EEF2F8] border border-[#1B3A6B]/20 rounded-xl px-4 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-start gap-2.5 text-xs text-[#171C26]">
                      <Database className="w-4 h-4 text-[#1B3A6B] shrink-0 mt-0.5" />
                      <div>
                        <strong className="font-semibold">
                          Initialize Live Firestore Database:
                        </strong>{' '}
                        The portal is currently displaying starter sample data. Click
                        once to save all 6 JIT SRC events, 7 registration forms, and 12
                        council posts into Firestore so students can submit live registrations.
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={seeding}
                      onClick={() => void handleSeedDatabase()}
                      className="inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#1B3A6B] rounded-lg hover:bg-[#132B52] disabled:opacity-60 whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      {seeding && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                      <span>Initialize Database</span>
                    </button>
                  </div>
                )}

                {statusNotice && (
                  <div
                    className={`rounded-lg px-4 py-2.5 text-xs flex items-center justify-between gap-3 border ${
                      statusNotice.type === 'success'
                        ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                        : 'bg-red-50 border-red-200 text-red-900'
                    }`}
                  >
                    <span>{statusNotice.text}</span>
                    <button
                      type="button"
                      onClick={() => setStatusNotice(null)}
                      aria-label="Dismiss notice"
                      className="text-current opacity-60 hover:opacity-100 cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                )}
              </div>

              {/* TAB 1: EVENTS & MULTI-FORM BUILDER */}
              {activeTab === 'events' && (
                <div className="flex-1 overflow-hidden grid grid-cols-1 lg:grid-cols-12 gap-0 p-6 pt-4">
                  {/* Left Rail: Events List */}
                  <div className="lg:col-span-4 lg:pr-5 border-b lg:border-b-0 lg:border-r border-slate-200 pb-4 lg:pb-0 flex flex-col overflow-hidden">
                    <div className="flex items-center justify-between mb-3">
                      <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                        All SRC Events ({events.length})
                      </h3>
                      <button
                        type="button"
                        onClick={openCreateEvent}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-[#1B3A6B] rounded-lg hover:bg-[#132B52] cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        New Event
                      </button>
                    </div>

                    <div className="overflow-y-auto space-y-2 pr-1 flex-1">
                      {events.map((ev) => {
                        const isSelected = ev.id === selectedEventId;
                        const formCount = (formsByEvent[ev.id] || []).length;
                        return (
                          <button
                            key={ev.id}
                            type="button"
                            onClick={() => {
                              setSelectedEventId(ev.id);
                              setShowEventEditor(false);
                              setShowFormEditor(false);
                            }}
                            className={`w-full text-left p-3.5 rounded-lg border transition-all cursor-pointer ${
                              isSelected
                                ? 'bg-white border-[#1B3A6B] shadow-xs'
                                : 'bg-white/60 border-slate-200/80 hover:bg-white hover:border-slate-300'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500 mb-1">
                              <span className="font-medium text-[#9A6B16]">
                                {ev.category}
                              </span>
                              <span className="font-mono tabular-nums">
                                {ev.status === 'upcoming' ? 'Upcoming' : 'Past'} · {ev.date}
                              </span>
                            </div>
                            <div className="text-sm font-medium text-[#171C26] leading-snug line-clamp-2">
                              {ev.title}
                            </div>
                            <div className="text-[11px] text-slate-500 mt-1.5">
                              {formCount} registration {formCount === 1 ? 'form' : 'forms'}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Right Workspace: Event Editor, Form Builder, or Selected Event Details */}
                  <div className="lg:col-span-8 lg:pl-6 overflow-y-auto pt-4 lg:pt-0">
                    {showEventEditor ? (
                      <form
                        onSubmit={handleSaveEvent}
                        className="bg-white border border-slate-200 rounded-xl p-6 space-y-4"
                      >
                        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                          <h3 className="font-serif text-xl font-medium text-[#171C26]">
                            {editingEventId ? 'Edit Event' : 'Create New SRC Event'}
                          </h3>
                          <button
                            type="button"
                            onClick={() => setShowEventEditor(false)}
                            className="text-xs text-slate-500 hover:text-slate-800 cursor-pointer"
                          >
                            Cancel
                          </button>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <div className="sm:col-span-2">
                            <label className="block text-xs font-medium text-slate-700 mb-1">
                              Event Title *
                            </label>
                            <input
                              type="text"
                              required
                              minLength={3}
                              maxLength={140}
                              value={eventDraft.title}
                              onChange={(e) =>
                                setEventDraft((p) => ({ ...p, title: e.target.value }))
                              }
                              placeholder="e.g., Shikhar Annual Technical Symposium 2026"
                              className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-[#1B3A6B]"
                            />
                          </div>

                          <div>
                            <label className="block text-xs font-medium text-slate-700 mb-1">
                              Category *
                            </label>
                            <select
                              value={eventDraft.category}
                              onChange={(e) =>
                                setEventDraft((p) => ({
                                  ...p,
                                  category: e.target.value as EventCategory,
                                }))
                              }
                              className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-[#1B3A6B]"
                            >
                              {EVENT_CATEGORIES.map((c) => (
                                <option key={c} value={c}>
                                  {c}
                                </option>
                              ))}
                            </select>
                          </div>

                          <div>
                            <label className="block text-xs font-medium text-slate-700 mb-1">
                              Timeline Status *
                            </label>
                            <select
                              value={eventDraft.status}
                              onChange={(e) =>
                                setEventDraft((p) => ({
                                  ...p,
                                  status: e.target.value as EventStatus,
                                }))
                              }
                              className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-[#1B3A6B]"
                            >
                              <option value="upcoming">Upcoming Event</option>
                              <option value="past">Past Event (Archive)</option>
                            </select>
                          </div>

                          <div>
                            <label className="block text-xs font-medium text-slate-700 mb-1">
                              Date *
                            </label>
                            <input
                              type="date"
                              required
                              value={eventDraft.date}
                              onChange={(e) =>
                                setEventDraft((p) => ({ ...p, date: e.target.value }))
                              }
                              className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-[#1B3A6B]"
                            />
                          </div>

                          <div>
                            <label className="block text-xs font-medium text-slate-700 mb-1">
                              Time Schedule
                            </label>
                            <input
                              type="text"
                              maxLength={50}
                              value={eventDraft.time}
                              onChange={(e) =>
                                setEventDraft((p) => ({ ...p, time: e.target.value }))
                              }
                              placeholder="09:30 AM – 05:00 PM"
                              className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-[#1B3A6B]"
                            />
                          </div>

                          <div className="sm:col-span-2">
                            <label className="block text-xs font-medium text-slate-700 mb-1">
                              Venue *
                            </label>
                            <input
                              type="text"
                              required
                              maxLength={140}
                              value={eventDraft.venue}
                              onChange={(e) =>
                                setEventDraft((p) => ({ ...p, venue: e.target.value }))
                              }
                              className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-[#1B3A6B]"
                            />
                          </div>

                          <div>
                            <label className="block text-xs font-medium text-slate-700 mb-1">
                              Cover Photograph Preset
                            </label>
                            <select
                              value={eventDraft.coverImage}
                              onChange={(e) =>
                                setEventDraft((p) => ({
                                  ...p,
                                  coverImage: e.target.value,
                                }))
                              }
                              className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-[#1B3A6B]"
                            >
                              {COVER_IMAGE_PRESETS.map((preset) => (
                                <option key={preset.url} value={preset.url}>
                                  {preset.label}
                                </option>
                              ))}
                            </select>
                          </div>

                          <div>
                            <label className="block text-xs font-medium text-slate-700 mb-1">
                              Expected / Recorded Attendees
                            </label>
                            <input
                              type="number"
                              min={0}
                              max={100000}
                              value={eventDraft.attendeesCount}
                              onChange={(e) =>
                                setEventDraft((p) => ({
                                  ...p,
                                  attendeesCount: Number(e.target.value),
                                }))
                              }
                              className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-[#1B3A6B]"
                            />
                          </div>

                          <div className="sm:col-span-2">
                            <label className="block text-xs font-medium text-slate-700 mb-1">
                              Short Summary (Card Teaser) *
                            </label>
                            <textarea
                              required
                              minLength={10}
                              maxLength={360}
                              rows={2}
                              value={eventDraft.summary}
                              onChange={(e) =>
                                setEventDraft((p) => ({ ...p, summary: e.target.value }))
                              }
                              className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-[#1B3A6B]"
                            />
                          </div>

                          <div className="sm:col-span-2">
                            <label className="block text-xs font-medium text-slate-700 mb-1">
                              Full Event Description *
                            </label>
                            <textarea
                              required
                              minLength={10}
                              maxLength={3500}
                              rows={4}
                              value={eventDraft.description}
                              onChange={(e) =>
                                setEventDraft((p) => ({
                                  ...p,
                                  description: e.target.value,
                                }))
                              }
                              className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-[#1B3A6B]"
                            />
                          </div>

                          <div className="sm:col-span-2">
                            <label className="block text-xs font-medium text-slate-700 mb-1">
                              Key Highlights (one per line, max 8)
                            </label>
                            <textarea
                              rows={3}
                              value={eventDraft.highlightsText}
                              onChange={(e) =>
                                setEventDraft((p) => ({
                                  ...p,
                                  highlightsText: e.target.value,
                                }))
                              }
                              placeholder="Key track or achieved outcome..."
                              className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-[#1B3A6B]"
                            />
                          </div>

                          <div className="sm:col-span-2">
                            <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={eventDraft.featured}
                                onChange={(e) =>
                                  setEventDraft((p) => ({
                                    ...p,
                                    featured: e.target.checked,
                                  }))
                                }
                                className="rounded border-slate-300 text-[#1B3A6B]"
                              />
                              Feature this event prominently
                            </label>
                          </div>
                        </div>

                        <div className="flex justify-end gap-3 pt-3 border-t border-slate-100">
                          <button
                            type="button"
                            onClick={() => setShowEventEditor(false)}
                            className="px-4 py-2 text-xs font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
                          >
                            Cancel
                          </button>
                          <button
                            type="submit"
                            disabled={savingEvent}
                            className="inline-flex items-center gap-2 px-5 py-2 text-xs font-semibold text-white bg-[#1B3A6B] rounded-lg hover:bg-[#132B52] disabled:opacity-60 cursor-pointer"
                          >
                            {savingEvent && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                            <span>{editingEventId ? 'Save Changes' : 'Publish Event'}</span>
                          </button>
                        </div>
                      </form>
                    ) : showFormEditor && selectedEvent ? (
                      <form
                        onSubmit={handleSaveForm}
                        className="bg-white border border-slate-200 rounded-xl p-6 space-y-6"
                      >
                        <div className="flex items-start justify-between pb-3 border-b border-slate-100">
                          <div>
                            <p className="text-xs text-[#9A6B16] font-medium">
                              Under Event: {selectedEvent.title}
                            </p>
                            <h3 className="font-serif text-xl font-medium text-[#171C26]">
                              {editingFormId
                                ? 'Edit Registration Form'
                                : 'Add New Registration Form'}
                            </h3>
                          </div>
                          <button
                            type="button"
                            onClick={() => setShowFormEditor(false)}
                            className="text-xs text-slate-500 hover:text-slate-800 cursor-pointer"
                          >
                            Cancel
                          </button>
                        </div>

                        {/* Core Form Config */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <div>
                            <label className="block text-xs font-medium text-slate-700 mb-1">
                              Form Title *
                            </label>
                            <input
                              type="text"
                              required
                              minLength={3}
                              maxLength={140}
                              value={formDraft.title}
                              onChange={(e) =>
                                setFormDraft((p) => ({ ...p, title: e.target.value }))
                              }
                              placeholder="e.g., Hackathon Team Entry / Volunteer Form"
                              className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-[#1B3A6B]"
                            />
                          </div>

                          <div>
                            <label className="block text-xs font-medium text-slate-700 mb-1">
                              Form Kind / Track Type *
                            </label>
                            <input
                              type="text"
                              required
                              list="form-type-options"
                              maxLength={80}
                              value={formDraft.formType}
                              onChange={(e) =>
                                setFormDraft((p) => ({
                                  ...p,
                                  formType: e.target.value,
                                }))
                              }
                              placeholder="Participant, Volunteer, Workshop, Sponsor..."
                              className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-[#1B3A6B]"
                            />
                            <datalist id="form-type-options">
                              {FORM_TYPE_SUGGESTIONS.map((s) => (
                                <option key={s} value={s} />
                              ))}
                            </datalist>
                          </div>

                          <div className="sm:col-span-2">
                            <label className="block text-xs font-medium text-slate-700 mb-1">
                              Instructions / Description
                            </label>
                            <textarea
                              rows={2}
                              maxLength={600}
                              value={formDraft.description}
                              onChange={(e) =>
                                setFormDraft((p) => ({
                                  ...p,
                                  description: e.target.value,
                                }))
                              }
                              placeholder="Explain eligibility, team size, or requirements for this form..."
                              className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-[#1B3A6B]"
                            />
                          </div>

                          <div>
                            <label className="block text-xs font-medium text-slate-700 mb-1">
                              Registration Deadline
                            </label>
                            <input
                              type="date"
                              value={formDraft.deadline}
                              onChange={(e) =>
                                setFormDraft((p) => ({
                                  ...p,
                                  deadline: e.target.value,
                                }))
                              }
                              className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-[#1B3A6B]"
                            />
                          </div>

                          <div>
                            <label className="block text-xs font-medium text-slate-700 mb-1">
                              Max Capacity (0 = Unlimited)
                            </label>
                            <input
                              type="number"
                              min={0}
                              max={10000}
                              value={formDraft.maxCapacity}
                              onChange={(e) =>
                                setFormDraft((p) => ({
                                  ...p,
                                  maxCapacity: Number(e.target.value),
                                }))
                              }
                              className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-[#1B3A6B]"
                            />
                          </div>

                          <div className="sm:col-span-2">
                            <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={formDraft.isOpen}
                                onChange={(e) =>
                                  setFormDraft((p) => ({
                                    ...p,
                                    isOpen: e.target.checked,
                                  }))
                                }
                                className="rounded border-slate-300 text-[#1B3A6B]"
                              />
                              Accepting student registrations (Form Open)
                            </label>
                          </div>
                        </div>

                        {/* Dynamic Custom Fields Builder */}
                        <div className="pt-4 border-t border-slate-200 space-y-3">
                          <div className="flex items-center justify-between">
                            <div>
                              <h4 className="text-sm font-semibold text-[#171C26]">
                                Custom Form Fields
                              </h4>
                              <p className="text-xs text-slate-500">
                                Standard student info (Name, Email, Phone, Department, Year, Roll No.) is included automatically. Add any extra questions below.
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={addCustomField}
                              className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-[#1B3A6B] bg-[#EEF2F8] rounded-lg hover:bg-[#E1E8F3] whitespace-nowrap cursor-pointer"
                            >
                              <Plus className="w-3.5 h-3.5" />
                              Add Field
                            </button>
                          </div>

                          <div className="space-y-3">
                            {formDraft.fields.map((field, idx) => (
                              <div
                                key={field.id}
                                className="bg-[#FAFAF8] border border-slate-200 rounded-lg p-3.5 space-y-3"
                              >
                                <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
                                  <div className="sm:col-span-5">
                                    <input
                                      type="text"
                                      required
                                      maxLength={120}
                                      placeholder="Question / Field Label"
                                      value={field.label}
                                      onChange={(e) =>
                                        updateCustomField(idx, {
                                          label: e.target.value,
                                        })
                                      }
                                      className="w-full px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-md focus:outline-none focus:border-[#1B3A6B]"
                                    />
                                  </div>
                                  <div className="sm:col-span-3">
                                    <select
                                      value={field.type}
                                      onChange={(e) =>
                                        updateCustomField(idx, {
                                          type: e.target.value as FormFieldType,
                                        })
                                      }
                                      className="w-full px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-md focus:outline-none focus:border-[#1B3A6B]"
                                    >
                                      <option value="text">Short Text</option>
                                      <option value="textarea">Long Text</option>
                                      <option value="select">Dropdown Select</option>
                                      <option value="number">Number</option>
                                      <option value="email">Email</option>
                                      <option value="tel">Phone</option>
                                      <option value="checkbox">Checkbox Confirmation</option>
                                    </select>
                                  </div>
                                  <div className="sm:col-span-2">
                                    <label className="inline-flex items-center gap-1.5 text-xs text-slate-600 cursor-pointer">
                                      <input
                                        type="checkbox"
                                        checked={field.required}
                                        onChange={(e) =>
                                          updateCustomField(idx, {
                                            required: e.target.checked,
                                          })
                                        }
                                        className="rounded border-slate-300 text-[#1B3A6B]"
                                      />
                                      Required
                                    </label>
                                  </div>
                                  <div className="sm:col-span-2 flex items-center justify-end gap-1">
                                    <button
                                      type="button"
                                      onClick={() => moveCustomField(idx, -1)}
                                      aria-label="Move field up"
                                      className="p-1 text-slate-500 hover:text-slate-900 cursor-pointer"
                                    >
                                      <ChevronUp className="w-4 h-4" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => moveCustomField(idx, 1)}
                                      aria-label="Move field down"
                                      className="p-1 text-slate-500 hover:text-slate-900 cursor-pointer"
                                    >
                                      <ChevronDown className="w-4 h-4" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => removeCustomField(idx)}
                                      aria-label="Remove field"
                                      className="p-1 text-red-600 hover:text-red-800 cursor-pointer"
                                    >
                                      <Trash2 className="w-4 h-4" />
                                    </button>
                                  </div>
                                </div>

                                {field.type === 'select' ? (
                                  <input
                                    type="text"
                                    placeholder="Dropdown options separated by commas (e.g., Solo, 2 Members, 4 Members)"
                                    value={(field.options || []).join(', ')}
                                    onChange={(e) =>
                                      updateCustomField(idx, {
                                        options: e.target.value.split(','),
                                      })
                                    }
                                    className="w-full px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-md focus:outline-none focus:border-[#1B3A6B]"
                                  />
                                ) : field.type !== 'checkbox' ? (
                                  <input
                                    type="text"
                                    placeholder="Optional helper placeholder text"
                                    value={field.placeholder || ''}
                                    onChange={(e) =>
                                      updateCustomField(idx, {
                                        placeholder: e.target.value,
                                      })
                                    }
                                    className="w-full px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-md focus:outline-none focus:border-[#1B3A6B]"
                                  />
                                ) : null}
                              </div>
                            ))}
                          </div>
                        </div>

                        {/* Google Sheets Linkage Panel */}
                        <div className="pt-4 border-t border-slate-200 space-y-3">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div>
                              <h4 className="text-sm font-semibold text-[#171C26] flex items-center gap-2">
                                <FileSpreadsheet className="w-4 h-4 text-emerald-700" />
                                Google Sheets Linkage
                              </h4>
                              <p className="text-xs text-slate-500">
                                Create a brand new Google Sheet with matching columns or link an existing spreadsheet.
                              </p>
                            </div>
                            {sheetsConnected ? (
                              <button
                                type="button"
                                onClick={requestCreateGoogleSheetForForm}
                                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-emerald-700 rounded-lg hover:bg-emerald-800 cursor-pointer"
                              >
                                <Plus className="w-3.5 h-3.5" />
                                Create New Google Sheet
                              </button>
                            ) : (
                              <GoogleSignInButton
                                label="Connect Google Sheets"
                                onClick={() => void handleConnectSheets()}
                              />
                            )}
                          </div>

                          <div className="flex flex-col sm:flex-row gap-2">
                            <input
                              type="text"
                              value={sheetLinkInput}
                              onChange={(e) => setSheetLinkInput(e.target.value)}
                              placeholder="Or paste an existing Google Sheets URL or Spreadsheet ID"
                              className="flex-1 px-3.5 py-2 text-xs border border-slate-200 rounded-lg focus:outline-none focus:border-[#1B3A6B]"
                            />
                            <button
                              type="button"
                              disabled={sheetsBusy}
                              onClick={() => void handleInspectExistingSheet()}
                              className="px-4 py-2 text-xs font-medium text-[#171C26] bg-slate-100 border border-slate-200 rounded-lg hover:bg-slate-200/70 whitespace-nowrap cursor-pointer"
                            >
                              {sheetsBusy ? 'Checking...' : 'Verify & Load Tabs'}
                            </button>
                          </div>

                          {formDraft.googleSheetId && (
                            <div className="bg-emerald-50/60 border border-emerald-200 rounded-lg p-3.5 space-y-2.5 text-xs">
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <span className="font-mono text-emerald-900">
                                  Sheet ID: {formDraft.googleSheetId}
                                </span>
                                {formDraft.googleSheetUrl && (
                                  <a
                                    href={formDraft.googleSheetUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center gap-1 font-medium text-emerald-800 hover:underline"
                                  >
                                    Open in Google Sheets
                                    <ExternalLink className="w-3.5 h-3.5" />
                                  </a>
                                )}
                              </div>
                              <div className="flex items-center gap-2">
                                <label className="text-slate-600 whitespace-nowrap">
                                  Target Sheet Tab:
                                </label>
                                {availableTabs.length > 0 ? (
                                  <select
                                    value={formDraft.googleSheetName}
                                    onChange={(e) =>
                                      setFormDraft((p) => ({
                                        ...p,
                                        googleSheetName: e.target.value,
                                      }))
                                    }
                                    className="px-2.5 py-1 bg-white border border-emerald-200 rounded text-xs"
                                  >
                                    {availableTabs.map((tab) => (
                                      <option key={tab} value={tab}>
                                        {tab}
                                      </option>
                                    ))}
                                  </select>
                                ) : (
                                  <input
                                    type="text"
                                    value={formDraft.googleSheetName}
                                    onChange={(e) =>
                                      setFormDraft((p) => ({
                                        ...p,
                                        googleSheetName: e.target.value,
                                      }))
                                    }
                                    placeholder="Tab name"
                                    className="px-2.5 py-1 bg-white border border-emerald-200 rounded text-xs"
                                  />
                                )}
                              </div>
                            </div>
                          )}

                          {/* Optional Live Apps Script Webhook */}
                          <div className="pt-2">
                            <button
                              type="button"
                              onClick={() => setShowWebhookSnippet((v) => !v)}
                              className="text-xs text-[#1B3A6B] hover:underline cursor-pointer"
                            >
                              {showWebhookSnippet
                                ? 'Hide optional live Apps Script webhook setup'
                                : 'Optional: Auto-push student entries via Google Apps Script Webhook'}
                            </button>
                            {showWebhookSnippet && (
                              <div className="mt-2.5 bg-[#FAFAF8] border border-slate-200 rounded-lg p-3.5 space-y-2.5">
                                <input
                                  type="url"
                                  value={formDraft.appsScriptWebhookUrl}
                                  onChange={(e) =>
                                    setFormDraft((p) => ({
                                      ...p,
                                      appsScriptWebhookUrl: e.target.value,
                                    }))
                                  }
                                  placeholder="https://script.google.com/macros/s/.../exec"
                                  className="w-full px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-md"
                                />
                                <div className="flex items-center justify-between text-[11px] text-slate-500">
                                  <span>
                                    Paste into Extensions → Apps Script in your Sheet, deploy as Web App (Anyone):
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      void navigator.clipboard.writeText(
                                        APPS_SCRIPT_TEMPLATE
                                      );
                                      setCopiedSnippet(true);
                                      setTimeout(() => setCopiedSnippet(false), 1800);
                                    }}
                                    className="inline-flex items-center gap-1 text-[#1B3A6B] font-medium cursor-pointer"
                                  >
                                    {copiedSnippet ? (
                                      <Check className="w-3.5 h-3.5" />
                                    ) : (
                                      <Copy className="w-3.5 h-3.5" />
                                    )}
                                    {copiedSnippet ? 'Copied' : 'Copy Script'}
                                  </button>
                                </div>
                                <pre className="text-[11px] font-mono bg-white border border-slate-200 rounded p-2.5 overflow-x-auto text-slate-700">
                                  {APPS_SCRIPT_TEMPLATE}
                                </pre>
                              </div>
                            )}
                          </div>
                        </div>

                        <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
                          <button
                            type="button"
                            onClick={() => setShowFormEditor(false)}
                            className="px-4 py-2 text-xs font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
                          >
                            Cancel
                          </button>
                          <button
                            type="submit"
                            disabled={savingForm}
                            className="inline-flex items-center gap-2 px-5 py-2 text-xs font-semibold text-white bg-[#1B3A6B] rounded-lg hover:bg-[#132B52] disabled:opacity-60 cursor-pointer"
                          >
                            {savingForm && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                            <span>
                              {editingFormId
                                ? 'Save Registration Form'
                                : 'Publish Form Under Event'}
                            </span>
                          </button>
                        </div>
                      </form>
                    ) : selectedEvent ? (
                      <div className="space-y-6">
                        {/* Selected Event Header Card */}
                        <div className="bg-white border border-slate-200 rounded-xl p-6">
                          <div className="flex flex-wrap items-start justify-between gap-4">
                            <div>
                              <div className="flex items-center gap-2 text-xs text-slate-500 mb-1.5">
                                <span className="font-medium text-[#9A6B16]">
                                  {selectedEvent.category}
                                </span>
                                <span aria-hidden="true">·</span>
                                <span className="font-mono tabular-nums">
                                  {selectedEvent.date}
                                </span>
                                <span aria-hidden="true">·</span>
                                <span>
                                  {selectedEvent.status === 'upcoming'
                                    ? 'Upcoming'
                                    : 'Archived Past Event'}
                                </span>
                              </div>
                              <h3 className="font-serif text-2xl font-medium text-[#171C26]">
                                {selectedEvent.title}
                              </h3>
                              <p className="text-sm text-slate-600 mt-1.5">
                                {selectedEvent.venue}
                              </p>
                            </div>

                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => openEditEvent(selectedEvent)}
                                className="px-3.5 py-2 text-xs font-medium text-[#171C26] bg-white border border-slate-200 rounded-lg hover:bg-slate-50 cursor-pointer"
                              >
                                Edit Event
                              </button>
                              {isLiveDb && (
                                <button
                                  type="button"
                                  onClick={() => requestDeleteEvent(selectedEvent)}
                                  className="px-3 py-2 text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-lg hover:bg-red-100 cursor-pointer"
                                >
                                  Delete
                                </button>
                              )}
                            </div>
                          </div>
                        </div>

                        {/* Attached Registration Forms List */}
                        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
                          <div className="flex flex-wrap items-center justify-between gap-3">
                            <div>
                              <h4 className="font-serif text-lg font-medium text-[#171C26]">
                                Registration Forms Under This Event (
                                {selectedEventForms.length})
                              </h4>
                              <p className="text-xs text-slate-500 mt-0.5">
                                Add as many registration tracks as needed—e.g. Participant, Team Entry, Volunteer, Workshop, or Audience Pass—each with custom fields and Google Sheets linkage.
                              </p>
                            </div>
                            <button
                              type="button"
                              disabled={!isLiveDb}
                              onClick={openCreateForm}
                              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#1B3A6B] rounded-lg hover:bg-[#132B52] disabled:opacity-50 whitespace-nowrap cursor-pointer"
                            >
                              <Plus className="w-3.5 h-3.5" />
                              Add Registration Form
                            </button>
                          </div>

                          {!isLiveDb && (
                            <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3.5 py-2.5">
                              Click “Initialize Database” above first to persist new forms and Google Sheets links to Firestore.
                            </p>
                          )}

                          {selectedEventForms.length === 0 ? (
                            <div className="text-center py-8 border border-dashed border-slate-200 rounded-lg text-sm text-slate-500">
                              No registration forms attached to this event yet.
                            </div>
                          ) : (
                            <div className="space-y-3">
                              {selectedEventForms.map((form) => (
                                <div
                                  key={form.id}
                                  className="p-4 bg-[#FAFAF8] border border-slate-200/90 rounded-lg flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                                >
                                  <div className="space-y-1 min-w-0">
                                    <div className="flex items-center gap-2 text-xs text-slate-500 flex-wrap">
                                      <span className="font-semibold text-[#1B3A6B]">
                                        {form.formType}
                                      </span>
                                      <span aria-hidden="true">·</span>
                                      <span>
                                        {form.isOpen ? 'Open' : 'Closed'}
                                      </span>
                                      <span aria-hidden="true">·</span>
                                      <span>
                                        {form.fields.length} custom{' '}
                                        {form.fields.length === 1 ? 'field' : 'fields'}
                                      </span>
                                      {form.googleSheetId && (
                                        <>
                                          <span aria-hidden="true">·</span>
                                          <span className="text-emerald-700 font-medium">
                                            Google Sheet Linked
                                          </span>
                                        </>
                                      )}
                                    </div>
                                    <h5 className="text-sm font-semibold text-[#171C26]">
                                      {form.title}
                                    </h5>
                                    {form.description && (
                                      <p className="text-xs text-slate-600 line-clamp-1">
                                        {form.description}
                                      </p>
                                    )}
                                  </div>

                                  <div className="flex items-center gap-2 shrink-0">
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setRegEventId(selectedEvent.id);
                                        setRegFormId(form.id);
                                        setActiveTab('registrations');
                                      }}
                                      className="px-3 py-1.5 text-xs font-medium text-[#1B3A6B] bg-white border border-slate-200 rounded-lg hover:bg-slate-50 cursor-pointer"
                                    >
                                      Submissions
                                    </button>
                                    <button
                                      type="button"
                                      disabled={!isLiveDb}
                                      onClick={() => openEditForm(form)}
                                      className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 disabled:opacity-50 cursor-pointer"
                                    >
                                      Edit & Sheet
                                    </button>
                                    {isLiveDb && (
                                      <button
                                        type="button"
                                        onClick={() => requestDeleteForm(form)}
                                        aria-label={`Delete ${form.title}`}
                                        className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg cursor-pointer"
                                      >
                                        <Trash2 className="w-4 h-4" />
                                      </button>
                                    )}
                                  </div>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    ) : (
                      <div className="bg-white border border-slate-200 rounded-xl p-10 text-center text-sm text-slate-500">
                        Select an event on the left or create a new SRC event.
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* TAB 2: REGISTRATIONS & GOOGLE SHEETS SYNC */}
              {activeTab === 'registrations' && (
                <div className="flex-1 overflow-y-auto p-6 pt-4 space-y-5">
                  <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col lg:flex-row lg:items-end justify-between gap-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 flex-1">
                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">
                          Select Event
                        </label>
                        <select
                          value={regEventId}
                          onChange={(e) => setRegEventId(e.target.value)}
                          className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-lg"
                        >
                          {events.map((ev) => (
                            <option key={ev.id} value={ev.id}>
                              {ev.title}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">
                          Select Registration Form
                        </label>
                        <select
                          value={regFormId}
                          onChange={(e) => setRegFormId(e.target.value)}
                          className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-lg"
                        >
                          {(formsByEvent[regEventId] || []).map((f) => (
                            <option key={f.id} value={f.id}>
                              {f.title} ({f.formType})
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => void loadRegistrations(regEventId, regFormId)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 cursor-pointer"
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                        Refresh
                      </button>

                      <button
                        type="button"
                        disabled={registrations.length === 0}
                        onClick={handleExportCsv}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 disabled:opacity-50 cursor-pointer"
                      >
                        <Download className="w-3.5 h-3.5" />
                        Export CSV
                      </button>

                      <button
                        type="button"
                        disabled={!activeRegForm?.googleSheetId || pendingSyncCount === 0}
                        onClick={requestSyncRegistrationsToSheet}
                        className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-emerald-700 rounded-lg hover:bg-emerald-800 disabled:opacity-50 cursor-pointer"
                      >
                        <FileSpreadsheet className="w-3.5 h-3.5" />
                        Sync {pendingSyncCount} Pending to Google Sheets
                      </button>
                    </div>
                  </div>

                  {/* Linked Sheet Info Strip */}
                  {activeRegForm && (
                    <div className="flex flex-wrap items-center justify-between gap-3 px-1 text-xs text-slate-600">
                      <div className="flex items-center gap-3 flex-wrap">
                        <span className="font-mono tabular-nums font-medium text-[#171C26]">
                          Total Submissions: {registrations.length}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">
                          Pending Sheet Sync: {pendingSyncCount}
                        </span>
                      </div>
                      {activeRegForm.googleSheetUrl ? (
                        <a
                          href={activeRegForm.googleSheetUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 font-medium text-emerald-800 hover:underline"
                        >
                          <FileSpreadsheet className="w-4 h-4" />
                          Open Linked Google Sheet ({activeRegForm.googleSheetName || 'Registrations'})
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      ) : (
                        <span className="text-amber-800">
                          No Google Sheet linked yet — edit this form under “Events & Forms Builder” to create or link a Google Sheet.
                        </span>
                      )}
                    </div>
                  )}

                  {/* Submissions Data Table */}
                  <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                    {loadingRegs ? (
                      <div className="p-12 flex justify-center">
                        <Loader2 className="w-6 h-6 animate-spin text-[#1B3A6B]" />
                      </div>
                    ) : registrations.length === 0 ? (
                      <div className="p-12 text-center text-sm text-slate-500">
                        No student registrations recorded for this form yet.
                      </div>
                    ) : (
                      <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse text-xs">
                          <thead>
                            <tr className="bg-[#FAFAF8] border-b border-slate-200 text-slate-500 font-semibold">
                              <th className="py-3 px-4">Student</th>
                              <th className="py-3 px-4">Department & Year</th>
                              <th className="py-3 px-4">Roll No.</th>
                              <th className="py-3 px-4">Contact</th>
                              <th className="py-3 px-4">Custom Answers</th>
                              <th className="py-3 px-4">Sheet Sync</th>
                              <th className="py-3 px-4 text-right">Action</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100">
                            {registrations.map((reg) => (
                              <tr key={reg.id} className="hover:bg-slate-50/70">
                                <td className="py-3 px-4 font-medium text-[#171C26]">
                                  <div>{reg.studentName}</div>
                                  <div className="text-[11px] text-slate-500 font-normal">
                                    {reg.email}
                                  </div>
                                </td>
                                <td className="py-3 px-4 text-slate-600">
                                  <div>{reg.department}</div>
                                  <div className="text-[11px] text-slate-400">
                                    {reg.year}
                                  </div>
                                </td>
                                <td className="py-3 px-4 font-mono tabular-nums text-slate-700">
                                  {reg.rollNumber}
                                </td>
                                <td className="py-3 px-4 font-mono tabular-nums text-slate-600">
                                  {reg.phone}
                                </td>
                                <td className="py-3 px-4 text-slate-600 max-w-xs">
                                  {Object.entries(reg.answers || {}).length === 0 ? (
                                    <span className="text-slate-400">—</span>
                                  ) : (
                                    <div className="space-y-0.5">
                                      {Object.entries(reg.answers || {}).map(([k, v]) => (
                                        <div key={k} className="truncate">
                                          <span className="text-slate-400">{k}: </span>
                                          <span>
                                            {typeof v === 'boolean' ? (v ? 'Yes' : 'No') : String(v)}
                                          </span>
                                        </div>
                                      ))}
                                    </div>
                                  )}
                                </td>
                                <td className="py-3 px-4 font-medium">
                                  {reg.sheetSynced ? (
                                    <span className="text-emerald-700">Synced</span>
                                  ) : (
                                    <span className="text-amber-700">Pending</span>
                                  )}
                                </td>
                                <td className="py-3 px-4 text-right">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setConfirmDialog({
                                        title: `Delete registration for ${reg.studentName}?`,
                                        description:
                                          'This permanently deletes the submission from Firestore.',
                                        confirmLabel: 'Delete Submission',
                                        tone: 'danger',
                                        onConfirm: async () => {
                                          await deleteRegistrationDoc(
                                            reg.eventId,
                                            reg.formId,
                                            reg.id
                                          );
                                          await loadRegistrations(regEventId, regFormId);
                                        },
                                      })
                                    }
                                    aria-label={`Delete registration for ${reg.studentName}`}
                                    className="p-1.5 text-red-600 hover:bg-red-50 rounded cursor-pointer"
                                  >
                                    <Trash2 className="w-4 h-4" />
                                  </button>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* TAB 3: COUNCIL DIRECTORY MANAGER */}
              {activeTab === 'council' && (
                <div className="flex-1 overflow-y-auto p-6 pt-4 grid grid-cols-1 lg:grid-cols-12 gap-6">
                  <form
                    onSubmit={handleSaveTeamMember}
                    className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-5 space-y-3.5 self-start"
                  >
                    <h3 className="font-serif text-lg font-medium text-[#171C26]">
                      {editingMemberId ? 'Edit Council Member' : 'Add Council Member'}
                    </h3>

                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Full Name *
                      </label>
                      <input
                        type="text"
                        required
                        maxLength={100}
                        value={teamDraft.name}
                        onChange={(e) =>
                          setTeamDraft((p) => ({ ...p, name: e.target.value }))
                        }
                        placeholder="e.g., Aarav Meshram"
                        className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Official SRC Post / Role *
                      </label>
                      <input
                        type="text"
                        required
                        maxLength={100}
                        value={teamDraft.post}
                        onChange={(e) =>
                          setTeamDraft((p) => ({ ...p, post: e.target.value }))
                        }
                        placeholder="e.g., President (Student Body)"
                        className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">
                          Council Wing *
                        </label>
                        <select
                          value={teamDraft.wing}
                          onChange={(e) =>
                            setTeamDraft((p) => ({
                              ...p,
                              wing: e.target.value as CouncilWing,
                            }))
                          }
                          className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg"
                        >
                          {COUNCIL_WINGS.map((w) => (
                            <option key={w} value={w}>
                              {w}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">
                          Crest Tone
                        </label>
                        <select
                          value={teamDraft.accentTone}
                          onChange={(e) =>
                            setTeamDraft((p) => ({
                              ...p,
                              accentTone: e.target.value as AccentTone,
                            }))
                          }
                          className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg"
                        >
                          <option value="navy">Institutional Navy</option>
                          <option value="gold">Academic Gold</option>
                          <option value="forest">Forest Green</option>
                          <option value="slate">Architectural Slate</option>
                        </select>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">
                          Department *
                        </label>
                        <input
                          type="text"
                          required
                          maxLength={100}
                          value={teamDraft.department}
                          onChange={(e) =>
                            setTeamDraft((p) => ({
                              ...p,
                              department: e.target.value,
                            }))
                          }
                          className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">
                          Academic Year / Designation
                        </label>
                        <input
                          type="text"
                          maxLength={40}
                          value={teamDraft.year}
                          onChange={(e) =>
                            setTeamDraft((p) => ({ ...p, year: e.target.value }))
                          }
                          className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">
                          Monogram Initials
                        </label>
                        <input
                          type="text"
                          maxLength={4}
                          value={teamDraft.initials}
                          onChange={(e) =>
                            setTeamDraft((p) => ({
                              ...p,
                              initials: e.target.value.toUpperCase(),
                            }))
                          }
                          placeholder="Auto"
                          className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">
                          Display Order
                        </label>
                        <input
                          type="number"
                          min={1}
                          max={500}
                          value={teamDraft.order}
                          onChange={(e) =>
                            setTeamDraft((p) => ({
                              ...p,
                              order: Number(e.target.value),
                            }))
                          }
                          className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Mandate / Bio
                      </label>
                      <textarea
                        rows={2}
                        maxLength={360}
                        value={teamDraft.bio}
                        onChange={(e) =>
                          setTeamDraft((p) => ({ ...p, bio: e.target.value }))
                        }
                        className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg"
                      />
                    </div>

                    <div className="flex items-center justify-end gap-2 pt-2">
                      {editingMemberId && (
                        <button
                          type="button"
                          onClick={() => {
                            setEditingMemberId(null);
                            setTeamDraft(EMPTY_TEAM_DRAFT);
                          }}
                          className="px-3 py-2 text-xs text-slate-600 cursor-pointer"
                        >
                          Cancel
                        </button>
                      )}
                      <button
                        type="submit"
                        disabled={savingTeam || !isLiveDb}
                        className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#1B3A6B] rounded-lg hover:bg-[#132B52] disabled:opacity-50 cursor-pointer"
                      >
                        {savingTeam && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                        <span>
                          {editingMemberId ? 'Update Member' : 'Add Member'}
                        </span>
                      </button>
                    </div>
                  </form>

                  <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-5 space-y-3">
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Current Council Roster ({team.length})
                    </h3>
                    <div className="divide-y divide-slate-100">
                      {team.map((member) => (
                        <div
                          key={member.id}
                          className="py-3 flex items-center justify-between gap-4"
                        >
                          <div className="min-w-0">
                            <div className="text-xs font-semibold text-[#1B3A6B]">
                              {member.post}
                            </div>
                            <div className="text-sm font-medium text-[#171C26]">
                              {member.name}
                            </div>
                            <div className="text-[11px] text-slate-500">
                              {member.wing} · {member.department}
                            </div>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              type="button"
                              disabled={!isLiveDb}
                              onClick={() => {
                                setEditingMemberId(member.id);
                                setTeamDraft({
                                  name: member.name,
                                  post: member.post,
                                  wing: member.wing,
                                  department: member.department,
                                  year: member.year || '',
                                  bio: member.bio || '',
                                  order: member.order,
                                  initials: member.initials,
                                  accentTone: member.accentTone,
                                });
                              }}
                              className="px-2.5 py-1 text-xs border border-slate-200 rounded-md text-slate-700 hover:bg-slate-50 disabled:opacity-50 cursor-pointer"
                            >
                              Edit
                            </button>
                            {isLiveDb && (
                              <button
                                type="button"
                                onClick={() => requestDeleteMember(member)}
                                aria-label={`Delete ${member.name}`}
                                className="p-1.5 text-red-600 hover:bg-red-50 rounded cursor-pointer"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Mandatory Explicit Confirmation Modal for Google Sheets / Destructive Actions */}
          <AnimatePresence>
            {confirmDialog && (
              <div className="fixed inset-0 z-60 flex items-center justify-center p-4">
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  onClick={() => !confirmBusy && setConfirmDialog(null)}
                  className="absolute inset-0 bg-[#0F172A]/55"
                />
                <motion.div
                  initial={{ opacity: 0, scale: 0.96 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.96 }}
                  className="relative z-10 max-w-md w-full bg-white border border-slate-200 rounded-xl p-6 shadow-xl space-y-4"
                >
                  <h4 className="font-serif text-xl font-medium text-[#171C26]">
                    {confirmDialog.title}
                  </h4>
                  <p className="text-sm text-slate-600 leading-relaxed">
                    {confirmDialog.description}
                  </p>
                  <div className="flex items-center justify-end gap-2.5 pt-2">
                    <button
                      type="button"
                      disabled={confirmBusy}
                      onClick={() => setConfirmDialog(null)}
                      className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      disabled={confirmBusy}
                      onClick={async () => {
                        setConfirmBusy(true);
                        try {
                          await confirmDialog.onConfirm();
                          setConfirmDialog(null);
                        } catch (err) {
                          setStatusNotice({
                            type: 'error',
                            text:
                              err instanceof Error
                                ? err.message
                                : 'Action could not be completed.',
                          });
                          setConfirmDialog(null);
                        } finally {
                          setConfirmBusy(false);
                        }
                      }}
                      className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white rounded-lg disabled:opacity-60 cursor-pointer ${
                        confirmDialog.tone === 'danger'
                          ? 'bg-red-700 hover:bg-red-800'
                          : 'bg-[#1B3A6B] hover:bg-[#132B52]'
                      }`}
                    >
                      {confirmBusy && (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      )}
                      <span>{confirmDialog.confirmLabel}</span>
                    </button>
                  </div>
                </motion.div>
              </div>
            )}
          </AnimatePresence>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
