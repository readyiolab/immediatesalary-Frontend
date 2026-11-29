import { createSlice } from '@reduxjs/toolkit';

// Retrieve sidebar state from localStorage if it exists
const getInitialSidebarState = () => {
    if (typeof window !== 'undefined') {
        const saved = localStorage.getItem('sidebar_collapsed');
        return saved === 'true';
    }
    return false;
};

const initialState = {
    isSidebarCollapsed: getInitialSidebarState(),
    isMobileMenuOpen: false,
    isLoading: false,
    loadingMessage: '',
};

const uiSlice = createSlice({
    name: 'ui',
    initialState,
    reducers: {
        toggleSidebar: (state) => {
            state.isSidebarCollapsed = !state.isSidebarCollapsed;
            localStorage.setItem('sidebar_collapsed', String(state.isSidebarCollapsed));
        },
        setSidebarCollapsed: (state, action) => {
            state.isSidebarCollapsed = action.payload;
            localStorage.setItem('sidebar_collapsed', String(action.payload));
        },
        toggleMobileMenu: (state) => {
            state.isMobileMenuOpen = !state.isMobileMenuOpen;
        },
        setIsMobileMenuOpen: (state, action) => {
            state.isMobileMenuOpen = action.payload;
        },
        setGlobalLoading: (state, action) => {
            // payload can be a boolean or an object { loading: boolean, message: string }
            if (typeof action.payload === 'boolean') {
                state.isLoading = action.payload;
                state.loadingMessage = '';
            } else {
                state.isLoading = action.payload.loading;
                state.loadingMessage = action.payload.message || '';
            }
        },
    },
});

export const {
    toggleSidebar,
    setSidebarCollapsed,
    toggleMobileMenu,
    setIsMobileMenuOpen,
    setGlobalLoading,
} = uiSlice.actions;

export default uiSlice.reducer;
