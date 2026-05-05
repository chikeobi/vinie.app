import { Button as SharedButton, type ButtonProps as SharedButtonProps, type UiTheme } from '@vinie/ui';
import { Colors } from '@/constants/Colors';
import { useTheme } from '@/context/ThemeContext';

type ButtonProps = Omit<SharedButtonProps, 'theme'>;

function useUiTheme(): UiTheme {
    const { actualTheme } = useTheme();
    const theme = Colors[actualTheme];
    const onTint = actualTheme === 'dark' ? '#151718' : '#FFFFFF';

    return {
        background: theme.background,
        surface: theme.card,
        surfaceMuted: theme.background,
        surfaceActive: theme.text,
        surfaceActiveForeground: theme.background,
        border: theme.border,
        text: theme.text,
        textMuted: theme.icon,
        accent: theme.tint,
        accentForeground: onTint,
        warning: '#B47C12',
        shadowColor: actualTheme === 'dark' ? '#000000' : '#1C1C1E',
    };
}

export default function Button(props: ButtonProps) {
    const theme = useUiTheme();
    return <SharedButton {...props} theme={theme} />;
}
