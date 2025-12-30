'use client';

import { useRef, useEffect, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Sphere } from '@react-three/drei';
import * as THREE from 'three';
import { useStore } from '@/stores/useStore';

const SPEED = 50; // Movement speed
const KEYS = {
    KeyW: 'forward',
    KeyS: 'backward',
    KeyA: 'left',
    KeyD: 'right',
    Space: 'up',
    ShiftLeft: 'down',
    ShiftRight: 'down',
};

export default function Player() {
    const { camera } = useThree();
    const [movement, setMovement] = useState({
        forward: false,
        backward: false,
        left: false,
        right: false,
        up: false,
        down: false,
    });

    // Track keys
    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            const key = e.code;
            if (key in KEYS) {
                setMovement((m) => ({ ...m, [KEYS[key as keyof typeof KEYS]]: true }));
            }
        };
        const handleKeyUp = (e: KeyboardEvent) => {
            const key = e.code;
            if (key in KEYS) {
                setMovement((m) => ({ ...m, [KEYS[key as keyof typeof KEYS]]: false }));
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        window.addEventListener('keyup', handleKeyUp);

        return () => {
            window.removeEventListener('keydown', handleKeyDown);
            window.removeEventListener('keyup', handleKeyUp);
        };
    }, []);

    const velocity = useRef(new THREE.Vector3());
    const direction = useRef(new THREE.Vector3());

    // Teleport Logic
    const teleportTarget = useStore((state) => state.teleportTarget);
    const setTeleportTarget = useStore((state) => state.setTeleportTarget);

    useEffect(() => {
        // Random Initialization
        // We set random position only once on mount (if no target set yet)
        // const range = 15000;
        // const x = (Math.random() - 0.5) * range;
        // const y = (Math.random() - 0.5) * range;
        // const z = (Math.random() - 0.5) * range;

        // FIXED SPAWN FOR SUN DEMO
        camera.position.set(0, 0, 1000);
        camera.lookAt(0, 0, 0);
    }, []); // Run once on mount

    useEffect(() => {
        if (teleportTarget) {
            // Calculate viewing position (Offset from star towards origin)
            const starPos = new THREE.Vector3(...teleportTarget.position);
            const VIEWING_DISTANCE = teleportTarget.viewDistance || 20;

            // Direction from Star to Origin (simply -StarPos)
            let directionToOrigin = starPos.clone().negate();

            // Handle Case: Target is at Origin (0,0,0) - e.g. Sun
            if (directionToOrigin.lengthSq() === 0) {
                // Default to facing 'forward' relative to Z axis spawn
                directionToOrigin = new THREE.Vector3(0, 0, 1);
            } else {
                directionToOrigin.normalize();
            }

            // New Position = StarPos + (Direction * Distance)
            const newPos = starPos.clone().add(directionToOrigin.multiplyScalar(VIEWING_DISTANCE));

            camera.position.copy(newPos);

            // Optional: Face the star
            camera.lookAt(starPos);

            setTeleportTarget(null); // Reset after teleport
        }
    }, [teleportTarget, camera, setTeleportTarget]);

    // Lock Logic
    const lockTarget = useStore((state) => state.lockTarget);
    const setLockTarget = useStore((state) => state.setLockTarget);
    const planetRefs = useStore((state) => state.planetRefs);
    const isLockedRef = useRef(false);

    useFrame((state, delta) => {
        // 1. Handle Input Movement
        direction.current.set(0, 0, 0);

        if (movement.forward) direction.current.z -= 1;
        if (movement.backward) direction.current.z += 1;
        if (movement.left) direction.current.x -= 1;
        if (movement.right) direction.current.x += 1;
        if (movement.up) direction.current.y += 1;
        if (movement.down) direction.current.y -= 1;

        // If user inputs movement, break the lock
        if (direction.current.lengthSq() > 0) {
            if (lockTarget) {
                setLockTarget(null);
                isLockedRef.current = false;
            }
        }

        // 2. Application of Movement or Lock
        if (lockTarget && planetRefs[lockTarget]?.current) {
            // LOCK MODE: Follow the target
            const targetMesh = planetRefs[lockTarget].current;
            const targetPos = new THREE.Vector3();
            targetMesh.getWorldPosition(targetPos);

            // We need to maintain a relative offset
            // Ideally, when we first lock, we calculate 'desired offset'
            // For now, let's just snap to a "Chase View" if far away, or maintain relative if close?
            // Simple approach: Snap to [TargetPos + Offset] every frame
            // Let's use a dynamic offset based on planet size? 
            // We don't have size here easily.
            // Let's just create a 'Chase Camera' vector: Target + (0, 50, 400) relative to something?
            // BETTER: smooth lerp to target position?

            // To prevent jitter, we just follow directly.
            // But we can't be INSIDE it.
            // If we just locked (first frame), we teleport?
            // Let's assume the previous 'teleport' logic placed us nearby.
            // Now we just add the *delta* of the planet's movement to our camera.

            // Actually, simpler:
            // Camera position = Planet Position + Fixed Offset Vector
            // But what offset? The current distance vector!

            // Store previous planet pos to calculate delta
            if (!targetMesh.userData.lastPos) {
                targetMesh.userData.lastPos = targetPos.clone();
            }

            const lastPos = targetMesh.userData.lastPos as THREE.Vector3;
            const deltaMove = targetPos.clone().sub(lastPos);

            camera.position.add(deltaMove);
            targetMesh.userData.lastPos.copy(targetPos);

        } else {
            // FREE FLIGHT
            direction.current.applyQuaternion(camera.quaternion);
            if (direction.current.lengthSq() > 0) {
                direction.current.normalize().multiplyScalar(SPEED * delta);
                camera.position.add(direction.current);
            }
        }

        // Real-time Coordinate Update (Direct DOM manipulation for performance)
        const hud = document.getElementById('coordinates-hud');
        if (hud) {
            hud.innerText = `${Math.round(camera.position.x)}, ${Math.round(camera.position.y)}, ${Math.round(camera.position.z)}`;
        }
    });

    // Modal States to disable controls
    const isPurchaseModalOpen = useStore((state) => state.isPurchaseModalOpen);
    const isNicknameModalOpen = useStore((state) => state.isNicknameModalOpen);

    const shouldLock = !isPurchaseModalOpen && !isNicknameModalOpen;

    // Manual PointerLockControls implementation to avoid Drei lifecycle issues
    const controlsRef = useRef<any>(null);
    const { gl } = useThree();

    useEffect(() => {
        let isMounted = true;
        const canvas = gl.domElement;

        // Dynamic import to avoid SSR issues or ensure dependency
        import('three-stdlib').then(({ PointerLockControls }) => {
            if (!isMounted) return;

            const controls = new PointerLockControls(camera, canvas);
            controlsRef.current = controls;

            const handleClick = () => {
                // Only lock if we should (modals closed)
                // We also check native pointerLockElement to be sure
                if (useStore.getState().isPurchaseModalOpen) return;
                if (useStore.getState().isNicknameModalOpen) return;

                // If not locked, request lock
                if (!controls.isLocked) {
                    controls.lock();
                }
            };

            // Error listener to suppress console screaming "Unable to use Pointer Lock API"
            const handleError = () => {
                console.warn("Pointer Lock Error suppressed - usually harmless context switch.");
            };

            canvas.addEventListener('click', handleClick);
            document.addEventListener('pointerlockerror', handleError);

            return () => {
                canvas.removeEventListener('click', handleClick);
                document.removeEventListener('pointerlockerror', handleError);
                controls.dispose();
            };
        });

        return () => { isMounted = false; };
    }, [camera, gl.domElement]);

    // Force unlock when modals open
    useEffect(() => {
        if (!shouldLock && controlsRef.current && controlsRef.current.isLocked) {
            controlsRef.current.unlock();
        }
    }, [shouldLock]);

    return (
        <>
            {/* Manual controls managed in useEffect */}
            {/* Optional: Add a small mesh in front of camera to represent "cockpit" or just hidden */}
        </>
    );
}
