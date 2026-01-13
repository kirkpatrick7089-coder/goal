import React from 'react';
import { StyleSheet } from 'react-native';
import { Card } from 'react-native-paper';

type SectionCardProps = {
  title: string;
  children: React.ReactNode;
};

const SectionCard = ({ title, children }: SectionCardProps) => {
  return (
    <Card style={styles.card} mode="contained">
      <Card.Title title={title} />
      <Card.Content>{children}</Card.Content>
    </Card>
  );
};

const styles = StyleSheet.create({
  card: {
    marginBottom: 16,
  },
});

export default SectionCard;
