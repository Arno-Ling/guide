/**
 * LoginScreen — 登录页面。
 */

import React, { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity,
  StyleSheet, ActivityIndicator, Alert,
} from 'react-native';
import { login } from '../services/auth-client';

interface LoginScreenProps {
  onLoginSuccess: () => void;
}

export function LoginScreen({ onLoginSuccess }: LoginScreenProps): React.JSX.Element {
  const [username, setUsername] = useState('dev');
  const [password, setPassword] = useState('dev123456');
  const [loading, setLoading] = useState(false);

  const handleLogin = async () => {
    if (!username || !password) {
      Alert.alert('提示', '请输入用户名和密码');
      return;
    }
    setLoading(true);
    try {
      await login(username, password);
      onLoginSuccess();
    } catch (err) {
      Alert.alert('登录失败', err instanceof Error ? err.message : '请检查用户名和密码');
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>智游伴侣</Text>
      <Text style={styles.subtitle}>AI 自驾旅行管家</Text>

      <View style={styles.form}>
        <TextInput
          style={styles.input}
          value={username}
          onChangeText={setUsername}
          placeholder="用户名"
          autoCapitalize="none"
          accessibilityLabel="用户名"
        />
        <TextInput
          style={styles.input}
          value={password}
          onChangeText={setPassword}
          placeholder="密码"
          secureTextEntry
          accessibilityLabel="密码"
        />
        <TouchableOpacity
          style={[styles.button, loading && styles.buttonDisabled]}
          onPress={handleLogin}
          disabled={loading}
          accessibilityRole="button"
          accessibilityLabel="登录"
        >
          {loading
            ? <ActivityIndicator color="#fff" />
            : <Text style={styles.buttonText}>登录</Text>
          }
        </TouchableOpacity>
      </View>

      <Text style={styles.hint}>开发账号：dev / dev123456</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1, backgroundColor: '#F9FAFB',
    justifyContent: 'center', padding: 32,
  },
  title: {
    fontSize: 32, fontWeight: '700', color: '#111827',
    textAlign: 'center', marginBottom: 8,
  },
  subtitle: {
    fontSize: 16, color: '#6B7280',
    textAlign: 'center', marginBottom: 48,
  },
  form: { gap: 14 },
  input: {
    backgroundColor: '#FFFFFF', borderRadius: 10,
    borderWidth: 1, borderColor: '#D1D5DB',
    paddingHorizontal: 16, paddingVertical: 14,
    fontSize: 16, color: '#111827',
  },
  button: {
    backgroundColor: '#3B82F6', borderRadius: 10,
    paddingVertical: 16, alignItems: 'center', marginTop: 8,
  },
  buttonDisabled: { opacity: 0.6 },
  buttonText: { color: '#FFFFFF', fontSize: 17, fontWeight: '600' },
  hint: {
    marginTop: 32, textAlign: 'center',
    fontSize: 13, color: '#9CA3AF',
  },
});
