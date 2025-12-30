
import React, { useEffect, useState } from 'react';
import { useStore } from '@/stores/useStore';
import * as THREE from 'three';

const PLANETS = [
    { name: 'Sun', color: '#FF4500' },
    { name: 'Mercury', color: '#A5A5A5' },
    { name: 'Venus', color: '#E3BB76' },
    { name: 'Earth', color: '#4488FF' },
    { name: 'Moon', color: '#DDDDDD' },
    { name: 'Mars', color: '#C1440E' },
    { name: 'Jupiter', color: '#C99039' },
    { name: 'Saturn', color: '#EAD6B8' },
    { name: 'Uranus', color: '#4FD0E7' },
    { name: 'Neptune', color: '#3344FF' }
];

export default function SolarSystemHUD() {
    const planetRefs = useStore((state) => state.planetRefs);
    const setTeleportTarget = useStore((state) => state.setTeleportTarget);
    const setLockTarget = useStore((state) => state.setLockTarget);
    const [distances, setDistances] = useState<Record<string, string>>({});

    // Optional: Real-time update loop for distances (Running at 2Hz to save performance)
    useEffect(() => {
        const interval = setInterval(() => {
            const newDistances: Record<string, string> = {};
            const origin = new THREE.Vector3(0, 0, 0); // Sun center

            PLANETS.forEach(p => {
                const ref = planetRefs[p.name];
                if (ref && ref.current) {
                    const worldPos = new THREE.Vector3();
                    ref.current.getWorldPosition(worldPos);

                    // Format coordinate for display (X, Z) or Distance
                    const dist = Math.round(worldPos.distanceTo(origin));
                    const x = Math.round(worldPos.x);
                    const z = Math.round(worldPos.z);

                    if (p.name === 'Sun') {
                        newDistances[p.name] = `Center (0,0,0)`;
                    } else {
                        newDistances[p.name] = `Dist: ${dist.toLocaleString()} | X:${x} Z:${z}`;
                    }
                }
            });
            setDistances(newDistances);
        }, 500); // Update every 500ms

        return () => clearInterval(interval);
    }, [planetRefs]);

    const handleTeleport = (name: string) => {
        // Special case for Sun since it might not use the standard Planet ref logic or if it's static
        if (name === 'Sun') {
            setTeleportTarget({ position: [0, 0, 0], viewDistance: 1000 }); // Matches initial spawn
            return;
        }

        const ref = planetRefs[name];
        if (ref && ref.current) {
            const worldPos = new THREE.Vector3();
            ref.current.getWorldPosition(worldPos);
            // Default "safe" distance if size is unknown (Assume large planet ~50-100 size -> 300 dist)
            // Better would be to store size in the registry, but simple approximation works for now.
            setTeleportTarget({
                position: [worldPos.x, worldPos.y, worldPos.z],
                viewDistance: 400
            });
        } else {
            alert("Planet not fully initialized yet.");
        }
    };

    return (
        <div className="p-3 rounded-xl bg-black/60 backdrop-blur-md border border-white/10 text-white w-60 shadow-2xl pointer-events-auto scale-90 origin-top-left">
            <h2 className="text-xs font-bold uppercase tracking-wider mb-2 border-b border-white/20 pb-2 text-blue-200">
                System Nav
            </h2>

            <div className="space-y-1 max-h-[50vh] overflow-y-auto pr-1 scrollbar-thin scrollbar-thumb-white/20">
                {PLANETS.map((planet) => (
                    <button
                        key={planet.name}
                        onClick={() => handleTeleport(planet.name)}
                        className="group w-full flex items-center justify-between p-1.5 rounded-lg hover:bg-white/10 transition-all text-left"
                    >
                        <div className="flex items-center gap-2">
                            <div
                                className="w-2.5 h-2.5 rounded-full shadow-[0_0_6px_currentColor]"
                                style={{ backgroundColor: planet.color, color: planet.color }}
                            />
                            <div>
                                <div className="text-xs font-medium leading-none group-hover:text-blue-200 transition-colors">
                                    {planet.name}
                                </div>
                                <div className="text-[9px] text-white/40 mt-0.5 font-mono">
                                    {distances[planet.name] || "..."}
                                </div>
                            </div>
                        </div>

                        <div className="opacity-0 group-hover:opacity-100 transition-opacity text-[10px] text-blue-400 font-bold">
                            GO
                        </div>
                    </button>
                ))}
            </div>

            <div className="mt-2 text-[9px] text-white/30 text-center border-t border-white/10 pt-1">
                Teleport System
            </div>
        </div>
    );
}
