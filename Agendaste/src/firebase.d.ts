declare module 'firebase/app' {
  export class FirebaseError extends Error {
    readonly code: string;
    readonly customData?: Record<string, unknown>;
  }
  export function initializeApp(options: any, name?: string): any;
}

declare module 'firebase/auth' {
  export function getAuth(app?: any): any;
  export function signInWithEmailAndPassword(auth: any, email: string, password: string): Promise<any>;
  export function createUserWithEmailAndPassword(auth: any, email: string, password: string): Promise<any>;
  export function deleteUser(user: any): Promise<void>;
  export function signOut(auth: any): Promise<void>;
  export function signInAnonymously(auth: any): Promise<any>;
}

declare module 'firebase/firestore' {
  export function getFirestore(app?: any): any;
  export function collection(firestore: any, ...pathSegments: string[]): any;
  export function doc(firestore: any, ...pathSegments: string[]): any;
  export function getDoc(reference: any): Promise<any>;
  export function getDocs(query: any): Promise<any>;
  export function setDoc(reference: any, data: any, options?: any): Promise<void>;
  export function updateDoc(reference: any, data: any): Promise<void>;
  export function addDoc(reference: any, data: any): Promise<any>;
  export function query(collection: any, ...queryConstraints: any[]): any;
  export function where(fieldPath: string, opStr: any, value: any): any;
  export function orderBy(fieldPath: string, directionStr?: string): any;
  export function collectionGroup(firestore: any, collectionId: string): any;
  export function runTransaction(firestore: any, updateFunction: (transaction: any) => Promise<any>): Promise<any>;
  export function serverTimestamp(): any;
  export function arrayUnion(...elements: any[]): any;
}
