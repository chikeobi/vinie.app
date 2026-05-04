import { TextInput, StyleSheet, View, Text, KeyboardTypeOptions, ReturnKeyTypeOptions } from 'react-native';
import { Colors } from '@/constants/Colors';
import { useTheme } from '@/context/ThemeContext';
import { forwardRef } from 'react';

interface InputProps {
    placeholder: string;
    value: string;
    onChangeText: (text: string) => void;
    secureTextEntry?: boolean;
    label?: string;
    keyboardType?: KeyboardTypeOptions;
    returnKeyType?: ReturnKeyTypeOptions;
    onSubmitEditing?: () => void;
    autoCapitalize?: 'none' | 'sentences' | 'words' | 'characters';
}

const Input = forwardRef<TextInput, InputProps>(function Input(
    { placeholder, value, onChangeText, secureTextEntry, label, keyboardType, returnKeyType, onSubmitEditing, autoCapitalize },
    ref
) {
    const { actualTheme } = useTheme();
    const theme = Colors[actualTheme];

    return (
        <View style={styles.container}>
            {label && <Text style={[styles.label, { color: theme.text }]}>{label}</Text>}
            <TextInput
                ref={ref}
                style={[
                    styles.input,
                    {
                        backgroundColor: theme.card,
                        color: theme.text,
                        borderColor: theme.border,
                    },
                ]}
                placeholder={placeholder}
                placeholderTextColor={theme.icon}
                value={value}
                onChangeText={onChangeText}
                secureTextEntry={secureTextEntry}
                keyboardType={keyboardType}
                returnKeyType={returnKeyType}
                onSubmitEditing={onSubmitEditing}
                autoCapitalize={autoCapitalize}
            />
        </View>
    );
});

export default Input;

const styles = StyleSheet.create({
    container: {
        marginVertical: 10,
    },
    label: {
        marginBottom: 8,
        fontSize: 14,
        fontWeight: '500',
    },
    input: {
        height: 50,
        borderRadius: 12,
        paddingHorizontal: 16,
        borderWidth: 1,
    },
});
