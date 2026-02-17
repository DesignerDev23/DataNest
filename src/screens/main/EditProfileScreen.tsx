import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  useWindowDimensions,
} from 'react-native';
import { SafeView } from '../../components/SafeView';
import { Button } from '../../components/Button';
import { Input } from '../../components/Input';
import { theme } from '../../constants/theme';
import { getScreenPadding } from '../../constants/layout';
import ScreenHeader from '../../components/ScreenHeader';
import { api } from '../../api/endpoints';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../hooks';

export function EditProfileScreen() {
  const { width } = useWindowDimensions();
  const pad = getScreenPadding(width);
  const { user, setUser, refreshUser } = useAuth();
  const [name, setName] = useState((user as { name?: string })?.name ?? '');
  const [phone, setPhone] = useState((user as { phone?: string })?.phone ?? '');
  const [loading, setLoading] = useState(false);
  const toast = useToast();

  useEffect(() => {
    if (user) {
      setName((user as { name?: string }).name ?? '');
      setPhone((user as { phone?: string }).phone ?? '');
    }
  }, [user?.id]);

  const handleSave = async () => {
    setLoading(true);
    try {
      const res = await api.profile.update({ name: name.trim(), phone: phone.trim() });
      const updated = res.data?.data ?? res.data;
      if (updated) setUser(updated as Parameters<typeof setUser>[0]);
      toast.show('Profile updated', 'success');
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data
          ?.message || 'Update failed';
      toast.show(msg, 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeView style={styles.container} edges={['left', 'right']}>
      <ScrollView
        contentContainerStyle={[styles.scroll, { paddingHorizontal: pad }]}
        showsVerticalScrollIndicator={false}
      >
        <ScreenHeader title="Edit profile" subtitle="Update your name and phone number" />

        <View style={styles.card}>
          <Input
            label="Name"
            value={name}
            onChangeText={setName}
            placeholder="Your name"
          />
          <Input
            label="Email"
            value={user?.email ?? ''}
            editable={false}
          />
          <Input
            label="Phone"
            value={phone}
            onChangeText={setPhone}
            placeholder="08012345678"
            keyboardType="phone-pad"
          />
        </View>

        <Button
          title="Save changes"
          onPress={handleSave}
          loading={loading}
          style={styles.btn}
        />
      </ScrollView>
    </SafeView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  scroll: {
    paddingTop: 0,
    paddingBottom: theme.spacing.xxl,
  },
  card: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.borderRadius.lg,
    borderWidth: 1,
    borderColor: theme.colors.border,
    padding: theme.spacing.lg,
    marginBottom: theme.spacing.lg,
  },
  btn: {},
});
