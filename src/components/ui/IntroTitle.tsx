'use client';

import { motion } from 'framer-motion';
import { useEffect, useState } from 'react';

export default function IntroTitle() {
    const [visible, setVisible] = useState(true);

    useEffect(() => {
        // Start fading out after a short delay (e.g., 0.5s) so the user sees it clearly first
        const timer = setTimeout(() => {
            setVisible(false);
        }, 500);
        return () => clearTimeout(timer);
    }, []);

    return (
        <motion.div
            initial={{ opacity: 1 }}
            animate={{ opacity: visible ? 1 : 0 }}
            transition={{ duration: 3, ease: "easeOut" }} // 3-second fade out
            className="absolute inset-0 flex items-center justify-center text-white pointer-events-none z-10 select-none"
        >
            <div className="text-center">
                <h1 className="text-6xl md:text-8xl font-black tracking-tighter bg-clip-text text-transparent bg-gradient-to-b from-white to-gray-600">
                    THE UNIVERSE
                </h1>
                <p className="mt-4 text-purple-200 text-lg animate-pulse tracking-widest uppercase">
                    Own a Star. Leave a Legacy.
                </p>
            </div>
        </motion.div>
    );
}
