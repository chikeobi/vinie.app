import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import {
    createUserWithEmailAndPassword,
    deleteUser,
    onAuthStateChanged,
    sendEmailVerification,
    signInWithEmailAndPassword,
    signOut,
    User,
} from 'firebase/auth';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { auth, isFirebaseConfigured, requireAuth, REMEMBER_ME_KEY } from '@/services/firebaseConfig';
import { captureException, setMonitoringContext, setMonitoringUser } from '@/services/monitoring';
import {
    acceptInviteAndCreateMembership,
    AccessBundle,
    createDealershipWithAdmin,
    deleteUserAccountData,
    getAccessBundle,
    hasActiveSubscription,
} from '@/services/accessService';

type AccessReason =
    | 'ok'
    | 'missing_profile'
    | 'membership_inactive'
    | 'subscription_inactive';

interface SignupPayload {
    fullName: string;
    email: string;
    password: string;
    dealershipName?: string;
    inviteCode?: string;
}

interface AuthContextValue {
    user: User | null;
    accessBundle: AccessBundle | null;
    loading: boolean;
    accessReason: AccessReason;
    accessError: string | null;
    login: (email: string, password: string, rememberMe?: boolean) => Promise<void>;
    signup: (payload: SignupPayload) => Promise<void>;
    logout: () => Promise<void>;
    deleteAccount: () => Promise<void>;
    refreshAccess: (userId?: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue>({
    user: null,
    accessBundle: null,
    loading: true,
    accessReason: 'ok',
    accessError: null,
    login: async () => undefined,
    signup: async () => undefined,
    logout: async () => undefined,
    deleteAccount: async () => undefined,
    refreshAccess: async () => undefined,
});

const getAccessReason = (bundle: AccessBundle | null): AccessReason => {
    if (!bundle) return 'missing_profile';
    if (!bundle.membership.isActive) return 'membership_inactive';
    if (!hasActiveSubscription(bundle.dealership)) return 'subscription_inactive';
    return 'ok';
};

export function AuthProvider({ children }: { children: React.ReactNode }) {
    const [user, setUser] = useState<User | null>(null);
    const [accessBundle, setAccessBundle] = useState<AccessBundle | null>(null);
    const [loading, setLoading] = useState(true);
    const [accessReason, setAccessReason] = useState<AccessReason>('ok');
    const [accessError, setAccessError] = useState<string | null>(null);

    const refreshAccess = async (userId?: string): Promise<void> => {
        const id = userId ?? auth?.currentUser?.uid;
        if (!id) {
            setAccessBundle(null);
            setAccessReason('ok');
            setAccessError(null);
            setMonitoringContext('access', null);
            return;
        }

        try {
            const bundle = await getAccessBundle(id);
            setAccessBundle(bundle);
            setAccessReason(getAccessReason(bundle));
            setAccessError(null);
            setMonitoringContext('access', bundle ? {
                dealershipId: bundle.dealership.id,
                membershipRole: bundle.membership.role,
                membershipActive: bundle.membership.isActive,
                subscriptionStatus: bundle.dealership.subscriptionStatus,
            } : null);
        } catch (error) {
            console.error('Failed to refresh access bundle', error);
            captureException(error, {
                tags: {
                    area: 'auth.refresh_access',
                    userId: id,
                },
            });
            setAccessBundle(null);
            setAccessReason('missing_profile');
            setAccessError(error instanceof Error ? error.message : 'Unable to load your account right now.');
            setMonitoringContext('access', null);
            throw error;
        }
    };

    useEffect(() => {
        if (!isFirebaseConfigured || !auth) {
            setUser(null);
            setAccessBundle(null);
            setAccessReason('ok');
            setAccessError(null);
            setLoading(false);
            return;
        }

        const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
            if (!firebaseUser) {
                setUser(null);
                setAccessBundle(null);
                setAccessReason('ok');
                setAccessError(null);
                setMonitoringUser(null);
                setMonitoringContext('access', null);
                setLoading(false);
                return;
            }

            // If the user did not choose "remember me", clear their session on every cold start.
            const remembered = await AsyncStorage.getItem(REMEMBER_ME_KEY);
            if (remembered === 'false') {
                await signOut(requireAuth());
                setUser(null);
                setAccessBundle(null);
                setAccessReason('ok');
                setAccessError(null);
                setMonitoringUser(null);
                setMonitoringContext('access', null);
                setLoading(false);
                return;
            }

            setUser(firebaseUser);
            setMonitoringUser({
                id: firebaseUser.uid,
                email: firebaseUser.email,
            });
            try {
                await refreshAccess(firebaseUser.uid);
            } catch {
                // State is already updated by refreshAccess; avoid unhandled auth listener rejections.
            } finally {
                setLoading(false);
            }
        });

        return unsubscribe;
    }, []);

    const login = async (email: string, password: string, rememberMe = false): Promise<void> => {
        await AsyncStorage.setItem(REMEMBER_ME_KEY, rememberMe ? 'true' : 'false');
        await signInWithEmailAndPassword(requireAuth(), email.trim(), password);
    };

    const signup = async ({ fullName, email, password, dealershipName, inviteCode }: SignupPayload): Promise<void> => {
        const credential = await createUserWithEmailAndPassword(requireAuth(), email.trim(), password);

        // Fire-and-forget — email verification failure must not block signup
        void sendEmailVerification(credential.user).catch(() => undefined);

        try {
            if (inviteCode?.trim()) {
                await acceptInviteAndCreateMembership({
                    userId: credential.user.uid,
                    email,
                    fullName,
                    inviteCode,
                });
            } else {
                if (!dealershipName?.trim()) {
                    throw new Error('Dealership name is required when creating a new account.');
                }

                await createDealershipWithAdmin({
                    userId: credential.user.uid,
                    email,
                    fullName,
                    dealershipName,
                });
            }

            await refreshAccess(credential.user.uid);
        } catch (error) {
            try {
                await deleteUser(credential.user);
            } catch {
                // Ignore cleanup failures and surface the original provisioning error.
            }

            throw error;
        }
    };

    const logout = async (): Promise<void> => {
        await AsyncStorage.removeItem(REMEMBER_ME_KEY);
        await signOut(requireAuth());
    };

    const deleteAccount = async (): Promise<void> => {
        const currentUser = requireAuth().currentUser;
        if (!currentUser) {
            throw new Error('No signed-in user found.');
        }

        await deleteUserAccountData(currentUser.uid);

        try {
            await deleteUser(currentUser);
        } catch (error) {
            const message = error instanceof Error ? error.message : 'Unable to delete account right now.';
            if (message.includes('requires-recent-login')) {
                throw new Error('For security, please sign out and sign back in, then try deleting your account again.');
            }
            throw error;
        }

        setUser(null);
        setAccessBundle(null);
        setAccessReason('ok');
        setAccessError(null);
        setMonitoringUser(null);
        setMonitoringContext('access', null);
    };

    const value = useMemo(
        () => ({ user, accessBundle, loading, accessReason, accessError, login, signup, logout, deleteAccount, refreshAccess }),
        [user, accessBundle, loading, accessReason, accessError],
    );

    return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
