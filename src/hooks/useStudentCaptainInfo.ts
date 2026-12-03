import { useEffect, useMemo, useState } from 'react';
import {
  ArcadeUser,
  CaptainAssignment,
  SathiCaptain,
  SubAdminRecord,
  fetchAllSubAdmins,
  subscribeToCaptainAssignments,
  subscribeToSathiCaptain,
  subscribeToSathiCaptains,
} from '../lib/firebase';

const INVALID_CAPTAIN_VALUES = new Set([
  '',
  'NOT ASSIGNED',
  'NONE',
  'N/A',
  'NA',
  'DIRECT',
  'UNASSIGNED',
  '-',
]);

export function normalizeCaptainId(val?: string | null): string {
  const cleaned = String(val || '').trim();
  if (!cleaned) return '';
  if (INVALID_CAPTAIN_VALUES.has(cleaned.toUpperCase())) return '';
  return cleaned.toUpperCase();
}

export function formatWhatsAppNumber(rawPhone?: string): string {
  if (!rawPhone) return '';
  let digits = String(rawPhone).trim().replace(/[^0-9]/g, '');
  if (!digits) return '';
  if (digits.startsWith('00')) {
    digits = digits.slice(2);
  }
  if (digits.length === 11 && digits.startsWith('01')) {
    return `88${digits}`;
  }
  if (digits.length === 10 && /^[6-9]/.test(digits)) {
    return `91${digits}`;
  }
  return digits;
}

export interface StudentCaptainInfo {
  studentName: string;
  studentID: string;
  hasAssignedCaptain: boolean;
  captainName: string;
  captainDisplayId: string;
  captainPhotoUrl: string;
  captainWhatsappNumber: string;
}

export function useStudentCaptainInfo(
  studentRecord?: ArcadeUser | null,
  fallbackStudentId?: string,
  fallbackStudentName?: string
): StudentCaptainInfo {
  const [captainDoc, setCaptainDoc] = useState<SathiCaptain | null>(null);
  const [assignments, setAssignments] = useState<CaptainAssignment[]>([]);
  const [allCaptains, setAllCaptains] = useState<SathiCaptain[]>([]);
  const [subAdmins, setSubAdmins] = useState<SubAdminRecord[]>([]);

  const studentName = useMemo(() => {
    return String(studentRecord?.name || fallbackStudentName || 'Student').trim() || 'Student';
  }, [studentRecord?.name, fallbackStudentName]);

  const studentID = useMemo(() => {
    const raw =
      studentRecord?.studentId ||
      (studentRecord as any)?.stuId ||
      fallbackStudentId ||
      'STU-00001';
    return String(raw).trim().toUpperCase();
  }, [studentRecord, fallbackStudentId]);

  useEffect(() => {
    const unsubAssign = subscribeToCaptainAssignments((list) => {
      setAssignments(list || []);
    });
    const unsubCaps = subscribeToSathiCaptains((list) => {
      setAllCaptains(list || []);
    });
    fetchAllSubAdmins()
      .then((list) => setSubAdmins(list || []))
      .catch(() => {});
    return () => {
      unsubAssign();
      unsubCaps();
    };
  }, []);

  const assignedCaptainId = useMemo(() => {
    const fromUser =
      normalizeCaptainId(studentRecord?.assignedCaptainId) ||
      normalizeCaptainId((studentRecord as any)?.assigned_captain_id) ||
      normalizeCaptainId(studentRecord?.sathiCaptainId) ||
      normalizeCaptainId(studentRecord?.captainId);

    if (fromUser) return fromUser;

    if (studentID) {
      const matched = assignments.find(
        (a) => String(a.student_id || '').trim().toUpperCase() === studentID
      );
      if (matched) {
        return normalizeCaptainId(matched.captain_id);
      }
    }

    return '';
  }, [studentRecord, assignments, studentID]);

  useEffect(() => {
    if (!assignedCaptainId) {
      setCaptainDoc(null);
      return;
    }
    const unsub = subscribeToSathiCaptain(assignedCaptainId, (cap) => {
      setCaptainDoc(cap);
    });
    return () => unsub();
  }, [assignedCaptainId]);

  const fallbackCaptainFromList = useMemo(() => {
    if (!assignedCaptainId) return null;
    const alt = assignedCaptainId.replace('-', '');
    return (
      allCaptains.find((c) => {
        const candidates = [c.id, c.captain_id]
          .filter(Boolean)
          .map((x) => String(x).trim().toUpperCase());
        return candidates.includes(assignedCaptainId) || candidates.includes(alt);
      }) || null
    );
  }, [allCaptains, assignedCaptainId]);

  const fallbackSubAdmin = useMemo(() => {
    if (!assignedCaptainId) return null;
    const alt = assignedCaptainId.replace('-', '');
    return (
      subAdmins.find((s) => {
        const candidates = [s.id, s.captainId, s.captain_id, s.studentId, s.autoId]
          .filter(Boolean)
          .map((x) => String(x).trim().toUpperCase());
        return candidates.includes(assignedCaptainId) || candidates.includes(alt);
      }) || null
    );
  }, [subAdmins, assignedCaptainId]);

  const hasAssignedCaptain = Boolean(assignedCaptainId);

  const captainName = hasAssignedCaptain
    ? captainDoc?.name ||
      fallbackCaptainFromList?.name ||
      fallbackSubAdmin?.name ||
      studentRecord?.assignedCaptainName ||
      (studentRecord as any)?.assigned_captain_name ||
      (normalizeCaptainId(studentRecord?.captainName) ? studentRecord?.captainName : '') ||
      assignedCaptainId
    : 'Not Assigned';

  const captainDisplayId = hasAssignedCaptain
    ? captainDoc?.captain_id ||
      fallbackCaptainFromList?.captain_id ||
      fallbackSubAdmin?.captain_id ||
      assignedCaptainId
    : '-';

  const captainPhotoUrl = hasAssignedCaptain
    ? captainDoc?.photoUrl || fallbackCaptainFromList?.photoUrl || ''
    : '';

  const rawPhone = hasAssignedCaptain
    ? captainDoc?.phone || fallbackCaptainFromList?.phone || fallbackSubAdmin?.phone || ''
    : '';

  const captainWhatsappNumber = formatWhatsAppNumber(rawPhone);

  return {
    studentName,
    studentID,
    hasAssignedCaptain,
    captainName,
    captainDisplayId,
    captainPhotoUrl,
    captainWhatsappNumber,
  };
}
