import { forwardRef } from 'react'
import {
  Text,
  TextInput,
  View,
  type KeyboardTypeOptions,
  type ReturnKeyTypeOptions,
} from 'react-native'
import type { UiTheme } from './theme'

export interface InputProps {
  placeholder: string
  value: string
  onChangeText: (text: string) => void
  secureTextEntry?: boolean
  label?: string
  keyboardType?: KeyboardTypeOptions
  returnKeyType?: ReturnKeyTypeOptions
  onSubmitEditing?: () => void
  autoCapitalize?: 'none' | 'sentences' | 'words' | 'characters'
  theme: UiTheme
}

const Input = forwardRef<TextInput, InputProps>(function Input(
  {
    placeholder,
    value,
    onChangeText,
    secureTextEntry,
    label,
    keyboardType,
    returnKeyType,
    onSubmitEditing,
    autoCapitalize,
    theme,
  },
  ref,
) {
  return (
    <View className="my-[10px]">
      {label ? (
        <Text
          className="mb-2 text-[14px] font-medium"
          style={{ color: theme.text }}
        >
          {label}
        </Text>
      ) : null}

      <TextInput
        ref={ref}
        className="h-[50px] rounded-xl border px-4"
        style={{
          backgroundColor: theme.surface,
          color: theme.text,
          borderColor: theme.border,
        }}
        placeholder={placeholder}
        placeholderTextColor={theme.textMuted}
        value={value}
        onChangeText={onChangeText}
        secureTextEntry={secureTextEntry}
        keyboardType={keyboardType}
        returnKeyType={returnKeyType}
        onSubmitEditing={onSubmitEditing}
        autoCapitalize={autoCapitalize}
      />
    </View>
  )
})

export default Input
