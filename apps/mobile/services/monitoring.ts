import type { ComponentType } from 'react';

const dsn = process.env.EXPO_PUBLIC_SENTRY_DSN?.trim() || '';
const monitoringEnabled = Boolean(dsn);

let initialized = false;

type SentryModule = typeof import('@sentry/react-native');
type ConstantsModule = typeof import('expo-constants');

type ScopeContext = Record<string, unknown>;

interface CaptureOptions {
    tags?: Record<string, string | number | boolean | null | undefined>;
    extras?: Record<string, unknown>;
    contexts?: Record<string, ScopeContext | null | undefined>;
}

function normalizeError(error: unknown): Error {
    if (error instanceof Error) {
        return error;
    }

    if (typeof error === 'string' && error.trim()) {
        return new Error(error);
    }

    try {
        return new Error(JSON.stringify(error));
    } catch {
        return new Error('Unknown error');
    }
}

function loadSentry(): SentryModule | null {
    try {
        return require('@sentry/react-native') as SentryModule;
    } catch {
        return null;
    }
}

function loadConstants(): ConstantsModule | null {
    try {
        return require('expo-constants') as ConstantsModule;
    } catch {
        return null;
    }
}

function getReleaseMetadata(): { appName: string; appVersion: string; release: string } {
    const constants = loadConstants();
    const appVersion = constants?.default?.expoConfig?.version ?? 'unknown';
    const appName = constants?.default?.expoConfig?.name ?? 'Vinie';

    return {
        appName,
        appVersion,
        release: `${appName.toLowerCase()}@${appVersion}`,
    };
}

function withScopedContext(options: CaptureOptions | undefined, callback: () => void): void {
    const sentry = loadSentry();
    if (!monitoringEnabled || !sentry) {
        callback();
        return;
    }

    sentry.withScope((scope) => {
        Object.entries(options?.tags || {}).forEach(([key, value]) => {
            if (value === undefined || value === null || value === '') return;
            scope.setTag(key, String(value));
        });

        Object.entries(options?.extras || {}).forEach(([key, value]) => {
            if (value === undefined) return;
            scope.setExtra(key, value);
        });

        Object.entries(options?.contexts || {}).forEach(([key, value]) => {
            if (!value) return;
            scope.setContext(key, value);
        });

        callback();
    });
}

export function initMonitoring(): void {
    if (initialized) return;
    initialized = true;

    const sentry = loadSentry();
    if (!sentry) return;
    const { release, appName, appVersion } = getReleaseMetadata();

    sentry.init({
        dsn,
        enabled: monitoringEnabled,
        debug: __DEV__,
        environment: __DEV__ ? 'development' : 'production',
        release,
        tracesSampleRate: __DEV__ ? 1 : 0.1,
        beforeSend(event) {
            return monitoringEnabled ? event : null;
        },
    });

    if (!monitoringEnabled) return;

    sentry.setTag('app.version', appVersion);
    sentry.setTag('app.name', appName);
}

export function wrapRootComponent<P extends object>(Component: ComponentType<P>): ComponentType<P> {
    const sentry = loadSentry();
    return monitoringEnabled && sentry
        ? (sentry.wrap(Component as ComponentType<Record<string, unknown>>) as ComponentType<P>)
        : Component;
}

export function captureException(error: unknown, options?: CaptureOptions): void {
    const normalized = normalizeError(error);

    if (!monitoringEnabled) {
        if (__DEV__) {
            console.error(normalized);
        }
        return;
    }

    withScopedContext(options, () => {
        loadSentry()?.captureException(normalized);
    });
}

export function captureMessage(message: string, options?: CaptureOptions): void {
    if (!monitoringEnabled || !message.trim()) return;

    withScopedContext(options, () => {
        loadSentry()?.captureMessage(message);
    });
}

export function setMonitoringUser(user: { id: string; email?: string | null } | null): void {
    const sentry = loadSentry();
    if (!monitoringEnabled || !sentry) return;

    sentry.setUser(user ? {
        id: user.id,
        email: user.email ?? undefined,
    } : null);
}

export function setMonitoringTag(key: string, value: string | number | boolean | null | undefined): void {
    const sentry = loadSentry();
    if (!monitoringEnabled || !sentry || value === undefined || value === null || value === '') return;
    sentry.setTag(key, String(value));
}

export function setMonitoringContext(key: string, context: ScopeContext | null): void {
    const sentry = loadSentry();
    if (!monitoringEnabled || !sentry) return;
    sentry.setContext(key, context);
}

export function isMonitoringEnabled(): boolean {
    return monitoringEnabled;
}
