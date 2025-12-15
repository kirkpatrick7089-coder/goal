/**
 * Scheduled Payments Redux Slice
 */

import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import { ScheduledPayment } from '../../models/types';

interface PaymentsState {
  payments: ScheduledPayment[];
  loading: boolean;
  error: string | null;
}

const initialState: PaymentsState = {
  payments: [],
  loading: false,
  error: null,
};

const paymentsSlice = createSlice({
  name: 'payments',
  initialState,
  reducers: {
    setPayments: (state, action: PayloadAction<ScheduledPayment[]>) => {
      state.payments = action.payload;
    },
    addPayment: (state, action: PayloadAction<ScheduledPayment>) => {
      state.payments.push(action.payload);
    },
    updatePayment: (state, action: PayloadAction<ScheduledPayment>) => {
      const index = state.payments.findIndex(p => p.id === action.payload.id);
      if (index !== -1) {
        state.payments[index] = action.payload;
      }
    },
    removePayment: (state, action: PayloadAction<number>) => {
      state.payments = state.payments.filter(p => p.id !== action.payload);
    },
    setLoading: (state, action: PayloadAction<boolean>) => {
      state.loading = action.payload;
    },
    setError: (state, action: PayloadAction<string | null>) => {
      state.error = action.payload;
    },
  },
});

export const { setPayments, addPayment, updatePayment, removePayment, setLoading, setError } = paymentsSlice.actions;
export default paymentsSlice.reducer;
