import { configureStore } from '@reduxjs/toolkit';
import uiReducer from './slices/uiSlice';
import authReducer from './slices/authSlice';
import adminAuthReducer from './slices/adminAuthSlice';

export const store = configureStore({
    reducer: {
        ui: uiReducer,
        auth: authReducer,
        adminAuth: adminAuthReducer,
    },
    middleware: (getDefaultMiddleware) =>
        getDefaultMiddleware({
            serializableCheck: false, // Sometimes needed if storing non-serializable objects (like socket instances or dates), though generally discouraged
        }),
});

export default store;
