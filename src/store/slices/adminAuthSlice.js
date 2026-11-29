import { createSlice } from '@reduxjs/toolkit';

const getInitialAdmin = () => {
    if (typeof window !== 'undefined') {
        const storedAdmin = localStorage.getItem('adminData');
        if (storedAdmin) {
            try {
                return JSON.parse(storedAdmin);
            } catch (e) {
                return null;
            }
        }
    }
    return null;
};

const initialState = {
    admin: getInitialAdmin(),
    isAdminAuthenticated: !!getInitialAdmin(),
    loading: true,
};

const adminAuthSlice = createSlice({
    name: 'adminAuth',
    initialState,
    reducers: {
        setAdmin: (state, action) => {
            state.admin = action.payload;
            state.isAdminAuthenticated = !!action.payload;
            if (action.payload) {
                localStorage.setItem('adminData', JSON.stringify(action.payload));
            } else {
                localStorage.removeItem('adminData');
            }
        },
        adminLogoutAction: (state) => {
            state.admin = null;
            state.isAdminAuthenticated = false;
            localStorage.removeItem('adminData');
        },
        setAdminLoading: (state, action) => {
            state.loading = action.payload;
        },
    },
});

export const { setAdmin, adminLogoutAction, setAdminLoading } = adminAuthSlice.actions;

export default adminAuthSlice.reducer;
