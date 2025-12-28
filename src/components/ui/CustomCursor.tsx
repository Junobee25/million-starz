"use client";

import { useEffect, useState } from "react";
import { motion, useMotionValue, animate } from "framer-motion";
import { useStore } from "@/stores/useStore";
//try
export default function CustomCursor() {
    // Helper to get center
    const getCenter = () => ({
        x: typeof window !== "undefined" ? window.innerWidth / 2 : 0,
        y: typeof window !== "undefined" ? window.innerHeight / 2 : 0,
    });

    const cursorX = useMotionValue(0);
    const cursorY = useMotionValue(0);

    // We strictly use this to control visibility/existence
    const [isLocked, setIsLocked] = useState(false);

    useEffect(() => {
        const handleMouseDown = (e: MouseEvent) => {
            if (!document.pointerLockElement) {
                // Set initial position to click coordinates so it animates FROM here
                cursorX.set(e.clientX);
                cursorY.set(e.clientY);
            }
        };

        const handlePointerLockChange = () => {
            if (document.pointerLockElement) {
                setIsLocked(true);
                // Animate TO Center
                const center = getCenter();
                animate(cursorX, center.x, { type: "spring", stiffness: 300, damping: 25 });
                animate(cursorY, center.y, { type: "spring", stiffness: 300, damping: 25 });
            } else {
                setIsLocked(false);
            }
        };

        const handleResize = () => {
            if (document.pointerLockElement) {
                const center = getCenter();
                cursorX.set(center.x);
                cursorY.set(center.y);
            }
        };

        window.addEventListener("mousedown", handleMouseDown);
        document.addEventListener("pointerlockchange", handlePointerLockChange);
        window.addEventListener("resize", handleResize);

        return () => {
            window.removeEventListener("mousedown", handleMouseDown);
            document.removeEventListener("pointerlockchange", handlePointerLockChange);
            window.removeEventListener("resize", handleResize);
        };
    }, [cursorX, cursorY]);

    if (!isLocked) return null;

    return (
        <motion.div
            style={{
                x: cursorX,
                y: cursorY,
                position: "fixed",
                top: 0,
                left: 0,
                pointerEvents: "none",
                zIndex: 9999,
            }}
            className="flex items-center justify-center pointer-events-none"
        >
            {/* Center the dot relative to the x/y coordinate using negative margins/translate */}
            <div className="relative -translate-x-1/2 -translate-y-1/2">
                {/* Visual: White Dot */}
                <div
                    className="w-2 h-2 bg-white rounded-full shadow-[0_0_8px_rgba(255,255,255,0.8)]"
                />
            </div>
        </motion.div>
    );
}
