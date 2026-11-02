
import { useState } from "react";
import { motion } from "framer-motion";
import {
  Sun, Moon, Menu, ArrowRight, Leaf, Heart,
  Bell, Plus, Cloud, Activity, Droplets,
  Volume2, Waves, Play, Pause, Flower2,
  Battery, Wind, CircleDot, SlidersHorizontal
} from "lucide-react";

const cream = "bg-[#F3E9DE]";
const card = "rounded-[30px] border border-white/70 shadow-[8px_12px_25px_rgba(104,88,69,0.13),inset_2px_2px_5px_rgba(255,255,255,0.9)]";

function Panel({ children, className = "" }: any) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.55 }}
      className={`${card} ${className}`}
    >
      {children}
    </motion.div>
  );
}

function SoftButton({ children, onClick }: any) {
  return (
    <button onClick={onClick}
      className="rounded-full bg-[#F8EFE5] px-5 py-3 shadow-[4px_5px_10px_#cbbcad,-3px_-3px_8px_white] transition hover:-translate-y-1 active:scale-95">
      {children}
    </button>
  );
}

function Toggle({ initial = false }: { initial?: boolean }) {
  const [active, setActive] = useState(initial);
  return (
    <button onClick={() => setActive(!active)}
      className={`h-7 w-12 rounded-full p-1 transition ${active ? "bg-[#8EB9AC]" : "bg-[#D8CEC2]"}`}>
      <span className={`block h-5 w-5 rounded-full bg-white shadow transition-transform ${active ? "translate-x-5" : ""}`} />
    </button>
  );
}

function Metric({ label, value, color }: any) {
  return (
    <div className="space-y-2">
      <div className="flex justify-between text-xs text-[#52635C]">
        <span>{label}</span><span>{value}%</span>
      </div>
      <div className="h-2 rounded-full bg-[#DFD4C8] shadow-inner">
        <div className="h-full rounded-full" style={{ width: `${value}%`, background: color }} />
      </div>
    </div>
  );
}

export default function SoftWellnessDashboard() {
  const [playing, setPlaying] = useState(false);
  const [notifications, setNotifications] = useState(false);
  const [brightness, setBrightness] = useState(65);

  return (
    <main className={`${cream} min-h-screen p-4 text-[#243F39] sm:p-7 lg:p-10`}>
      <div className="mx-auto max-w-[1450px]">

        {/* Header */}
        <header className="mb-7 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="rounded-2xl bg-[#D4E5D8] p-3 shadow-inner">
              <Leaf size={23} />
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tight">Serenity.</h1>
              <p className="text-xs text-[#8A9185]">Your mindful space</p>
            </div>
          </div>
          <div className="flex gap-3">
            <SoftButton><Sun size={19} /></SoftButton>
            <SoftButton><Menu size={19} /></SoftButton>
          </div>
        </header>

        {/* Main grid */}
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4">

          {/* Hero */}
          <Panel className="relative min-h-[410px] overflow-hidden bg-[#F7EDE3] p-8 md:col-span-2">
            <div className="relative z-10 max-w-md pt-8">
              <span className="text-xs font-semibold uppercase tracking-[4px] text-[#8DAA9A]">
                Welcome to serenity
              </span>
              <h2 className="mt-6 text-4xl font-semibold leading-[1.2] tracking-tight sm:text-5xl">
                A softer way
                <br /> to experience
                <br /><span className="text-[#87A99B]">every day.</span>
              </h2>
              <div className="my-6 h-1 w-16 rounded-full bg-[#A5BFAE]" />
              <p className="max-w-xs text-sm leading-7 text-[#65736B]">
                Find your balance, breathe deeply, and make space for the things that matter.
              </p>
              <SoftButton>
                <span className="flex items-center gap-5 text-sm">Explore space <ArrowRight size={17} /></span>
              </SoftButton>
            </div>
            <div className="absolute -right-20 -top-20 h-[340px] w-[340px] rounded-full bg-[#E5D5C4] shadow-[-15px_10px_30px_rgba(160,130,105,0.15)]" />
            <div className="absolute -bottom-36 -right-10 h-[280px] w-[450px] rotate-[-20deg] rounded-[50%] bg-[#AFC9B8] shadow-[inset_5px_8px_20px_rgba(255,255,255,0.4)]" />
            <div className="absolute bottom-8 right-8 h-24 w-24 rounded-full bg-[#D6E4DC] blur-sm" />
          </Panel>

          {/* Zen environment */}
          <Panel className="relative min-h-[410px] overflow-hidden bg-[#D5E7EA] p-7 lg:col-span-2">
            <div className="absolute -left-16 -top-24 h-[430px] w-[280px] rounded-[50%] bg-[#F8EEE4] shadow-[12px_5px_20px_rgba(100,110,105,0.12)]" />
            <div className="absolute -right-20 top-20 h-72 w-72 rounded-full bg-[#B3D0D4]" />
            <div className="absolute left-10 top-24 h-24 w-24 rounded-[40%] bg-[#E7E9DC] shadow-[inset_5px_5px_12px_white,5px_8px_15px_#aab8b3]">
              <div className="absolute left-8 top-8 h-8 w-8 rounded-full bg-[#A0B3A8] shadow-inner" />
            </div>
            <div className="absolute bottom-8 left-7 z-10 rounded-[25px] bg-[#F8EFE6] p-6 shadow-[5px_8px_15px_#b5b9ad]">
              <div className="flex items-center gap-3">
                <Leaf className="text-[#8AAE9B]" />
                <span className="font-medium">Zen Mode</span>
              </div>
              <p className="mt-2 text-xs text-[#8A8B80]">Peaceful environment</p>
            </div>
            <div className="absolute bottom-0 right-10 h-32 w-24 rounded-t-[50%] bg-[#F2E8DA] shadow-lg" />
            <div className="absolute bottom-28 right-20 h-36 w-1 rotate-[12deg] bg-[#728F71]" />
            {[0,1,2,3,4].map((i) => (
              <div key={i} className="absolute right-[65px] h-10 w-5 rotate-[-35deg] rounded-full bg-[#819C76]"
                style={{ bottom: `${190 + i * 24}px`, right: `${70 + (i % 2) * 30}px` }} />
            ))}
          </Panel>

          {/* Wellness reminder */}
          <Panel className="min-h-[340px] bg-[#F8EFE5] p-6">
            <div className="flex h-20 items-center justify-between">
              <div className="h-12 w-12 rounded-full bg-white shadow-lg" />
              <Leaf className="text-[#718D70]" size={65} />
            </div>
            <div className="mt-7 rounded-[25px] bg-[#F8F0E8] p-5 shadow-[5px_7px_12px_#d0c2b5,-3px_-3px_8px_white]">
              <div className="flex items-center gap-3">
                <div className="rounded-full bg-[#A8C9BD] p-3 text-white"><Bell size={20} /></div>
                <div>
                  <p className="text-sm font-semibold">Wellness reminder</p>
                  <p className="mt-1 text-xs text-[#929187]">Take a breathing break</p>
                </div>
              </div>
            </div>
            <button className="mt-8 flex w-full justify-center rounded-full bg-[#A6CBD3] p-4 text-white shadow-lg transition hover:bg-[#8DB9C1]">
              <Plus size={22} />
            </button>
          </Panel>

          {/* Blue decorative card */}
          <Panel className="relative min-h-[340px] overflow-hidden bg-[#A9CAD6] p-7">
            <div className="absolute -right-24 -top-12 h-64 w-64 rounded-full border-[35px] border-[#D5E6E6]/70" />
            <div className="relative z-10 flex justify-end">
              <div className="rounded-full bg-[#F8F0E7] p-4 shadow-lg"><Heart size={22} className="text-[#88A897]" /></div>
            </div>
            <div className="absolute left-12 top-1/2 h-5 w-5 rounded-full bg-white shadow-lg" />
            <div className="absolute bottom-10 left-8 flex flex-col gap-3">
              {[1,2,3].map(x => <div key={x} className="h-4 w-4 rounded-full bg-[#F7F0E8] shadow-md" />)}
            </div>
            <div className="absolute bottom-12 left-20 right-0 h-[2px] rotate-[35deg] bg-white/70" />
          </Panel>

          {/* Controls */}
          <Panel className="min-h-[340px] bg-[#F8EFE5] p-6 md:col-span-2">
            <div className="mb-6 flex items-center justify-between">
              <h3 className="text-lg font-semibold">Your environment</h3>
              <SlidersHorizontal size={20} className="text-[#91A99B]" />
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="rounded-[25px] bg-[#F5EBE1] p-5 shadow-[inset_2px_2px_5px_white,4px_5px_12px_#d5c7b9]">
                <div className="mb-4 flex items-center justify-between">
                  <Sun size={21} />
                  <span className="text-sm font-medium">Soft lighting</span>
                </div>
                <input type="range" min="0" max="100" value={brightness}
                  onChange={e => setBrightness(+e.target.value)}
                  className="w-full accent-[#8EB8A8]" />
                <p className="mt-2 text-xs text-[#8D9187]">{brightness}% brightness</p>
              </div>
              <div className="flex items-center justify-between rounded-[25px] bg-[#F5EBE1] p-5 shadow-[4px_5px_12px_#d5c7b9]">
                <div><Volume2 size={21} /><p className="mt-3 text-sm font-medium">Relaxing sound</p></div>
                <Toggle initial />
              </div>
              <div className="flex items-center justify-between rounded-[25px] bg-[#F5EBE1] p-5 shadow-[4px_5px_12px_#d5c7b9]">
                <div><Bell size={21} /><p className="mt-3 text-sm font-medium">Notifications</p></div>
                <Toggle initial={notifications} />
              </div>
              <div className="flex items-center justify-between rounded-[25px] bg-[#F5EBE1] p-5 shadow-[4px_5px_12px_#d5c7b9]">
                <div><Cloud size={21} /><p className="mt-3 text-sm font-medium">Mental battery</p></div>
                <span className="text-lg font-semibold text-[#769B8D]">78%</span>
              </div>
            </div>
          </Panel>

          {/* Daily health */}
          <Panel className="min-h-[470px] bg-[#F8EFE5] p-7 md:col-span-2">
            <div className="mb-7 flex items-center justify-between">
              <h3 className="text-xl font-semibold">Daily balance</h3>
              <span className="rounded-full bg-[#DCE9DE] px-4 py-2 text-xs text-[#6E907E]">Today</span>
            </div>
            <div className="mb-6 grid grid-cols-2 gap-4">
              <div className="rounded-[25px] bg-[#F3E9DE] p-5 shadow-inner">
                <Droplets className="mb-3 text-[#82B8B5]" size={26} />
                <p className="text-sm font-medium">Hydration</p>
                <p className="mt-2 text-xl font-semibold">1.3 L <span className="text-xs font-normal text-[#9A9589]">/ 2 L</span></p>
              </div>
              <div className="rounded-[25px] bg-[#A8C9D4] p-5 text-white shadow-lg">
                <Wind className="mb-3" size={26} />
                <p className="text-sm font-medium">Breathing</p>
                <p className="mt-2 text-xs">4 - 4 - 6 pattern</p>
                <button onClick={() => setPlaying(!playing)} className="mt-4 flex h-10 w-10 items-center justify-center rounded-full bg-white text-[#7A9E9F] shadow-lg">
                  {playing ? <Pause size={17} /> : <Play size={17} />}
                </button>
              </div>
            </div>
            <div className="space-y-5 rounded-[25px] bg-[#F5EBE1] p-6 shadow-inner">
              <Metric label="Focus" value={68} color="#D99B89" />
              <Metric label="Energy" value={54} color="#D6AE77" />
              <Metric label="Serenity" value={82} color="#8DB7A8" />
            </div>
          </Panel>

          {/* Breathing visual */}
          <Panel className="relative min-h-[470px] overflow-hidden bg-[#AFCBBF] p-7 md:col-span-2">
            <div className="absolute -right-28 -top-20 h-[430px] w-[350px] rounded-[50%] border-[45px] border-[#DDE8DC] shadow-[-12px_10px_20px_rgba(50,80,65,0.12)]" />
            <div className="relative z-10 flex h-full flex-col justify-between">
              <button className="w-fit rounded-full bg-[#F8EFE5] p-4 shadow-lg"><Menu size={20} /></button>
              <div className="mt-24">
                <div className="mb-3 flex items-center gap-2 text-sm text-[#547469]">
                  <Flower2 size={19} /> Mindful moment
                </div>
                <h3 className="text-4xl font-semibold">Breathe.</h3>
                <p className="mt-3 text-sm text-[#577469]">Slow down. Let everything settle.</p>
              </div>
              <div className="flex items-center justify-between">
                <div className="flex gap-3">
                  <SoftButton><Sun size={18} /></SoftButton>
                  <SoftButton><Leaf size={18} /></SoftButton>
                  <SoftButton><Moon size={18} /></SoftButton>
                </div>
                <button onClick={() => setPlaying(!playing)}
                  className="flex items-center gap-5 rounded-full bg-[#F8EFE5] px-7 py-4 text-sm shadow-[5px_7px_15px_#91ad9f,-3px_-3px_8px_white]">
                  {playing ? "Pause" : "Breathe"} {playing ? <Pause size={17} /> : <ArrowRight size={17} />}
                </button>
              </div>
            </div>
            <div className="absolute bottom-28 right-10 text-[#E8E9DD] opacity-90">
              <Waves size={100} strokeWidth={1} />
            </div>
          </Panel>

        </div>

        <footer className="mt-8 flex flex-col items-center justify-between gap-3 text-xs text-[#8C9589] sm:flex-row">
          <p>© 2026 Serenity. A little space for yourself.</p>
          <p className="flex items-center gap-2"><CircleDot size={12} /> Made for mindful living</p>
        </footer>
      </div>
    </main>
  );
}
