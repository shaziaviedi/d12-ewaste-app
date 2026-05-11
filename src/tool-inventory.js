/** @param {unknown} tool */
export function getStockTotal(tool) {
  const raw = tool && typeof tool === 'object' ? tool.stockQuantity ?? tool.inventoryTotal : 1;
  const n = Number(raw);
  if (!Number.isFinite(n)) return 1;
  return Math.min(9999, Math.max(1, Math.floor(n)));
}

/**
 * Units currently associated with the active checkout on this row.
 * @param {unknown} tool
 */
export function getOutQuantity(tool) {
  if (!tool || typeof tool !== 'object') return 0;
  const meta = tool.checkedOutMeta;
  if (!meta || typeof meta !== 'object') return 0;
  if (tool.status !== 'checked_out') return 0;
  const q = Number(meta.quantity);
  if (Number.isFinite(q) && q >= 1) return Math.min(q, getStockTotal(tool));
  return 1;
}

/** Units on shelf for this inventory row. */
export function getShelfQuantity(tool) {
  return Math.max(0, getStockTotal(tool) - getOutQuantity(tool));
}

/** True when nothing is checked out on this row (full pool available for checkout). */
export function isFullyAvailable(tool) {
  return getOutQuantity(tool) === 0;
}

export function normalizeStudentId(value) {
  return String(value ?? '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '');
}

export function studentIdsMatch(entered, onRecord) {
  const a = normalizeStudentId(entered);
  const b = normalizeStudentId(onRecord);
  if (!a || !b) return false;
  return a === b;
}

export function normalizePhoneDigits(value) {
  return String(value ?? '').replace(/\D/g, '');
}

export function phonesMatchDigits(enteredRaw, storedDigits) {
  const a = normalizePhoneDigits(enteredRaw);
  const b = normalizePhoneDigits(storedDigits);
  if (a.length < 10 || b.length < 10) return false;
  return a === b;
}

/**
 * @param {object} tool
 * @param {string} enteredStudentId
 * @param {string} enteredPhoneRaw
 */
export function verifyReturnIdentity(tool, enteredStudentId, enteredPhoneRaw) {
  const meta = tool.checkedOutMeta;
  if (!meta || typeof meta !== 'object') {
    return { ok: false, message: 'No checkout record on file.' };
  }

  const sidRecord = String(meta.studentId ?? '').trim();
  const phoneRecord = String(meta.phone ?? '').trim();
  const hasSid = sidRecord.length > 0;
  const hasPhone = phoneRecord.length >= 10;

  if (!hasSid && !hasPhone) {
    return {
      ok: true,
      verifierType: 'legacy_unverified',
      weak: true,
    };
  }

  const enteredSid = enteredStudentId.trim();
  const enteredPhone = enteredPhoneRaw.trim();

  if (!enteredSid && !enteredPhone) {
    return {
      ok: false,
      message: 'Enter the school ID or phone number from checkout to verify who is returning.',
    };
  }

  if (hasSid && hasPhone) {
    const sidOk = studentIdsMatch(enteredSid, sidRecord);
    const phoneOk = phonesMatchDigits(enteredPhone, phoneRecord);
    if (sidOk) return { ok: true, verifierType: 'student_id' };
    if (phoneOk) return { ok: true, verifierType: 'phone' };
    return {
      ok: false,
      message: 'School ID and phone do not match this checkout.',
    };
  }
  if (hasSid) {
    if (studentIdsMatch(enteredSid, sidRecord)) return { ok: true, verifierType: 'student_id' };
    return { ok: false, message: 'School ID does not match checkout.' };
  }
  if (phonesMatchDigits(enteredPhone, phoneRecord)) return { ok: true, verifierType: 'phone' };
  return { ok: false, message: 'Phone number does not match checkout.' };
}
