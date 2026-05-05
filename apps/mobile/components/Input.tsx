import { forwardRef } from 'react';
import { TextInput } from 'react-native';
import { Input as SharedInput, type InputProps as SharedInputProps, type UiTheme } from '@vinie/ui';
import { Colors } from '@/constants/Colors';
import { useTheme } from '@/context/ThemeContext';

type InputProps = Omit<SharedInputProps, 'theme'>;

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

const Input = forwardRef<TextInput, InputProps>(function Input(props, ref) {
    const theme = useUiTheme();
    return <SharedInput ref={ref} {...props} theme={theme} />;
});

export default Input;
