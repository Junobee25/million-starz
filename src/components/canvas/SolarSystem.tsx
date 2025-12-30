
import React from 'react';
import Planet from './Planet';

// Solar System Configuration
// Scale Factor: All distances multiplied by 10 for better spacing in the 1M star field.
// Speed Factor: Speeds divided by 5 for majestic slow rotation.

export default function SolarSystem() {
    return (
        <group>
            {/* Mercury: Fast, small, close */}
            <Planet
                name="Mercury"
                size={20}
                orbitRadius={1000}
                orbitSpeed={0.01}
                color="#A5A5A5"
                color2="#5A5A5A"
                cloudScale={4.0}
                bumpScale={0.05}
            />

            {/* Venus: Thick atmosphere, yellowish */}
            <Planet
                name="Venus"
                size={38}
                orbitRadius={1500}
                orbitSpeed={0.007}
                color="#E3BB76"
                color2="#D48D3F"
                cloudScale={1.5}
                atmosphereColor="#FFDBA0"
            />

            {/* Earth: Oceans (specular), Blue/Green, Atmosphere */}
            <Planet
                name="Earth"
                size={40}
                orbitRadius={2000}
                orbitSpeed={0.005}
                color="#1144CC"
                color2="#228833"
                cloudScale={3.5}
                hasWater={true}
                atmosphereColor="#4488FF"
                // TEXTURES FOR REALISM
                textureMap="https://raw.githubusercontent.com/mrdoob/three.js/master/examples/textures/planets/earth_atmos_2048.jpg"
                cloudMap="https://raw.githubusercontent.com/mrdoob/three.js/master/examples/textures/planets/earth_clouds_1024.png"
            >
                {/* Moon */}
                <Planet
                    name="Moon"
                    size={10}
                    orbitRadius={100}
                    orbitSpeed={0.05}
                    color="#888888"
                    color2="#444444"
                    cloudScale={5.0}
                    bumpScale={0.1}
                />
            </Planet>

            {/* Mars: Red, rocky */}
            <Planet
                name="Mars"
                size={22}
                orbitRadius={3000}
                orbitSpeed={0.004}
                color="#C1440E"
                color2="#601100" // Darker rust
                cloudScale={4.5}
                bumpScale={0.15}
                atmosphereColor="#FF6633"
            // MARS TEXTURE
            // textureMap="https://raw.githubusercontent.com/mrdoob/three.js/master/examples/textures/planets/mars_1k.jpg" // Causing Loading Error
            // Reverting to procedural for stability
            />

            {/* Jupiter: Gas Giant, Banding required */}
            <Planet
                name="Jupiter"
                size={140}
                orbitRadius={4500}
                orbitSpeed={0.002}
                color="#C99039"
                color2="#A57030"
                cloudScale={0.8} // Smooth bands
                isGasGiant={true}
            />

            {/* Saturn: Rings, Banding */}
            <Planet
                name="Saturn"
                size={120}
                orbitRadius={5500}
                orbitSpeed={0.0015}
                color="#EAD6B8"
                color2="#C5A880"
                hasRing={true}
                ringColor="#C5A880"
                isGasGiant={true}
            />

            {/* Uranus: Ice Giant, smooth blue */}
            <Planet
                name="Uranus"
                size={70}
                orbitRadius={6500}
                orbitSpeed={0.001}
                color="#4FD0E7"
                color2="#2899B5"
                atmosphereColor="#88FFFF"
                isGasGiant={true}
            />

            {/* Neptune: Deep blue storm */}
            <Planet
                name="Neptune"
                size={68}
                orbitRadius={7500}
                orbitSpeed={0.0008}
                color="#3344FF"
                color2="#1122AA"
                atmosphereColor="#4466FF"
                isGasGiant={true}
            />
        </group>
    );
}
