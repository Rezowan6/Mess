import React, { useState } from "react";
import { motion } from "framer-motion";
import {
  Sun,
  Moon,
  Menu,
  ArrowRight,
  Leaf,
  Heart,
  Bell,
  Plus,
  Cloud,
  Volume2,
  Play,
  Pause,
  Droplets,
  Wind,
  SlidersHorizontal,
  BellOff,
} from "lucide-react";

// Types
interface PanelProps {
  children: React.ReactNode;
  className?: string;
}

interface SoftButtonProps {
  children: React.ReactNode;
  onClick?: () => void;
  className?: string;
}

interface ToggleProps {
  initial?: boolean;
  onChange?: (state: boolean) => void;
}

interface MetricProps {
  label: string;
  value: number;
  color: string;
}

const creamBg = "bg-[#EEE5DA]";

function Panel({ children, className = "" }: PanelProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.55 }}
      className={`rounded-[36px] border border-white/60 bg-[#F4ECF1]/40 shadow-[10px_14px_30px_rgba(140,120,105,0.12),inset_2px_2px_6px_rgba(255,255,255,0.9)] backdrop-blur-sm ${className}`}
    >
      {children}
    </motion.div>
  );
}

function SoftButton({ children, onClick, className = "" }: SoftButtonProps) {
  return (
    <button
      onClick={onClick}
      className={`rounded-full bg-[#F5EDF5] p-3 text-[#5A635B] shadow-[4px_5px_10px_#c2b4a5,-3px_-3px_8px_white] transition hover:-translate-y-0.5 active:scale-95 ${className}`}
    >
      {children}
    </button>
  );
}

function Toggle({ initial = false, onChange }: ToggleProps) {
  const [active, setActive] = useState(initial);

  const handleToggle = () => {
    const nextState = !active;
    setActive(nextState);
    if (onChange) onChange(nextState);
  };

  return (
    <button
      onClick={handleToggle}
      className={`h-7 w-12 rounded-full p-1 transition-colors duration-300 ${
        active ? "bg-[#8EB9AC]" : "bg-[#D9CFC3]"
      }`}
    >
      <span
        className={`block h-5 w-5 rounded-full bg-white shadow-md transition-transform duration-300 ${
          active ? "translate-x-5" : "translate-x-0"
        }`}
      />
    </button>
  );
}

function Metric({ label, value, color }: MetricProps) {
  return (
    <div className="space-y-2">
      <div className="flex justify-between text-xs font-medium text-[#67756D]">
        <span>{label}</span>
        <span>{value}%</span>
      </div>
      <div className="h-2.5 rounded-full bg-[#E4DACD] p-0.5 shadow-inner">
        <div
          className="h-full rounded-full transition-all duration-500"
          style={{ width: `${value}%`, backgroundColor: color }}
        />
      </div>
    </div>
  );
}

export default function SoftWellnessDashboard() {
  const [playing, setPlaying] = useState(false);
  const [notifications, setNotifications] = useState(false);
  const [relaxingSound, setRelaxingSound] = useState(true);
  const [brightness, setBrightness] = useState(65);

  return (
    <main
      className={`${creamBg} min-h-screen p-4 text-[#2C3B34] sm:p-6 lg:p-10 font-sans`}
    >
      <div className="mx-auto max-w-350 space-y-6">
        {/* Grid Layout */}
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4">
          {/* 1. Main Hero Panel */}
          <Panel className="relative min-h-110 overflow-hidden bg-[#F6EEE6] p-8 md:col-span-2 flex flex-col justify-between">
            <div className="relative z-10 max-w-sm pt-4">
              <h1 className="text-4xl font-bold leading-tight tracking-tight text-[#2B3831] sm:text-5xl">
                Kit d'interface <br />
                <span className="font-semibold text-[#303E37]">
                  3D doux
                </span>{" "}
                <br />
                pour l'humain
              </h1>
              <div className="my-6 h-1 w-12 rounded-full bg-[#A5BFAE]" />
              <p className="text-sm leading-relaxed text-[#6E7B74]">
                Un ensemble d'éléments d'interface au design arrondi, apaisant
                et tactile. Pensé pour des expériences digitales plus
                naturelles, claires et accessibles.
              </p>
            </div>

            <div className="relative z-10 mt-6 flex items-center justify-start">
              <SoftButton className="flex items-center gap-3 px-6 py-3 font-medium text-xs tracking-wider uppercase text-[#5A635B]">
                <span>Explorer</span>
                <ArrowRight size={16} />
              </SoftButton>
            </div>

            {/* Claymorphism 3D background shapes */}
            <div className="absolute -right-16 -top-16 h-85 w-85 rounded-full bg-[#EBE0D3] shadow-[-15px_15px_35px_rgba(160,135,115,0.18)]" />
            <div className="absolute -bottom-24 -right-12 h-75 w-105 rotate-[-18deg] rounded-[50%] bg-[#AFC9B8] shadow-[inset_6px_8px_20px_rgba(255,255,255,0.5),8px_12px_25px_rgba(80,105,90,0.15)]" />
          </Panel>

          {/* 2. Zen Mode Environment Card */}
          <Panel className="relative min-h-110 overflow-hidden bg-[#D3E5E8] p-6 lg:col-span-2 flex flex-col justify-between">
            {/* Top Navigation inside card */}
            <div className="relative z-10 flex items-center justify-between">
              <div className="h-4 w-4 rounded-full bg-[#82B5BE] shadow-inner" />
              <div className="flex gap-2">
                <SoftButton className="p-2.5">
                  <Sun size={18} />
                </SoftButton>
                <SoftButton className="p-2.5">
                  <Menu size={18} />
                </SoftButton>
              </div>
            </div>

            {/* Zen Overlay Card */}
            <div className="relative z-10 my-auto max-w-50 rounded-3xl bg-[#F7EFE6] p-5 shadow-[6px_10px_20px_rgba(100,115,110,0.12)]">
              <div className="flex items-center gap-2 text-[#7EA693]">
                <Leaf size={18} />
                <span className="text-sm font-semibold text-[#32423B]">
                  Mode zen
                </span>
              </div>
              <p className="mt-1 text-xs text-[#8A938E]">
                Environnement apaisant
              </p>
            </div>

            {/* Decorative 3D elements (Vase & Branch) */}
            <div className="absolute -left-12 -top-16 h-100 w-65 rounded-[50%] bg-[#F5ECE2] shadow-[12px_8px_25px_rgba(90,105,100,0.12)]" />
            <div className="absolute right-8 bottom-6 flex flex-col items-center">
              {/* Plant Stem */}
              <div className="relative h-44 w-28">
                <div className="absolute bottom-0 left-1/2 h-32 w-1.5 -translate-x-1/2 rounded-full bg-[#759074]" />
                {/* Leaves */}
                {[0, 1, 2, 3].map((i) => (
                  <React.Fragment key={i}>
                    <div
                      className="absolute h-8 w-4 rotate-[-30deg] rounded-full bg-[#839F7A] shadow-sm"
                      style={{ bottom: `${40 + i * 22}px`, left: "20px" }}
                    />
                    <div
                      className="absolute h-8 w-4 rotate-30 rounded-full bg-[#839F7A] shadow-sm"
                      style={{ bottom: `${50 + i * 22}px`, right: "20px" }}
                    />
                  </React.Fragment>
                ))}
                {/* 3D Ceramic Pot */}
                <div className="absolute bottom-0 left-1/2 h-20 w-16 -translate-x-1/2 rounded-b-[30px] rounded-t-[15px] bg-[#F5ECE2] shadow-[6px_8px_18px_rgba(100,110,105,0.2),inset_-3px_-3px_8px_rgba(0,0,0,0.05),inset_3px_3px_8px_rgba(255,255,255,0.8)]" />
              </div>
            </div>
          </Panel>

          {/* 3. Wellness Reminder Card */}
          <Panel className="min-h-80 bg-[#F6EEE5] p-6 flex flex-col justify-between">
            <div className="flex justify-end">
              <div className="rounded-full bg-[#E7DACD] p-2 shadow-inner">
                <Leaf className="text-[#6D8A6C]" size={24} />
              </div>
            </div>

            <div className="rounded-3xl bg-[#F6EEE6] p-5 shadow-[5px_8px_15px_#cbbea5,-4px_-4px_10px_white]">
              <div className="flex items-center gap-3">
                <div className="rounded-full bg-[#9BBFC4] p-3 text-white shadow-md">
                  <Bell size={20} />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-[#2D3A33]">
                    Rappel bien-être
                  </h4>
                  <p className="text-xs text-[#848C86]">
                    Prendre une pause respiratoire
                  </p>
                </div>
              </div>
            </div>

            <button className="flex w-full items-center justify-center rounded-full bg-[#A3C8D0] py-3.5 text-white shadow-[4px_6px_12px_#b3c3c7] transition hover:bg-[#93BAC2]">
              <Plus size={22} />
            </button>
          </Panel>

          {/* 4. Soft Blue Decorative Card */}
          <Panel className="relative min-h-80 overflow-hidden bg-[#A4C7D3] p-6 flex flex-col justify-between">
            <div className="flex justify-end">
              <div className="rounded-full bg-[#F5ECE2] p-3 shadow-md">
                <Heart size={20} className="text-[#88A897]" />
              </div>
            </div>

            {/* Slider Mock Graphic */}
            <div className="relative my-auto h-24 w-full">
              <div className="absolute left-6 top-1/2 h-16 w-1 -translate-y-1/2 rotate-35 rounded-full bg-white/60" />
              <div className="absolute left-10 top-1/2 h-6 w-6 -translate-y-1/2 rounded-full bg-white shadow-lg" />
            </div>

            <div className="flex gap-2">
              {[1, 2, 3].map((dot) => (
                <div
                  key={dot}
                  className="h-3 w-3 rounded-full bg-[#F5ECE2] shadow-sm"
                />
              ))}
            </div>

            <div className="absolute -right-20 -top-10 h-56 w-56 rounded-full border-[30px] border-[#DCEBEB]/50" />
          </Panel>

          {/* 5. Environment Controls */}
          <Panel className="min-h-[320px] bg-[#F6EEE5] p-6 md:col-span-2">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {/* Soft Lighting Slider Card */}
              <div className="col-span-1 sm:col-span-2 rounded-[24px] bg-[#F4ECE2] p-5 shadow-[inset_2px_2px_6px_white,5px_7px_14px_#d2c4b5]">
                <div className="mb-3 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <Sun size={20} className="text-[#65756D]" />
                    <div>
                      <h4 className="text-sm font-semibold text-[#2F3C35]">
                        Lumière douce
                      </h4>
                      <p className="text-xs text-[#858E88]">
                        Un éclairage subtil pour rester concentré.
                      </p>
                    </div>
                  </div>
                </div>
                <input
                  type="range"
                  min="0"
                  max="100"
                  value={brightness}
                  onChange={(e) => setBrightness(+e.target.value)}
                  className="mt-2 w-full accent-[#8EB8A8]"
                />
              </div>

              {/* Sound Toggle */}
              <div className="flex items-center justify-between rounded-[24px] bg-[#F4ECE2] p-4 shadow-[5px_7px_14px_#d2c4b5]">
                <div className="flex items-center gap-3">
                  <Volume2 size={20} className="text-[#65756D]" />
                  <span className="text-sm font-medium text-[#2F3C35]">
                    Son relaxant
                  </span>
                </div>
                <Toggle initial={relaxingSound} onChange={setRelaxingSound} />
              </div>

              {/* Notifications Toggle */}
              <div className="flex items-center justify-between rounded-[24px] bg-[#F4ECE2] p-4 shadow-[5px_7px_14px_#d2c4b5]">
                <div className="flex items-center gap-3">
                  {notifications ? (
                    <Bell size={20} className="text-[#65756D]" />
                  ) : (
                    <BellOff size={20} className="text-[#9BA39E]" />
                  )}
                  <div className="flex flex-col">
                    <span className="text-sm font-medium text-[#2F3C35]">
                      Notifications
                    </span>
                    <span className="text-[10px] text-[#858E88]">
                      {notifications ? "Activées" : "Désactivées"}
                    </span>
                  </div>
                </div>
                <Toggle initial={notifications} onChange={setNotifications} />
              </div>

              {/* Mental Battery Status */}
              <div className="col-span-1 sm:col-span-2 flex items-center justify-between rounded-[24px] bg-[#F4ECE2] p-4 shadow-[5px_7px_14px_#d2c4b5]">
                <div className="flex items-center gap-3">
                  <Cloud size={20} className="text-[#65756D]" />
                  <span className="text-sm font-medium text-[#2F3C35]">
                    Batterie mentale
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-sm font-bold text-[#678F80]">78 %</span>
                  <div className="h-2.5 w-24 rounded-full bg-[#E2D7CA] p-0.5 shadow-inner">
                    <div className="h-full w-[78%] rounded-full bg-[#8BB7A6]" />
                  </div>
                </div>
              </div>
            </div>
          </Panel>

          {/* 6. Daily Health Status */}
          <Panel className="min-h-[440px] bg-[#F6EEE5] p-6 md:col-span-2 flex flex-col justify-between">
            <div>
              {/* Toggles bar */}
              <div className="mb-6 flex gap-3">
                <button className="flex items-center gap-2 rounded-full bg-[#F4E6E1] px-4 py-2 text-xs font-medium text-[#7C635E] shadow-sm">
                  <span className="h-2 w-2 rounded-full bg-[#E69F93]" />
                  Actif
                </button>
                <button className="flex items-center gap-2 rounded-full bg-[#E4ECE6] px-4 py-2 text-xs font-medium text-[#577265] shadow-sm">
                  <span className="h-2 w-2 rounded-full bg-[#87B7A2]" />
                  En ligne
                </button>
              </div>

              {/* Hydration & Breathing Cards */}
              <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="rounded-[24px] bg-[#EEE4D7] p-4 shadow-inner">
                  <div className="flex items-center gap-2">
                    <Droplets className="text-[#7CB3B0]" size={22} />
                    <span className="text-xs font-medium text-[#68736D]">
                      Hydratation
                    </span>
                  </div>
                  <p className="mt-3 text-lg font-bold text-[#2F3C35]">
                    1,3 L{" "}
                    <span className="text-xs font-normal text-[#8A908B]">
                      / 2 L
                    </span>
                  </p>
                </div>

                <div className="flex items-center justify-between rounded-[24px] bg-[#9BBFC7] p-4 text-white shadow-md">
                  <div>
                    <div className="flex items-center gap-2">
                      <Wind size={20} />
                      <span className="text-xs font-medium">Respiration</span>
                    </div>
                    <p className="mt-2 text-xs opacity-90">4 - 4 - 6</p>
                  </div>
                  <button
                    onClick={() => setPlaying(!playing)}
                    className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-[#78A1A9] shadow-md transition active:scale-95"
                  >
                    {playing ? (
                      <Pause size={16} />
                    ) : (
                      <Play size={16} className="ml-0.5" />
                    )}
                  </button>
                </div>
              </div>

              {/* Équilibre du jour */}
              <div className="space-y-4 rounded-[24px] bg-[#F4ECE2] p-5 shadow-inner">
                <h4 className="text-sm font-semibold text-[#2F3C35]">
                  Équilibre du jour
                </h4>
                <Metric label="Conception" value={68} color="#E09B89" />
                <Metric label="Énergie" value={54} color="#D9B478" />
                <Metric label="Sérénité" value={82} color="#8DB7A6" />
              </div>
            </div>

            <div className="mt-4 flex justify-end">
              <SoftButton className="p-2.5">
                <SlidersHorizontal size={18} />
              </SoftButton>
            </div>
          </Panel>

          {/* 7. Breathing Visual & Shell Panel */}
          <Panel className="relative min-h-[440px] overflow-hidden bg-[#9EBDB0] p-6 md:col-span-2 flex flex-col justify-between text-[#2D3A33]">
            <div className="relative z-10">
              <SoftButton className="p-3">
                <Menu size={18} />
              </SoftButton>
            </div>

            {/* Bottom Controls */}
            <div className="relative z-10 flex items-center justify-between">
              <div className="flex gap-2">
                <SoftButton className="p-3">
                  <Sun size={18} />
                </SoftButton>
                <SoftButton className="p-3">
                  <Leaf size={18} />
                </SoftButton>
                <SoftButton className="p-3">
                  <Moon size={18} />
                </SoftButton>
              </div>

              <button
                onClick={() => setPlaying(!playing)}
                className="flex items-center gap-4 rounded-full bg-[#F5ECE2] px-6 py-3.5 text-sm font-medium text-[#32413A] shadow-[4px_6px_15px_rgba(70,95,85,0.2),-2px_-2px_6px_white] transition hover:-translate-y-0.5 active:scale-95"
              >
                <span>Respirer</span>
                <ArrowRight size={16} />
              </button>
            </div>

            {/* 3D Curved Clay Ribbon & Shell Background */}
            <div className="absolute right-0 top-0 bottom-0 w-2/3 overflow-hidden pointer-events-none">
              {/* Soft curved banner effect */}
              <div className="absolute -right-20 -top-12 h-[520px] w-[360px] rounded-l-[180px] bg-[#D7ECE3]/40 backdrop-blur-md shadow-[-10px_10px_30px_rgba(40,70,55,0.15)]" />

              {/* 3D Shell graphic element bottom right */}
              <div className="absolute bottom-10 right-10 flex items-center justify-center">
                <div className="h-28 w-28 rounded-full bg-[#E5ECE5] shadow-[inset_4px_4px_10px_rgba(255,255,255,0.9),8px_12px_25px_rgba(40,65,55,0.2)] flex items-center justify-center">
                  <div className="h-20 w-20 rounded-full bg-[#C8DDD2] shadow-inner flex items-center justify-center">
                    <div className="h-12 w-12 rounded-full bg-[#A3C2B4]" />
                  </div>
                </div>
              </div>
            </div>
          </Panel>
        </div>
      </div>
    </main>
  );
}
