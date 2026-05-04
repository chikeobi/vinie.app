declare module '@firebase/auth/dist/rn/index.js' {
    import type { Persistence } from 'firebase/auth';

    interface AsyncStorageLike {
        getItem(key: string): Promise<string | null>;
        removeItem(key: string): Promise<unknown>;
        setItem(key: string, value: string): Promise<unknown>;
    }

    export function getReactNativePersistence(storage: AsyncStorageLike): Persistence;
}
