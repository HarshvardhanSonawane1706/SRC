import { RegistrationForm, StudentRegistration } from '../types';

export interface SheetMetadata {
  spreadsheetId: string;
  title: string;
  spreadsheetUrl: string;
  tabs: string[];
}

export function extractSpreadsheetId(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed) return null;
  const urlMatch = trimmed.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
  if (urlMatch && urlMatch[1]) {
    return urlMatch[1];
  }
  if (/^[a-zA-Z0-9-_]{20,}$/.test(trimmed)) {
    return trimmed;
  }
  return null;
}

export function buildSheetHeaders(form: RegistrationForm): string[] {
  const baseHeaders = [
    'Submission ID',
    'Submitted At',
    'Student Name',
    'Email',
    'Phone',
    'Department',
    'Year',
    'Roll Number',
    'Status',
  ];
  const customHeaders = form.fields.map((f) => f.label);
  return [...baseHeaders, ...customHeaders];
}

export function registrationToRow(
  reg: StudentRegistration,
  form: RegistrationForm
): string[] {
  let submittedAt = '';
  if (reg.createdAt && typeof (reg.createdAt as { toDate?: () => Date }).toDate === 'function') {
    submittedAt = (reg.createdAt as { toDate: () => Date }).toDate().toISOString();
  } else if (typeof reg.createdAt === 'string') {
    submittedAt = reg.createdAt;
  } else {
    submittedAt = new Date().toISOString();
  }

  const baseValues = [
    reg.id,
    submittedAt,
    reg.studentName,
    reg.email,
    reg.phone,
    reg.department,
    reg.year,
    reg.rollNumber,
    reg.status,
  ];

  const customValues = form.fields.map((field) => {
    const val = reg.answers?.[field.id];
    if (typeof val === 'boolean') return val ? 'Yes' : 'No';
    return val !== undefined && val !== null ? String(val) : '';
  });

  return [...baseValues, ...customValues];
}

export async function getSpreadsheetMetadata(
  spreadsheetId: string,
  accessToken: string
): Promise<SheetMetadata> {
  const res = await fetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(
      spreadsheetId
    )}?fields=spreadsheetId,spreadsheetUrl,properties.title,sheets.properties.title`,
    {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    }
  );

  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(
      body?.error?.message || `Unable to access Google Sheet (HTTP ${res.status}).`
    );
  }

  const data = await res.json();
  const tabs: string[] = (data.sheets || [])
    .map((s: { properties?: { title?: string } }) => s.properties?.title)
    .filter(Boolean);

  return {
    spreadsheetId: data.spreadsheetId,
    title: data.properties?.title || 'Untitled Spreadsheet',
    spreadsheetUrl:
      data.spreadsheetUrl ||
      `https://docs.google.com/spreadsheets/d/${data.spreadsheetId}/edit`,
    tabs: tabs.length > 0 ? tabs : ['Registrations'],
  };
}

export async function createRegistrationSpreadsheet(
  eventTitle: string,
  form: RegistrationForm,
  accessToken: string
): Promise<SheetMetadata> {
  const sheetTabTitle = 'Registrations';
  const spreadsheetTitle = `JIT SRC — ${eventTitle.slice(0, 45)} — ${form.title.slice(0, 40)}`;

  const createRes = await fetch('https://sheets.googleapis.com/v4/spreadsheets', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      properties: { title: spreadsheetTitle },
      sheets: [{ properties: { title: sheetTabTitle } }],
    }),
  });

  if (!createRes.ok) {
    const errBody = await createRes.json().catch(() => ({}));
    throw new Error(
      errBody?.error?.message ||
        `Failed to create Google Sheet (HTTP ${createRes.status}).`
    );
  }

  const created = await createRes.json();
  const spreadsheetId: string = created.spreadsheetId;
  const spreadsheetUrl: string =
    created.spreadsheetUrl ||
    `https://docs.google.com/spreadsheets/d/${spreadsheetId}/edit`;

  const headers = buildSheetHeaders(form);
  const range = `'${sheetTabTitle.replace(/'/g, "''")}'!A1`;

  await fetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(
      spreadsheetId
    )}/values/${encodeURIComponent(range)}?valueInputOption=USER_ENTERED`,
    {
      method: 'PUT',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        values: [headers],
      }),
    }
  );

  return {
    spreadsheetId,
    title: spreadsheetTitle,
    spreadsheetUrl,
    tabs: [sheetTabTitle],
  };
}

export async function appendRegistrationsToSheet(
  spreadsheetId: string,
  tabName: string,
  form: RegistrationForm,
  registrations: StudentRegistration[],
  accessToken: string
): Promise<{ updatedRows: number }> {
  if (registrations.length === 0) {
    return { updatedRows: 0 };
  }

  const safeTab = `'${tabName.replace(/'/g, "''")}'`;

  // Check if header row already exists
  const headerCheckRes = await fetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(
      spreadsheetId
    )}/values/${encodeURIComponent(`${safeTab}!A1:A1`)}`,
    {
      headers: { Authorization: `Bearer ${accessToken}` },
    }
  );

  const valuesToAppend: string[][] = [];
  if (headerCheckRes.ok) {
    const headerData = await headerCheckRes.json();
    if (!headerData.values || headerData.values.length === 0) {
      valuesToAppend.push(buildSheetHeaders(form));
    }
  }

  for (const reg of registrations) {
    valuesToAppend.push(registrationToRow(reg, form));
  }

  const appendRes = await fetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(
      spreadsheetId
    )}/values/${encodeURIComponent(`${safeTab}!A1`)}:append?valueInputOption=USER_ENTERED&insertDataOption=INSERT_ROWS`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        values: valuesToAppend,
      }),
    }
  );

  if (!appendRes.ok) {
    const errBody = await appendRes.json().catch(() => ({}));
    throw new Error(
      errBody?.error?.message ||
        `Failed to append registrations to Google Sheets (HTTP ${appendRes.status}).`
    );
  }

  const result = await appendRes.json();
  return {
    updatedRows: result?.updates?.updatedRows ?? registrations.length,
  };
}

export const APPS_SCRIPT_TEMPLATE = `function doPost(e) {
  var sheet = SpreadsheetApp.getActiveSpreadsheet().getActiveSheet();
  var payload = JSON.parse(e.postData.contents);
  if (sheet.getLastRow() === 0 && payload.headers) {
    sheet.appendRow(payload.headers);
  }
  sheet.appendRow(payload.row);
  return ContentService.createTextOutput(JSON.stringify({ status: "ok" }))
    .setMimeType(ContentService.MimeType.JSON);
}`;
