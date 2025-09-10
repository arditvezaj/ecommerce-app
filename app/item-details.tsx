import { useAppDispatch } from "@/redux/hooks";
import { addToCart } from "@/redux/modules/cart/slice";
import { Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { Image, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Toast from "react-native-toast-message";

const ItemDetails = () => {
  const { id, title, description, imageUrl, price } = useLocalSearchParams();
  const dispatch = useAppDispatch();

  const [quantity, setQuantity] = useState(1);
  const [selectedSize, setSelectedSize] = useState<string | null>(null);

  // Example sizes - in real app, get from API
  const sizes = ["S", "M", "L", "XL"];

  const handleAddToCart = () => {
    if (!id) return;

    if (!selectedSize) {
      Toast.show({
        type: "error",
        text1: "Please select a size",
        position: "top",
        visibilityTime: 2000,
      });
      return;
    }

    dispatch(
      addToCart({
        foodItem: {
          id: String(id),
          name: String(title),
          price: Number(price),

          //   size: selectedSize,
        },
        quantity,
      })
    );

    Toast.show({
      type: "success",
      text1: "Added to cart",
      text2: `${quantity} x ${title} (${selectedSize})`,
      position: "top",
      visibilityTime: 2000,
    });

    setQuantity(1);
    setSelectedSize(null);
  };

  const increaseQty = () => setQuantity((q) => q + 1);
  const decreaseQty = () => setQuantity((q) => (q > 1 ? q - 1 : 1));

  const navigateBack = () => {
    router.back();
  };
  return (
    <SafeAreaView style={styles.container}>
      <TouchableOpacity style={styles.backButton} onPress={navigateBack}>
        <Ionicons name="arrow-back" size={24} color="#000" />
      </TouchableOpacity>
      <Image source={{ uri: String(imageUrl) }} style={styles.image} />
      <View style={styles.content}>
        <Text style={styles.title}>{title}</Text>
        <Text style={styles.description}>{description}</Text>
        <Text style={styles.price}>${Number(price).toFixed(2)}</Text>
        <Text style={styles.sectionTitle}>Select Size</Text>
        <View style={styles.sizeContainer}>
          {sizes.map((size) => (
            <TouchableOpacity
              key={size}
              style={[
                styles.sizeButton,
                selectedSize === size && styles.sizeButtonSelected,
              ]}
              onPress={() => setSelectedSize(size)}
            >
              <Text
                style={[
                  styles.sizeText,
                  selectedSize === size && styles.sizeTextSelected,
                ]}
              >
                {size}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
        <Text style={styles.sectionTitle}>Quantity</Text>
        <View style={styles.quantityContainer}>
          <TouchableOpacity style={styles.qtyButton} onPress={decreaseQty}>
            <Text style={styles.qtyText}>-</Text>
          </TouchableOpacity>

          <Text style={styles.quantity}>{quantity}</Text>

          <TouchableOpacity style={styles.qtyButton} onPress={increaseQty}>
            <Text style={styles.qtyText}>+</Text>
          </TouchableOpacity>
        </View>
        <TouchableOpacity style={styles.addButton} onPress={handleAddToCart}>
          <Text style={styles.addButtonText}>Add to Cart</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
};

export default ItemDetails;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#fff",
  },
  image: {
    width: "100%",
    height: 350,
    resizeMode: "cover",
    borderBottomLeftRadius: 20,
    borderBottomRightRadius: 20,
  },
  content: {
    flex: 1,
    padding: 20,
  },
  backButton: {
    position: "absolute",
    top: 70,
    left: 10,
    zIndex: 10,
    backgroundColor: "#fff",
    padding: 10,
    borderRadius: "50%",
  },
  title: {
    fontSize: 24,
    fontWeight: "700",
    color: "#222",
    marginBottom: 8,
  },
  description: {
    fontSize: 16,
    color: "#555",
    marginBottom: 15,
    lineHeight: 22,
  },
  price: {
    fontSize: 20,
    fontWeight: "600",
    color: "#E67E22",
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "600",
    marginBottom: 8,
    color: "#333",
  },
  sizeContainer: {
    flexDirection: "row",
    marginBottom: 20,
  },
  sizeButton: {
    borderWidth: 1,
    borderColor: "#ccc",
    borderRadius: 8,
    paddingVertical: 10,
    paddingHorizontal: 16,
    marginRight: 10,
    backgroundColor: "#fff",
  },
  sizeButtonSelected: {
    backgroundColor: "#27AE60",
    borderColor: "#27AE60",
  },
  sizeText: {
    fontSize: 14,
    fontWeight: "500",
    color: "#333",
  },
  sizeTextSelected: {
    color: "#fff",
    fontWeight: "700",
  },
  quantityContainer: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 25,
  },
  qtyButton: {
    width: 40,
    height: 40,
    borderRadius: 8,
    backgroundColor: "#f2f2f2",
    justifyContent: "center",
    alignItems: "center",
  },
  qtyText: {
    fontSize: 20,
    fontWeight: "600",
    color: "#222",
  },
  quantity: {
    fontSize: 18,
    fontWeight: "500",
    marginHorizontal: 15,
    color: "#222",
  },
  addButton: {
    backgroundColor: "#27AE60",
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: "center",
    shadowColor: "#27AE60",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 5,
    elevation: 3,
  },
  addButtonText: {
    fontSize: 18,
    fontWeight: "600",
    color: "#fff",
  },
});
