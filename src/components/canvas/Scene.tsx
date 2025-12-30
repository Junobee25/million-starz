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
import Sun from "./Sun";
import SolarSystem from "./SolarSystem";

export default function Scene() {
    return (
        <div className="absolute inset-0 z-0 h-full w-full" id="canvas-container">
            <Canvas
                camera={{ position: [0, 0, 100], fov: 60, far: 200000 }} // Huge draw distance
                gl={{ antialias: false, alpha: false, logarithmicDepthBuffer: true }} // Prevent Z-fighting at scale
            >
                <color attach="background" args={["#000000"]} />
                {/* Fog for depth perspective: fades objects into blackness as they get far */}
                {/* Aggressive fog starting early to hide distant 1M stars */}
                <fog attach="fog" args={["#000000", 50, 2000]} />
                <ambientLight intensity={1.5} /> {/* Much brighter ambient for clear texture visibility */}

                <Suspense fallback={null}>
                    <StarField count={1000000} />
                    <Sun position={[0, 0, 0]} scale={500} />
                    <SolarSystem />
                    <Player />
                    <Preload all />
                </Suspense>


            </Canvas>
        </div >
    );
}
