import { useState } from "react";
import { useStore } from "@/stores/useStore";

interface LinkUpdateFormProps {
    starId: number;
    currentLink: string;
}

export default function LinkUpdateForm({ starId, currentLink }: LinkUpdateFormProps) {
    const updateStarLink = useStore((state) => state.updateStarLink);
    const [link, setLink] = useState(currentLink);
    const [isUpdating, setIsUpdating] = useState(false);

    const hasLink = !!currentLink && currentLink.length > 0;

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (hasLink) return; // Prevent submission if already set

        setIsUpdating(true);
        try {
            await updateStarLink(starId, link);
        } catch (error) {
            console.error(error);
        } finally {
            setIsUpdating(false);
        }
    };

    if (hasLink) {
        return (
            <div className="mt-4 space-y-2">
                <div>
                    <label className="text-xs text-white/50 uppercase tracking-wider mb-1 block">
                        Link URL (Permanent)
                    </label>
                    <div className="bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-white/70 text-sm flex items-center justify-between">
                        <span className="truncate mr-2">{currentLink}</span>
                        <span className="text-[10px] bg-white/10 px-1.5 py-0.5 rounded text-white/40">LOCKED</span>
                    </div>
                </div>
                <p className="text-xs text-red-300/50">
                    * Link has been set and cannot be changed.
                </p>
            </div>
        );
    }

    return (
        <form onSubmit={handleSubmit} className="mt-4 space-y-2">
            <div>
                <label className="text-xs text-white/50 uppercase tracking-wider mb-1 block">
                    Set Link URL
                </label>
                <div className="flex gap-2">
                    <input
                        type="url"
                        value={link}
                        onChange={(e) => setLink(e.target.value)}
                        placeholder="https://example.com"
                        className="flex-1 bg-white/10 border border-white/20 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-white/50 transition-colors"
                    />
                    <button
                        type="submit"
                        disabled={isUpdating}
                        className="bg-white text-black font-bold px-4 py-2 rounded-lg text-sm hover:bg-gray-200 transition-colors disabled:opacity-50 whitespace-nowrap"
                    >
                        {isUpdating ? "Saving..." : "Set Link"}
                    </button>
                </div>
            </div>
            <p className="text-xs text-yellow-500/80">
                * Warning: Link can only be set ONCE.
            </p>
        </form>
    );
}
