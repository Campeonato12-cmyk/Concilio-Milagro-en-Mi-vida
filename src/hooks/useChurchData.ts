import { useEffect, useState } from 'react';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import {
  clampNum,
  clampStr,
  DATE_REGEX,
  FIELD_LIMITS,
  type ActivityCategory,
  type ActivityStatus,
  type AgeGroup,
  type ChurchActivity,
  type FirstServiceType,
  type Followup,
  type FollowupType,
  type Visitor,
  type VisitorStatus,
  type WorshipDayType,
  type WorshipService,
} from '../types/church';
import { getTodayLocalStr } from '../utils/reminders';

export interface VisitorInput {
  fullName: string;
  phone: string;
  email: string;
  ageGroup: AgeGroup;
  firstVisitDate: string;
  firstServiceType: FirstServiceType;
  invitedBy: string;
  assignedLeader: string;
  prayerRequest: string;
  status: VisitorStatus;
  nextReminderDate: string;
}

export interface FollowupInput {
  visitor: Visitor;
  date: string;
  type: FollowupType;
  attendedService: boolean;
  leaderName: string;
  notes: string;
  newStatus?: VisitorStatus;
  nextReminderDate: string;
}

export interface ServiceInput {
  date: string;
  dayType: WorshipDayType;
  title: string;
  preacher: string;
  totalAttendance: number;
  leadersCount: number;
  firstTimeVisitorsCount: number;
  offeringAmount: number;
  titheAmount: number;
  notes: string;
}

export interface ActivityInput {
  date: string;
  time: string;
  category: ActivityCategory;
  title: string;
  responsibleLeader: string;
  location: string;
  status: ActivityStatus;
  expectedAttendance: number;
  actualAttendance: number;
  leadersPresent: number;
  specialOffering: number;
  notes: string;
}

function validDateOrToday(val: string): string {
  return DATE_REGEX.test(val) ? val : getTodayLocalStr();
}

function validOptionalDate(val: string): string {
  const trimmed = val.trim();
  return DATE_REGEX.test(trimmed) ? trimmed : '';
}

export function useChurchData(authReady: boolean, uid: string | undefined) {
  const [visitors, setVisitors] = useState<Visitor[]>([]);
  const [followups, setFollowups] = useState<Followup[]>([]);
  const [services, setServices] = useState<WorshipService[]>([]);
  const [activities, setActivities] = useState<ChurchActivity[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!authReady || !uid) {
      setVisitors([]);
      setFollowups([]);
      setServices([]);
      setActivities([]);
      setLoading(!authReady);
      return;
    }

    setLoading(true);
    let settledCount = 0;
    const markSettled = () => {
      settledCount += 1;
      if (settledCount >= 4) {
        setLoading(false);
      }
    };

    const unsubVisitors = onSnapshot(
      query(collection(db, 'visitors'), where('ownerId', '==', uid), limit(300)),
      (snap) => {
        const list = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Visitor, 'id'>) }));
        list.sort((a, b) => b.firstVisitDate.localeCompare(a.firstVisitDate));
        setVisitors(list);
        markSettled();
      },
      (err) => {
        handleFirestoreError(err, OperationType.LIST, 'visitors');
      },
    );

    const unsubFollowups = onSnapshot(
      query(collection(db, 'followups'), where('ownerId', '==', uid), limit(500)),
      (snap) => {
        const list = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Followup, 'id'>) }));
        list.sort((a, b) => b.date.localeCompare(a.date));
        setFollowups(list);
        markSettled();
      },
      (err) => {
        handleFirestoreError(err, OperationType.LIST, 'followups');
      },
    );

    const unsubServices = onSnapshot(
      query(collection(db, 'services'), where('ownerId', '==', uid), limit(250)),
      (snap) => {
        const list = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<WorshipService, 'id'>),
        }));
        list.sort((a, b) => b.date.localeCompare(a.date));
        setServices(list);
        markSettled();
      },
      (err) => {
        handleFirestoreError(err, OperationType.LIST, 'services');
      },
    );

    const unsubActivities = onSnapshot(
      query(collection(db, 'activities'), where('ownerId', '==', uid), limit(250)),
      (snap) => {
        const list = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<ChurchActivity, 'id'>),
        }));
        list.sort((a, b) => a.date.localeCompare(b.date));
        setActivities(list);
        markSettled();
      },
      (err) => {
        handleFirestoreError(err, OperationType.LIST, 'activities');
      },
    );

    return () => {
      unsubVisitors();
      unsubFollowups();
      unsubServices();
      unsubActivities();
    };
  }, [authReady, uid]);

  const addVisitor = async (input: VisitorInput) => {
    if (!uid) return;
    const visitDate = validDateOrToday(input.firstVisitDate);
    const payload = {
      ownerId: uid,
      fullName: clampStr(input.fullName, FIELD_LIMITS.fullName) || 'Visitante',
      phone: clampStr(input.phone, FIELD_LIMITS.phone),
      email: clampStr(input.email, FIELD_LIMITS.email),
      ageGroup: input.ageGroup,
      firstVisitDate: visitDate,
      firstServiceType: input.firstServiceType,
      invitedBy: clampStr(input.invitedBy, FIELD_LIMITS.invitedBy),
      assignedLeader: clampStr(input.assignedLeader, FIELD_LIMITS.assignedLeader),
      prayerRequest: clampStr(input.prayerRequest, FIELD_LIMITS.prayerRequest),
      status: input.status,
      visitsCount: 1,
      lastVisitDate: visitDate,
      nextReminderDate: validOptionalDate(input.nextReminderDate),
      reminderDismissedAt: '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    try {
      await addDoc(collection(db, 'visitors'), payload);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'visitors');
    }
  };

  const updateVisitor = async (visitorId: string, input: VisitorInput) => {
    if (!uid) return;
    const path = `visitors/${visitorId}`;
    try {
      await updateDoc(doc(db, 'visitors', visitorId), {
        fullName: clampStr(input.fullName, FIELD_LIMITS.fullName) || 'Visitante',
        phone: clampStr(input.phone, FIELD_LIMITS.phone),
        email: clampStr(input.email, FIELD_LIMITS.email),
        ageGroup: input.ageGroup,
        firstVisitDate: validDateOrToday(input.firstVisitDate),
        firstServiceType: input.firstServiceType,
        invitedBy: clampStr(input.invitedBy, FIELD_LIMITS.invitedBy),
        assignedLeader: clampStr(input.assignedLeader, FIELD_LIMITS.assignedLeader),
        prayerRequest: clampStr(input.prayerRequest, FIELD_LIMITS.prayerRequest),
        status: input.status,
        nextReminderDate: validOptionalDate(input.nextReminderDate),
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  };

  const deleteVisitor = async (visitorId: string) => {
    if (!uid) return;
    const path = `visitors/${visitorId}`;
    try {
      await deleteDoc(doc(db, 'visitors', visitorId));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, path);
    }
  };

  const recordFollowup = async (input: FollowupInput) => {
    if (!uid) return;
    const dateStr = validDateOrToday(input.date);
    const visitorRef = doc(db, 'visitors', input.visitor.id);
    const followupRef = doc(collection(db, 'followups'));
    const batch = writeBatch(db);

    const newVisitsCount = input.attendedService
      ? input.visitor.visitsCount + 1
      : input.visitor.visitsCount;
    const newLastVisit =
      input.attendedService && dateStr > input.visitor.lastVisitDate
        ? dateStr
        : input.visitor.lastVisitDate;

    const resolvedStatus: VisitorStatus =
      input.newStatus ??
      (input.visitor.status === 'Nuevo' ? 'En Seguimiento' : input.visitor.status);

    batch.set(followupRef, {
      ownerId: uid,
      visitorId: input.visitor.id,
      date: dateStr,
      type: input.type,
      attendedService: input.attendedService,
      leaderName: clampStr(input.leaderName, FIELD_LIMITS.leaderName),
      notes: clampStr(input.notes, FIELD_LIMITS.notes),
      createdAt: serverTimestamp(),
    });

    batch.update(visitorRef, {
      visitsCount: newVisitsCount,
      lastVisitDate: newLastVisit,
      status: resolvedStatus,
      nextReminderDate: validOptionalDate(input.nextReminderDate),
      reminderDismissedAt: getTodayLocalStr(),
      updatedAt: serverTimestamp(),
    });

    try {
      await batch.commit();
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `followups/${followupRef.id}`);
    }
  };

  const dismissVisitorReminder = async (visitorId: string, nextReminderDate = '') => {
    if (!uid) return;
    const path = `visitors/${visitorId}`;
    try {
      await updateDoc(doc(db, 'visitors', visitorId), {
        reminderDismissedAt: getTodayLocalStr(),
        nextReminderDate: validOptionalDate(nextReminderDate),
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  };

  const updateVisitorStatus = async (visitorId: string, status: VisitorStatus) => {
    if (!uid) return;
    const path = `visitors/${visitorId}`;
    try {
      await updateDoc(doc(db, 'visitors', visitorId), {
        status,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  };

  const addService = async (input: ServiceInput) => {
    if (!uid) return;
    const dateStr = validDateOrToday(input.date);
    try {
      await addDoc(collection(db, 'services'), {
        ownerId: uid,
        date: dateStr,
        monthKey: dateStr.slice(0, 7),
        dayType: input.dayType,
        title:
          clampStr(input.title, FIELD_LIMITS.serviceTitle) || `Culto de ${input.dayType}`,
        preacher: clampStr(input.preacher, FIELD_LIMITS.preacher),
        totalAttendance: clampNum(Math.round(input.totalAttendance)),
        leadersCount: clampNum(Math.round(input.leadersCount)),
        firstTimeVisitorsCount: clampNum(Math.round(input.firstTimeVisitorsCount)),
        offeringAmount: clampNum(Number(input.offeringAmount)),
        titheAmount: clampNum(Number(input.titheAmount)),
        notes: clampStr(input.notes, FIELD_LIMITS.notes),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'services');
    }
  };

  const updateService = async (serviceId: string, input: ServiceInput) => {
    if (!uid) return;
    const dateStr = validDateOrToday(input.date);
    const path = `services/${serviceId}`;
    try {
      await updateDoc(doc(db, 'services', serviceId), {
        date: dateStr,
        monthKey: dateStr.slice(0, 7),
        dayType: input.dayType,
        title:
          clampStr(input.title, FIELD_LIMITS.serviceTitle) || `Culto de ${input.dayType}`,
        preacher: clampStr(input.preacher, FIELD_LIMITS.preacher),
        totalAttendance: clampNum(Math.round(input.totalAttendance)),
        leadersCount: clampNum(Math.round(input.leadersCount)),
        firstTimeVisitorsCount: clampNum(Math.round(input.firstTimeVisitorsCount)),
        offeringAmount: clampNum(Number(input.offeringAmount)),
        titheAmount: clampNum(Number(input.titheAmount)),
        notes: clampStr(input.notes, FIELD_LIMITS.notes),
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  };

  const deleteService = async (serviceId: string) => {
    if (!uid) return;
    const path = `services/${serviceId}`;
    try {
      await deleteDoc(doc(db, 'services', serviceId));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, path);
    }
  };

  const addActivity = async (input: ActivityInput) => {
    if (!uid) return;
    const dateStr = validDateOrToday(input.date);
    try {
      await addDoc(collection(db, 'activities'), {
        ownerId: uid,
        date: dateStr,
        time: clampStr(input.time, FIELD_LIMITS.time),
        monthKey: dateStr.slice(0, 7),
        category: input.category,
        title: clampStr(input.title, FIELD_LIMITS.activityTitle) || 'Actividad de Iglesia',
        responsibleLeader: clampStr(input.responsibleLeader, FIELD_LIMITS.responsibleLeader),
        location: clampStr(input.location, FIELD_LIMITS.location),
        status: input.status,
        expectedAttendance: clampNum(Math.round(input.expectedAttendance)),
        actualAttendance: clampNum(Math.round(input.actualAttendance)),
        leadersPresent: clampNum(Math.round(input.leadersPresent)),
        specialOffering: clampNum(Number(input.specialOffering)),
        notes: clampStr(input.notes, FIELD_LIMITS.notes),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'activities');
    }
  };

  const updateActivity = async (activityId: string, input: ActivityInput) => {
    if (!uid) return;
    const dateStr = validDateOrToday(input.date);
    const path = `activities/${activityId}`;
    try {
      await updateDoc(doc(db, 'activities', activityId), {
        date: dateStr,
        time: clampStr(input.time, FIELD_LIMITS.time),
        monthKey: dateStr.slice(0, 7),
        category: input.category,
        title: clampStr(input.title, FIELD_LIMITS.activityTitle) || 'Actividad de Iglesia',
        responsibleLeader: clampStr(input.responsibleLeader, FIELD_LIMITS.responsibleLeader),
        location: clampStr(input.location, FIELD_LIMITS.location),
        status: input.status,
        expectedAttendance: clampNum(Math.round(input.expectedAttendance)),
        notes: clampStr(input.notes, FIELD_LIMITS.notes),
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  };

  const completeActivity = async (
    activityId: string,
    status: ActivityStatus,
    actualAttendance: number,
    leadersPresent: number,
    specialOffering: number,
    notes: string,
  ) => {
    if (!uid) return;
    const path = `activities/${activityId}`;
    try {
      await updateDoc(doc(db, 'activities', activityId), {
        status,
        actualAttendance: clampNum(Math.round(actualAttendance)),
        leadersPresent: clampNum(Math.round(leadersPresent)),
        specialOffering: clampNum(Number(specialOffering)),
        notes: clampStr(notes, FIELD_LIMITS.notes),
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  };

  const deleteActivity = async (activityId: string) => {
    if (!uid) return;
    const path = `activities/${activityId}`;
    try {
      await deleteDoc(doc(db, 'activities', activityId));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, path);
    }
  };

  return {
    visitors,
    followups,
    services,
    activities,
    loading,
    addVisitor,
    updateVisitor,
    deleteVisitor,
    recordFollowup,
    dismissVisitorReminder,
    updateVisitorStatus,
    addService,
    updateService,
    deleteService,
    addActivity,
    updateActivity,
    completeActivity,
    deleteActivity,
  };
}
