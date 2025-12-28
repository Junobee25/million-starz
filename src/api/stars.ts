const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:8080/api/v1';

export interface StarInfoResponse {
    id: number;
    ownerId?: number; // Added for precise ownership check
    ownerName: string;
    linkUrl: string;
    imageUrl: string;
    purchaseDate?: string; // ISO 8601 string or similar
}


export interface StarBounds {
    minX: number;
    maxX: number;
    minY: number;
    maxY: number;
    minZ: number;
    maxZ: number;
}

export const getOwnedStars = async (bounds?: StarBounds): Promise<StarInfoResponse[]> => {
    try {
        let url = `${API_BASE_URL}/stars/owned`;

        if (bounds) {
            const params = new URLSearchParams({
                minX: bounds.minX.toString(),
                maxX: bounds.maxX.toString(),
                minY: bounds.minY.toString(),
                maxY: bounds.maxY.toString(),
                minZ: bounds.minZ.toString(),
                maxZ: bounds.maxZ.toString(),
            });
            url += `?${params.toString()}`;
        }

        const response = await fetch(url, {
            method: 'GET',
            headers: {
                'Content-Type': 'application/json',
            },
        });

        if (!response.ok) {
            console.warn(`Fetch owned stars failed (Status: ${response.status}). Returning empty list for dev stability.`);
            return [];
        }

        return await response.json();
    } catch (error) {
        console.warn("Error fetching owned stars (Backend offline?):", error);
        return [];
    }
};

export const getStarInfo = async (starId: number): Promise<StarInfoResponse | null> => {
    try {
        const response = await fetch(`${API_BASE_URL}/stars/info/${starId}`, {
            method: 'GET',
            headers: {
                'Content-Type': 'application/json',
            },
        });

        if (response.status === 404) {
            return null; // Start not found (or not initialized in DB, usually treats as unowned)
        }

        if (!response.ok) {
            throw new Error(`Failed to fetch star info: ${response.statusText}`);
        }

        return await response.json();
    } catch (error) {
        console.error("Get Star Info Error:", error);
        // Fallback to null (treat as unowned/default) if API fails to avoid blocking UI
        return null;
    }
};

export const updateStarLink = async (starIndex: number, linkUrl: string, token: string): Promise<void> => {
    try {
        const response = await fetch(`${API_BASE_URL}/stars/${starIndex}/link`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({ linkUrl })
        });

        if (!response.ok) {
            throw new Error(`Failed to update link: ${response.statusText}`);
        }
    } catch (error) {
        console.error("Update Star Link Error:", error);
        throw error;
    }
};

export const getMyStar = async (token: string): Promise<StarInfoResponse | null> => {
    try {
        const response = await fetch(`${API_BASE_URL}/stars/my/star`, {
            method: 'GET',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            }
        });

        if (response.status === 404 || response.status === 204) return null;

        if (!response.ok) {
            throw new Error(`Failed to fetch my star: ${response.statusText}`);
        }

        return await response.json();
    } catch (error) {
        console.error("Get My Star Error:", error);
        return null;
    }
};
// ... existing code ...

export const getStarCount = async (): Promise<number> => {
    try {
        const response = await fetch(`${API_BASE_URL}/stars/count`, {
            method: 'GET',
            headers: {
                'Content-Type': 'application/json',
            }
        });

        if (!response.ok) {
            return 0; // Fallback
        }

        const data = await response.json();
        // Handle if backend returns raw number (e.g. 150) or object { count: 150 }
        if (typeof data === 'number') {
            return data;
        }
        return data.count || 0;
    } catch (error) {
        console.warn("Get Star Count Error:", error);
        return 0; // Fallback
    }
};
