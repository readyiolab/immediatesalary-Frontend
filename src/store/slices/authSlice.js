import { createSlice } from '@reduxjs/toolkit';

const getInitialUser = () => {
    if (typeof window !== 'undefined') {
        const storedUser = localStorage.getItem('user');
        if (storedUser) {
            try {
                return JSON.parse(storedUser);
            } catch (e) {
                return null;
            }
        }
    }
    return null;
};

const initialState = {
    user: getInitialUser(),
    isAuthenticated: !!getInitialUser(),
    loading: true, // Typically managed globally or via an async thunk if we verify auth on app load
};

const authSlice = createSlice({
    name: 'auth',
    initialState,
    reducers: {
        setUser: (state, action) => {
            state.user = action.payload;
            state.isAuthenticated = !!action.payload;
            if (action.payload) {
                localStorage.setItem('user', JSON.stringify(action.payload));
            } else {
                localStorage.removeItem('user');
            }
        },
        logout: (state) => {
            state.user = null;
            state.isAuthenticated = false;
            localStorage.removeItem('user');
            localStorage.removeItem('token');
            // If there are other tokens like refreshToken, remove them here
        },
        setAuthLoading: (state, action) => {
            state.loading = action.payload;
        },
    },
});

export const { setUser, logout, setAuthLoading } = authSlice.actions;

export default authSlice.reducer;
