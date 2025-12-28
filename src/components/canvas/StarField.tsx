"use client";

import { useRef, useMemo, useCallback, useEffect } from "react";
import { useFrame, useThree, ThreeEvent } from "@react-three/fiber";
import { Text } from "@react-three/drei";
import * as THREE from "three";
import { useStore } from "@/stores/useStore";
import { generateStarField, getStarPosition } from "@/utils/starGenerator";

interface StarFieldProps {
    count: number;
}

export default function StarField({ count }: StarFieldProps) {
    const points = useRef<THREE.Points>(null!);
    const setSelectedStar = useStore((state) => state.setSelectedStar);
    const setPurchaseModalOpen = useStore((state) => state.setPurchaseModalOpen);
    const ownedStars = useStore((state) => state.ownedStars);
    const fetchOwnedStars = useStore((state) => state.fetchOwnedStars);
    const setIsHoveringClickable = useStore((state) => state.setIsHoveringClickable);

    useEffect(() => {
        fetchOwnedStars();
    }, [fetchOwnedStars]);

    // Generate random positions and colors
    const { positions, colors } = useMemo(() => {
        return generateStarField(count);
    }, [count]);

    const { camera } = useThree();
    const lastFetchPos = useRef(new THREE.Vector3(0, 0, 0));
    const FETCH_THRESHOLD = 5000; // Fetch when moved 5000 units
    const FETCH_RADIUS = 10000; // Fetch stars within 10000 units

    useFrame(() => {
        if (camera.position.distanceTo(lastFetchPos.current) > FETCH_THRESHOLD) {
            // Update last fetch position
            lastFetchPos.current.copy(camera.position);

            // Calculate bounds
            const bounds = {
                minX: camera.position.x - FETCH_RADIUS,
                maxX: camera.position.x + FETCH_RADIUS,
                minY: camera.position.y - FETCH_RADIUS,
                maxY: camera.position.y + FETCH_RADIUS,
                minZ: camera.position.z - FETCH_RADIUS,
                maxZ: camera.position.z + FETCH_RADIUS,
            };

            // Trigger fetch (Debounce is handled by threshold)
            console.log("Camera moved significantly. Fetching stars in bounds:", bounds);
            fetchOwnedStars(bounds);
        }
    });

    // Refactored logic to handle star interaction by Index
    const handleStarInteraction = useCallback((index: number) => {
        if (index !== undefined) {
            const x = positions[index * 3];
            const y = positions[index * 3 + 1];
            const z = positions[index * 3 + 2];

            // Use the position from the array (World/Model space)
            const worldPos = [x, y, z];

            // Check ownership (Cache)
            const ownedStars = useStore.getState().ownedStars;
            const owner = ownedStars[index];
            const fetchStarInfo = useStore.getState().fetchStarInfo;

            // If owned and has link -> Do NOT navigate immediately (per user request)
            // Just open functionality modal below

            // Fetch latest status (Async)
            fetchStarInfo(index);

            setSelectedStar({
                id: index,
                position: [x, y, z],
                owner
            });
            setPurchaseModalOpen(true);
        }
    }, [positions, setSelectedStar, setPurchaseModalOpen]);


    const handleClick = useCallback((e: ThreeEvent<MouseEvent>) => {
        e.stopPropagation();
        // If Pointer Lock is active, let the Raycaster handle it (ignore mouse click on canvas)
        if (document.pointerLockElement) return;

        // Otherwise (Unlocked), use standard mouse interaction
        if (e.index !== undefined) {
            handleStarInteraction(e.index);
        }
    }, [handleStarInteraction]);

    // Global Click Listener for Raycasting when Locked
    useEffect(() => {
        const handleGlobalClick = () => {
            if (document.pointerLockElement) {
                // Raycast from center
                const raycaster = new THREE.Raycaster();
                raycaster.setFromCamera(new THREE.Vector2(0, 0), camera); // Center

                // Intersect with points
                if (points.current) {
                    const intersects = raycaster.intersectObject(points.current);

                    if (intersects.length > 0) {
                        // Closest star
                        const index = intersects[0].index;
                        if (index !== undefined) {
                            handleStarInteraction(index);
                        }
                    }
                }
            }
        };

        window.addEventListener('mousedown', handleGlobalClick);
        return () => {
            window.removeEventListener('mousedown', handleGlobalClick);
        };
    }, [camera, handleStarInteraction, points]);

    return (
        <>
            <points
                ref={points}
                onClick={handleClick}
            >
                <bufferGeometry>
                    <bufferAttribute
                        attach="attributes-position"
                        args={[positions, 3]}
                    />
                    <bufferAttribute
                        attach="attributes-color"
                        args={[colors, 3]}
                    />
                </bufferGeometry>
                <pointsMaterial
                    size={4} // Increased size for better raycasting hit detection
                    vertexColors
                    sizeAttenuation={true}
                    depthWrite={false}
                    blending={THREE.AdditiveBlending}
                    transparent={true}
                    opacity={0.8}
                />
            </points>
            {Object.entries(ownedStars).map(([indexStr, user]) => {
                const index = parseInt(indexStr);
                const pos = getStarPosition(index);
                return (
                    <Text
                        key={index}
                        position={[pos[0], pos[1] + 2, pos[2]]} // Offset label slightly above
                        fontSize={4}
                        color="#FFD700" // Gold color for clarity
                        anchorX="center"
                        anchorY="bottom"
                        outlineWidth={0.2}
                        outlineColor="#000000"
                    >
                        {user.name}
                    </Text>
                );
            })}
        </>
    );
}
