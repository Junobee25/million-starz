import * as THREE from "three";

// Simple Linear Congruential Generator (LCG) for deterministic results
// Keeping it outside so it can be reset if needed, but for random access we need a different approach.
// Actually, to get the Nth star, we must run the RNG N times if it's sequential.
// OR we can implement a seekable RNG or use a hash function of the index.
// The original code in StarField ran a loop count times.
// To get ONE star's position without running the loop 1000000 times, we need a hash-based approach OR just accept running the loop if we want exact match with previous logic.
// HOWEVER, the previous logic was:
/*
    let seed = 123456789;
    const random = () => {
        seed = (seed * 1664525 + 1013904223) % 4294967296;
        return seed / 4294967296;
    };
    for (let i = 0; i < count; i++) { ... }
*/
// This relies on sequential generation.
// If we want to find Star #999999, we have to generate the previous ones.
// Javascript is fast enough to do 1M iterations essentially instantly for a single lookup.
// But it's better to export a class or function that can generate all or one specific if optimized.

// Let's stick to the exact logic to ensure positions match 100%.

const LCG_MULTIPLIER = 1664525;
const LCG_INCREMENT = 1013904223;
const LCG_MODULUS = 4294967296;
const INITIAL_SEED = 123456789;

// Helper to advance seed N times
function advanceSeed(seed: number, steps: number): number {
    let current = seed;
    // Attempting 1M steps is fine in a loop for this specific case.
    // If steps is huge, modular exponentiation matrix could be used, but overkill here.
    for (let i = 0; i < steps; i++) {
        current = (current * LCG_MULTIPLIER + LCG_INCREMENT) % LCG_MODULUS;
    }
    return current;
}

// Optimization: We need 3 random numbers per star (x, y, z).
// Wait, the original code also used random for color selection.
// const x = (random() - 0.5) * 15000;
// const y = (random() - 0.5) * 15000;
// const z = (random() - 0.5) * 15000;
// const color = colorMethods[Math.floor(random() * colorMethods.length)];
// So 4 calls to random() per star.

export function getStarPosition(index: number): [number, number, number] {
    // We need to advance the seed to the state BEFORE this star's generation.
    // Each star consumes 4 random numbers.
    const callsPerStar = 4;

    // We can just start from initial seed and loop.
    // Since this runs on client interaction (once per search), a simple loop is fine.
    // Even for index 1,000,000, 4M ops is nothing.

    let seed = INITIAL_SEED;
    const count = index * callsPerStar;

    for (let i = 0; i < count; i++) {
        seed = (seed * LCG_MULTIPLIER + LCG_INCREMENT) % LCG_MODULUS;
    }

    const random = () => {
        seed = (seed * LCG_MULTIPLIER + LCG_INCREMENT) % LCG_MODULUS;
        return seed / LCG_MODULUS;
    }

    let x = (random() - 0.5) * 15000;
    let y = (random() - 0.5) * 15000;
    let z = (random() - 0.5) * 15000;

    // SAFE ZONE for Sun
    const distSq = x * x + y * y + z * z;
    if (distSq < 800 * 800) {
        const dist = Math.sqrt(distSq);
        const scale = 800 / (dist || 1);
        x *= scale;
        y *= scale;
        z *= scale;
    }
    // The 4th call was for color, we don't need it for position but we must consume it if we were continuing.
    // But since we just return here, it doesn't matter.
    // wait, if we use this function to generate ALL stars in a loop, we wouldn't use this function.

    return [x, y, z];
}

// Also export the generator for the batch creation to ensure DRY
export function generateStarField(count: number) {
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);

    const colorMethods = [
        new THREE.Color("#ffffff"), // bright white
        new THREE.Color("#ffddaa"), // warm
        new THREE.Color("#aaddff"), // cool
    ];

    let seed = INITIAL_SEED;
    const random = () => {
        seed = (seed * LCG_MULTIPLIER + LCG_INCREMENT) % LCG_MODULUS;
        return seed / LCG_MODULUS;
    };

    for (let i = 0; i < count; i++) {
        let x = (random() - 0.5) * 15000;
        let y = (random() - 0.5) * 15000;
        let z = (random() - 0.5) * 15000;

        // SAFE ZONE for Sun (Radius 800)
        // If star is generated inside the sun, push it out
        const distSq = x * x + y * y + z * z;
        if (distSq < 800 * 800) {
            const dist = Math.sqrt(distSq);
            // Avoid divide by zero if exactly 0 (unlikely)
            const scale = 800 / (dist || 1);
            x *= scale;
            y *= scale;
            z *= scale;
        }

        positions[i * 3] = x;
        positions[i * 3 + 1] = y;
        positions[i * 3 + 2] = z;

        const color = colorMethods[Math.floor(random() * colorMethods.length)];
        colors[i * 3] = color.r;
        colors[i * 3 + 1] = color.g;
        colors[i * 3 + 2] = color.b;
    }

    return { positions, colors };
}
