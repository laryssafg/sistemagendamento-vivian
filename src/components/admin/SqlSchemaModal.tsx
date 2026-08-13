import React, { useState } from 'react';
import { Modal } from '../common/Modal';
import { Button } from '../common/Button';
import { Copy, Check, ShieldCheck, Flame } from 'lucide-react';

interface SqlSchemaModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const FIRESTORE_RULES = `rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {

    function isSignedIn() {
      return request.auth != null;
    }

    function getUserData() {
      return get(/databases/$(database)/documents/users/$(request.auth.uid)).data;
    }

    function isAdmin() {
      return isSignedIn() &&
        exists(/databases/$(database)/documents/users/$(request.auth.uid)) &&
        getUserData().role == 'admin' &&
        getUserData().active == true;
    }

    function isOwner(userId) {
      return isSignedIn() && request.auth.uid == userId;
    }

    match /{document=**} {
      allow read, write: if false;
    }

    match /users/{userId} {
      allow read: if isAdmin() || isOwner(userId);
      allow write: if isAdmin();
    }

    match /clients/{clientId} {
      allow read, create, update: if true;
      allow delete: if isAdmin();
    }

    match /procedures/{procedureId} {
      allow read: if true;
      allow write: if isAdmin();
    }

    match /business_hours/{weekday} {
      allow read: if true;
      allow write: if isAdmin();
    }

    match /blocked_dates/{blockedDateId} {
      allow read: if true;
      allow write: if isAdmin();
    }

    match /appointments/{appointmentId} {
      allow read, create, update: if true;
      allow delete: if isAdmin();
    }
  }
}`;

export const SqlSchemaModal: React.FC<SqlSchemaModalProps> = ({ isOpen, onClose }) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(FIRESTORE_RULES);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Firebase Cloud Firestore & Security Rules"
      maxWidth="xl"
    >
      <div className="space-y-4">
        <div className="p-3.5 rounded-2xl bg-[#E8C1C1]/20 border border-[#E8C1C1]/50 flex items-center justify-between text-xs backdrop-blur-md">
          <div className="flex items-center gap-2">
            <Flame className="w-4 h-4 text-amber-600" />
            <span className="font-semibold text-[#5D4037]">Status do Firebase:</span>
          </div>
          <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-bold border border-emerald-200">
            Conectado (Cloud Firestore + Firebase Auth)
          </span>
        </div>

        <p className="text-xs text-[#A68A8A] leading-relaxed">
          O sistema utiliza o Firebase Cloud Firestore como banco de dados NoSQL resiliente e Firebase Authentication para controle de acesso seguro do administrador.
        </p>

        <div className="relative bg-stone-900 text-stone-100 p-4 rounded-2xl overflow-x-auto text-xs font-mono max-h-80 leading-relaxed border border-stone-800">
          <button
            onClick={handleCopy}
            className="absolute top-3 right-3 px-3 py-1.5 rounded-xl bg-stone-800 hover:bg-stone-700 text-stone-200 border border-stone-700 flex items-center gap-1.5 transition-colors"
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-400" />
                <span className="text-emerald-400 font-bold">Copiado!</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" />
                <span>Copiar Firestore Rules</span>
              </>
            )}
          </button>
          <pre>{FIRESTORE_RULES}</pre>
        </div>

        <div className="pt-2 flex justify-end">
          <Button onClick={onClose} variant="secondary">
            Fechar
          </Button>
        </div>
      </div>
    </Modal>
  );
};
