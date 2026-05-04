import React, { createContext, useContext, useState, useEffect } from 'react';
import { useColorScheme as useSystemColorScheme } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { captureException } from '@/services/monitoring';

type Theme = 'light' | 'dark' | 'system';

interface ThemeContextType {
    theme: Theme;
    setTheme: (theme: Theme) => void;
    actualTheme: 'light' | 'dark';
}

const ThemeContext = createContext<ThemeContextType>({
    theme: 'system',
    setTheme: () => { },
    actualTheme: 'dark',
});

export const useTheme = () => useContext(ThemeContext);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
    const systemColorScheme = useSystemColorScheme();
    const [theme, setTheme] = useState<Theme>('system');

    useEffect(() => {
        loadTheme();
    }, []);

    const loadTheme = async () => {
        try {
            const savedTheme = await AsyncStorage.getItem('theme');
            if (savedTheme) {
                setTheme(savedTheme as Theme);
            }
        } catch (e) {
            console.error('Failed to load theme');
            captureException(e, {
                tags: {
                    area: 'theme.load',
                },
            });
        }
    };

    const saveTheme = async (newTheme: Theme) => {
        setTheme(newTheme);
        await AsyncStorage.setItem('theme', newTheme);
    };

    const actualTheme = theme === 'system' ? (systemColorScheme ?? 'light') : theme;

    return (
        <ThemeContext.Provider value={{ theme, setTheme: saveTheme, actualTheme }}>
            {children}
        </ThemeContext.Provider>
    );
}
