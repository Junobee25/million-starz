
import { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

const vertexShader = `
varying vec2 vUv;
varying vec3 vPosition;
varying vec3 vNormal;

void main() {
    vUv = uv;
    vPosition = position;
    vNormal = normalize(normalMatrix * normal);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

// More turbulent fire shader
const fragmentShader = `
uniform float time;
varying vec2 vUv;
varying vec3 vPosition;
varying vec3 vNormal;

// GLSL Textureless Noise (Simplex/Perlinish)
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
    // Multi-layered noise for turbulence
    float noise1 = snoise(vPosition * 2.5 + vec3(time * 0.4));
    float noise2 = snoise(vPosition * 5.0 + vec3(time * -0.6));
    float noise3 = snoise(vPosition * 10.0 + vec3(time * 0.8));
    
    // Combine noise layers
    float combinedNoise = noise1 * 0.5 + noise2 * 0.3 + noise3 * 0.2;
    
    // Map noise to heat intensity
    float intensity = 0.5 + 0.5 * combinedNoise;
    intensity = pow(intensity, 1.5); // Sharpen contrast

    // Fire Palette
    vec3 darkRed = vec3(0.5, 0.0, 0.0);
    vec3 red = vec3(1.0, 0.2, 0.0);
    vec3 orange = vec3(1.0, 0.6, 0.1);
    vec3 yellow = vec3(1.0, 0.9, 0.4);
    vec3 white = vec3(1.0, 1.0, 1.0);

    vec3 finalColor = mix(darkRed, red, smoothstep(0.0, 0.3, intensity));
    finalColor = mix(finalColor, orange, smoothstep(0.3, 0.6, intensity));
    finalColor = mix(finalColor, yellow, smoothstep(0.6, 0.85, intensity));
    finalColor = mix(finalColor, white, smoothstep(0.85, 1.0, intensity));

    gl_FragColor = vec4(finalColor, 1.0);
}
`;

// Atmosphere / Corona Shader
const atmosphereVertexShader = `
varying vec3 vNormal;
varying vec3 vPosition;
void main() {
    vNormal = normalize(normalMatrix * normal);
    vec4 viewPosition = modelViewMatrix * vec4(position, 1.0);
    vPosition = viewPosition.xyz;
    gl_Position = projectionMatrix * viewPosition;
}
`;

const atmosphereFragmentShader = `
varying vec3 vNormal;
varying vec3 vPosition;
void main() {
    vec3 viewDir = normalize(-vPosition);
    // Tighter power (8.0) and lower base (0.5) to reduce halo size and intensity
    float intensity = pow(max(0.0, 0.5 - dot(vNormal, viewDir)), 8.0);
    // Reduced multiplier from 1.5 to 0.7 to prevent over-blooming (glare)
    gl_FragColor = vec4(1.0, 0.5, 0.0, 1.0) * intensity * 0.7;
}
`;

export default function Sun({ position = [0, 0, 0], scale = 50 }) {
    const meshRef = useRef<THREE.Mesh>(null!);

    const uniforms = useMemo(() => ({
        time: { value: 0 }
    }), []);

    useFrame((state) => {
        if (meshRef.current) {
            meshRef.current.rotation.y += 0.001;
            uniforms.time.value = state.clock.getElapsedTime();
        }
    });

    return (
        <group position={new THREE.Vector3(...position)} scale={scale}>
            {/* Core Sun */}
            <mesh ref={meshRef} frustumCulled={false}>
                <sphereGeometry args={[1, 64, 64]} />
                <shaderMaterial
                    fragmentShader={fragmentShader}
                    vertexShader={vertexShader}
                    uniforms={uniforms}
                />
            </mesh>

            {/* Atmosphere Glow (Backside culling trick for halo) */}
            <mesh scale={1.05} frustumCulled={false}>
                <sphereGeometry args={[1, 64, 64]} />
                <shaderMaterial
                    fragmentShader={atmosphereFragmentShader}
                    vertexShader={atmosphereVertexShader}
                    side={THREE.BackSide}
                    blending={THREE.AdditiveBlending}
                    transparent={true}
                    depthWrite={false} // Crucial for additive blending transparency
                />
            </mesh>

            {/* Strong Point Light - Increased range to cover full solar system */}
            <pointLight intensity={2.5} distance={50000} decay={0.5} color="#ffaa00" />
        </group>
    );
}
