import { 
  collection, 
  doc, 
  getDoc, 
  getDocs, 
  query, 
  where, 
  limit,
  setDoc, 
  updateDoc,
  deleteDoc,
  serverTimestamp,
  orderBy 
} from 'firebase/firestore';
import { db, auth } from '../firebase/config';
import { Client } from '../types';
import { normalizeCPF, validateCPF } from '../utils/cpf';
import { normalizePhone, validatePhone } from '../utils/phone';

const COLLECTION = 'clients';

enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
  };
}

function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errMessage = error instanceof Error ? error.message : String(error);
  // Preservar mensagens amigáveis de validação de negócio
  if (
    errMessage.includes('Já existe um cliente') ||
    errMessage.includes('CPF inválido') ||
    errMessage.includes('Telefone/WhatsApp inválido') ||
    errMessage.includes('nome do cliente') ||
    errMessage.includes('possui agendamentos') ||
    errMessage.includes('E-mail') ||
    errMessage.includes('nascimento')
  ) {
    throw error;
  }

  const errInfo: FirestoreErrorInfo = {
    error: errMessage,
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

function mapDocToClient(id: string, data: any): Client {
  const name = data.name || data.fullName || data.full_name || '';
  const phone = data.phone || data.whatsapp || '';
  const birthDate = data.birthDate !== undefined ? data.birthDate : (data.birth_date !== undefined ? data.birth_date : null);

  let createdAtStr = new Date().toISOString();
  if (data.createdAt?.toDate) {
    createdAtStr = data.createdAt.toDate().toISOString();
  } else if (typeof data.createdAt === 'string') {
    createdAtStr = data.createdAt;
  } else if (data.created_at) {
    createdAtStr = typeof data.created_at === 'string' ? data.created_at : new Date().toISOString();
  }

  let updatedAtStr = new Date().toISOString();
  if (data.updatedAt?.toDate) {
    updatedAtStr = data.updatedAt.toDate().toISOString();
  } else if (typeof data.updatedAt === 'string') {
    updatedAtStr = data.updatedAt;
  } else if (data.updated_at) {
    updatedAtStr = typeof data.updated_at === 'string' ? data.updated_at : new Date().toISOString();
  }

  return {
    id,
    name,
    cpf: data.cpf || '',
    phone,
    email: data.email || '',
    birthDate: birthDate || null,
    createdAt: createdAtStr,
    updatedAt: updatedAtStr,
    // Aliases para retrocompatibilidade
    full_name: name,
    whatsapp: phone,
    birth_date: birthDate || null,
    created_at: createdAtStr,
    updated_at: updatedAtStr,
  };
}

export const clientService = {
  /**
   * Busca cliente pelo CPF normalizado (apenas números)
   */
  async findByCPF(cpfInput: string): Promise<Client | null> {
    const cpfClean = normalizeCPF(cpfInput);
    if (!cpfClean) return null;

    try {
      const q = query(
        collection(db, COLLECTION), 
        where('cpf', '==', cpfClean),
        limit(1)
      );
      const snap = await getDocs(q);

      if (snap.empty) {
        return null;
      }

      const docSnap = snap.docs[0];
      return mapDocToClient(docSnap.id, docSnap.data());
    } catch (err) {
      handleFirestoreError(err, OperationType.GET, COLLECTION);
      return null;
    }
  },

  /**
   * Busca cliente pelo ID do documento
   */
  async getById(id: string): Promise<Client | null> {
    try {
      const ref = doc(db, COLLECTION, id);
      const snap = await getDoc(ref);

      if (!snap.exists()) return null;

      return mapDocToClient(snap.id, snap.data());
    } catch (err) {
      handleFirestoreError(err, OperationType.GET, `${COLLECTION}/${id}`);
      return null;
    }
  },

  /**
   * Busca todas as clientes (Painel Admin)
   */
  async getAllClients(): Promise<Client[]> {
    try {
      const q = query(collection(db, COLLECTION), orderBy('createdAt', 'desc'));
      let snap;
      try {
        snap = await getDocs(q);
      } catch {
        snap = await getDocs(collection(db, COLLECTION));
      }

      return snap.docs.map((d) => mapDocToClient(d.id, d.data()));
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, COLLECTION);
      return [];
    }
  },

  /**
   * Valida os campos de cadastro/edição de cliente
   */
  validateClientData(data: {
    name: string;
    cpf: string;
    phone: string;
    email?: string;
    birthDate?: string | null;
  }) {
    // 1. Nome
    const cleanName = (data.name || '').trim().replace(/\s+/g, ' ');
    if (!cleanName || cleanName.length < 2) {
      throw new Error('O nome do cliente deve possuir pelo menos 2 caracteres.');
    }

    // 2. CPF
    const cleanCpf = normalizeCPF(data.cpf);
    if (!validateCPF(cleanCpf)) {
      throw new Error('CPF inválido. Por favor, verifique os 11 dígitos informados.');
    }

    // 3. Telefone / WhatsApp
    const cleanPhoneStr = normalizePhone(data.phone);
    if (!validatePhone(cleanPhoneStr)) {
      throw new Error('Telefone/WhatsApp inválido. Informe o DDD e o número completo (10 ou 11 dígitos).');
    }

    // 4. E-mail (opcional)
    const cleanEmail = (data.email || '').trim();
    if (cleanEmail) {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(cleanEmail)) {
        throw new Error('E-mail em formato inválido.');
      }
    }

    // 5. Data de nascimento (opcional)
    let birthDateVal: string | null = null;
    if (data.birthDate) {
      const dateStr = data.birthDate.trim();
      if (dateStr) {
        const parts = dateStr.split('-');
        if (parts.length === 3) {
          const birthObj = new Date(dateStr + 'T00:00:00');
          const today = new Date();
          today.setHours(23, 59, 59, 999);

          if (isNaN(birthObj.getTime())) {
            throw new Error('Data de nascimento inválida.');
          }
          if (birthObj > today) {
            throw new Error('A data de nascimento não pode ser no futuro.');
          }
          birthDateVal = dateStr;
        } else {
          throw new Error('Data de nascimento deve estar no formato YYYY-MM-DD.');
        }
      }
    }

    return {
      name: cleanName,
      cpf: cleanCpf,
      phone: cleanPhoneStr,
      email: cleanEmail,
      birthDate: birthDateVal,
    };
  },

  /**
   * Cria novo cliente no Firestore com regras de unicidade de CPF
   */
  async createClient(rawInput: {
    name?: string;
    full_name?: string;
    cpf: string;
    phone?: string;
    whatsapp?: string;
    email?: string;
    birthDate?: string | null;
    birth_date?: string | null;
  }): Promise<Client> {
    const nameVal = rawInput.name || rawInput.full_name || '';
    const phoneVal = rawInput.phone || rawInput.whatsapp || '';
    const birthVal = rawInput.birthDate !== undefined ? rawInput.birthDate : (rawInput.birth_date !== undefined ? rawInput.birth_date : null);

    const validated = this.validateClientData({
      name: nameVal,
      cpf: rawInput.cpf,
      phone: phoneVal,
      email: rawInput.email,
      birthDate: birthVal,
    });

    // Verificar se já existe cliente com este CPF
    const existing = await this.findByCPF(validated.cpf);
    if (existing) {
      throw new Error('Já existe um cliente cadastrado com este CPF.');
    }

    try {
      const docRef = doc(collection(db, COLLECTION));

      const payload = {
        name: validated.name,
        cpf: validated.cpf,
        phone: validated.phone,
        email: validated.email,
        birthDate: validated.birthDate,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };

      await setDoc(docRef, payload);

      const nowIso = new Date().toISOString();
      return {
        id: docRef.id,
        name: validated.name,
        cpf: validated.cpf,
        phone: validated.phone,
        email: validated.email,
        birthDate: validated.birthDate,
        createdAt: nowIso,
        updatedAt: nowIso,
        full_name: validated.name,
        whatsapp: validated.phone,
        birth_date: validated.birthDate,
        created_at: nowIso,
        updated_at: nowIso,
      };
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, COLLECTION);
      throw err;
    }
  },

  /**
   * Atualiza cliente existente no Firestore com validação e checagem de unicidade
   */
  async updateClient(
    id: string,
    rawInput: {
      name?: string;
      full_name?: string;
      cpf?: string;
      phone?: string;
      whatsapp?: string;
      email?: string;
      birthDate?: string | null;
      birth_date?: string | null;
    }
  ): Promise<void> {
    const current = await this.getById(id);
    if (!current) {
      throw new Error('Cliente não encontrado.');
    }

    const nameVal = rawInput.name !== undefined ? rawInput.name : (rawInput.full_name !== undefined ? rawInput.full_name : current.name);
    const cpfVal = rawInput.cpf !== undefined ? rawInput.cpf : current.cpf;
    const phoneVal = rawInput.phone !== undefined ? rawInput.phone : (rawInput.whatsapp !== undefined ? rawInput.whatsapp : current.phone);
    const emailVal = rawInput.email !== undefined ? rawInput.email : current.email;
    const birthVal = rawInput.birthDate !== undefined ? rawInput.birthDate : (rawInput.birth_date !== undefined ? rawInput.birth_date : current.birthDate);

    const validated = this.validateClientData({
      name: nameVal,
      cpf: cpfVal,
      phone: phoneVal,
      email: emailVal,
      birthDate: birthVal,
    });

    // Se alterou CPF, verificar se o novo CPF pertence a outro cliente
    if (validated.cpf !== current.cpf) {
      const q = query(collection(db, COLLECTION), where('cpf', '==', validated.cpf), limit(1));
      const snap = await getDocs(q);
      if (!snap.empty && snap.docs[0].id !== id) {
        throw new Error('Já existe um cliente cadastrado com este CPF.');
      }
    }

    try {
      const docRef = doc(db, COLLECTION, id);
      const updatePayload = {
        name: validated.name,
        cpf: validated.cpf,
        phone: validated.phone,
        email: validated.email,
        birthDate: validated.birthDate,
        updatedAt: serverTimestamp(),
      };

      await updateDoc(docRef, updatePayload);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `${COLLECTION}/${id}`);
    }
  },

  /**
   * Verifica se o cliente possui agendamentos cadastrados
   */
  async checkClientAppointments(id: string): Promise<boolean> {
    try {
      // Checar por clientId
      const q1 = query(collection(db, 'appointments'), where('clientId', '==', id), limit(1));
      const snap1 = await getDocs(q1);
      if (!snap1.empty) return true;

      // Checar por client_id
      const q2 = query(collection(db, 'appointments'), where('client_id', '==', id), limit(1));
      const snap2 = await getDocs(q2);
      return !snap2.empty;
    } catch (err) {
      console.warn('Erro ao verificar agendamentos do cliente:', err);
      return false;
    }
  },

  /**
   * Exclui cliente se não tiver agendamentos
   */
  async deleteClient(id: string): Promise<void> {
    const hasAppointments = await this.checkClientAppointments(id);
    if (hasAppointments) {
      throw new Error('Este cliente possui agendamentos e não pode ser excluído. Considere manter o cadastro.');
    }

    try {
      const docRef = doc(db, COLLECTION, id);
      await deleteDoc(docRef);
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `${COLLECTION}/${id}`);
    }
  },
};
