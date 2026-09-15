"use client";

import { motion, useReducedMotion } from "framer-motion";
import { cn } from "@/lib/utils";

interface RevealProps {
  children: React.ReactNode;
  className?: string;
  delay?: number;
  /** y offset to animate from; default 16 */
  y?: number;
  /** duration in seconds; default 0.5 */
  duration?: number;
}

/**
 * Wraps children in a scroll-triggered fade-up reveal.
 * Honors prefers-reduced-motion: collapses to static with no animation.
 * Fires once — does not re-animate on re-scroll.
 */
export function Reveal({ children, className, delay = 0, y = 16, duration = 0.5 }: RevealProps) {
  const reduce = useReducedMotion();

  return (
    <motion.div
      className={className}
      initial={reduce ? false : { opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{
        duration,
        delay,
        ease: [0.16, 1, 0.3, 1],
      }}
    >
      {children}
    </motion.div>
  );
}

interface StaggerRevealProps {
  children: React.ReactNode[];
  className?: string;
  stagger?: number;
  y?: number;
  duration?: number;
}

/**
 * Staggered reveal for lists of items. Each child gets an incremental delay.
 * Each child is wrapped in its own motion.div.
 */
export function StaggerReveal({
  children,
  className,
  stagger = 0.07,
  y = 12,
  duration = 0.45,
}: StaggerRevealProps) {
  const reduce = useReducedMotion();

  return (
    <div className={className}>
      {children.map((child, i) => (
        <motion.div
          key={i}
          initial={reduce ? false : { opacity: 0, y }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.1 }}
          transition={{
            duration,
            delay: i * stagger,
            ease: [0.16, 1, 0.3, 1],
          }}
        >
          {child}
        </motion.div>
      ))}
    </div>
  );
}
