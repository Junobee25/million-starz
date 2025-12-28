"use client";

import { Canvas } from "@react-three/fiber";
import { Suspense, useEffect, useRef } from "react";
import StarField from "./StarField";
import { CameraControls, Preload } from "@react-three/drei";
import { useStore } from "@/stores/useStore";
// eslint-disable-next-line @typescript-eslint/no-unused-vars
import * as THREE from "three";

// CameraController removed in favor of Player component


import Player from "./Player";

export default function Scene() {
    return (
        <div className="absolute inset-0 z-0 h-full w-full" id="canvas-container">
            <Canvas
                camera={{ position: [0, 0, 100], fov: 60 }}
                gl={{ antialias: false, alpha: false }} // Optimization
                dpr={[1, 1.5]} // Optimization: Limit pixel ratio
            >
                <color attach="background" args={["#000000"]} />

                <Suspense fallback={null}>
                    <StarField count={1000000} />
                    <Player />
                    <Preload all />
                </Suspense>
            </Canvas>
        </div>
    );
}
