export const googleLogin = async (token, userInfo) => {
    const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:8080/api/v1';
    try {
        const response = await fetch(`${API_BASE_URL}/auth/social-login/GOOGLE/signin`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                accessToken: token
            }),
        });

        // Clone response to read JSON without consuming the body if needed later (though here we read it)
        const responseData = await response.clone().json().catch(() => null);

        if (response.status === 401 || (responseData && responseData.errorCode === 'UNAUTHORIZED')) {
            console.log("User not found (UNAUTHORIZED), attempting signup...");

            const signupResponse = await fetch(`${API_BASE_URL}/auth/social-login/GOOGLE/signup`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    socialAccessToken: token,
                    memberName: userInfo.name,
                    email: userInfo.email
                }),
            });

            if (!signupResponse.ok) {
                const errorData = await signupResponse.json().catch(() => ({}));
                throw new Error(errorData.message || 'Signup failed');
            }
            return await signupResponse.json();
        }

        if (!response.ok) {
            throw new Error('Login failed');
        }
        return await response.json();
    } catch (error) {
        console.error("Auth Error:", error);
        throw error;
    }
};
