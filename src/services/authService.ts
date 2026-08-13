import { 
  signInWithEmailAndPassword, 
  signOut, 
  onAuthStateChanged, 
  User 
} from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import { auth, db } from '../firebase/config';
import { AdminUser } from '../types';

export const authService = {
  /**
   * Realiza login do administrador com e-mail e senha.
   * Valida estritamente se o documento em users/{uid} existe, se role == 'admin' e active == true.
   */
  async login(email: string, password: string): Promise<AdminUser> {
    const credential = await signInWithEmailAndPassword(auth, email.trim(), password);
    const firebaseUser = credential.user;

    // Buscar documento do usuário em users/{uid}
    const userRef = doc(db, 'users', firebaseUser.uid);
    const userSnap = await getDoc(userRef);

    if (!userSnap.exists()) {
      await signOut(auth);
      throw new Error(
        'Acesso negado: Usuário não possui cadastro na coleção "users". Crie o documento users/' + firebaseUser.uid + ' com role="admin" e active=true.'
      );
    }

    const userData = userSnap.data();

    if (userData.role !== 'admin' || userData.active !== true) {
      await signOut(auth);
      throw new Error(
        'Acesso negado: Conta inativa ou sem privilégios de administrador.'
      );
    }

    return {
      id: firebaseUser.uid,
      uid: firebaseUser.uid,
      email: userData.email || firebaseUser.email || email,
      name: userData.name || 'Administrador',
      role: 'admin',
      active: true,
      createdAt: userData.createdAt ? String(userData.createdAt) : undefined,
    };
  },

  /**
   * Realiza o logout no Firebase Auth
   */
  async logout(): Promise<void> {
    await signOut(auth);
  },

  /**
   * Escuta alterações no estado de autenticação e valida papel no Firestore
   */
  onAuthStateChanged(callback: (user: AdminUser | null) => void) {
    return onAuthStateChanged(auth, async (firebaseUser: User | null) => {
      if (!firebaseUser) {
        callback(null);
        return;
      }

      try {
        const userRef = doc(db, 'users', firebaseUser.uid);
        const userSnap = await getDoc(userRef);

        if (userSnap.exists()) {
          const data = userSnap.data();
          if (data.role === 'admin' && data.active === true) {
            callback({
              id: firebaseUser.uid,
              uid: firebaseUser.uid,
              email: data.email || firebaseUser.email || '',
              name: data.name || 'Administrador',
              role: 'admin',
              active: true,
            });
            return;
          }
        }
        
        // Se não for admin ou se não existir doc em users/{uid}, desconecta
        await signOut(auth);
        callback(null);
      } catch (err) {
        console.error('Erro ao verificar autorização do administrador:', err);
        callback(null);
      }
    });
  },
};

