import InterfaceLayer from '@/components/ui/InterfaceLayer';
import DynamicScene from '@/components/canvas/DynamicScene';
import IntroTitle from '@/components/ui/IntroTitle';

export default function Home() {
    return (
        <main className="w-full h-full relative bg-black">
            <IntroTitle />

            <DynamicScene />
            <InterfaceLayer />
        </main>
    );
}
