import { createSlice, PayloadAction } from "@reduxjs/toolkit";

interface ItemProps {
  id: string;
  name: string;
  price: number;
  quantity: number;
}

interface Props {
  cartItems: Array<ItemProps>;
  buyerName: string;
  categoryId: string;
}

const initialState: Props = {
  cartItems: [],
  buyerName: "",
  categoryId: "",
};

const cartSlice = createSlice({
  name: "cart",
  initialState,
  reducers: {
    addToCart(
      state,
      action: PayloadAction<{
        foodItem: Omit<ItemProps, "quantity">;
        quantity?: number;
      }>
    ) {
      const { foodItem, quantity = 1 } = action.payload;
      const existingItem = state.cartItems.find(
        (item) => item.id === foodItem.id
      );

      if (existingItem) {
        existingItem.quantity += quantity;
      } else {
        state.cartItems.push({ ...foodItem, quantity });
      }
    },
    removeFromCart(state, action: PayloadAction<string>) {
      const id = action.payload;
      state.cartItems = state.cartItems.filter((item) => item.id !== id);
    },
    incrementQuantity(state, action: PayloadAction<string>) {
      const id = action.payload;
      const item = state.cartItems.find((item) => item.id === id);
      if (item) item.quantity += 1;
    },
    decrementQuantity(state, action: PayloadAction<string>) {
      const id = action.payload;
      const item = state.cartItems.find((item) => item.id === id);
      if (item) {
        item.quantity -= 1;
        if (item.quantity <= 0) {
          state.cartItems = state.cartItems.filter((item) => item.id !== id);
        }
      }
    },
    clearCart(state) {
      state.cartItems = [];
    },
    setBuyerName(state, action: PayloadAction<string>) {
      state.buyerName = action.payload;
    },
    setCategoryId(state, action: PayloadAction<string>) {
      state.categoryId = action.payload;
    },
  },
});

export const {
  addToCart,
  removeFromCart,
  incrementQuantity,
  decrementQuantity,
  clearCart,
  setBuyerName,
  setCategoryId,
} = cartSlice.actions;

export default cartSlice.reducer;
