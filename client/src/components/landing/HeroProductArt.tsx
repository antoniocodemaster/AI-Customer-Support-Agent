import { BluetoothSpeakerIcon } from "../../icons/BluetoothSpeakerIcon";
import { HeadphonesIcon } from "../../icons/HeadphonesIcon";
import { SmartWatchIcon } from "../../icons/SmartWatchIcon";

const glassCard =
  "absolute rounded-3xl bg-white/10 p-3 ring-1 ring-white/15 backdrop-blur-md animate-float motion-reduce:animate-none";

// Decorative group of products for the hero: headphones over a glow, the watch and speaker on
// frosted cards. Negative animation delays put the three floats out of step with each other.
export const HeroProductArt = () => {
  return (
    <div aria-hidden="true" className="relative mx-auto aspect-square w-full max-w-sm xl:max-w-md">
      <div className="absolute inset-[6%] rounded-full bg-gradient-to-br from-indigo-500/40 via-indigo-500/10 to-transparent ring-1 ring-white/10" />
      <div className="absolute inset-[16%] animate-float motion-reduce:animate-none">
        <HeadphonesIcon className="h-full w-full drop-shadow-2xl" />
      </div>
      <div className={`${glassCard} bottom-[2%] left-0 w-[34%] [animation-delay:-2s]`}>
        <SmartWatchIcon className="h-full w-full" />
      </div>
      <div className={`${glassCard} top-[4%] right-0 w-[30%] [animation-delay:-4s]`}>
        <BluetoothSpeakerIcon className="h-full w-full" />
      </div>
    </div>
  );
};
