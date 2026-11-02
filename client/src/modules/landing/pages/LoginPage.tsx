import { useState } from "react";
import { motion } from "framer-motion";
import {
  UserRound,
  LockKeyhole,
  Eye,
  EyeOff,
  ArrowRight,
  Moon,
  Sun,
  Flame,
  Check,
  Mail,
} from "lucide-react";

export default function LoginPage() {
  const [showPassword, setShowPassword] = useState(false);
  const [remember, setRemember] = useState(true);
  const [dark, setDark] = useState(false);
  const [loading, setLoading] = useState(false);

  const bg = dark ? "bg-[#151E36]" : "bg-[#E7EFFD]";
  const text = dark ? "text-white" : "text-[#101C42]";
  const muted = dark ? "text-blue-200/60" : "text-[#66799D]";

  const soft = dark
    ? "shadow-[8px_8px_18px_#10182b,-6px_-6px_18px_#202d49]"
    : "shadow-[8px_8px_18px_#c4d1e8,-7px_-7px_18px_#ffffff]";

  const inputStyle = `flex h-[76px] items-center gap-5 rounded-[25px] border border-white/70 px-6 ${soft} ${bg}`;

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setTimeout(() => setLoading(false), 1200);
  };

  return (
    <main
      className={`relative flex min-h-screen items-center justify-center overflow-hidden px-5 py-12 transition-colors duration-500 ${bg} ${text}`}
    >
      {/* Background Decorations */}
      <div className="pointer-events-none absolute -left-32 -top-32 h-[350px] w-[350px] rounded-full border-[25px] border-[#A7C4FF]/50 shadow-[0_0_30px_#6695ff]" />

      <div className="pointer-events-none absolute -right-32 top-[20%] h-64 w-64 rounded-full border border-white/80 shadow-[inset_5px_5px_15px_#c5d5ef,5px_5px_20px_#c5d5ef]" />

      <div className="pointer-events-none absolute -bottom-40 -left-32 h-80 w-80 rounded-full border-[20px] border-[#A7C4FF]/40" />

      <div className="pointer-events-none absolute -bottom-40 -right-40 h-[450px] w-[450px] rounded-full border-[25px] border-[#A7C4FF]/40" />

      {/* Theme Toggle */}
      <button
        onClick={() => setDark(!dark)}
        className={`absolute right-7 top-7 z-20 rounded-[22px] border border-white/60 p-4 ${bg} ${soft}`}
      >
        {dark ? <Sun size={23} /> : <Moon size={23} />}
      </button>

      {/* Login Container */}
      <motion.div
        initial={{ opacity: 0, y: 35 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.7, ease: "easeOut" }}
        className="relative z-10 w-full max-w-132.5"
      >
        {/* Logo */}
        <div className="mb-10 flex justify-center">
          <motion.div
            animate={{ y: [0, -7, 0] }}
            transition={{ duration: 4, repeat: Infinity }}
            className={`flex h-40 w-40 items-center justify-center rounded-[42px] border border-white/80 ${bg} shadow-[12px_12px_25px_#c2d0e8,-12px_-12px_25px_white]`}
          >
            <div className="flex h-24 w-24 items-center justify-center rounded-[30px] bg-gradient-to-br from-[#55C5FF] via-[#1267F5] to-[#202EDB] shadow-[0_10px_30px_#2469f5]">
              <Flame size={62} fill="white" stroke="white" />
            </div>
          </motion.div>
        </div>

        {/* Heading */}
        <div className="mb-10 text-center">
          <h1 className="text-4xl font-extrabold tracking-tight sm:text-5xl">
            Welcome Back
          </h1>
          <p
            className={`mt-4 text-sm font-medium tracking-[5px] sm:text-base ${muted}`}
          >
            Sign in to continue
          </p>
        </div>

        {/* Form */}
        <form onSubmit={handleLogin} className="space-y-6">
          {/* Email */}
          <div className={inputStyle}>
            <UserRound className={muted} size={27} />
            <input
              type="email"
              placeholder="Username or Email"
              required
              className={`w-full bg-transparent text-base outline-none placeholder:${muted} placeholder:text-[#7183A3]`}
            />
          </div>

          {/* Password */}
          <div className={inputStyle}>
            <LockKeyhole className={muted} size={27} />
            <input
              type={showPassword ? "text" : "password"}
              placeholder="Password"
              required
              className="w-full bg-transparent text-base outline-none placeholder:text-[#7183A3]"
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className={muted}
            >
              {showPassword ? <Eye size={24} /> : <EyeOff size={24} />}
            </button>
          </div>

          {/* Remember & Forgot */}
          <div className="flex flex-wrap items-center justify-between gap-3 px-1">
            <button
              type="button"
              onClick={() => setRemember(!remember)}
              className="flex items-center gap-3"
            >
              <span
                className={`flex h-7 w-7 items-center justify-center rounded-lg transition ${remember ? "bg-gradient-to-br from-[#38B9FF] to-[#1748E8] text-white shadow-[0_5px_12px_#5c91ff]" : `border border-white/80 ${bg} ${soft}`}`}
              >
                {remember && <Check size={19} strokeWidth={3} />}
              </span>
              <span className="text-sm font-medium">Remember Me</span>
            </button>

            <a
              href="/forgot-password"
              className="text-sm font-semibold text-[#1761E9] hover:underline"
            >
              Forgot Password?
            </a>
          </div>

          {/* Login Button */}
          <motion.button
            whileHover={{ scale: 1.025 }}
            whileTap={{ scale: 0.97 }}
            disabled={loading}
            type="submit"
            className="relative flex h-19 w-full items-center justify-center rounded-full border border-white/70 bg-gradient-to-r from-[#34B6FF] via-[#1760EB] to-[#2937E8] text-xl font-bold text-white shadow-[0_12px_25px_#477ef5,0_0_25px_#8cb6ff] transition disabled:opacity-70"
          >
            {loading ? "Signing in..." : "Login"}
            <span className="absolute right-3 flex h-14 w-14 items-center justify-center rounded-full bg-white/15 shadow-inner">
              <ArrowRight size={30} />
            </span>
          </motion.button>
        </form>

        {/* Divider */}
        <div
          className={`my-12 flex items-center gap-5 text-xs font-semibold tracking-[4px] ${muted}`}
        >
          <div className="h-0.5 flex-1 bg-[#8CA9D5]" />
          <span className="whitespace-nowrap">OR CONTINUE WITH</span>
          <div className="h-0.5 flex-1 bg-[#8CA9D5]" />
        </div>

        {/* Social Login */}
        <div className="flex justify-center gap-6">
          {[
            {
              name: "Google",
              icon: "G",
              color: "text-[#4285F4]",
              bg: "bg-white",
            },
            {
              name: "Discord",
              icon: "◈",
              color: "text-[#5865F2]",
              bg: "bg-white",
            },
            {
              name: "Facebook",
              icon: "f",
              color: "text-[#1877F2]",
              bg: "bg-white",
            },
          ].map((item) => (
            <motion.button
              key={item.name}
              type="button"
              whileHover={{ y: -5, scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              aria-label={`Continue with ${item.name}`}
              className={`flex h-22.5 w-22.5 items-center justify-center rounded-[27px] border border-white/80 ${item.bg} text-4xl font-extrabold ${item.color} shadow-[7px_8px_15px_#c2cfe5,-6px_-6px_15px_white]`}
            >
              {item.icon}
            </motion.button>
          ))}
        </div>

        {/* Footer */}
        <div
          className={`mt-16 text-center text-xs font-semibold tracking-[4px] ${muted}`}
        >
          PLAY&nbsp; • &nbsp;COMPETE&nbsp; • &nbsp;GROW TOGETHER
        </div>
      </motion.div>
    </main>
  );
}
