import CartItem from "@/components/organisms/CartItem";
import { RootState } from "@/redux/store";
import {
  FlatList,
  Platform,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useSelector } from "react-redux";
// import Header from "@/components/molecules/Header";
// import TotalPriceContainer from "@/components/molecules/TotalPriceContainer";
// import PayNowButton from "@/components/atoms/PayNowButton";

interface Props {
  item: { id: string; name: string; price: number; quantity: number };
}

const renderItem = ({ item }: Props) => <CartItem item={item} />;

const Cart = () => {
  const cartItems = useSelector((state: RootState) => state.cart.cartItems);
  return (
    <SafeAreaView style={styles.container}>
      {/* <Header title="CART" backButton /> */}
      <FlatList
        data={cartItems}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.contentList}
        ListEmptyComponent={
          <View style={styles.emptyList}>
            <Text style={styles.emptyListText}>No items added to cart.</Text>
          </View>
        }
      />
      {cartItems.length > 0 && (
        <>
          {/* <TotalPriceContainer />
          <PayNowButton /> */}
        </>
      )}
    </SafeAreaView>
  );
};

export default Cart;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    marginHorizontal: 5,
    marginTop: Platform.OS === "android" ? StatusBar.currentHeight : 0,
  },
  contentList: {
    paddingBottom: 150,
    marginHorizontal: 5,
  },
  emptyList: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    marginTop: 20,
  },
  emptyListText: {
    fontSize: 15,
    fontWeight: "600",
    color: "#111",
  },
});
