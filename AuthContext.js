import React, { createContext, useContext, useState, useEffect } from 'react';
import { googleLogin as googleLoginApi } from '../api/authApi';

const AuthContext = createContext();

export function AuthProvider({ children }) {
    const [user, setUser] = useState(null);

    useEffect(() => {
        // Check for existing token/user in localStorage on mount
        const savedUser = localStorage.getItem('user_data');
        if (savedUser) {
            try {
                setUser(JSON.parse(savedUser));
            } catch (ignore) { }
        }
    }, []);

    const login = async (googleToken, userInfo) => {
        try {
            console.log("Google Access Token received:", googleToken);

            // Send token to backend
            const data = await googleLoginApi(googleToken, userInfo);

            // data contains { accessToken, refreshToken }
            console.log("Backend Login Success:", data);

            // Construct user object from userInfo (Google profile) + potential backend data
            // Since backend only returns tokens, we rely on Google userInfo for display
            const userProfile = {
                name: userInfo.name,
                email: userInfo.email,
                picture: userInfo.picture,
            };

            setUser(userProfile);
            localStorage.setItem('user_data', JSON.stringify(userProfile));
            localStorage.setItem('auth_token', data.accessToken);
            localStorage.setItem('refresh_token', data.refreshToken);

        } catch (error) {
            console.error("Login Failed", error);
            alert("로그인 처리 중 오류가 발생했습니다.");
        }
    };

    const logout = () => {
        // googleLogout(); // Not needed for auth-code flow usually on client side, but good practice if using SDK
        setUser(null);
        localStorage.removeItem('user_data');
        localStorage.removeItem('auth_token');
        localStorage.removeItem('refresh_token');
    };

    return (
        <AuthContext.Provider value={{ user, login, logout }}>
            {children}
        </AuthContext.Provider>
    );
}

export function useAuth() {
    return useContext(AuthContext);
}
