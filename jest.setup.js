// Node 23+ introduced a native localStorage that throws an error when accessed 
// without a specific flag. We overwrite it to avoid SecurityError.
Object.defineProperty(global, 'localStorage', {
    value: {
        getItem: () => null,
        setItem: () => { },
        removeItem: () => { },
        clear: () => { },
        length: 0,
        key: () => null,
    },
    configurable: true,
    enumerable: true,
});

Object.defineProperty(global, 'sessionStorage', {
    value: {
        getItem: () => null,
        setItem: () => { },
        removeItem: () => { },
        clear: () => { },
        length: 0,
        key: () => null,
    },
    configurable: true,
    enumerable: true,
});
