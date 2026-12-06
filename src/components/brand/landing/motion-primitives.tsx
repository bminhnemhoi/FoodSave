"use client";

import { motion, useReducedMotion, useScroll, useSpring, type HTMLMotionProps } from "motion/react";
import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";

const noopSubscribe = () => () => {};

/** Đọc useReducedMotion sau khi hydrate xong để HTML server/client khớp tuyệt đối 100%. */
function useSafeReducedMotion(): boolean {
  const reduced = useReducedMotion();
  const hydrated = useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false,
  );
  return hydrated && Boolean(reduced);
}

/** Strong ease-out (Emil Kowalski curve) — responsive start, velvety settle. */
export const EASE_OUT = [0.23, 1, 0.32, 1] as const;

export const SPRING_SNAPPY = {
  type: "spring",
  stiffness: 380,
  damping: 30,
  mass: 0.8,
} as const;

/**
 * Hiệu ứng cuộn mượt bằng con lăn chuột / trackpad theo đúng cơ chế SmoothScroll.min.js
 * đang chạy trên foodbankvietnam.com (pulse-eased inertial scrolling ở 120/60fps).
 * Tự động nhường quyền cuộn khi mở modal hoặc đang cuộn bên trong vùng overflow riêng.
 */
export function SmoothWheelScroll() {
  useEffect(() => {
    if (typeof window === "undefined") return;

    const OPTIONS = {
      animationTime: 620, // ms — mượt, có quán tính rõ nét giống SmoothScroll.min.js trên foodbankvietnam.com
      stepSize: 105,
      pulseScale: 4,
      pulseNormalize: 1,
      accelerationDelta: 50,
      accelerationMax: 3,
    };

    interface QueueItem {
      y: number;
      lastY: number;
      start: number;
    }

    let queue: QueueItem[] = [];
    let pending = false;
    let lastScroll = Date.now();
    let dirY = 0;

    function pulse_(x: number): number {
      let val: number;
      const scaled = x * OPTIONS.pulseScale;
      if (scaled < 1) {
        val = scaled - (1 - Math.exp(-scaled));
      } else {
        const start = Math.exp(-1);
        const rem = scaled - 1;
        const expx = 1 - Math.exp(-rem);
        val = start + expx * (1 - start);
      }
      return val * OPTIONS.pulseNormalize;
    }

    function pulse(x: number): number {
      if (x >= 1) return 1;
      if (x <= 0) return 0;
      if (OPTIONS.pulseNormalize === 1) {
        OPTIONS.pulseNormalize /= pulse_(1);
      }
      return pulse_(x);
    }

    function hasScrollableParent(target: EventTarget | null): boolean {
      let el = target as HTMLElement | null;
      while (el && el !== document.body && el !== document.documentElement) {
        if (el.hasAttribute("data-smooth-scroll-ignore")) return true;
        const style = window.getComputedStyle(el);
        const overflowY = style.overflowY;
        if ((overflowY === "auto" || overflowY === "scroll") && el.scrollHeight > el.clientHeight + 2) {
          return true;
        }
        el = el.parentElement;
      }
      return false;
    }

    function step() {
      const now = Date.now();
      let delta = 0;

      for (let i = 0; i < queue.length; i++) {
        const item = queue[i];
        const elapsed = now - item.start;
        const finished = elapsed >= OPTIONS.animationTime;
        const position = pulse(finished ? 1 : elapsed / OPTIONS.animationTime);

        const y = Math.round(item.y * position - item.lastY);
        delta += y;
        item.lastY += y;

        if (finished) {
          queue.splice(i, 1);
          i--;
        }
      }

      if (delta !== 0) {
        window.scrollTo({ top: Math.max(0, window.scrollY + delta), behavior: "instant" });
      }

      if (queue.length > 0) {
        window.requestAnimationFrame(step);
      } else {
        pending = false;
      }
    }

    function onWheel(event: WheelEvent) {
      if (event.defaultPrevented || event.ctrlKey || event.metaKey) return;
      if (document.body.style.overflow === "hidden") return;
      if (hasScrollableParent(event.target)) return;

      let deltaY = event.deltaY;
      if (event.deltaMode === 1) {
        deltaY *= 38;
      } else if (event.deltaMode === 2) {
        deltaY *= window.innerHeight;
      }
      if (Math.abs(deltaY) < 0.5) return;

      event.preventDefault();

      const isFineTrackpad = Math.abs(deltaY) < 36;
      let scaledY = isFineTrackpad
        ? deltaY * 1.25
        : (Math.sign(deltaY) * Math.min(Math.abs(deltaY), 180) * OPTIONS.stepSize) / 110;

      const now = Date.now();
      const elapsed = now - lastScroll;
      lastScroll = now;

      if (!isFineTrackpad && elapsed < OPTIONS.accelerationDelta) {
        const factor = Math.min(OPTIONS.accelerationMax, Math.max(1, (1 + 50 / Math.max(1, elapsed)) / 2));
        scaledY *= factor;
      }

      const nextDir = scaledY > 0 ? 1 : -1;
      if (dirY !== nextDir) {
        dirY = nextDir;
        queue = [];
      }

      queue.push({ y: scaledY, lastY: 0, start: now });

      if (!pending) {
        pending = true;
        window.requestAnimationFrame(step);
      }
    }

    // Smooth glide cho các liên kết nội trang (#cach-hoat-dong, #tac-dong, #cau-hoi-thuong-gap)
    function onAnchorClick(event: MouseEvent) {
      const target = (event.target as HTMLElement | null)?.closest?.(
        "a[href^='#']",
      ) as HTMLAnchorElement | null;
      if (!target) return;
      const id = target.getAttribute("href")?.slice(1);
      if (!id) return;
      const dest = document.getElementById(id);
      if (!dest) return;
      event.preventDefault();
      queue = [];
      pending = false;
      const headerOffset = 110;
      const targetY = Math.max(0, dest.getBoundingClientRect().top + window.scrollY - headerOffset);
      window.scrollTo({ top: targetY, behavior: "smooth" });
    }

    window.addEventListener("wheel", onWheel, { passive: false });
    document.addEventListener("click", onAnchorClick);
    return () => {
      window.removeEventListener("wheel", onWheel);
      document.removeEventListener("click", onAnchorClick);
      queue = [];
      pending = false;
    };
  }, []);

  return null;
}

/** Thanh tiến độ cuộn mảnh màu vàng thương hiệu (#FFBC38) gắn đáy header (GPU scaleX). */
export function ScrollProgressBar() {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 180,
    damping: 28,
    restDelta: 0.001,
  });

  return (
    <motion.div
      aria-hidden
      style={{ scaleX, transformOrigin: "0% 50%" }}
      className="pointer-events-none h-[4px] w-full bg-[#FFBC38] motion-reduce:hidden"
    />
  );
}

/**
 * Hiệu ứng cuộn đa hướng (fadeInUp / fadeInDown / fadeInLeft / fadeInRight)
 * mô phỏng nhịp chuyển động cuộn trang của foodbankvietnam.com trên GPU (chỉ transform + opacity).
 */
export function Reveal({
  children,
  delay = 0,
  direction = "up",
  distance = 32,
  className,
}: {
  children: ReactNode;
  delay?: number;
  direction?: "up" | "down" | "left" | "right";
  distance?: number;
  className?: string;
}) {
  const reduced = useSafeReducedMotion();

  const initialOffset =
    direction === "up"
      ? { x: 0, y: distance }
      : direction === "down"
        ? { x: 0, y: -distance }
        : direction === "left"
          ? { x: -distance, y: 0 }
          : { x: distance, y: 0 };

  return (
    <motion.div
      initial={{ opacity: 0, ...initialOffset }}
      whileInView={{ opacity: 1, x: 0, y: 0 }}
      viewport={{ once: true, amount: 0.14 }}
      transition={{ duration: reduced ? 0 : 0.72, delay: reduced ? 0 : delay, ease: EASE_OUT }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

/**
 * Số liệu tự tăng mượt từ 0 khi cuộn vào màn hình (chuẩn counterup.min.js / foodbankvietnam.com & GFN).
 * Luôn bắt đầu từ 0 trước khi vào khung nhìn và chạy đều 2,1 giây bằng requestAnimationFrame + easeOutCubic
 * để người xem thấy rõ từng chữ số tăng dần, kể cả khi dữ liệu Supabase nạp bất đồng bộ.
 */
export function CountUpNumber({
  value,
  decimals = 0,
  prefix = "",
  suffix = "",
  duration = 2100,
  locale = "vi-VN",
  className,
}: {
  value: number;
  decimals?: number;
  prefix?: string;
  suffix?: string;
  duration?: number;
  locale?: "vi-VN" | "en-US";
  className?: string;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const [inView, setInView] = useState(false);
  const [display, setDisplay] = useState<number>(0);

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setInView(true);
            observer.disconnect();
            break;
          }
        }
      },
      { threshold: 0.2, rootMargin: "0px 0px -40px 0px" },
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!inView || value <= 0) return;

    let rafId = 0;
    const startTime = performance.now();
    const totalMs = Math.max(800, duration);

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / totalMs);
      // easeOutCubic — rõ nhịp tăng dần ngay từ đầu rồi hạ êm ở cuối
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(value * eased);

      if (progress < 1) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        setDisplay(value);
      }
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [inView, value, duration]);

  const shown = value <= 0 ? 0 : display;
  const formatted = shown.toLocaleString(locale, {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });

  return (
    <span ref={ref} className={className} style={{ fontVariantNumeric: "tabular-nums" }}>
      {prefix}
      {formatted}
      {suffix}
    </span>
  );
}

/** Ảnh thực phẩm cắt nền trang trí trôi nhẹ kiểu foodbanking.org/vi (GPU-only). */
export function FloatingCutout({
  src,
  alt = "",
  className,
  delay = 0,
  direction = "up",
}: {
  src: string;
  alt?: string;
  className?: string;
  delay?: number;
  direction?: "up" | "left" | "right";
}) {
  const reduced = useSafeReducedMotion();
  const initialX = direction === "left" ? -28 : direction === "right" ? 28 : 0;
  const initialY = direction === "up" ? 24 : 0;

  return (
    <motion.div
      aria-hidden={alt === "" ? true : undefined}
      initial={reduced ? false : { opacity: 0, x: initialX, y: initialY, scale: 0.95 }}
      whileInView={{ opacity: 1, x: 0, y: 0, scale: 1 }}
      viewport={{ once: true, amount: 0.12 }}
      transition={{ duration: reduced ? 0 : 0.8, delay: reduced ? 0 : delay, ease: EASE_OUT }}
      className={`pointer-events-none z-30 select-none ${className ?? ""}`}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={src}
        alt={alt}
        loading="lazy"
        decoding="async"
        style={{ animationDelay: `${(delay * 5).toFixed(2)}s` }}
        className="fs-cutout-breathe block h-auto w-full drop-shadow-[0_6px_8px_rgba(7,31,33,0.16)] drop-shadow-[0_18px_20px_rgba(7,31,33,0.28)]"
      />
    </motion.div>
  );
}

/** Container cho lưới thẻ xuất hiện nối tiếp nhau (stagger choreography). */
export function StaggerGroup({
  children,
  className,
  as = "div",
  ariaLabel,
}: {
  children: ReactNode;
  className?: string;
  as?: "div" | "ul";
  ariaLabel?: string;
}) {
  const reduced = useSafeReducedMotion();
  const variants = {
    hidden: {},
    visible: {
      transition: {
        staggerChildren: reduced ? 0 : 0.09,
        delayChildren: reduced ? 0 : 0.04,
      },
    },
  };

  if (as === "ul") {
    return (
      <motion.ul
        aria-label={ariaLabel}
        variants={variants}
        initial={reduced ? false : "hidden"}
        whileInView="visible"
        viewport={{ once: true, amount: 0.14 }}
        className={className}
      >
        {children}
      </motion.ul>
    );
  }

  return (
    <motion.div
      aria-label={ariaLabel}
      variants={variants}
      initial={reduced ? false : "hidden"}
      whileInView="visible"
      viewport={{ once: true, amount: 0.14 }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

/** Phần tử con trong StaggerGroup với lực nâng khi hover và phản hồi nhấn nhẹ. */
export function StaggerCard({
  children,
  className,
  as = "div",
  interactive = true,
  ...rest
}: {
  children: ReactNode;
  className?: string;
  as?: "div" | "li";
  interactive?: boolean;
} & Omit<HTMLMotionProps<"div">, "children" | "className">) {
  const reduced = useSafeReducedMotion();
  const itemVariants = {
    hidden: { opacity: 0, y: 24, scale: 0.985 },
    visible: {
      opacity: 1,
      y: 0,
      scale: 1,
      transition: { duration: 0.56, ease: EASE_OUT },
    },
  };

  const hoverProps =
    interactive && !reduced
      ? {
          whileHover: { y: -4, transition: SPRING_SNAPPY },
          whileTap: { scale: 0.985, transition: { duration: 0.12 } },
        }
      : {};

  if (as === "li") {
    return (
      <motion.li variants={itemVariants} {...hoverProps} className={className}>
        {children}
      </motion.li>
    );
  }

  return (
    <motion.div variants={itemVariants} {...hoverProps} className={className} {...rest}>
      {children}
    </motion.div>
  );
}

/** Nút / link nhấn mượt có phản hồi xúc giác (scale 0.97 khi nhấn). */
export function Pressable({ children, className }: { children: ReactNode; className?: string }) {
  const reduced = useSafeReducedMotion();
  return (
    <motion.div
      whileHover={reduced ? undefined : { y: -1.5, transition: SPRING_SNAPPY }}
      whileTap={reduced ? undefined : { scale: 0.97, transition: { duration: 0.1 } }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

/** Thanh tiến độ chạy mượt bằng scaleX khi vào viewport (GPU-only). */
export function AnimatedProgressBar({ label, value, max }: { label: string; value: number; max: number }) {
  const reduced = useSafeReducedMotion();
  const safeMax = Math.max(1, max);
  const ratio = Math.min(1, Math.max(value > 0 ? 0.06 : 0, value / safeMax));

  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={safeMax}
      aria-valuenow={value}
      className="h-3 w-full overflow-hidden rounded-full bg-[#E6DFD0]"
    >
      <motion.div
        initial={reduced ? { scaleX: ratio } : { scaleX: 0 }}
        whileInView={{ scaleX: ratio }}
        viewport={{ once: true, amount: 0.4 }}
        transition={{ duration: 1.1, ease: EASE_OUT }}
        style={{ transformOrigin: "0% 50%" }}
        className="h-full w-full rounded-full bg-[#0E5B60]"
      />
    </div>
  );
}
