import React, { useEffect, useState } from "react";
import { motion } from "motion/react";

interface SoundwaveProps {
  isActive: boolean;
  color?: string;
}

export default function Soundwave({ isActive, color = "bg-[#EB0029]" }: SoundwaveProps) {
  const [heights, setHeights] = useState<number[]>([15, 20, 25, 30, 25, 20, 15, 22, 28, 35, 24, 16]);

  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (isActive) {
      interval = setInterval(() => {
        setHeights(
          Array.from({ length: 12 }, () => Math.floor(Math.random() * 32) + 8)
        );
      }, 100);
    } else {
      setHeights([6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6, 6]);
    }
    return () => clearInterval(interval);
  }, [isActive]);

  return (
    <div className="flex items-end gap-[3px] h-10 px-3 py-1 rounded-xl bg-neutral-900/40 border border-neutral-800/50 backdrop-blur-md">
      {heights.map((h, i) => (
        <motion.div
          key={i}
          id={`soundwave-bar-${i}`}
          animate={{ height: `${h}px` }}
          transition={{ type: "spring", stiffness: 300, damping: 20 }}
          className={`w-[3px] rounded-full transition-colors duration-300 ${
            isActive ? color : "bg-neutral-600"
          }`}
        />
      ))}
    </div>
  );
}
