type Listener = () => void;

const listeners = new Set<Listener>();
let pendingRequest = 0;
let consumedRequest = 0;

export function requestCameraScan() {
    pendingRequest = Date.now();
    listeners.forEach((listener) => listener());
}

export function consumePendingCameraScan(): boolean {
    if (!pendingRequest || pendingRequest === consumedRequest) {
        return false;
    }

    consumedRequest = pendingRequest;
    return true;
}

export function subscribeToCameraScan(listener: Listener) {
    listeners.add(listener);
    return () => {
        listeners.delete(listener);
    };
}
