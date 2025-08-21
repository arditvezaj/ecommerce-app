import { Image, StyleSheet, Text, TouchableOpacity } from "react-native";

interface CardItemProps {
  item: {
    id: string;
    title: string;
    description: string;
    imageUrl: string;
  };
}

const CardItem = ({ item }: CardItemProps) => {
  return (
    <TouchableOpacity style={styles.container}>
      <Image source={{ uri: item.imageUrl }} style={styles.image} />
      <Text style={styles.title}>{item.title}</Text>
      <Text style={styles.description}>{item.description}</Text>
    </TouchableOpacity>
  );
};
export default CardItem;

const styles = StyleSheet.create({
  container: {
    width: "47.5%",
    margin: 5,
    backgroundColor: "#fff",
    borderRadius: 12,
    elevation: 2,
    shadowColor: "#000",
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.2,
    shadowRadius: 4,
  },
  image: {
    width: "100%",
    height: 120,
    borderTopLeftRadius: 8,
    borderTopRightRadius: 8,
  },
  title: {
    fontSize: 16,
    fontWeight: "bold",
    paddingHorizontal: 14,
    paddingTop: 10,
  },
  description: {
    padding: 14,
    paddingTop: 0,
    fontSize: 13,
    color: "#666",
  },
});
