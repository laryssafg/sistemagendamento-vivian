import { 
  collection, 
  doc, 
  getDoc, 
  getDocs, 
  addDoc,
  updateDoc, 
  deleteDoc,
  query,
  where,
  serverTimestamp 
} from 'firebase/firestore';
import { db } from '../firebase/config';
import { Procedure } from '../types';

const COLLECTION = 'procedures';

export const procedureService = {
  /**
   * Busca todos os procedimentos cadastrados na collection 'procedures'
   */
  async getAll(activeOnly = false): Promise<Procedure[]> {
    try {
      const colRef = collection(db, COLLECTION);
      const snap = await getDocs(colRef);
      const list: Procedure[] = [];

      snap.forEach((d) => {
        const data = d.data();
        const active = data.active ?? true;

        if (activeOnly && !active) {
          return;
        }

        const createdAt = data.createdAt?.toDate 
          ? data.createdAt.toDate().toISOString() 
          : (data.createdAt || data.created_at || new Date().toISOString());

        const updatedAt = data.updatedAt?.toDate 
          ? data.updatedAt.toDate().toISOString() 
          : (data.updatedAt || data.updated_at || new Date().toISOString());

        list.push({
          id: d.id,
          name: data.name || '',
          description: data.description || '',
          duration_minutes: Number(data.durationMinutes ?? data.duration_minutes ?? 0),
          price: Number(data.price ?? 0),
          active: active,
          image_url: data.imageUrl || data.image_url || '',
          created_at: createdAt,
          updated_at: updatedAt,
        });
      });

      // Ordena alfabeticamente por nome
      list.sort((a, b) => a.name.localeCompare(b.name));

      return list;
    } catch (err) {
      console.error('Erro ao buscar procedimentos do Firestore:', err);
      return [];
    }
  },

  /**
   * Busca procedimento individual por ID no Firestore
   */
  async getById(id: string): Promise<Procedure | null> {
    try {
      const docRef = doc(db, COLLECTION, id);
      const snap = await getDoc(docRef);

      if (snap.exists()) {
        const data = snap.data();
        const createdAt = data.createdAt?.toDate 
          ? data.createdAt.toDate().toISOString() 
          : (data.createdAt || data.created_at || new Date().toISOString());

        const updatedAt = data.updatedAt?.toDate 
          ? data.updatedAt.toDate().toISOString() 
          : (data.updatedAt || data.updated_at || new Date().toISOString());

        return {
          id: snap.id,
          name: data.name || '',
          description: data.description || '',
          duration_minutes: Number(data.durationMinutes ?? data.duration_minutes ?? 0),
          price: Number(data.price ?? 0),
          active: data.active ?? true,
          image_url: data.imageUrl || data.image_url || '',
          created_at: createdAt,
          updated_at: updatedAt,
        };
      }
      return null;
    } catch (err) {
      console.error('Erro ao buscar procedimento por ID:', err);
      return null;
    }
  },

  /**
   * Criar novo procedimento na collection 'procedures'
   */
  async create(data: {
    name: string;
    description?: string;
    durationMinutes: number;
    price: number;
    active?: boolean;
    imageUrl?: string;
  }): Promise<Procedure> {
    const colRef = collection(db, COLLECTION);
    
    const payload = {
      name: data.name.trim(),
      description: data.description ? data.description.trim() : '',
      durationMinutes: Number(data.durationMinutes),
      duration_minutes: Number(data.durationMinutes),
      price: Number(data.price),
      active: data.active ?? true,
      imageUrl: data.imageUrl ? data.imageUrl.trim() : '',
      image_url: data.imageUrl ? data.imageUrl.trim() : '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    const docRef = await addDoc(colRef, payload);

    return {
      id: docRef.id,
      name: payload.name,
      description: payload.description,
      duration_minutes: payload.durationMinutes,
      price: payload.price,
      active: payload.active,
      image_url: payload.imageUrl,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
  },

  /**
   * Editar procedimento existente na collection 'procedures'
   */
  async update(id: string, data: {
    name?: string;
    description?: string;
    durationMinutes?: number;
    price?: number;
    active?: boolean;
    imageUrl?: string;
  }): Promise<void> {
    const docRef = doc(db, COLLECTION, id);

    const updatePayload: Record<string, any> = {
      updatedAt: serverTimestamp(),
    };

    if (data.name !== undefined) updatePayload.name = data.name.trim();
    if (data.description !== undefined) updatePayload.description = data.description.trim();
    if (data.durationMinutes !== undefined) {
      updatePayload.durationMinutes = Number(data.durationMinutes);
      updatePayload.duration_minutes = Number(data.durationMinutes);
    }
    if (data.price !== undefined) updatePayload.price = Number(data.price);
    if (data.active !== undefined) updatePayload.active = Boolean(data.active);
    if (data.imageUrl !== undefined) {
      updatePayload.imageUrl = data.imageUrl.trim();
      updatePayload.image_url = data.imageUrl.trim();
    }

    await updateDoc(docRef, updatePayload);
  },

  /**
   * Alternar status ativo/inativo mantendo o histórico
   */
  async toggleActive(id: string, active: boolean): Promise<void> {
    await this.update(id, { active });
  },

  /**
   * Excluir procedimento (verifica primeiro se existem agendamentos vinculados)
   */
  async delete(id: string): Promise<void> {
    const appColRef = collection(db, 'appointments');

    try {
      const q1 = query(appColRef, where('procedure_id', '==', id));
      const snap1 = await getDocs(q1);

      if (!snap1.empty) {
        throw new Error(
          'Não é possível excluir este procedimento pois existem agendamentos vinculados a ele. Para impedir novos agendamentos, desative o procedimento.'
        );
      }

      const q2 = query(appColRef, where('procedureId', '==', id));
      const snap2 = await getDocs(q2);

      if (!snap2.empty) {
        throw new Error(
          'Não é possível excluir este procedimento pois existem agendamentos vinculados a ele. Para impedir novos agendamentos, desative o procedimento.'
        );
      }
    } catch (err: any) {
      if (err.message && err.message.includes('não é possível excluir')) {
        throw err;
      }
      // Se der erro de índice ou leitura de permissão de appointments, prossegue com cautela
    }

    const docRef = doc(db, COLLECTION, id);
    await deleteDoc(docRef);
  },
};

