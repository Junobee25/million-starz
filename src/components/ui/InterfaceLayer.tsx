"use client";

import { useStore } from "@/stores/useStore";
import { AnimatePresence, motion } from "framer-motion";
import { X, Search, List } from "lucide-react"; // Import List
import { useState, useEffect } from "react";
import { PayPalScriptProvider, PayPalButtons, FUNDING } from "@paypal/react-paypal-js";
import { GoogleOAuthProvider, useGoogleLogin } from '@react-oauth/google';
import { getStarPosition } from "@/utils/starGenerator";
import LinkUpdateForm from "./LinkUpdateForm";
import SolarSystemHUD from './SolarSystemHUD';
import CustomCursor from "./CustomCursor";

// Wrapper to provide Google OAuth Context
export default function InterfaceLayer() {
    return (
        <GoogleOAuthProvider clientId={process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID || ""}>
            <InterfaceLayerContent />
            <CustomCursor />
        </GoogleOAuthProvider>
    );
}

function InterfaceLayerContent() {
    const isPurchaseModalOpen = useStore((state) => state.isPurchaseModalOpen);
    const setPurchaseModalOpen = useStore((state) => state.setPurchaseModalOpen);
    const purchaseStar = useStore((state) => state.purchaseStar);
    const currentUser = useStore((state) => state.currentUser);
    const selectedStar = useStore((state) => state.selectedStar);
    const isLoggedIn = useStore((state) => state.isLoggedIn);
    const ownedStars = useStore((state) => state.ownedStars);
    const loginWithGoogle = useStore((state) => state.loginWithGoogle);
    const isNicknameModalOpen = useStore((state) => state.isNicknameModalOpen); // Add
    const setNicknameModalOpen = useStore((state) => state.setNicknameModalOpen); // Add
    const setTeleportTarget = useStore((state) => state.setTeleportTarget); // Add for ESC cancel logic

    // Simulate payment loading
    const [isPaying, setIsPaying] = useState(false);

    // Close modals on ESC
    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === "Escape") {
                if (isPurchaseModalOpen) setPurchaseModalOpen(false);
                if (isNicknameModalOpen) setNicknameModalOpen(false);
                setTeleportTarget(null); // Optional: cancel teleport input?
            }
        };
        window.addEventListener("keydown", handleKeyDown);
        return () => window.removeEventListener("keydown", handleKeyDown);
    }, [isPurchaseModalOpen, isNicknameModalOpen, setPurchaseModalOpen, setNicknameModalOpen]);

    // State for live star count
    const [liveStarCount, setLiveStarCount] = useState<number | null>(null);
    const [isPaymentProcessing, setIsPaymentProcessing] = useState(false);

    useEffect(() => {
        const fetchCount = async () => {
            try {
                const { getStarCount } = await import("@/api/stars");
                const count = await getStarCount();
                setLiveStarCount(count);
            } catch (e) {
                console.error("Failed to fetch live stars count", e);
                setLiveStarCount(0);
            }
        };
        fetchCount();
    }, []);

    // Google Login Hook
    const googleLogin = useGoogleLogin({
        onSuccess: async (tokenResponse) => {
            console.log("Google Login Success, Token:", tokenResponse);
            try {
                // Fetch User Info using the Access Token
                const userInfoRes = await fetch("https://www.googleapis.com/oauth2/v3/userinfo", {
                    headers: {
                        Authorization: `Bearer ${tokenResponse.access_token}`,
                    },
                });
                const userInfo = await userInfoRes.json();

                // Call store action with Access Token + User Info
                await loginWithGoogle(tokenResponse.access_token, {
                    name: userInfo.name,
                    email: userInfo.email,
                    picture: userInfo.picture
                });
            } catch (err) {
                console.error("Failed to get user info or login back to server:", err);
                alert("An error occurred during Login processing.");
            }
        },
        onError: errorResponse => console.log("Google Login Failed", errorResponse),
    });

    // Derive owner logic: 
    // Always prefer the latest cache (ownedStars) over the snapshot (selectedStar.owner)
    const currentOwner = selectedStar ? (ownedStars[selectedStar.id] || selectedStar.owner) : null;

    return (
        <PayPalScriptProvider options={{
            clientId: process.env.NEXT_PUBLIC_PAYPAL_CLIENT_ID || "",
            currency: "USD",
            intent: "capture",
        }}>
            <div className="absolute inset-0 pointer-events-none z-10 flex flex-col justify-between p-4 sm:p-8">
                {/* SolarSystemHUD moved inside the stack below */}

                {/* Header: Logo, Title, Login */}
                <AnimatePresence>
                    {isPurchaseModalOpen && selectedStar && (
                        <motion.div
                            initial={{ opacity: 0, scale: 0.9 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0, scale: 0.9, pointerEvents: "none" }}
                            className="absolute inset-0 flex items-center justify-center p-4 pointer-events-auto bg-black/40 backdrop-blur-sm"
                        >
                            <div className="bg-black/80 border border-white/20 p-6 rounded-2xl max-w-sm w-full shadow-2xl backdrop-blur-md relative overflow-hidden">
                                {/* Decorative background gradients */}
                                <div className="absolute -top-10 -right-10 w-40 h-40 bg-purple-600/30 rounded-full blur-3xl"></div>
                                <div className="absolute -bottom-10 -left-10 w-40 h-40 bg-blue-600/30 rounded-full blur-3xl"></div>

                                <button
                                    onClick={() => setPurchaseModalOpen(false)}
                                    className="absolute top-4 right-4 text-white/50 hover:text-white transition-colors"
                                >
                                    <X size={20} />
                                </button>

                                <h2 className="text-2xl font-black text-white mb-1">STAR #{selectedStar.id}</h2>
                                <p className="text-white/50 text-sm mb-6 flex items-center gap-2">
                                    Coordinates: {selectedStar.position.map(n => Math.round(n)).join(", ")}
                                </p>

                                {currentOwner ? (
                                    // OWNED STATE
                                    <div className="space-y-4">
                                        <div className="bg-white/5 p-4 rounded-xl border border-white/10">
                                            <div className="flex justify-between items-center mb-2">
                                                <span className="text-white/70">Status</span>
                                                <span className="text-red-400 font-bold bg-red-400/10 px-2 py-1 rounded text-xs">OWNED</span>
                                            </div>
                                            <div className="flex justify-between items-center">
                                                <span className="text-white/70">Owner</span>
                                                <span className="text-xl font-bold text-white">{currentOwner.name}</span>
                                            </div>

                                            {currentOwner.purchaseDate && (
                                                <div className="flex justify-between items-center mt-2 pt-2 border-t border-white/5">
                                                    <span className="text-white/50 text-xs">Established</span>
                                                    <span className="text-white/70 text-xs font-mono">
                                                        {(() => {
                                                            try {
                                                                let dateStr = currentOwner.purchaseDate!;
                                                                // Safe truncation for microseconds
                                                                if (dateStr.includes('.') && dateStr.split('.')[1].length > 3) {
                                                                    dateStr = dateStr.slice(0, dateStr.indexOf('.') + 4);
                                                                }
                                                                const date = new Date(dateStr);
                                                                const year = date.getFullYear();
                                                                const month = String(date.getMonth() + 1).padStart(2, '0');
                                                                const day = String(date.getDate()).padStart(2, '0');
                                                                return `${year}-${month}-${day}`;
                                                            } catch (e) {
                                                                return currentOwner.purchaseDate?.split('T')[0] || "";
                                                            }
                                                        })()}
                                                    </span>
                                                </div>
                                            )}
                                        </div>

                                        {currentOwner.message && (
                                            <div className="bg-purple-500/10 p-4 rounded-xl border border-purple-500/20">
                                                <p className="text-purple-200 italic">
                                                    "{currentOwner.message}"
                                                </p>
                                            </div>
                                        )}

                                        {/* Visit Link Button (For everyone, if link exists) */}
                                        {currentOwner.link && (
                                            <a
                                                href={currentOwner.link}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="block w-full py-3 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded-xl text-center transition-colors shadow-lg shadow-blue-900/20"
                                            >
                                                Visit Link ↗
                                            </a>
                                        )}

                                        {/* Ownership Check: Priority to ID, fallback to Name */}
                                        {((currentUser.id && currentOwner.id && currentUser.id === currentOwner.id) ||
                                            (!currentUser.id && currentOwner.name === currentUser.name)) && (
                                                <div className="mt-4 pt-4 border-t border-white/10">
                                                    <p className="text-green-400 text-sm text-center mb-2">
                                                        This is your star.
                                                    </p>
                                                    <LinkUpdateForm starId={selectedStar.id} currentLink={currentOwner.link || ""} />
                                                </div>
                                            )}

                                        {/* Purchase Date Display removed from bottom */}

                                        {/* Login Prompt for Owned Stars (if not logged in) */}
                                        {!isLoggedIn && (
                                            <div className="mt-4 pt-4 border-t border-white/10">
                                                <p className="text-white/40 text-xs text-center mb-3">
                                                    Login to find your stars
                                                </p>
                                                <button
                                                    onClick={() => googleLogin()} // Corrected to use the hook trigger
                                                    className="w-full py-2 bg-white/10 hover:bg-white/20 text-white text-sm font-bold rounded-lg flex items-center justify-center gap-2 transition-colors border border-white/10"
                                                >
                                                    {/* Google Icon SVG */}
                                                    <svg className="w-4 h-4" viewBox="0 0 24 24">
                                                        <path
                                                            d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                                                            fill="#4285F4"
                                                        />
                                                        <path
                                                            d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                                                            fill="#34A853"
                                                        />
                                                        <path
                                                            d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.26.81-.58z"
                                                            fill="#FBBC05"
                                                        />
                                                        <path
                                                            d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                                                            fill="#EA4335"
                                                        />
                                                    </svg>
                                                    Login with Google
                                                </button>
                                            </div>
                                        )}
                                    </div>
                                ) : (
                                    // AVAILABLE STATE
                                    <>
                                        <div className="bg-white/5 p-4 rounded-xl mb-6 border border-white/10">
                                            <div className="flex justify-between items-center mb-2">
                                                <span className="text-white/70">Status</span>
                                                <span className="text-green-400 font-bold bg-green-400/10 px-2 py-1 rounded text-xs">AVAILABLE</span>
                                            </div>
                                            <div className="flex justify-between items-center">
                                                <span className="text-white/70">Price</span>
                                                <span className="text-2xl font-bold text-white">$0.99</span>
                                            </div>
                                        </div>

                                        {/* Purchase Flow (Login -> Payment) */}
                                        {!isLoggedIn ? (
                                            // 1. Not Logged In -> Show Google Login Button
                                            <div className="space-y-4 flex flex-col items-center">
                                                <p className="text-white/60 text-sm mb-2 text-center">
                                                    You must login to purchase a star.
                                                </p>
                                                <button
                                                    onClick={() => googleLogin()}
                                                    className="w-full py-3 bg-white text-black font-bold rounded-xl flex items-center justify-center gap-2 hover:bg-gray-200 transition-colors"
                                                >
                                                    {/* Google Icon SVG */}
                                                    <svg className="w-5 h-5" viewBox="0 0 24 24">
                                                        <path
                                                            d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                                                            fill="#4285F4"
                                                        />
                                                        <path
                                                            d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                                                            fill="#34A853"
                                                        />
                                                        <path
                                                            d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.26.81-.58z"
                                                            fill="#FBBC05"
                                                        />
                                                        <path
                                                            d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                                                            fill="#EA4335"
                                                        />
                                                    </svg>
                                                    Login with Google
                                                </button>
                                            </div>
                                        ) : (
                                            // 2. Logged In -> Check Ownership Limit
                                            (() => {
                                                // Check if currentUser owns any star in the cache
                                                // Uses ID if available, otherwise fallback to name (mock data support)
                                                const alreadyOwnsStar = Object.values(ownedStars).some(u => {
                                                    if (u.id && currentUser.id) {
                                                        return u.id === currentUser.id;
                                                    }
                                                    return u.name === currentUser.name;
                                                });

                                                if (alreadyOwnsStar) {
                                                    return (
                                                        <div className="text-center p-4 bg-red-500/10 border border-red-500/20 rounded-xl">
                                                            <p className="text-red-400 font-bold mb-1">Purchase Unavailable</p>
                                                            <p className="text-white/60 text-sm">
                                                                You can only own one star per account.
                                                            </p>
                                                            <p className="text-white/40 text-xs mt-2">
                                                                (Multi-star ownership functionality - Coming Soon)
                                                            </p>
                                                        </div>
                                                    );
                                                }

                                                return (
                                                    <>
                                                        <p className="text-white/60 text-sm mb-6">
                                                            This star is unclaimed. Purchase it now to
                                                            broadcast your brand to the universe.
                                                        </p>
                                                        <div className="w-full relative z-10">
                                                            {isPaymentProcessing && (
                                                                <div className="absolute inset-0 z-50 bg-black/90 backdrop-blur-md flex flex-col items-center justify-center rounded-lg gap-4">
                                                                    <div className="w-10 h-10 border-4 border-white/10 border-t-blue-500 rounded-full animate-spin shadow-[0_0_15px_rgba(59,130,246,0.5)]"></div>
                                                                    <div className="text-center">
                                                                        <p className="text-white font-bold animate-pulse">Processing Payment...</p>
                                                                        <p className="text-white/40 text-xs mt-1">Please do not close this window</p>
                                                                    </div>
                                                                </div>
                                                            )}
                                                            <PayPalButtons
                                                                style={{ layout: "vertical", shape: "rect", label: "pay" }}
                                                                createOrder={(data, actions) => {
                                                                    setIsPaymentProcessing(true); // User clicked pay
                                                                    return actions.order.create({
                                                                        intent: "CAPTURE",
                                                                        purchase_units: [
                                                                            {
                                                                                amount: {
                                                                                    currency_code: "USD",
                                                                                    value: "0.99",
                                                                                },
                                                                                description: `Star #${selectedStar.id} Purchase`
                                                                            },
                                                                        ],
                                                                    });
                                                                }}
                                                                onCancel={() => setIsPaymentProcessing(false)}
                                                                onError={() => setIsPaymentProcessing(false)}
                                                                onApprove={async (data, actions) => {
                                                                    if (actions.order) {
                                                                        try {
                                                                            await actions.order.capture();
                                                                            // Pass Order ID to backend for verification
                                                                            await purchaseStar(selectedStar.id, data.orderID);
                                                                        } finally {
                                                                            setIsPaymentProcessing(false);
                                                                        }
                                                                        // Remove alert here, let store handle success/fail UI
                                                                    }
                                                                }}
                                                            />
                                                        </div>
                                                    </>
                                                );
                                            })()
                                        )}

                                    </>
                                )}

                                <p className="text-center text-xs text-white/30 mt-4">
                                    * Purchase is permanent and recorded on the blockchain (Simulation)
                                </p>
                            </div>
                        </motion.div>
                    )}
                </AnimatePresence>

                {/* HUD / Overlay elements */}

                {/* HUD Group 1: Top Left Stack (Capacity -> Coords -> Nav) */}
                <div className="absolute top-4 left-4 pointer-events-auto flex flex-col gap-2 items-start z-[40]">
                    {/* 1. Universe Capacity */}
                    <div className="bg-black/40 backdrop-blur-md border border-white/10 p-3 rounded-xl flex items-center gap-3 px-4 shadow-xl w-60 justify-between">
                        <div className="flex flex-col items-start">
                            <span className="text-white/50 text-[9px] uppercase tracking-wider font-bold">Universe Capacity</span>
                            <div className="flex items-baseline gap-1.5">
                                <span className="text-white text-base font-bold font-mono">
                                    {liveStarCount !== null ? liveStarCount.toLocaleString() : "..."}
                                </span>
                                <span className="text-white/40 text-[10px] font-mono">
                                    / 1,000,000
                                </span>
                            </div>
                        </div>
                        <div className="w-1.5 h-1.5 bg-green-500 rounded-full animate-pulse shadow-[0_0_8px_#22c55e]"></div>
                    </div>

                    {/* 2. Coordinates */}
                    <div className="bg-black/40 backdrop-blur-md border border-white/10 p-2 rounded-xl px-4 shadow-xl w-60 flex justify-between items-center">
                        <span className="text-white/30 text-[10px] uppercase tracking-wider">POS</span>
                        <span id="coordinates-hud" className="text-white/80 font-mono text-xs">0, 0, 0</span>
                    </div>

                    {/* 3. Solar System Nav (Imported Component) */}
                    <SolarSystemHUD />
                </div>

                {/* HUD Group 2: Bottom Left (Search) */}
                <div className="absolute bottom-4 left-4 pointer-events-auto z-[40]">
                    <CoordinateSearchInline />
                </div>

                {/* My Stars Button (Top Right) */}
                {isLoggedIn && (
                    <div className="absolute top-4 right-4 pointer-events-auto z-[50]">
                        <MyStarButton />
                    </div>
                )}

                {/* CoordinateSearch removed (integrated inline) */}

                {/* Nickname Signup Modal */}
                <AnimatePresence>
                    {isNicknameModalOpen && (
                        <NicknameModal />
                    )}
                </AnimatePresence>
                {/* Credits / Copyright */}
                <div className="absolute bottom-2 right-4 pointer-events-auto z-[30]">
                    <p className="text-[10px] text-white/20 hover:text-white/50 transition-colors cursor-help" title="Textures derived from NASA imagery via Three.js examples">
                        Assets courtesy of NASA & mrdoob/three.js
                    </p>
                </div>
            </div>
        </PayPalScriptProvider>
    );
}

function NicknameModal() {
    const completeSignup = useStore((state) => state.completeSignup);
    const setNicknameModalOpen = useStore((state) => state.setNicknameModalOpen);
    const [nickname, setNickname] = useState("@");
    const [error, setError] = useState("");
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [isChecked, setIsChecked] = useState(false);
    const [isChecking, setIsChecking] = useState(false);
    const [availableMsg, setAvailableMsg] = useState("");

    // Import checking function dynamically or moving it to store would be cleaner,
    // but for now directly importing from API file is okay or use helper.
    // Better to modify logic inside handleCheck
    const handleCheck = async () => {
        const regex = /^@[a-zA-Z0-9!@#$%^&*()_+\-=\[\]{ };':"\\|,.<>\/?]+$/;
        if (!regex.test(nickname)) {
            setError("Invalid format.");
            return;
        }
        if (nickname.length < 2) {
            setError("Please enter a nickname.");
            return;
        }

        setIsChecking(true);
        setError("");
        setAvailableMsg("");

        try {
            // Lazy import to avoid circular dep issues in some frameworks, though here standard import works if top-level
            const { checkNicknameApi } = await import("@/api/auth");
            const isAvailable = await checkNicknameApi(nickname);

            if (isAvailable) {
                setAvailableMsg("Nickname is available.");
                setIsChecked(true);
            } else {
                setError("Nickname is already taken.");
                setIsChecked(false);
            }
        } catch (err) {
            setError("Error checking nickname.");
            setIsChecked(false);
        } finally {
            setIsChecking(false);
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        // Validation: Starts with @, then alphanumeric/special chars
        // Regex: ^@[a-zA-Z0-9!@#$%^&*()_+\-=\[\]{ };':"\\|,.<>\/?]+$
        // "must start with @, then English, numbers, special chars allowed"
        const regex = /^@[a-zA-Z0-9!@#$%^&*()_+\-=\[\]{ };':"\\|,.<>\/?]+$/;

        if (!regex.test(nickname)) {
            setError("닉네임은 @로 시작해야 하며, 영어/숫자/특수문자만 사용 가능합니다.");
            return;
        }

        if (nickname.length < 2) {
            setError("닉네임을 입력해주세요.");
            return;
        }

        if (!isChecked) {
            setError("Please check nickname availability.");
            return;
        }

        setIsSubmitting(true);
        setError("");

        try {
            await completeSignup(nickname);
            // Modal closes automatically via store state update
        } catch (err) {
            setError("Error occurred during signup. Please try again.");
            setIsSubmitting(false);
        }
    };

    return (
        <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, pointerEvents: 'none' }}
            className="absolute inset-0 flex items-center justify-center p-4 pointer-events-auto z-[60] bg-black/60 backdrop-blur-md"
        >
            <motion.div
                initial={{ scale: 0.9, y: 20 }}
                animate={{ scale: 1, y: 0 }}
                className="bg-black/80 border border-white/20 p-8 rounded-2xl max-w-sm w-full shadow-2xl relative overflow-hidden"
            >
                <h2 className="text-2xl font-bold text-white mb-2">Welcome, Explorer</h2>
                <p className="text-white/60 text-sm mb-6">
                    Before starting your journey, please set a unique nickname.
                </p>

                <form onSubmit={handleSubmit} className="space-y-4">
                    <div>
                        <label className="text-xs text-white/50 uppercase tracking-wider mb-1 block">Nickname</label>
                        <div className="flex gap-2">
                            <input
                                type="text"
                                value={nickname}
                                onChange={(e) => {
                                    const val = e.target.value;
                                    // Enforce @ at start
                                    if (val.length === 0) setNickname("@");
                                    else if (!val.startsWith("@")) setNickname("@" + val.replace(/@/g, ''));
                                    else setNickname(val);

                                    // Reset valid status on change
                                    setError("");
                                    setAvailableMsg("");
                                    setIsChecked(false);
                                }}
                                className="flex-1 bg-white/10 border border-white/20 rounded-xl px-4 py-3 text-white font-mono focus:outline-none focus:border-white/50 transition-colors"
                                placeholder="@nickname"
                            />
                            <button
                                type="button"
                                onClick={handleCheck}
                                disabled={isChecking || nickname.length < 2}
                                className="px-4 bg-white/10 border border-white/20 rounded-xl text-white font-bold text-sm hover:bg-white/20 transition-colors disabled:opacity-50 whitespace-nowrap"
                            >
                                {isChecking ? "..." : "Check"}
                            </button>
                        </div>
                        {error && <p className="text-red-400 text-xs mt-2">{error}</p>}
                        {availableMsg && <p className="text-green-400 text-xs mt-2">{availableMsg}</p>}
                    </div>

                    <button
                        type="submit"
                        disabled={isSubmitting}
                        className="w-full py-3 bg-white text-black font-bold rounded-xl hover:bg-gray-200 transition-colors disabled:opacity-50"
                    >
                        {isSubmitting ? "Creating Identity..." : "Start Journey"}
                    </button>

                    <button
                        type="button"
                        onClick={() => setNicknameModalOpen(false)}
                        className="w-full py-2 text-white/40 text-sm hover:text-white transition-colors"
                    >
                        Cancel
                    </button>
                </form>
            </motion.div>
        </motion.div>
    )
}

function CoordinateSearchInline() {
    const setTeleportTarget = useStore((state) => state.setTeleportTarget);
    const [input, setInput] = useState("");

    const handleSearch = (e: React.FormEvent) => {
        e.preventDefault();
        try {
            // Check if input is a single number (Star ID)
            if (!input.includes(",") && !isNaN(Number(input))) {
                const starId = parseInt(input.trim(), 10);
                // Sanity check
                if (starId >= 0 && starId < 1000000) {
                    const pos = getStarPosition(starId);
                    console.log(`Teleporting to Star #${starId} at`, pos);
                    setTeleportTarget({ position: pos });
                    setInput("");
                    return;
                } else {
                    alert("Star ID out of range (0-999999)");
                    return;
                }
            }

            const coords = input.split(",").map(n => parseFloat(n.trim()));
            if (coords.length === 3 && coords.every(n => !isNaN(n))) {
                setTeleportTarget({ position: coords as [number, number, number] });
                setInput("");
            } else {
                alert("Invalid format. Use 'ID' or 'x, y, z'");
            }
        } catch (err) {
            alert("Error parsing input");
        }
    };

    return (
        <form onSubmit={handleSearch} className="flex items-center gap-2 bg-black/40 backdrop-blur-md border border-white/10 p-2 rounded-xl shadow-xl">
            <span className="text-white/50 pl-2 text-[10px] uppercase font-bold">Search</span>
            <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="ID or x, y, z"
                className="bg-transparent text-white w-28 outline-none font-mono text-xs placeholder:text-white/20"
            />
            <button type="submit" className="bg-white/10 hover:bg-white/20 text-white p-1.5 rounded-lg transition-colors">
                <Search size={12} />
            </button>
        </form>
    );
}

function MyStarButton() {
    const [isLoading, setIsLoading] = useState(false);
    const setTeleportTarget = useStore((state) => state.setTeleportTarget);
    const setPurchaseModalOpen = useStore((state) => state.setPurchaseModalOpen);
    const setSelectedStar = useStore((state) => state.setSelectedStar);

    const handleMyStarClick = async () => {
        const token = localStorage.getItem('auth_token');
        if (!token) return;

        setIsLoading(true);
        try {
            // Lazy import
            const { getMyStar } = await import("@/api/stars");
            const star = await getMyStar(token);

            if (star) {
                import("@/utils/starGenerator").then(({ getStarPosition }) => {
                    const pos = getStarPosition(star.id);
                    setTeleportTarget({ position: pos });

                    setSelectedStar({
                        id: star.id,
                        position: pos,
                        owner: {
                            id: star.ownerId,
                            name: star.ownerName,
                            link: star.linkUrl,
                            purchaseDate: star.purchaseDate
                        }
                    });
                    setPurchaseModalOpen(true);
                });
            } else {
                alert("You don't own a star yet.");
            }
        } catch (e) {
            console.error(e);
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <button
            onClick={handleMyStarClick}
            disabled={isLoading}
            className="bg-white/10 hover:bg-white/20 text-white font-bold py-2 px-4 rounded-xl border border-white/20 transition-colors backdrop-blur-md flex items-center gap-2"
        >
            <span className="text-xl">★</span>
            <span className="">{isLoading ? "Locating..." : "My Star"}</span>
        </button>
    );
}

