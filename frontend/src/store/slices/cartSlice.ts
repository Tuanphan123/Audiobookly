import { createSlice } from '@reduxjs/toolkit';

interface CartState {
  items: any[];
  totalItems: number;
}

const initialState: CartState = {
  items: [],
  totalItems: 0
};

const cartSlice = createSlice({
  name: 'cart',
  initialState,
  reducers: {
    addToCart: (state, action) => {
      state.items.push(action.payload);
      state.totalItems += 1;
    },
    clearCart: (state) => {
      state.items = [];
      state.totalItems = 0;
    }
  }
});

export const { addToCart, clearCart } = cartSlice.actions;
export default cartSlice.reducer;