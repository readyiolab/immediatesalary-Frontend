const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || 'http://localhost:5000';

let ioModulePromise = null;
const getIo = async () => {
    if (!ioModulePromise) {
        ioModulePromise = import('socket.io-client').then((m) => m.io || m.default);
    }
    return ioModulePromise;
};

class SocketService {
    constructor() {
        this.socket = null;
        this.isConnected = false;
        this.listeners = new Map();
    }

    async connect(options = {}) {
        const { adminId, roleCode, userId } = options;
        if (this.socket) {
            this.socket.disconnect();
        }

        const query = {};
        if (adminId != null && adminId !== '') query.adminId = String(adminId);
        if (roleCode != null && roleCode !== '') query.roleCode = String(roleCode);
        if (userId != null && userId !== '') query.userId = String(userId);

        try {
            const io = await getIo();
            this.socket = io(SOCKET_URL, {
                withCredentials: true,
                transports: ['websocket', 'polling'],
                query,
            });

            this.socket.on('connect', () => {
                this.isConnected = true;
                console.log('[SocketService] Connected to server');
            });

            this.socket.on('disconnect', () => {
                this.isConnected = false;
                console.log('[SocketService] Disconnected from server');
            });

            this.socket.on('error', (err) => {
                console.error('[SocketService] Connection error:', err);
            });

            // Re-attach existing listeners
            this.listeners.forEach((callbacks, event) => {
                callbacks.forEach(cb => this.socket.on(event, cb));
            });
        } catch (err) {
            console.error('[SocketService] Failed to initialize socket.io:', err);
        }
    }

    disconnect() {
        if (this.socket) {
            this.socket.disconnect();
            this.socket = null;
            this.isConnected = false;
        }
    }

    on(event, callback) {
        if (!this.listeners.has(event)) {
            this.listeners.set(event, []);
        }
        this.listeners.get(event).push(callback);

        if (this.socket) {
            this.socket.on(event, callback);
        }
    }

    off(event, callback) {
        if (this.listeners.has(event)) {
            const callbacks = this.listeners.get(event);
            const index = callbacks.indexOf(callback);
            if (index !== -1) {
                callbacks.splice(index, 1);
            }
        }

        if (this.socket) {
            this.socket.off(event, callback);
        }
    }

    emit(event, data) {
        if (this.socket) {
            this.socket.emit(event, data);
        } else {
            console.warn('[SocketService] Attempted to emit before connection');
        }
    }
}

const socketService = new SocketService();
export default socketService;
