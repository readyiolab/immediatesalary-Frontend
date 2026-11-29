import { AuthProvider, AdminAuthProvider, NotificationProvider } from '@/contexts';
import { AppRouter } from '@/routes';
import ErrorBoundary from './components/common/ErrorBoundary';
import { TooltipProvider } from '@/components/ui/tooltip';
import { Provider } from 'react-redux';
import { store } from '@/store';
import GlobalLoader from './components/common/GlobalLoader';
import { QueryClientProvider } from '@tanstack/react-query';
import { queryClient } from '@/lib/api/queryClient';

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <Provider store={store}>
        <ErrorBoundary>
          <TooltipProvider>
            <AuthProvider>
              <AdminAuthProvider>
                <NotificationProvider>
                  <AppRouter />
                  <GlobalLoader />
                </NotificationProvider>
              </AdminAuthProvider>
            </AuthProvider>
          </TooltipProvider>
        </ErrorBoundary>
      </Provider>
    </QueryClientProvider>
  );
}

export default App;
