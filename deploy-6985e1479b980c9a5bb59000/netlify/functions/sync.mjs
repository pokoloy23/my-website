import { getStore } from '@netlify/blobs';

export default async (req, context) => {
    const store = getStore('jcm-store');
    const method = req.method;

    if (method === 'GET') {
        try {
            // Fetch all keys in parallel
            const [users, cats, deliveries, receipts, napData] = await Promise.all([
                store.get('jcm_users', { type: 'json' }),
                store.get('jcm_cats', { type: 'json' }),
                store.get('jcm_deliveries', { type: 'json' }),
                store.get('jcm_receipts', { type: 'json' }),
                store.get('jcm_napbox', { type: 'json' })
            ]);

            return new Response(JSON.stringify({
                users: users || [], 
                cats: cats || [],
                deliveries: deliveries || {},
                receipts: receipts || [],
                napData: napData || {}
            }), {
                headers: { 'Content-Type': 'application/json' }
            });
        } catch (err) {
            console.error("Sync GET error:", err);
            return new Response(JSON.stringify({ error: err.message }), { status: 500 });
        }
    }

    if (method === 'POST') {
        try {
            const body = await req.json();
            const { key, value } = body;

            if (!key) return new Response("Missing key", { status: 400 });

            // Store the value
            // Note: set supports string, ArrayBuffer, Blob, or stream. 
            // We stringify JSON to ensure safe storage and consistent retrieval.
            await store.set(key, JSON.stringify(value));
            
            return new Response(JSON.stringify({ success: true }), { 
                headers: { 'Content-Type': 'application/json' }
            });
        } catch (err) {
             console.error("Sync POST error:", err);
            return new Response(JSON.stringify({ error: err.message }), { status: 500 });
        }
    }

    return new Response("Method not allowed", { status: 405 });
};
