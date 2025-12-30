
import { useRef, useMemo, PropsWithChildren } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useStore } from '@/stores/useStore';

const vertexShader = `
varying vec2 vUv;
varying vec3 vPosition;
varying vec3 vNormal;
varying vec3 vViewPosition;

void main() {
    vUv = uv;
    vPosition = position;
    vNormal = normalize(normalMatrix * normal);
    
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    vViewPosition = -mvPosition.xyz;
    gl_Position = projectionMatrix * mvPosition;
}
`;

const fragmentShader = `
uniform float time;
uniform vec3 baseColor;
uniform vec3 secondaryColor;
uniform vec3 atmosphereColor;
uniform float cloudScale;
uniform float bumpScale;
uniform bool hasWater;
uniform bool isGasGiant;

varying vec2 vUv;
varying vec3 vPosition;
varying vec3 vNormal;
varying vec3 vViewPosition;

// Simplex Noise
vec3 mod289(vec3 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec4 mod289(vec4 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec4 permute(vec4 x) { return mod289(((x*34.0)+1.0)*x); }
vec4 taylorInvSqrt(vec4 r) { return 1.79284291400159 - 0.85373472095314 * r; }

float snoise(vec3 v) {
    const vec2  C = vec2(1.0/6.0, 1.0/3.0) ;
    const vec4  D = vec4(0.0, 0.5, 1.0, 2.0);
    vec3 i  = floor(v + dot(v, C.yyy) );
    vec3 x0 = v - i + dot(i, C.xxx) ;
    vec3 g = step(x0.yzx, x0.xyz);
    vec3 l = 1.0 - g;
    vec3 i1 = min( g.xyz, l.zxy );
    vec3 i2 = max( g.xyz, l.zxy );
    vec3 x1 = x0 - i1 + C.xxx;
    vec3 x2 = x0 - i2 + C.yyy;
    vec3 x3 = x0 - D.yyy;
    i = mod289(i);
    vec4 p = permute( permute( permute(
                i.z + vec4(0.0, i1.z, i2.z, 1.0 ))
            + i.y + vec4(0.0, i1.y, i2.y, 1.0 ))
            + i.x + vec4(0.0, i1.x, i2.x, 1.0 ));
    float n_ = 0.142857142857;
    vec3  ns = n_ * D.wyz - D.xzx;
    vec4 j = p - 49.0 * floor(p * ns.z * ns.z);
    vec4 x_ = floor(j * ns.z);
    vec4 y_ = floor(j - 7.0 * x_ );
    vec4 x = x_ *ns.x + ns.yyyy;
    vec4 y = y_ *ns.x + ns.yyyy;
    vec4 h = 1.0 - abs(x) - abs(y);
    vec4 b0 = vec4( x.xy, y.xy );
    vec4 b1 = vec4( x.zw, y.zw );
    vec4 s0 = floor(b0)*2.0 + 1.0;
    vec4 s1 = floor(b1)*2.0 + 1.0;
    vec4 sh = -step(h, vec4(0.0));
    vec4 a0 = b0.xzyw + s0.xzyw*sh.xxyy ;
    vec4 a1 = b1.xzyw + s1.xzyw*sh.zzww ;
    vec3 p0 = vec3(a0.xy,h.x);
    vec3 p1 = vec3(a0.zw,h.y);
    vec3 p2 = vec3(a1.xy,h.z);
    vec3 p3 = vec3(a1.zw,h.w);
    vec4 norm = taylorInvSqrt(vec4(dot(p0,p0), dot(p1,p1), dot(p2, p2), dot(p3,p3)));
    p0 *= norm.x;
    p1 *= norm.y;
    p2 *= norm.z;
    p3 *= norm.w;
    vec4 m = max(0.6 - vec4(dot(x0,x0), dot(x1,x1), dot(x2,x2), dot(x3,x3)), 0.0);
    m = m * m;
    return 42.0 * dot( m*m, vec4( dot(p0,x0), dot(p1,x1),
                                dot(p2,x2), dot(p3,x3) ) );
}

void main() {
    float noise;
    
    if (isGasGiant) {
        // Banding effect for Gas Giants
        float bands = sin(vPosition.y * 0.1 + snoise(vPosition * 0.5) * 0.5);
        noise = bands * 0.5 + 0.5;
    } else {
        // Standard Rocky/Terrain Noise
        noise = snoise(vPosition * cloudScale + vec3(time * 0.02));
        noise = noise * 0.5 + 0.5; // Normalize 0-1
    }

    vec3 finalColor = mix(baseColor, secondaryColor, noise);

    // Water Specular (Simple approximation)
    if (hasWater) {
        // If noise is low (assumed 'ocean'), make it darker and blue-er
        if (noise < 0.45) {
            finalColor = mix(finalColor, vec3(0.0, 0.1, 0.4), 0.7);
            
            // Specular Reflection on water
            vec3 viewDir = normalize(vViewPosition);
            vec3 lightDir = normalize(vec3(100.0, 50.0, 100.0) - vPosition); // Fake Sun Light Dir
            vec3 halfVector = normalize(lightDir + viewDir);
            float NdotH = max(0.0, dot(vNormal, halfVector));
            float specular = pow(NdotH, 32.0); // Sharp highlight
            finalColor += vec3(1.0) * specular * 0.8;
        }
    }

    // Atmosphere / Rim Lighting (Fresnel)
    vec3 viewDir = normalize(cameraPosition - vPosition);
    float fresnel = pow(1.0 - dot(viewDir, vNormal), 3.0);
    finalColor += atmosphereColor * fresnel * 0.6;

    // Fake Bump/Shadowing based on noise
    if (!isGasGiant && bumpScale > 0.0) {
        finalColor *= (1.0 - (noise * bumpScale)); 
    }

    gl_FragColor = vec4(finalColor, 1.0);
}
`;

interface PlanetProps {
    name: string;
    size: number;
    orbitRadius: number;
    orbitSpeed: number;
    color: string;
    color2: string;
    rotationSpeed?: number;
    cloudScale?: number;
    hasRing?: boolean;
    ringColor?: string;
    atmosphereColor?: string;
    bumpScale?: number;
    hasWater?: boolean;
    isGasGiant?: boolean;
    textureMap?: string; // URL for diff map
    cloudMap?: string;   // URL for cloud transparent map
}

import { useLoader } from '@react-three/fiber';
import { TextureLoader } from 'three';

export default function Planet({
    name, size, orbitRadius, orbitSpeed, color, color2,
    rotationSpeed = 0.005, cloudScale = 2.0, hasRing = false, ringColor = "#ffffff",
    atmosphereColor = "#000000", bumpScale = 0.0, hasWater = false, isGasGiant = false,
    textureMap, cloudMap,
    children
}: PropsWithChildren<PlanetProps>) {
    const meshRef = useRef<THREE.Mesh>(null!);
    const orbitRef = useRef<THREE.Group>(null!);
    const cloudsRef = useRef<THREE.Mesh>(null!);

    // Register to Store for HUD Teleport
    const registerPlanet = useStore((state) => state.registerPlanet);
    const setTeleportTarget = useStore((state) => state.setTeleportTarget);
    const setLockTarget = useStore((state) => state.setLockTarget);

    // Load Textures if provided
    const [colorMap, cloudTexture] = useLoader(TextureLoader, [
        textureMap || "",
        cloudMap || ""
    ].filter(Boolean));

    // Better: useLayoutEffect or useEffect to register once mounted
    useFrame(() => {
        if (meshRef.current && useStore.getState().planetRefs[name] !== meshRef) {
            registerPlanet(name, meshRef);
        }
    });

    // Random Start Angle
    const angleOffset = useMemo(() => Math.random() * Math.PI * 2, []);

    const uniforms = useMemo(() => ({
        time: { value: 0 },
        baseColor: { value: new THREE.Color(color) },
        secondaryColor: { value: new THREE.Color(color2) },
        atmosphereColor: { value: new THREE.Color(atmosphereColor) },
        cloudScale: { value: cloudScale },
        bumpScale: { value: bumpScale },
        hasWater: { value: hasWater },
        isGasGiant: { value: isGasGiant }
    }), [color, color2, atmosphereColor, cloudScale, bumpScale, hasWater, isGasGiant]);

    useFrame((state) => {
        const time = state.clock.getElapsedTime();

        // 1. Orbital Revolution
        if (orbitRef.current) {
            orbitRef.current.rotation.y = angleOffset + time * orbitSpeed;
        }

        // 2. Self Rotation
        if (meshRef.current) {
            meshRef.current.rotation.y += rotationSpeed;
            // Also rotate clouds slightly faster/different
            if (cloudsRef.current) {
                cloudsRef.current.rotation.y += rotationSpeed * 1.1;
            }
            uniforms.time.value = time;
        }
    });

    const handleClick = (e: any) => {
        e.stopPropagation();
        // Calculate World Position
        if (meshRef.current) {
            const worldPos = new THREE.Vector3();
            meshRef.current.getWorldPosition(worldPos);
            console.log(`Locking on to ${name}`);

            // First, Teleport nearby to get in range
            setTeleportTarget({
                position: [worldPos.x, worldPos.y, worldPos.z],
                viewDistance: size * 4.0
            });

            // Then, engage Lock (will be picked up by Player next frame)
            setLockTarget(name);
        }
    };

    return (
        <group ref={orbitRef}>
            <group position={[orbitRadius, 0, 0]}>
                {/* Planet Mesh */}
                <mesh
                    ref={meshRef}
                    onClick={handleClick}
                    onPointerOver={() => document.body.style.cursor = 'pointer'}
                    onPointerOut={() => document.body.style.cursor = 'auto'}
                >
                    <sphereGeometry args={[size, 128, 128]} /> {/* Increased Resolution */}

                    {textureMap ? (
                        // Textured Material (Realism)
                        <meshStandardMaterial
                            map={textureMap ? useLoader(TextureLoader, textureMap) : null}
                            roughness={0.8}
                            metalness={0.1}
                        />
                    ) : (
                        // Procedural Shader (Stylized)
                        <shaderMaterial
                            vertexShader={vertexShader}
                            fragmentShader={fragmentShader}
                            uniforms={uniforms}
                        />
                    )}
                </mesh>

                {/* Cloud Layer (Only if texture/cloudMap provided) */}
                {cloudMap && (
                    <mesh ref={cloudsRef} scale={[1.02, 1.02, 1.02]}>
                        <sphereGeometry args={[size, 128, 128]} />
                        <meshStandardMaterial
                            map={useLoader(TextureLoader, cloudMap)}
                            transparent
                            opacity={0.8}
                            side={THREE.DoubleSide}
                            depthWrite={false} // Clouds don't occlude depth
                        />
                    </mesh>
                )}

                {/* Procedural Atmosphere Glow (Mesh outside) */}
                {/* Simplified for performance: Just using shader rim light usually enough, but for textured earth maybe needed */}

                {/* Optional Ring (Saturn/Uranus) - Improved Visuals */}
                {hasRing && (
                    <mesh rotation={[-Math.PI / 2.5, 0, 0]}>
                        <ringGeometry args={[size * 1.4, size * 2.5, 128]} />
                        <meshStandardMaterial
                            color={ringColor}
                            side={THREE.DoubleSide}
                            transparent
                            opacity={0.5}
                            roughness={0.8}
                        />
                    </mesh>
                )}

                {children}
            </group>
        </group>
    );
}
