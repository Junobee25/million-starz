// Adapted from user's authApi.js
const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:8080/api/v1';

export interface GoogleUserInfo {
    name: string;
    email: string;
    picture?: string;
}

export interface AuthResponse {
    accessToken: string;
    refreshToken: string;
    memberId: number; // Added for ownership identification
}

export const checkGoogleUser = async (token: string): Promise<AuthResponse | null> => {
    try {
        console.log("Checking User with Token:", token);
        const response = await fetch(`${API_BASE_URL}/auth/social-login/GOOGLE/signin`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ accessToken: token }),
        });

        if (response.status === 401) {
            return null; // User not found
        }

        if (!response.ok) {
            throw new Error('Signin check failed');
        }

        return await response.json();
    } catch (error) {
        console.error("Check User Error:", error);
        throw error;
    }
};

export const registerGoogleUser = async (token: string, userInfo: GoogleUserInfo, nickname: string): Promise<AuthResponse> => {
    try {
        console.log("Registering User:", nickname);
        const response = await fetch(`${API_BASE_URL}/auth/social-login/GOOGLE/signup`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                socialAccessToken: token,
                memberName: nickname, // Use the provided nickname
                email: userInfo.email
            }),
        });

        if (!response.ok) {
            const errorData = await response.json().catch(() => ({}));
            throw new Error(errorData.message || 'Signup failed');
        }

        return await response.json();
    } catch (error) {
        console.error("Signup Error:", error);
        throw error;
    }
};

export const checkNicknameApi = async (nickname: string): Promise<boolean> => {
    try {
        // Remove @ if present for the API call (assuming backend expects raw name)
        // Or keep it if backend handles it. User previously said "starts with @" is required.
        // Let's send exactly what the user typed.
        console.log("Checking Nickname:", nickname);
        // User requested GET with Query Parameter (Standard)
        const params = new URLSearchParams({ memberName: nickname });
        const response = await fetch(`${API_BASE_URL}/member/check-nickname?${params.toString()}`, {
            method: 'GET',
            headers: { 'Content-Type': 'application/json' },
            // Body removed for GET request
        });

        if (response.status === 409) {
            return false; // Duplicate
        }

        if (!response.ok) {
            throw new Error("etc. error");
        }

        // Assuming 200 OK means available
        return true;
    } catch (error) {
        console.error("Check Nickname Error:", error);
        throw error;
    }
};

// Legacy support or combined flow if needed (can be removed if unused)
export const googleLogin = async (token: string, userInfo: GoogleUserInfo): Promise<AuthResponse> => {
    // Try signin
    const existingUser = await checkGoogleUser(token);
    if (existingUser) return existingUser;

    // If not found, auto-signup (Old behavior - usage should be updated to manual signup)
    // defaulting nickname to userInfo.name
    return await registerGoogleUser(token, userInfo, userInfo.name);
};
