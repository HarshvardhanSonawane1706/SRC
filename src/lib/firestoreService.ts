import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  BOOTSTRAPPED_ADMIN_EMAIL,
  auth,
  db,
  handleFirestoreError,
  OperationType,
} from './firebase';
import {
  COUNCIL_WINGS,
  RegistrationForm,
  SrcEvent,
  StudentRegistration,
  TeamMember,
} from '../types';
import { DEFAULT_EVENTS, DEFAULT_FORMS, DEFAULT_TEAM } from '../data/seedData';
import { buildSheetHeaders, registrationToRow } from './googleSheets';

export function makeSafeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  const stamp = Date.now().toString(36);
  const cleanPrefix = prefix
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 32);
  return `${cleanPrefix || 'item'}-${stamp}-${rand}`;
}

export async function checkIsAdminUser(): Promise<boolean> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) return false;
  if (user.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase()) {
    return true;
  }
  const path = `admins/${user.uid}`;
  try {
    const snap = await getDoc(doc(db, 'admins', user.uid));
    return snap.exists();
  } catch {
    return false;
  }
}

// --- Public Reads (strictly matched to Firestore list rules) ---

export async function fetchAllEvents(): Promise<SrcEvent[]> {
  const path = 'events';
  try {
    const q = query(
      collection(db, path),
      where('status', 'in', ['upcoming', 'past'])
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<SrcEvent, 'id'>),
    }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchFormsForEvent(
  eventId: string
): Promise<RegistrationForm[]> {
  const path = `events/${eventId}/forms`;
  try {
    const q = query(collection(db, path), where('eventId', '==', eventId));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<RegistrationForm, 'id'>),
    }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchAllTeamMembers(): Promise<TeamMember[]> {
  const path = 'team';
  try {
    const q = query(
      collection(db, path),
      where('wing', 'in', COUNCIL_WINGS)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({
        id: d.id,
        ...(d.data() as Omit<TeamMember, 'id'>),
      }))
      .sort((a, b) => (a.order ?? 99) - (b.order ?? 99));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

// --- Student Registration Submission (Public Create + Optional Live Webhook) ---

export async function submitStudentRegistration(
  eventId: string,
  form: RegistrationForm,
  input: {
    studentName: string;
    email: string;
    phone: string;
    department: string;
    year: string;
    rollNumber: string;
    answers: Record<string, string | boolean>;
  }
): Promise<{ registrationId: string; webhookForwarded: boolean }> {
  const registrationId = makeSafeId('reg');
  const path = `events/${eventId}/forms/${form.id}/registrations/${registrationId}`;

  const sanitizedAnswers: Record<string, string | boolean> = {};
  for (const field of form.fields.slice(0, 25)) {
    const raw = input.answers[field.id];
    if (typeof raw === 'boolean') {
      sanitizedAnswers[field.id] = raw;
    } else if (raw !== undefined && raw !== null) {
      sanitizedAnswers[field.id] = String(raw).trim().slice(0, 500);
    } else {
      sanitizedAnswers[field.id] = '';
    }
  }

  const payload = {
    eventId,
    formId: form.id,
    formTitle: form.title.trim().slice(0, 140),
    studentName: input.studentName.trim().slice(0, 120),
    email: input.email.trim().toLowerCase().slice(0, 160),
    phone: input.phone.trim().slice(0, 24),
    department: input.department.trim().slice(0, 80),
    year: input.year.trim().slice(0, 30),
    rollNumber: input.rollNumber.trim().slice(0, 40),
    answers: sanitizedAnswers,
    status: 'confirmed' as const,
    sheetSynced: false,
    createdAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, path), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }

  let webhookForwarded = false;
  if (form.appsScriptWebhookUrl && form.appsScriptWebhookUrl.startsWith('https://')) {
    try {
      const regForRow: StudentRegistration = {
        id: registrationId,
        ...payload,
        createdAt: new Date().toISOString(),
      };
      await fetch(form.appsScriptWebhookUrl, {
        method: 'POST',
        mode: 'no-cors',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({
          headers: buildSheetHeaders(form),
          row: registrationToRow(regForRow, form),
        }),
      });
      webhookForwarded = true;
    } catch {
      webhookForwarded = false;
    }
  }

  return { registrationId, webhookForwarded };
}

// --- Admin Operations ---

export async function createEventDoc(
  data: Omit<SrcEvent, 'id' | 'createdBy' | 'createdAt' | 'updatedAt'>
): Promise<string> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Admin authentication required.');
  const eventId = makeSafeId(data.title);
  const path = `events/${eventId}`;

  const payload: Record<string, unknown> = {
    title: data.title.trim().slice(0, 140),
    category: data.category,
    status: data.status,
    date: data.date.trim().slice(0, 30),
    venue: data.venue.trim().slice(0, 140),
    summary: data.summary.trim().slice(0, 360),
    description: data.description.trim().slice(0, 3500),
    featured: Boolean(data.featured),
    createdBy: uid,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  if (data.time?.trim()) payload.time = data.time.trim().slice(0, 50);
  if (data.coverImage?.trim()) payload.coverImage = data.coverImage.trim().slice(0, 500);
  if (data.highlights && data.highlights.length > 0) {
    payload.highlights = data.highlights
      .map((h) => h.trim().slice(0, 200))
      .filter(Boolean)
      .slice(0, 8);
  }
  if (typeof data.attendeesCount === 'number' && !Number.isNaN(data.attendeesCount)) {
    payload.attendeesCount = Math.max(0, Math.min(100000, Math.round(data.attendeesCount)));
  }

  try {
    await setDoc(doc(db, path), payload);
    return eventId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateEventDoc(
  eventId: string,
  data: Partial<Omit<SrcEvent, 'id' | 'createdBy' | 'createdAt' | 'updatedAt'>>
): Promise<void> {
  const path = `events/${eventId}`;
  const updates: Record<string, unknown> = {
    updatedAt: serverTimestamp(),
  };

  if (data.title !== undefined) updates.title = data.title.trim().slice(0, 140);
  if (data.category !== undefined) updates.category = data.category;
  if (data.status !== undefined) updates.status = data.status;
  if (data.date !== undefined) updates.date = data.date.trim().slice(0, 30);
  if (data.time !== undefined) updates.time = data.time.trim().slice(0, 50);
  if (data.venue !== undefined) updates.venue = data.venue.trim().slice(0, 140);
  if (data.summary !== undefined) updates.summary = data.summary.trim().slice(0, 360);
  if (data.description !== undefined) updates.description = data.description.trim().slice(0, 3500);
  if (data.coverImage !== undefined) updates.coverImage = data.coverImage.trim().slice(0, 500);
  if (data.highlights !== undefined) {
    updates.highlights = data.highlights
      .map((h) => h.trim().slice(0, 200))
      .filter(Boolean)
      .slice(0, 8);
  }
  if (data.attendeesCount !== undefined) {
    updates.attendeesCount = Math.max(0, Math.min(100000, Math.round(data.attendeesCount)));
  }
  if (data.featured !== undefined) updates.featured = Boolean(data.featured);

  try {
    await updateDoc(doc(db, path), updates);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteEventDoc(eventId: string): Promise<void> {
  const path = `events/${eventId}`;
  try {
    await deleteDoc(doc(db, path));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function createRegistrationFormDoc(
  eventId: string,
  data: Omit<RegistrationForm, 'id' | 'eventId' | 'createdBy' | 'createdAt' | 'updatedAt'>
): Promise<string> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Admin authentication required.');
  const formId = makeSafeId(data.title);
  const path = `events/${eventId}/forms/${formId}`;

  const cleanFields = data.fields.slice(0, 25).map((f, idx) => ({
    id: (f.id || `field_${idx + 1}`).replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 50),
    label: f.label.trim().slice(0, 120),
    type: f.type,
    required: Boolean(f.required),
    ...(f.placeholder?.trim() ? { placeholder: f.placeholder.trim().slice(0, 140) } : {}),
    ...(f.options && f.options.length > 0
      ? { options: f.options.map((o) => o.trim().slice(0, 80)).filter(Boolean).slice(0, 20) }
      : {}),
  }));

  const payload: Record<string, unknown> = {
    eventId,
    title: data.title.trim().slice(0, 140),
    formType: data.formType.trim().slice(0, 80),
    isOpen: Boolean(data.isOpen),
    fields: cleanFields,
    createdBy: uid,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  if (data.description?.trim()) payload.description = data.description.trim().slice(0, 600);
  if (data.deadline?.trim()) payload.deadline = data.deadline.trim().slice(0, 40);
  if (typeof data.maxCapacity === 'number' && !Number.isNaN(data.maxCapacity)) {
    payload.maxCapacity = Math.max(0, Math.min(10000, Math.round(data.maxCapacity)));
  }
  if (data.googleSheetId?.trim()) payload.googleSheetId = data.googleSheetId.trim().slice(0, 120);
  if (data.googleSheetName?.trim()) payload.googleSheetName = data.googleSheetName.trim().slice(0, 120);
  if (data.googleSheetUrl?.trim()) payload.googleSheetUrl = data.googleSheetUrl.trim().slice(0, 320);
  if (data.appsScriptWebhookUrl?.trim()) {
    payload.appsScriptWebhookUrl = data.appsScriptWebhookUrl.trim().slice(0, 400);
  }

  try {
    await setDoc(doc(db, path), payload);
    return formId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateRegistrationFormDoc(
  eventId: string,
  formId: string,
  data: Partial<Omit<RegistrationForm, 'id' | 'eventId' | 'createdBy' | 'createdAt' | 'updatedAt'>>
): Promise<void> {
  const path = `events/${eventId}/forms/${formId}`;
  const updates: Record<string, unknown> = {
    updatedAt: serverTimestamp(),
  };

  if (data.title !== undefined) updates.title = data.title.trim().slice(0, 140);
  if (data.formType !== undefined) updates.formType = data.formType.trim().slice(0, 80);
  if (data.description !== undefined) updates.description = data.description.trim().slice(0, 600);
  if (data.isOpen !== undefined) updates.isOpen = Boolean(data.isOpen);
  if (data.deadline !== undefined) updates.deadline = data.deadline.trim().slice(0, 40);
  if (data.maxCapacity !== undefined) {
    updates.maxCapacity = Math.max(0, Math.min(10000, Math.round(data.maxCapacity)));
  }
  if (data.fields !== undefined) {
    updates.fields = data.fields.slice(0, 25).map((f, idx) => ({
      id: (f.id || `field_${idx + 1}`).replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 50),
      label: f.label.trim().slice(0, 120),
      type: f.type,
      required: Boolean(f.required),
      ...(f.placeholder?.trim() ? { placeholder: f.placeholder.trim().slice(0, 140) } : {}),
      ...(f.options && f.options.length > 0
        ? { options: f.options.map((o) => o.trim().slice(0, 80)).filter(Boolean).slice(0, 20) }
        : {}),
    }));
  }
  if (data.googleSheetId !== undefined) updates.googleSheetId = data.googleSheetId.trim().slice(0, 120);
  if (data.googleSheetName !== undefined) updates.googleSheetName = data.googleSheetName.trim().slice(0, 120);
  if (data.googleSheetUrl !== undefined) updates.googleSheetUrl = data.googleSheetUrl.trim().slice(0, 320);
  if (data.appsScriptWebhookUrl !== undefined) {
    updates.appsScriptWebhookUrl = data.appsScriptWebhookUrl.trim().slice(0, 400);
  }

  try {
    await updateDoc(doc(db, path), updates);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteRegistrationFormDoc(
  eventId: string,
  formId: string
): Promise<void> {
  const path = `events/${eventId}/forms/${formId}`;
  try {
    await deleteDoc(doc(db, path));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fetchRegistrationsForForm(
  eventId: string,
  formId: string
): Promise<StudentRegistration[]> {
  const path = `events/${eventId}/forms/${formId}/registrations`;
  try {
    const q = query(
      collection(db, path),
      where('eventId', '==', eventId),
      where('formId', '==', formId)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<StudentRegistration, 'id'>),
    }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function markRegistrationsSheetSynced(
  eventId: string,
  formId: string,
  registrationIds: string[]
): Promise<void> {
  if (registrationIds.length === 0) return;
  const syncedAt = new Date().toISOString();
  const basePath = `events/${eventId}/forms/${formId}/registrations`;

  try {
    const batch = writeBatch(db);
    for (const regId of registrationIds) {
      batch.update(doc(db, basePath, regId), {
        sheetSynced: true,
        sheetSyncedAt: syncedAt,
      });
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, basePath);
  }
}

export async function deleteRegistrationDoc(
  eventId: string,
  formId: string,
  registrationId: string
): Promise<void> {
  const path = `events/${eventId}/forms/${formId}/registrations/${registrationId}`;
  try {
    await deleteDoc(doc(db, path));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// --- Team Member Admin CRUD ---

export async function createTeamMemberDoc(
  data: Omit<TeamMember, 'id' | 'createdAt' | 'updatedAt'>
): Promise<string> {
  const memberId = makeSafeId(data.name);
  const path = `team/${memberId}`;

  const payload: Record<string, unknown> = {
    name: data.name.trim().slice(0, 100),
    post: data.post.trim().slice(0, 100),
    wing: data.wing,
    department: data.department.trim().slice(0, 100),
    order: Math.max(0, Math.min(500, Math.round(data.order || 10))),
    initials: data.initials.trim().toUpperCase().slice(0, 4),
    accentTone: data.accentTone,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  if (data.year?.trim()) payload.year = data.year.trim().slice(0, 40);
  if (data.bio?.trim()) payload.bio = data.bio.trim().slice(0, 360);

  try {
    await setDoc(doc(db, path), payload);
    return memberId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateTeamMemberDoc(
  memberId: string,
  data: Partial<Omit<TeamMember, 'id' | 'createdAt' | 'updatedAt'>>
): Promise<void> {
  const path = `team/${memberId}`;
  const updates: Record<string, unknown> = {
    updatedAt: serverTimestamp(),
  };

  if (data.name !== undefined) updates.name = data.name.trim().slice(0, 100);
  if (data.post !== undefined) updates.post = data.post.trim().slice(0, 100);
  if (data.wing !== undefined) updates.wing = data.wing;
  if (data.department !== undefined) updates.department = data.department.trim().slice(0, 100);
  if (data.year !== undefined) updates.year = data.year.trim().slice(0, 40);
  if (data.bio !== undefined) updates.bio = data.bio.trim().slice(0, 360);
  if (data.order !== undefined) updates.order = Math.max(0, Math.min(500, Math.round(data.order)));
  if (data.initials !== undefined) updates.initials = data.initials.trim().toUpperCase().slice(0, 4);
  if (data.accentTone !== undefined) updates.accentTone = data.accentTone;

  try {
    await updateDoc(doc(db, path), updates);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteTeamMemberDoc(memberId: string): Promise<void> {
  const path = `team/${memberId}`;
  try {
    await deleteDoc(doc(db, path));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// --- One-Click Admin Seed to Firestore ---

export async function seedDefaultDataToFirestore(): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Admin authentication required.');

  try {
    // Seed events first (must exist before forms due to Master Gate exists() rule)
    const eventBatch = writeBatch(db);
    for (const ev of DEFAULT_EVENTS) {
      const payload: Record<string, unknown> = {
        title: ev.title,
        category: ev.category,
        status: ev.status,
        date: ev.date,
        venue: ev.venue,
        summary: ev.summary,
        description: ev.description,
        featured: ev.featured,
        createdBy: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      if (ev.time) payload.time = ev.time;
      if (ev.coverImage) payload.coverImage = ev.coverImage;
      if (ev.highlights) payload.highlights = ev.highlights;
      if (ev.attendeesCount !== undefined) payload.attendeesCount = ev.attendeesCount;
      eventBatch.set(doc(db, 'events', ev.id), payload);
    }

    for (const member of DEFAULT_TEAM) {
      const memberPayload: Record<string, unknown> = {
        name: member.name,
        post: member.post,
        wing: member.wing,
        department: member.department,
        order: member.order,
        initials: member.initials,
        accentTone: member.accentTone,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      if (member.year) memberPayload.year = member.year;
      if (member.bio) memberPayload.bio = member.bio;
      eventBatch.set(doc(db, 'team', member.id), memberPayload);
    }

    await eventBatch.commit();

    // Seed forms after parent events are committed
    const formBatch = writeBatch(db);
    for (const fm of DEFAULT_FORMS) {
      const formPayload: Record<string, unknown> = {
        eventId: fm.eventId,
        title: fm.title,
        formType: fm.formType,
        isOpen: fm.isOpen,
        fields: fm.fields,
        createdBy: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      if (fm.description) formPayload.description = fm.description;
      if (fm.deadline) formPayload.deadline = fm.deadline;
      if (fm.maxCapacity !== undefined) formPayload.maxCapacity = fm.maxCapacity;
      formBatch.set(doc(db, 'events', fm.eventId, 'forms', fm.id), formPayload);
    }

    await formBatch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'seed');
  }
}
