import { 
  collection, 
  doc, 
  getDocs, 
  setDoc, 
  deleteDoc, 
  query, 
  where,
  serverTimestamp,
  updateDoc
} from 'firebase/firestore';
import { auth, db } from '../firebase/config';
import { 
  BusinessHourDocument, 
  BlockedDateDocument, 
  WeekdayId, 
  TimePeriod 
} from '../types';

const HOURS_COLLECTION = 'business_hours';
const BLOCKED_COLLECTION = 'blocked_dates';

export const WEEKDAYS_ORDER: WeekdayId[] = [
  'monday',
  'tuesday',
  'wednesday',
  'thursday',
  'friday',
  'saturday',
  'sunday',
];

enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export const settingsService = {
  /**
   * Buscar horários de funcionamento por dia da semana.
   * Se um dia ainda não existir no Firestore, retorna o objeto vazio/inativo sem criar dados padrão fictícios no banco.
   */
  async getBusinessHours(): Promise<BusinessHourDocument[]> {
    try {
      const snap = await getDocs(collection(db, HOURS_COLLECTION));
      const docsMap = new Map<string, any>();

      snap.forEach((d) => {
        docsMap.set(d.id, d.data());
      });

      return WEEKDAYS_ORDER.map((weekdayKey) => {
        const raw = docsMap.get(weekdayKey);

        if (raw) {
          return {
            id: weekdayKey,
            weekday: weekdayKey,
            active: Boolean(raw.active),
            periods: Array.isArray(raw.periods) ? raw.periods : [],
            updatedAt: raw.updatedAt ? raw.updatedAt : null,
          };
        }

        // Se não existir no Firestore, inicializa o estado na UI como unconfigured/inativo
        return {
          id: weekdayKey,
          weekday: weekdayKey,
          active: false,
          periods: [],
        };
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, HOURS_COLLECTION);
      return [];
    }
  },

  /**
   * Salva alterações nos horários de funcionamento.
   * Grava somente documentos em business_hours/{weekday}.
   */
  async saveBusinessHours(hours: BusinessHourDocument[]): Promise<void> {
    try {
      for (const item of hours) {
        const docRef = doc(db, HOURS_COLLECTION, item.weekday);
        await setDoc(
          docRef,
          {
            weekday: item.weekday,
            active: item.active,
            periods: item.periods.map((p) => ({
              start: p.start,
              end: p.end,
            })),
            updatedAt: serverTimestamp(),
          },
          { merge: true }
        );
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, HOURS_COLLECTION);
    }
  },

  /**
   * Buscar lista de datas bloqueadas em blocked_dates.
   * Ordena preferencialmente datas futuras primeiro, e passadas depois.
   */
  async getBlockedDates(): Promise<BlockedDateDocument[]> {
    try {
      const snap = await getDocs(collection(db, BLOCKED_COLLECTION));
      const items: BlockedDateDocument[] = snap.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          date: data.date, // YYYY-MM-DD
          allDay: data.allDay ?? true,
          reason: data.reason || '',
          periods: Array.isArray(data.periods) ? data.periods : [],
          createdAt: data.createdAt ? data.createdAt : null,
          updatedAt: data.updatedAt ? data.updatedAt : null,
        };
      });

      // Ordenação: datas de hoje e futuras em ordem crescente; datas passadas em ordem decrescente
      const todayStr = new Date().toISOString().split('T')[0];

      const futureOrToday = items
        .filter((item) => item.date >= todayStr)
        .sort((a, b) => a.date.localeCompare(b.date));

      const past = items
        .filter((item) => item.date < todayStr)
        .sort((a, b) => b.date.localeCompare(a.date));

      return [...futureOrToday, ...past];
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, BLOCKED_COLLECTION);
      return [];
    }
  },

  /**
   * Salva ou atualiza uma data bloqueada no Firestore.
   * Verifica se já existe um documento com a mesma 'date' para evitar duplicados.
   */
  async saveBlockedDate(data: {
    id?: string;
    date: string; // YYYY-MM-DD
    allDay: boolean;
    reason: string;
    periods: TimePeriod[];
  }): Promise<BlockedDateDocument> {
    try {
      // 1. Verificar duplicados por campo 'date'
      const q = query(
        collection(db, BLOCKED_COLLECTION),
        where('date', '==', data.date)
      );
      const snap = await getDocs(q);

      let targetId = data.id;

      // Se houver documento existente para essa data e não for a edição do mesmo doc, usa o ID existente
      snap.forEach((docSnap) => {
        if (!targetId || docSnap.id !== targetId) {
          targetId = docSnap.id;
        }
      });

      const payload = {
        date: data.date,
        allDay: data.allDay,
        reason: data.reason,
        periods: data.allDay
          ? []
          : data.periods.map((p) => ({ start: p.start, end: p.end })),
        updatedAt: serverTimestamp(),
      };

      if (targetId) {
        // Atualiza documento existente
        const docRef = doc(db, BLOCKED_COLLECTION, targetId);
        await updateDoc(docRef, payload);
        return {
          id: targetId,
          ...data,
          periods: data.allDay ? [] : data.periods,
        };
      } else {
        // Cria novo documento
        const newDocRef = doc(collection(db, BLOCKED_COLLECTION));
        await setDoc(newDocRef, {
          ...payload,
          createdAt: serverTimestamp(),
        });

        return {
          id: newDocRef.id,
          ...data,
          periods: data.allDay ? [] : data.periods,
        };
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, BLOCKED_COLLECTION);
      throw error;
    }
  },

  /**
   * Remove uma data bloqueada pelo ID.
   */
  async deleteBlockedDate(id: string): Promise<void> {
    try {
      await deleteDoc(doc(db, BLOCKED_COLLECTION, id));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `${BLOCKED_COLLECTION}/${id}`);
    }
  },

  /**
   * Verifica se uma data específica (YYYY-MM-DD) possui bloqueio.
   */
  async isDateBlocked(dateStr: string): Promise<boolean> {
    try {
      const q = query(
        collection(db, BLOCKED_COLLECTION),
        where('date', '==', dateStr)
      );
      const snap = await getDocs(q);
      return !snap.empty;
    } catch {
      return false;
    }
  },
};
