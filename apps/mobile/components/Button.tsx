import { TouchableOpacity, Text, StyleSheet, ActivityIndicator } from 'react-native';
import { Colors } from '@/constants/Colors';
import { useTheme } from '@/context/ThemeContext';

interface ButtonProps {
    title: string;
    onPress: () => void;
    loading?: boolean;
    variant?: 'primary' | 'secondary' | 'outline';
}

export default function Button({ title, onPress, loading, variant = 'primary' }: ButtonProps) {
    const { actualTheme } = useTheme();
    const theme = Colors[actualTheme];
    const onPrimary = actualTheme === 'dark' ? '#151718' : '#FFFFFF';

    const getBackgroundColor = () => {
        if (variant === 'primary') return theme.tint;
        if (variant === 'secondary') return theme.card;
        return theme.card;
    };

    const getTextColor = () => {
        if (variant === 'primary') return onPrimary;
        if (variant === 'outline') return theme.text;
        return theme.text;
    };

    const getBorderColor = () => {
        if (variant === 'outline') return theme.border;
        return theme.card;
    };

    return (
        <TouchableOpacity
            style={[
                styles.button,
                loading ? styles.buttonDisabled : null,
                {
                    backgroundColor: getBackgroundColor(),
                    borderColor: getBorderColor(),
                    borderWidth: variant === 'outline' ? StyleSheet.hairlineWidth : 0,
                },
            ]}
            activeOpacity={0.85}
            onPress={onPress}
            disabled={loading}
        >
            {loading ? (
                <ActivityIndicator color={getTextColor()} />
            ) : (
                <Text style={[styles.text, { color: getTextColor() }]}>
                    {title}
                </Text>
            )}
        </TouchableOpacity>
    );
}

const styles = StyleSheet.create({
    button: {
        borderRadius: 10,
        justifyContent: 'center',
        alignItems: 'center',
        paddingHorizontal: 16,
        paddingVertical: 11,
        minHeight: 44,
        alignSelf: 'stretch',
    },
    buttonDisabled: {
        opacity: 0.7,
    },
    text: {
        fontSize: 14,
        lineHeight: 18,
        fontWeight: '600',
    },
});
