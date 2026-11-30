import React, { useMemo } from 'react';
import { View, Text, SectionList } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { useRoute } from '@react-navigation/native';
import apiClient from '../api/client.js';
import { listStyles as styles } from '../styles/listStyles.js';

const DAY_ORDER = {
  mon: 1,
  tue: 2,
  wed: 3,
  thu: 4,
  fri: 5,
  sat: 6,
  sun: 7,
};

const DAY_LABELS = {
  mon: 'Monday',
  tue: 'Tuesday',
  wed: 'Wednesday',
  thu: 'Thursday',
  fri: 'Friday',
  sat: 'Saturday',
  sun: 'Sunday',
};

export default function TeacherStudentsPage(props) {
  const hookRoute = useRoute();
  const activeRoute = props.route || hookRoute;
  const { id, name } = activeRoute.params || {};

  const { data, isLoading, isError } = useQuery({
    queryKey: ['teacher-students', id],
    queryFn: () => apiClient.get(`/admin/teachers/${id}/students`),
    enabled: !!id,
  });

  // Group registrations by day_of_week and sort Mon -> Sun
  const sections = useMemo(() => {
    if (!data || !Array.isArray(data)) return [];

    const groupedByDay = {};

    data.forEach((slot) => {
      const day = slot.day_of_week;
      if (!groupedByDay[day]) {
        groupedByDay[day] = {
          dayKey: day,
          title: DAY_LABELS[day] || day.toUpperCase(),
          data: [],
        };
      }

      // Extract student objects from each registration in this time slot
      const studentsInSlot = (slot.registrations || [])
        .map((reg) => reg.students)
        .filter(Boolean);

      groupedByDay[day].data.push(...studentsInSlot);
    });

    // Sort sections Monday -> Sunday and remove days with 0 students (optional)
    return Object.values(groupedByDay)
      .filter((section) => section.data.length > 0)
      .sort((a, b) => (DAY_ORDER[a.dayKey] || 99) - (DAY_ORDER[b.dayKey] || 99));
  }, [data]);

  if (isLoading) return <View style={styles.container}><Text>Loading...</Text></View>;
  if (isError) return <View style={styles.container}><Text>Error loading students.</Text></View>;

  return (
    <View style={styles.container}>
      <Text style={styles.header}>{name ? `${name}'s Students` : 'Students'}</Text>

      <SectionList
        sections={sections}
        keyExtractor={(item, index) => `${item.id}-${index}`}
        ListEmptyComponent={<Text>No students assigned to this teacher yet.</Text>}
        renderSectionHeader={({ section: { title } }) => (
          <Text style={styles.sectionHeader}>{title}</Text>
        )}
        renderItem={({ item }) => (
          <View style={styles.card}>
            <Text style={styles.itemTitle}>{item.student_name}</Text>
            <Text>Age: {item.age}</Text>
            <Text>Student Email: {item.student_email}</Text>
            <Text>Student Phone: {item.student_phone}</Text>
            <Text>Parent: {item.parent_name} ({item.parent_phone})</Text>
          </View>
        )}
      />
    </View>
  );
}