const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:8080/api/v1';

export interface PurchaseResponse {
    success: boolean;
    txId: string;
    message?: string;
}

export const purchaseStarApi = async (starId: number, orderId: string, token: string, x: number, y: number, z: number): Promise<PurchaseResponse> => {
    try {
        console.log(`Processing Purchase: Star #${starId}, Order: ${orderId}, Pos: [${x}, ${y}, ${z}]`);

        const response = await fetch(`${API_BASE_URL}/stars/purchase`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}` // Critical for ownership assignment
            },
            body: JSON.stringify({
                starId,
                orderId,
                x,
                y,
                z
            }),
        });

        if (!response.ok) {
            const errorData = await response.json().catch(() => ({}));

            // Handle specific backend errors
            if (response.status === 403) throw new Error("이미 별을 소유하고 있습니다. (계정당 1개 제한)");
            if (response.status === 409) throw new Error("이미 판매된 별입니다.");

            throw new Error(errorData.message || 'Purchase verification failed');
        }

        // Backend returns plain text "Purchase successful" sometimes
        const contentType = response.headers.get("content-type");
        if (contentType && contentType.indexOf("application/json") !== -1) {
            return await response.json();
        } else {
            // Treat plain text success as valid
            return { success: true, txId: orderId, message: await response.text() };
        }

    } catch (error) {
        console.error("Purchase API Error:", error);
        throw error;
    }
};
