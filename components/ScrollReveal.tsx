"use client";

import React from "react";
import { motion, type Variants } from "motion/react";

export type AnimationType =
  | "fade-up"
  | "fade-down"
  | "fade-left"
  | "fade-right"
  | "fade"
  | "scale-up"
  | "zoom-in";

type ViewportMargin = NonNullable<React.ComponentProps<typeof motion.div>["viewport"]>["margin"];

interface ScrollRevealProps {
  children: React.ReactNode;
  animation?: AnimationType;
  delay?: number;
  duration?: number;
  distance?: number;
  className?: string;
  style?: React.CSSProperties;
  viewportMargin?: ViewportMargin;
  once?: boolean;
}

// Cinematic luxury ease curve: smooth acceleration, long graceful deceleration
const LUXURY_EASE = [0.16, 1, 0.3, 1] as const;

const getVariants = (animation: AnimationType, distance: number): Variants => {
  switch (animation) {
    case "fade-up":
      return {
        hidden: { opacity: 0, y: distance },
        visible: { opacity: 1, y: 0 },
      };
    case "fade-down":
      return {
        hidden: { opacity: 0, y: -distance },
        visible: { opacity: 1, y: 0 },
      };
    case "fade-left":
      return {
        hidden: { opacity: 0, x: -distance },
        visible: { opacity: 1, x: 0 },
      };
    case "fade-right":
      return {
        hidden: { opacity: 0, x: distance },
        visible: { opacity: 1, x: 0 },
      };
    case "scale-up":
    case "zoom-in":
      return {
        hidden: { opacity: 0, scale: 0.95, y: distance * 0.25 },
        visible: { opacity: 1, scale: 1, y: 0 },
      };
    case "fade":
    default:
      return {
        hidden: { opacity: 0 },
        visible: { opacity: 1 },
      };
  }
};

export function ScrollReveal({
  children,
  animation = "fade-up",
  delay = 0,
  duration = 0.95,
  distance = 32,
  className = "",
  style,
  viewportMargin = "-30px",
  once = true,
}: ScrollRevealProps) {
  const variants = getVariants(animation, distance);

  return (
    <motion.div
      initial="hidden"
      whileInView="visible"
      viewport={{ once, margin: viewportMargin }}
      variants={variants}
      transition={{
        duration,
        delay,
        ease: LUXURY_EASE,
      }}
      className={className}
      style={style}
    >
      {children}
    </motion.div>
  );
}

// Stagger Container for lists and product grids
interface ScrollStaggerProps {
  children: React.ReactNode;
  staggerDelay?: number;
  delayChildren?: number;
  className?: string;
  style?: React.CSSProperties;
  viewportMargin?: ViewportMargin;
  once?: boolean;
}

export function ScrollStagger({
  children,
  staggerDelay = 0.14,
  delayChildren = 0.08,
  className = "",
  style,
  viewportMargin = "-30px",
  once = true,
}: ScrollStaggerProps) {
  const containerVariants: Variants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: staggerDelay,
        delayChildren,
      },
    },
  };

  return (
    <motion.div
      initial="hidden"
      whileInView="visible"
      viewport={{ once, margin: viewportMargin }}
      variants={containerVariants}
      className={className}
      style={style}
    >
      {children}
    </motion.div>
  );
}

// Child item inside ScrollStagger
interface ScrollStaggerItemProps {
  children: React.ReactNode;
  className?: string;
  style?: React.CSSProperties;
  distance?: number;
  duration?: number;
}

export function ScrollStaggerItem({
  children,
  className = "",
  style,
  distance = 28,
  duration = 0.95,
}: ScrollStaggerItemProps) {
  const itemVariants: Variants = {
    hidden: { opacity: 0, y: distance },
    visible: {
      opacity: 1,
      y: 0,
      transition: {
        duration,
        ease: LUXURY_EASE,
      },
    },
  };

  return (
    <motion.div variants={itemVariants} className={className} style={style}>
      {children}
    </motion.div>
  );
}

export default ScrollReveal;
