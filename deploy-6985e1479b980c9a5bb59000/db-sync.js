const API_URL = '/.netlify/functions/sync';

async function fetchGlobalData() {
    try {
        console.log("Fetching global data...");
        const res = await fetch(API_URL);
        if (!res.ok) throw new Error('Sync failed');
        const data = await res.json();
        
        // Migration Helper: If Cloud is empty but Local has data, push Local -> Cloud.
        // Otherwise, Cloud -> Local (Server Wins).
        const handleSync = (localKey, remoteKey, remoteData) => {
            const localStr = localStorage.getItem(localKey);
            const isRemoteEmpty = !remoteData || (Array.isArray(remoteData) && remoteData.length === 0) || (typeof remoteData === 'object' && Object.keys(remoteData).length === 0);
            
            if (isRemoteEmpty && localStr) {
                try {
                    const localData = JSON.parse(localStr);
                    const isLocalEmpty = !localData || (Array.isArray(localData) && localData.length === 0) || (typeof localData === 'object' && Object.keys(localData).length === 0);
                    
                    if (!isLocalEmpty) {
                        console.log(`[Migration] pushing local ${localKey} to cloud...`);
                        syncData(remoteKey, localData);
                        return localData; // Use local data for this session
                    }
                } catch(e) { console.error("Migration parse error", e); }
            }
            
            // Standard Case: If remote has data, or both are empty, update local to match remote
            if (remoteData) {
                localStorage.setItem(localKey, JSON.stringify(remoteData));
            }
            return remoteData;
        };

        // Process specific keys
        if (data.users !== undefined) data.users = handleSync('jcm_users', 'jcm_users', data.users);
        if (data.cats !== undefined) data.cats = handleSync('jcm_cats', 'jcm_cats', data.cats);
        if (data.deliveries !== undefined) data.deliveries = handleSync('jcm_deliveries', 'jcm_deliveries', data.deliveries);
        if (data.receipts !== undefined) data.receipts = handleSync('jcm_receipts', 'jcm_receipts', data.receipts);
        if (data.napData !== undefined) data.napData = handleSync('napManagerData_v19', 'jcm_napbox', data.napData);

        return data;
    } catch (e) {
        console.warn("Working offline or sync error:", e);
        return null;
    }
}

async function syncData(key, value) {
    // Always save local first for instant UI feedback
    // Map remote keys to local keys for storage consistency
    let localKey = key;
    if (key === 'jcm_napbox') localKey = 'napManagerData_v19';
    
    localStorage.setItem(localKey, JSON.stringify(value));
    
    // Background save to cloud
    try {
        await fetch(API_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ key, value })
        });
        console.log("Cloud sync complete for", key);
    } catch (e) {
        console.error("Cloud sync failed:", e);
    }
}