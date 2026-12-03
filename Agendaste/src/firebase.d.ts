declare module 'firebase/app' {
  export class FirebaseError extends Error {
    readonly code: string;
    readonly customData?: Record<string, unknown>;
  }
  export function initializeApp(options: Record<string, any>, name?: string): any;
}

declare module 'firebase/auth' {
  export interface User {
    uid: string;
    email: string | null;
    displayName: string | null;
  }

  export interface UserCredential {
    user: User;
  }

  export interface Auth {
    currentUser: User | null;
    authStateReady(): Promise<void>;
     languageCode: string | null;
  }

  export function getAuth(app?: any): Auth;
  export function signInWithEmailAndPassword(auth: Auth, email: string, password: string): Promise<UserCredential>;
  export function createUserWithEmailAndPassword(auth: Auth, email: string, password: string): Promise<UserCredential>;
  export function deleteUser(user: User): Promise<void>;
  export function signOut(auth: Auth): Promise<void>;
  export function signInAnonymously(auth: Auth): Promise<UserCredential>;
  export function onAuthStateChanged(auth: Auth, nextOrObserver: (user: User | null) => void): () => void;
  export function sendPasswordResetEmail( auth: object, email: string ): Promise<void>;

  export interface AuthCredential {}

  export class EmailAuthProvider {
    static credential(
      email: string,
      password: string
    ): AuthCredential;
  }

  // Verificar novamente a senha atual
  export function reauthenticateWithCredential(user: User,credential: AuthCredential): Promise<UserCredential>;

  // Alterar senha do usuário autenticado
  export function updatePassword(user: User,newPassword: string): Promise<void>;
  
}


declare module 'firebase/firestore' {
  export interface DocumentData {
    [field: string]: any;
  }

  export interface DocumentSnapshot {
    id: string;
    exists(): boolean;
    data(): DocumentData;
  }

  export interface QueryDocumentSnapshot {
    id: string;
    exists(): boolean;
    data(): DocumentData;
  }

  export interface QuerySnapshot {
    docs: QueryDocumentSnapshot[];
    empty: boolean;
    size: number;
  }

  export interface Transaction {
    get(documentRef: any): Promise<DocumentSnapshot>;
    set(documentRef: any, data: DocumentData, options?: any): Transaction;
    update(documentRef: any, data: DocumentData): Transaction;
    delete(documentRef: any): Transaction;
  }

  export function getFirestore(app?: any): any;
  export function collection(firestore: any, ...pathSegments: string[]): any;
  export function doc(firestore: any, ...pathSegments: string[]): any;
  export function getDoc(reference: any): Promise<DocumentSnapshot>;
  export function getDocs(query: any): Promise<QuerySnapshot>;
  export function setDoc(reference: any, data: DocumentData, options?: any): Promise<void>;
  export function updateDoc(reference: any, data: DocumentData): Promise<void>;
  export function addDoc(reference: any, data: DocumentData): Promise<any>;
  export function deleteDoc(reference: any): Promise<void>;
  export function query(collection: any, ...queryConstraints: any[]): any;
  export function where(fieldPath: string, opStr: any, value: any): any;
  export function orderBy(fieldPath: string, directionStr?: 'asc' | 'desc'): any;
  export function collectionGroup(firestore: any, collectionId: string): any;
  export function runTransaction<T = any>(
    firestore: any,
    updateFunction: (transaction: Transaction) => Promise<T>
  ): Promise<T>;
  export function serverTimestamp(): any;
  export function arrayUnion(...elements: any[]): any;
  
}
