"use client";

import React, { useId } from "react";
import { ReactionType } from "@/types";

interface FbReactionIconProps {
  type: ReactionType;
  size?: number;
  className?: string;
}

/**
 * Crisp Facebook-authentic glossy SVG reaction icons.
 * Uses React.useId() so SVG <defs> gradient IDs never collide across multiple cards.
 */
export default function FbReactionIcon({
  type,
  size = 24,
  className = "",
}: FbReactionIconProps) {
  const uid = useId().replace(/:/g, "");

  if (type === "like") {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 40 40"
        fill="none"
        className={className}
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={`fb-like-${uid}`} x1="20" y1="0" x2="20" y2="40" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#3DA4FF" />
            <stop offset="100%" stopColor="#1877F2" />
          </linearGradient>
        </defs>
        <circle cx="20" cy="20" r="20" fill={`url(#fb-like-${uid})`} />
        <path
          d="M11.5 18.2C10.67 18.2 10 18.87 10 19.7V28.3C10 29.13 10.67 29.8 11.5 29.8H14.5C15.05 29.8 15.5 29.35 15.5 28.8V19.2C15.5 18.65 15.05 18.2 14.5 18.2H11.5Z"
          fill="#FFFFFF"
        />
        <path
          d="M17.3 18.5C17.3 18.5 19.6 15.1 20.6 12.6C21.1 11.35 21.3 10.1 22.4 10.1C23.7 10.1 24.4 11.3 24.2 13.1C24.05 14.4 23.4 16.2 23.4 16.2H27.7C29.35 16.2 30.5 17.55 30.15 19.2L28.75 26.6C28.4 28.45 26.95 29.8 25.05 29.8H18.8C17.97 29.8 17.3 29.13 17.3 28.3V18.5Z"
          fill="#FFFFFF"
        />
      </svg>
    );
  }

  if (type === "love") {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 40 40"
        fill="none"
        className={className}
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={`fb-love-${uid}`} x1="20" y1="0" x2="20" y2="40" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FF6680" />
            <stop offset="100%" stopColor="#E61E43" />
          </linearGradient>
        </defs>
        <circle cx="20" cy="20" r="20" fill={`url(#fb-love-${uid})`} />
        <path
          d="M20 30.4C19.6 30.4 19.2 30.25 18.9 29.98C13.7 25.3 9.8 21.85 9.8 16.95C9.8 13.45 12.5 10.8 15.9 10.8C17.75 10.8 19.35 11.65 20 12.95C20.65 11.65 22.25 10.8 24.1 10.8C27.5 10.8 30.2 13.45 30.2 16.95C30.2 21.85 26.3 25.3 21.1 29.98C20.8 30.25 20.4 30.4 20 30.4Z"
          fill="#FFFFFF"
        />
      </svg>
    );
  }

  if (type === "care") {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 40 40"
        fill="none"
        className={className}
        aria-hidden="true"
      >
        <defs>
          <radialGradient id={`fb-care-${uid}`} cx="50%" cy="32%" r="68%">
            <stop offset="0%" stopColor="#FFE875" />
            <stop offset="70%" stopColor="#FBB829" />
            <stop offset="100%" stopColor="#E68A00" />
          </radialGradient>
          <linearGradient id={`fb-care-heart-${uid}`} x1="20" y1="20" x2="20" y2="37" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FF5A78" />
            <stop offset="100%" stopColor="#DF163B" />
          </linearGradient>
        </defs>
        <circle cx="20" cy="20" r="20" fill={`url(#fb-care-${uid})`} />
        {/* Soft worried/caring brows */}
        <path d="M11 11.8C12.3 10.6 14.2 10.3 15.6 10.9" stroke="#6E3B00" strokeWidth="1.8" strokeLinecap="round" />
        <path d="M29 11.8C27.7 10.6 25.8 10.3 24.4 10.9" stroke="#6E3B00" strokeWidth="1.8" strokeLinecap="round" />
        {/* Eyes */}
        <ellipse cx="14" cy="15.4" rx="2.1" ry="2.4" fill="#2A1B0E" />
        <ellipse cx="26" cy="15.4" rx="2.1" ry="2.4" fill="#2A1B0E" />
        {/* Gentle smile */}
        <path d="M17.2 19.6C18.4 20.7 21.6 20.7 22.8 19.6" stroke="#2A1B0E" strokeWidth="1.9" strokeLinecap="round" />
        {/* Heart being hugged */}
        <path
          d="M20 36.2C19.65 36.2 19.3 36.05 19.05 35.8C15.1 32.3 12.2 29.7 12.2 26.2C12.2 23.7 14.1 21.8 16.55 21.8C17.95 21.8 19.25 22.45 20 23.5C20.75 22.45 22.05 21.8 23.45 21.8C25.9 21.8 27.8 23.7 27.8 26.2C27.8 29.7 24.9 32.3 20.95 35.8C20.7 36.05 20.35 36.2 20 36.2Z"
          fill={`url(#fb-care-heart-${uid})`}
        />
        {/* Hugging hands */}
        <ellipse cx="12.2" cy="27.2" rx="3.4" ry="2.5" transform="rotate(-18 12.2 27.2)" fill="#F9B222" stroke="#D97C00" strokeWidth="0.9" />
        <ellipse cx="27.8" cy="27.2" rx="3.4" ry="2.5" transform="rotate(18 27.8 27.2)" fill="#F9B222" stroke="#D97C00" strokeWidth="0.9" />
      </svg>
    );
  }

  if (type === "haha") {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 40 40"
        fill="none"
        className={className}
        aria-hidden="true"
      >
        <defs>
          <radialGradient id={`fb-haha-${uid}`} cx="50%" cy="30%" r="70%">
            <stop offset="0%" stopColor="#FFE875" />
            <stop offset="70%" stopColor="#FBB829" />
            <stop offset="100%" stopColor="#E68A00" />
          </radialGradient>
        </defs>
        <circle cx="20" cy="20" r="20" fill={`url(#fb-haha-${uid})`} />
        {/* Classic Facebook > < laughing eyes */}
        <path d="M10.5 12.5L16.2 15.2L10.5 17.8" stroke="#2A1B0E" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M29.5 12.5L23.8 15.2L29.5 17.8" stroke="#2A1B0E" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
        {/* Wide open laughing mouth */}
        <path
          d="M9.6 21.4C9.6 20.6 10.3 20 11.1 20H28.9C29.7 20 30.4 20.6 30.4 21.4C30.1 28.4 25.7 32.8 20 32.8C14.3 32.8 9.9 28.4 9.6 21.4Z"
          fill="#2A1B0E"
        />
        {/* Pink tongue */}
        <path
          d="M14.4 28.9C15.9 26.8 17.8 25.8 20 25.8C22.2 25.8 24.1 26.8 25.6 28.9C24 31 22.1 32.1 20 32.1C17.9 32.1 16 31 14.4 28.9Z"
          fill="#F55B7A"
        />
      </svg>
    );
  }

  if (type === "wow") {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 40 40"
        fill="none"
        className={className}
        aria-hidden="true"
      >
        <defs>
          <radialGradient id={`fb-wow-${uid}`} cx="50%" cy="30%" r="70%">
            <stop offset="0%" stopColor="#FFE875" />
            <stop offset="70%" stopColor="#FBB829" />
            <stop offset="100%" stopColor="#E68A00" />
          </radialGradient>
        </defs>
        <circle cx="20" cy="20" r="20" fill={`url(#fb-wow-${uid})`} />
        {/* Raised surprised eyebrows */}
        <path d="M10.5 10.5C11.8 8.7 14.4 8.5 15.8 9.8" stroke="#6E3B00" strokeWidth="1.9" strokeLinecap="round" />
        <path d="M29.5 10.5C28.2 8.7 25.6 8.5 24.2 9.8" stroke="#6E3B00" strokeWidth="1.9" strokeLinecap="round" />
        {/* Surprised oval eyes */}
        <ellipse cx="13.6" cy="15.5" rx="2.3" ry="2.9" fill="#2A1B0E" />
        <ellipse cx="26.4" cy="15.5" rx="2.3" ry="2.9" fill="#2A1B0E" />
        {/* Tall O mouth */}
        <ellipse cx="20" cy="27.2" rx="4.6" ry="6.2" fill="#2A1B0E" />
      </svg>
    );
  }

  if (type === "sad") {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 40 40"
        fill="none"
        className={className}
        aria-hidden="true"
      >
        <defs>
          <radialGradient id={`fb-sad-${uid}`} cx="50%" cy="30%" r="70%">
            <stop offset="0%" stopColor="#FFE875" />
            <stop offset="70%" stopColor="#FBB829" />
            <stop offset="100%" stopColor="#E68A00" />
          </radialGradient>
          <linearGradient id={`fb-tear-${uid}`} x1="29" y1="21" x2="29" y2="34" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#6BD4FF" />
            <stop offset="100%" stopColor="#1D9BF0" />
          </linearGradient>
        </defs>
        <circle cx="20" cy="20" r="20" fill={`url(#fb-sad-${uid})`} />
        {/* Worried sad eyebrows */}
        <path d="M10 14.5C11.8 13.7 14 12.6 15.6 11" stroke="#6E3B00" strokeWidth="1.9" strokeLinecap="round" />
        <path d="M30 14.5C28.2 13.7 26 12.6 24.4 11" stroke="#6E3B00" strokeWidth="1.9" strokeLinecap="round" />
        {/* Eyes */}
        <ellipse cx="13.8" cy="18.2" rx="2.2" ry="2.5" fill="#2A1B0E" />
        <ellipse cx="26.2" cy="18.2" rx="2.2" ry="2.5" fill="#2A1B0E" />
        {/* Sad downturned mouth */}
        <path d="M14.2 28.4C15.8 25.4 24.2 25.4 25.8 28.4" stroke="#2A1B0E" strokeWidth="2.3" strokeLinecap="round" />
        {/* Iconic glossy blue Facebook teardrop */}
        <path
          d="M28.6 22.5C28.6 22.5 32.1 26.8 32.1 29.4C32.1 31.35 30.55 32.9 28.6 32.9C26.65 32.9 25.1 31.35 25.1 29.4C25.1 26.8 28.6 22.5 28.6 22.5Z"
          fill={`url(#fb-tear-${uid})`}
        />
      </svg>
    );
  }

  // angry
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`fb-angry-${uid}`} x1="20" y1="0" x2="20" y2="40" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#E62B25" />
          <stop offset="48%" stopColor="#F56523" />
          <stop offset="100%" stopColor="#FBB829" />
        </linearGradient>
      </defs>
      <circle cx="20" cy="20" r="20" fill={`url(#fb-angry-${uid})`} />
      {/* Furrowed angry eyebrows */}
      <path d="M9.8 14.2L17.4 17.6" stroke="#2A1B0E" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M30.2 14.2L22.6 17.6" stroke="#2A1B0E" strokeWidth="2.4" strokeLinecap="round" />
      {/* Intense eyes */}
      <ellipse cx="13.5" cy="19.6" rx="2.2" ry="2.2" fill="#2A1B0E" />
      <ellipse cx="26.5" cy="19.6" rx="2.2" ry="2.2" fill="#2A1B0E" />
      {/* Tight angry mouth */}
      <path d="M14.2 28.4C16.4 26.5 23.6 26.5 25.8 28.4" stroke="#2A1B0E" strokeWidth="2.4" strokeLinecap="round" />
    </svg>
  );
}
