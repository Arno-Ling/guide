/**
 * EmergencyContactsScreen — 紧急联系人管理。
 *
 * 增删改、按 priority 排序。
 *
 * Validates: Requirements 7.2
 */

import React, { useState } from 'react';
import {
  View, Text, FlatList, TouchableOpacity,
  TextInput, StyleSheet, Alert,
} from 'react-native';

// ---------- Types ----------

export interface EmergencyContact {
  id: string;
  name: string;
  phone: string;
  relation: string;
  priority: number;
}

// ---------- Component ----------

export function EmergencyContactsScreen(): React.JSX.Element {
  const [contacts, setContacts] = useState<EmergencyContact[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [relation, setRelation] = useState('');

  const sortedContacts = [...contacts].sort((a, b) => a.priority - b.priority);

  const handleSave = () => {
    if (!name.trim() || !phone.trim()) {
      Alert.alert('提示', '请填写姓名和电话');
      return;
    }

    if (editingId) {
      setContacts((prev) =>
        prev.map((c) => c.id === editingId ? { ...c, name, phone, relation } : c),
      );
    } else {
      const newContact: EmergencyContact = {
        id: Date.now().toString(),
        name: name.trim(),
        phone: phone.trim(),
        relation: relation.trim(),
        priority: contacts.length + 1,
      };
      setContacts((prev) => [...prev, newContact]);
    }

    resetForm();
  };

  const handleEdit = (contact: EmergencyContact) => {
    setEditingId(contact.id);
    setName(contact.name);
    setPhone(contact.phone);
    setRelation(contact.relation);
    setShowForm(true);
  };

  const handleDelete = (id: string) => {
    Alert.alert('确认删除', '确定要删除这位紧急联系人吗？', [
      { text: '取消', style: 'cancel' },
      {
        text: '删除', style: 'destructive',
        onPress: () => setContacts((prev) => prev.filter((c) => c.id !== id)),
      },
    ]);
  };

  const resetForm = () => {
    setName('');
    setPhone('');
    setRelation('');
    setEditingId(null);
    setShowForm(false);
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>紧急联系人</Text>
      <Text style={styles.subtitle}>遇到紧急情况时，将同时通知以下联系人</Text>

      {/* 联系人列表 */}
      <FlatList
        data={sortedContacts}
        keyExtractor={(item) => item.id}
        renderItem={({ item, index }) => (
          <View style={styles.contactCard}>
            <View style={styles.priorityBadge}>
              <Text style={styles.priorityText}>{index + 1}</Text>
            </View>
            <View style={styles.contactInfo}>
              <Text style={styles.contactName}>{item.name}</Text>
              <Text style={styles.contactPhone}>{item.phone}</Text>
              {item.relation ? <Text style={styles.contactRelation}>{item.relation}</Text> : null}
            </View>
            <View style={styles.contactActions}>
              <TouchableOpacity
                onPress={() => handleEdit(item)}
                accessibilityLabel={`编辑${item.name}`}
                accessibilityRole="button"
              >
                <Text style={styles.editBtn}>编辑</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => handleDelete(item.id)}
                accessibilityLabel={`删除${item.name}`}
                accessibilityRole="button"
              >
                <Text style={styles.deleteBtn}>删除</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Text style={styles.emptyText}>还没有紧急联系人</Text>
            <Text style={styles.emptySubtext}>建议添加家人或朋友</Text>
          </View>
        }
        style={styles.list}
      />

      {/* 添加表单 */}
      {showForm && (
        <View style={styles.form}>
          <Text style={styles.formTitle}>{editingId ? '编辑联系人' : '添加联系人'}</Text>
          <TextInput
            style={styles.input}
            value={name}
            onChangeText={setName}
            placeholder="姓名"
            accessibilityLabel="联系人姓名"
          />
          <TextInput
            style={styles.input}
            value={phone}
            onChangeText={setPhone}
            placeholder="手机号"
            keyboardType="phone-pad"
            accessibilityLabel="联系人手机号"
          />
          <TextInput
            style={styles.input}
            value={relation}
            onChangeText={setRelation}
            placeholder="关系（如：家人、朋友）"
            accessibilityLabel="与联系人的关系"
          />
          <View style={styles.formActions}>
            <TouchableOpacity style={styles.saveBtn} onPress={handleSave} accessibilityRole="button">
              <Text style={styles.saveBtnText}>保存</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.cancelBtn} onPress={resetForm} accessibilityRole="button">
              <Text style={styles.cancelBtnText}>取消</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      {/* 添加按钮 */}
      {!showForm && (
        <TouchableOpacity
          style={styles.addButton}
          onPress={() => setShowForm(true)}
          accessibilityLabel="添加紧急联系人"
          accessibilityRole="button"
        >
          <Text style={styles.addButtonText}>+ 添加联系人</Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

// ---------- Styles ----------

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F9FAFB', paddingTop: 60 },
  title: { fontSize: 22, fontWeight: '700', color: '#111827', paddingHorizontal: 20, marginBottom: 4 },
  subtitle: { fontSize: 14, color: '#6B7280', paddingHorizontal: 20, marginBottom: 20 },
  list: { flex: 1, paddingHorizontal: 20 },
  contactCard: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: '#FFFFFF',
    borderRadius: 12, padding: 14, marginBottom: 10, borderWidth: 1, borderColor: '#E5E7EB',
  },
  priorityBadge: {
    width: 28, height: 28, borderRadius: 14, backgroundColor: '#EFF6FF',
    justifyContent: 'center', alignItems: 'center', marginRight: 12,
  },
  priorityText: { fontSize: 13, fontWeight: '700', color: '#3B82F6' },
  contactInfo: { flex: 1 },
  contactName: { fontSize: 16, fontWeight: '600', color: '#111827' },
  contactPhone: { fontSize: 14, color: '#6B7280', marginTop: 2 },
  contactRelation: { fontSize: 12, color: '#9CA3AF', marginTop: 2 },
  contactActions: { flexDirection: 'row', gap: 12 },
  editBtn: { fontSize: 14, color: '#3B82F6' },
  deleteBtn: { fontSize: 14, color: '#EF4444' },
  emptyState: { alignItems: 'center', marginTop: 60 },
  emptyText: { fontSize: 16, color: '#6B7280' },
  emptySubtext: { fontSize: 14, color: '#9CA3AF', marginTop: 4 },
  form: {
    backgroundColor: '#FFFFFF', borderTopWidth: 1, borderTopColor: '#E5E7EB',
    padding: 20,
  },
  formTitle: { fontSize: 16, fontWeight: '600', color: '#111827', marginBottom: 12 },
  input: {
    backgroundColor: '#F9FAFB', borderRadius: 8, borderWidth: 1, borderColor: '#D1D5DB',
    paddingHorizontal: 12, paddingVertical: 10, fontSize: 15, marginBottom: 10,
  },
  formActions: { flexDirection: 'row', gap: 10, marginTop: 4 },
  saveBtn: { flex: 1, backgroundColor: '#3B82F6', borderRadius: 8, paddingVertical: 12, alignItems: 'center' },
  saveBtnText: { color: '#FFFFFF', fontSize: 15, fontWeight: '600' },
  cancelBtn: { flex: 1, backgroundColor: '#F3F4F6', borderRadius: 8, paddingVertical: 12, alignItems: 'center' },
  cancelBtnText: { color: '#6B7280', fontSize: 15 },
  addButton: {
    margin: 20, backgroundColor: '#3B82F6', borderRadius: 12,
    paddingVertical: 14, alignItems: 'center',
  },
  addButtonText: { color: '#FFFFFF', fontSize: 16, fontWeight: '600' },
});
