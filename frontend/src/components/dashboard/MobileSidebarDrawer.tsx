'use client';

import React from 'react';
import { motion, useReducedMotion } from 'framer-motion';

/**
 * Mobilný zoznam Nastavení: celá obrazovka, ktorá sa vysunie zľava nad stmaveným pozadím.
 *
 * So „Znížiť pohyb“ sa panel iba prelína a pozadie sa nestmavuje (nález 289): posun vtedy `MotionConfig`
 * vypína, panel by zmizol naraz a stmavené pozadie by ešte dohasínalo nad novou obrazovkou.
 *
 * Musí byť priamym potomkom `AnimatePresence`, inak sa odchod neanimuje.
 */
export default function MobileSidebarDrawer({
  onClose,
  children,
}: {
  onClose?: () => void;
  children: React.ReactNode;
}) {
  const znizenyPohyb = useReducedMotion();
  const skryty = znizenyPohyb ? { opacity: 0 } : { x: '-100%' };

  return (
    <>
      {/* Pozadie pod panelom */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className={`fixed inset-0 z-40 ${znizenyPohyb ? '' : 'bg-black bg-opacity-50'}`}
        onClick={onClose}
      />

      {/* Panel na celú šírku */}
      <motion.div
        initial={skryty}
        animate={znizenyPohyb ? { opacity: 1 } : { x: 0 }}
        exit={skryty}
        transition={
          znizenyPohyb ? { duration: 0.2 } : { type: 'spring', damping: 25, stiffness: 200 }
        }
        className="fixed left-0 top-0 h-dvh w-full z-50"
      >
        {children}
      </motion.div>
    </>
  );
}
