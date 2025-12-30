import { create } from 'zustand';

interface User {
    id?: number; // Added for ownership check
    name: string;
    message?: string;
    link?: string; // URL to redirect to
    purchaseDate?: string; // Added for display
}

interface StarData {
    id: number;
    position: [number, number, number];
    owner?: {
        id?: number;
        name: string;
        message?: string;
        link?: string;
        purchaseDate?: string;
    };
}

interface StoreState {
    selectedStar: StarData | null;
    setSelectedStar: (star: StarData | null) => void;

    // UI State
    isPurchaseModalOpen: boolean;
    setPurchaseModalOpen: (isOpen: boolean) => void;

    // Ownership Logic
    ownedStars: Record<number, User>;
    currentUser: User;

    // Auth Logic
    isLoggedIn: boolean;
    loginWithGoogle: (accessToken: string, userInfo: GoogleUserInfo) => Promise<void>;

    // Cleanup / Signup Flow
    isNicknameModalOpen: boolean;
    setNicknameModalOpen: (isOpen: boolean) => void;
    pendingGoogleUser: { token: string; userInfo: GoogleUserInfo } | null;
    completeSignup: (nickname: string) => Promise<void>;

    // Cursor State
    isHoveringClickable: boolean;
    setIsHoveringClickable: (isHovering: boolean) => void;

    // Teleportation (Static)
    teleportTarget: { position: [number, number, number]; viewDistance?: number } | null;
    setTeleportTarget: (target: { position: [number, number, number]; viewDistance?: number } | null) => void;

    // Camera Locking (Dynamic Planets)
    lockTarget: string | null;
    setLockTarget: (name: string | null) => void;

    // Actions
    purchaseStar: (starId: number, orderId: string) => Promise<void>;
    fetchStarInfo: (starId: number) => Promise<{ id: number; owner: User } | null>;
    fetchOwnedStars: (bounds?: { minX: number; maxX: number; minY: number; maxY: number; minZ: number; maxZ: number; }) => Promise<void>;
    updateStarLink: (starId: number, linkUrl: string) => Promise<void>;

    // Planet Registry for HUD Teleport
    planetRefs: Record<string, React.MutableRefObject<THREE.Group | THREE.Mesh | null>>;
    registerPlanet: (name: string, ref: React.MutableRefObject<THREE.Group | THREE.Mesh | null>) => void;
}

import { checkGoogleUser, registerGoogleUser, GoogleUserInfo } from '@/api/auth';
import { purchaseStarApi } from '@/api/payment';
import { getStarInfo, getOwnedStars } from '@/api/stars';

import { getStarPosition } from '@/utils/starGenerator';
import * as THREE from 'three';

export const useStore = create<StoreState>((set, get) => ({
    selectedStar: null,
    setSelectedStar: (star) => set({ selectedStar: star }),

    isPurchaseModalOpen: false,
    setPurchaseModalOpen: (isOpen) => set({ isPurchaseModalOpen: isOpen }),

    // Mock Initial Data (Keep them or fetch from real API later)
    ownedStars: {
        12: { name: "Elon", message: "Mars is next.", link: "https://spacex.com", purchaseDate: "2025-12-28T21:41:14.578691" },
        42: { name: "Douglas", message: "Don't panic.", link: "https://google.com", purchaseDate: "2025-05-25T11:00:00.123456" }
    },
    currentUser: { name: "Guest", message: "" },

    // Auth Logic
    isLoggedIn: false,

    // Signup Flow State
    isNicknameModalOpen: false,
    setNicknameModalOpen: (isOpen) => set({ isNicknameModalOpen: isOpen }),
    pendingGoogleUser: null,

    // Cursor State
    isHoveringClickable: false,
    setIsHoveringClickable: (isHovering) => set({ isHoveringClickable: isHovering }),

    loginWithGoogle: async (accessToken: string, userInfo: GoogleUserInfo) => {
        try {
            console.log("Login with Access Token:", accessToken);

            // 1. Check if user exists (Signin)
            const authResponse = await checkGoogleUser(accessToken);

            if (authResponse) {
                // User exists -> Log in
                console.log("Backend Auth Success:", authResponse);
                set({
                    isLoggedIn: true,
                    currentUser: {
                        id: authResponse.memberId, // Save ID
                        name: userInfo.name, // Ideally get from backend response if possible
                        message: "Explorer",
                    }
                });
                localStorage.setItem('auth_token', authResponse.accessToken);
                localStorage.setItem('refresh_token', authResponse.refreshToken);
            } else {
                // User not found -> Open Nickname Modal
                console.log("User not found, prompting for nickname...");
                set({
                    pendingGoogleUser: { token: accessToken, userInfo },
                    isNicknameModalOpen: true
                });
            }

        } catch (error) {
            console.error("Login Failed in Store:", error);
            alert("Login failed.");
        }
    },

    completeSignup: async (nickname: string) => {
        const { pendingGoogleUser } = get();
        if (!pendingGoogleUser) {
            alert("Signup session expired. Please login again.");
            set({ isNicknameModalOpen: false });
            return;
        }

        try {
            const { token, userInfo } = pendingGoogleUser;
            const authResponse = await registerGoogleUser(token, userInfo, nickname);

            console.log("Signup Success:", authResponse);

            set({
                isLoggedIn: true,
                currentUser: {
                    id: authResponse.memberId, // Save ID
                    name: nickname,
                    message: "New Explorer"
                },
                isNicknameModalOpen: false,
                pendingGoogleUser: null
            });

            localStorage.setItem('auth_token', authResponse.accessToken);
            localStorage.setItem('refresh_token', authResponse.refreshToken);

        } catch (error) {
            console.error("Signup Failed:", error);
            throw error; // Let the component handle the alert
        }
    },

    // Teleportation
    // Teleportation
    teleportTarget: null,
    setTeleportTarget: (target) => set({ teleportTarget: target, lockTarget: null }), // Clear lock when teleporting static

    lockTarget: null,
    setLockTarget: (name) => set({ lockTarget: name, teleportTarget: null }), // Clear static target when locking

    purchaseStar: async (starId, orderId) => {
        const { currentUser, setPurchaseModalOpen } = get();

        // 1. Get Token
        const token = localStorage.getItem('auth_token');
        if (!token) {
            alert("Login required.");
            return;
        }

        try {
            // 2. Calculate Position & Call Backend API
            const [x, y, z] = getStarPosition(starId);
            await purchaseStarApi(starId, orderId, token, x, y, z);

            // 3. Update Local State (Optimistic or Confirmed)
            // Ideally re-fetch owned stars from backend, but here we update manually
            set((state) => ({
                ownedStars: {
                    ...state.ownedStars,
                    [starId]: currentUser
                },
                // Update selected star immediately to reflect ownership
                selectedStar: state.selectedStar ? {
                    ...state.selectedStar,
                    owner: currentUser
                } : null,
                isPurchaseModalOpen: false // Close modal on success
            }));

            alert(`Star #${starId} purchase successful!`);

        } catch (error: any) {
            console.error("Purchase Failed:", error);
            alert(`Purchase failed: ${error.message}`);
        }
    },

    fetchStarInfo: async (starId: number) => {
        try {
            const data = await getStarInfo(starId);
            if (data) {
                const owner: User = {
                    id: data.ownerId, // Save ID
                    name: data.ownerName || "Unknown",
                    message: "", // Message removed from backend
                    link: data.linkUrl,
                    purchaseDate: data.purchaseDate
                };

                // Update cache
                set((state) => ({
                    ownedStars: {
                        ...state.ownedStars,
                        [starId]: owner
                    }
                }));

                // Return the full object for immediate usage if needed
                return { id: starId, owner };
            }
            return null; // Not owned
        } catch (error) {
            console.error("Fetch Star Info Failed:", error);
            return null;
        }
    },

    fetchOwnedStars: async (bounds?: { minX: number; maxX: number; minY: number; maxY: number; minZ: number; maxZ: number; }) => {
        try {
            const stars = await getOwnedStars(bounds);
            if (stars && stars.length > 0) {
                const newOwnedStars: Record<number, User> = {};
                stars.forEach(star => {
                    newOwnedStars[star.id] = {
                        id: star.ownerId, // Save ID
                        name: star.ownerName || "Unknown",
                        message: "",
                        link: star.linkUrl,
                        purchaseDate: star.purchaseDate
                    };
                });

                set((state) => ({
                    ownedStars: {
                        ...state.ownedStars,
                        ...newOwnedStars
                    }
                }));
            }
        } catch (error) {
            console.error("Fetch Owned Stars Failed:", error);
        }
    },

    updateStarLink: async (starId: number, linkUrl: string) => {
        const token = localStorage.getItem('auth_token');
        if (!token) throw new Error("Not logged in");

        try {
            await import('@/api/stars').then(mod => mod.updateStarLink(starId, linkUrl, token));

            // Optimistic Update
            set((state) => {
                const updatedOwner = state.ownedStars[starId] ? { ...state.ownedStars[starId], link: linkUrl } : undefined;

                return {
                    ownedStars: {
                        ...state.ownedStars,
                        [starId]: updatedOwner || state.ownedStars[starId]
                    },
                    selectedStar: state.selectedStar?.id === starId && state.selectedStar.owner
                        ? { ...state.selectedStar, owner: { ...state.selectedStar.owner, link: linkUrl } }
                        : state.selectedStar
                };
            });
            alert("Link successfully connected!");
            set({ isPurchaseModalOpen: false });
        } catch (error) {
            console.error("Update Link Failed:", error);
            alert("Link update failed.");
        }
    },

    // Planet Registry
    planetRefs: {},
    registerPlanet: (name, ref) => set((state) => ({
        planetRefs: { ...state.planetRefs, [name]: ref }
    }))
}));
