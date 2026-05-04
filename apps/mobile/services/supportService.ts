import * as Linking from 'expo-linking';

export type SupportCategory =
    | 'Account Deletion Request'
    | 'Billing Question'
    | 'Bug Report'
    | 'Feature Request'
    | 'General Support';

interface SupportPayload {
    category: SupportCategory;
    userEmail?: string;
    dealershipName?: string;
    role?: string;
    appVersion?: string;
    platform: string;
    message: string;
}

const SUPPORT_EMAIL = 'support@vinieapp.com';

const buildSupportBody = ({
    category,
    userEmail,
    dealershipName,
    role,
    appVersion,
    platform,
    message,
}: SupportPayload): string => {
    return [
        `Category: ${category}`,
        `User Email: ${userEmail ?? 'Unknown'}`,
        `Dealership: ${dealershipName ?? 'Unknown'}`,
        `Role: ${role ?? 'Unknown'}`,
        `App Version: ${appVersion ?? 'Unknown'}`,
        `Platform: ${platform}`,
        '',
        'Details:',
        message.trim() || 'Please describe your request here.',
    ].join('\n');
};

export const openSupportEmail = async (payload: SupportPayload): Promise<void> => {
    const subject = `[Vinie] ${payload.category}`;
    const body = buildSupportBody(payload);
    const url = `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;

    const supported = await Linking.canOpenURL(url);
    if (!supported) {
        throw new Error('No email app is available on this device.');
    }

    await Linking.openURL(url);
};

export const getSupportEmail = () => SUPPORT_EMAIL;
