"use client";

import { motion, useReducedMotion } from "motion/react";
import { useId } from "react";

/**
 * Đường biên địa lý Việt Nam độ phân giải 50m (Natural Earth, public domain),
 * chiếu Equirectangular phủ trọn đất liền + Phú Quốc + Côn Đảo + Cát Bà
 * cùng tọa độ thực của Quần đảo Hoàng Sa và Quần đảo Trường Sa trên viewBox 560×680.
 */
const VIETNAM_LAND_PATH =
  "M95.6,538 L96.3,539.8 L96,544.3 L94.6,548.6 L95,550.5 L93.9,551.7 L91.5,543.6 L88.4,540.1 L87.7,538.7 L89.5,538.8 L92.7,536.6 L94.3,536.5 L95.6,538 Z M238.7,115.5 L237,115.8 L232.7,115.9 L229,119.4 L226.4,120.8 L222.4,122 L218.1,124 L216.9,127.4 L216.8,129.9 L216.1,132.7 L209.1,136.7 L207.2,136.3 L205.9,134.8 L203.8,135.1 L202.4,135.9 L200.8,135.8 L198.9,136.7 L196.5,136.4 L194.3,135.1 L193,134.8 L191.5,134.8 L191.2,136.3 L193.5,142.2 L194.1,144.9 L186.6,152.8 L187.5,157.9 L185.4,161.8 L181,165 L172.5,173.1 L168.8,173.3 L165.9,175.1 L159.7,188.5 L159.6,193 L158.6,196.4 L158.8,199.6 L156.1,205.9 L153.3,208.6 L152.6,212.1 L156.7,219.2 L157.1,220.4 L159.5,224.3 L160.6,227 L162.4,229.7 L168.9,236.8 L171.8,238.9 L175.3,240.4 L181.6,246.8 L184.8,250.8 L183.3,253.6 L184,259.5 L179.5,257.7 L180,258.4 L185.4,261.6 L193.4,272.8 L200.4,278.4 L207.5,284.7 L209.7,290.7 L216.1,294.6 L223.2,300.4 L222.9,301.7 L224.8,303.2 L229.6,306.3 L232.5,309.5 L233.6,312.5 L235.4,313 L237.4,312.3 L239.4,312 L240.8,312.2 L242.9,315.6 L245.9,318.6 L247.4,321.3 L248.5,321 L249.5,321.4 L249.8,323.7 L250.2,325.2 L254.2,329.6 L256.1,333.8 L260.9,340.6 L264.4,344.4 L266.9,346.6 L269.8,348.4 L272.6,355.9 L274.1,362.7 L277.2,370.3 L279.4,373.6 L279.5,379.8 L281.4,386.2 L283.3,390.5 L283.9,394.9 L284.5,397.1 L285.3,398.8 L287.4,406.3 L286.9,409.7 L285.4,406.3 L285.6,416.4 L286.9,421.7 L286.3,428.2 L287.7,430.5 L290.1,437.8 L291.9,440.5 L291.7,449.5 L292.6,454 L290.3,451.3 L288.6,448.2 L286.4,449.9 L284.4,452.3 L287.5,461.9 L283.9,461 L284.2,474 L285.7,477.1 L285.8,478.5 L285.4,480.3 L284.4,478.4 L284.2,476.4 L283.6,476.8 L283.7,477.9 L282.5,480.2 L282.1,483 L283.4,485.4 L283.6,487.3 L282.7,489.5 L281.2,492 L277.8,492.3 L277,497 L275.9,502 L269.8,502.8 L265.4,507.2 L259.9,508.9 L255,513.3 L249.7,517.3 L246.2,517.8 L243.2,518.7 L239.8,525.4 L234,526.2 L223.8,531.7 L220.3,534.3 L217.2,535.4 L212.7,537.7 L211.7,536.9 L210.2,534.9 L206.3,533.9 L204.4,531.7 L203.9,528.8 L203.3,527.7 L202.5,529.3 L201.9,536.1 L201.2,537.6 L199.5,538.3 L196.2,536.3 L193.1,532.5 L188.7,535.1 L190,535.5 L192.1,535.3 L193.6,535.9 L195,538.5 L194.9,539.9 L194.2,541.6 L190,541.8 L184.5,541.3 L183.5,541.5 L188.5,544 L193.2,545.5 L195.2,547.1 L195.2,548.4 L192.6,550.5 L190.6,553.1 L190.6,554.8 L190.5,556.6 L188.3,558.1 L186.9,557.8 L182.9,555.1 L171.5,544.4 L173.2,547.4 L185.1,559.6 L187.1,563.6 L187.4,566.4 L186.2,567.9 L184.2,569.6 L180.3,569.7 L173.9,565.1 L163.8,554.3 L160.3,552.8 L170.6,565.2 L172.3,568.2 L174,571.7 L173.5,573.8 L172.6,575.7 L148.2,587.3 L144.6,592.2 L141.7,598.4 L136.9,601.8 L134,604.9 L125.9,606.6 L121.5,606.1 L126.1,600.4 L123.2,598.3 L123.1,583.8 L124.2,567.8 L126.3,559.8 L129.4,557.8 L133.2,556.6 L133.3,554.9 L133,553 L130.9,550.2 L128.6,549 L125.2,548.4 L122.6,545.1 L120.6,545.2 L117.5,546.4 L115.7,544.9 L115,542.7 L112.1,539.9 L108.9,537.2 L110.3,536.8 L112.1,535.2 L113.9,533.2 L118.5,532.9 L123.1,533 L124.4,532.5 L126.2,530.4 L129.3,527.7 L131.6,526.1 L132.1,524.9 L131.2,522.1 L130.7,519.1 L131.5,518.2 L135.7,518.7 L140.3,520.1 L141.4,520.7 L144,517.1 L144.7,516.6 L146.4,516.7 L151,516 L155.4,515 L157.5,515.2 L159.5,517.6 L161.1,520 L161.9,520.2 L164.2,519.2 L166.1,520.4 L170.1,522.5 L172.5,522.6 L171.3,517.8 L172.6,514.3 L172.4,513.4 L170.1,511.8 L162.5,505.5 L161.2,503.6 L161.4,500.7 L161.1,496.3 L160.4,493.6 L160.6,492 L161,490.7 L162.4,490.2 L163.8,490 L164.9,488.9 L166.7,486 L170.2,486.3 L175.2,487.9 L178.9,488.9 L181.1,488.7 L181.6,488.3 L181.5,486.7 L181.8,480.2 L181.6,478.8 L184.8,478.1 L189.6,478 L192.1,477.6 L194.5,474.8 L200.6,473.9 L205,470.1 L208.9,466.3 L210.9,465.3 L213.3,464.6 L215.2,464.7 L217.5,466.9 L219.4,465.6 L221.6,463 L222.8,460.4 L223.4,456.3 L223,450 L221.8,445 L220.7,441.3 L220.5,437.7 L223.1,430.2 L225.3,422.2 L224.8,419 L222.5,413.9 L220,407.8 L217.4,401.1 L216.4,400.1 L215.6,398.2 L215.2,396 L216.3,389.1 L216.4,386.8 L219.5,383.7 L221.2,380.1 L222.7,376.1 L222.1,374 L221.9,369.7 L222.3,367.7 L221.6,366 L220.7,363.6 L221.3,362 L223.4,360.6 L224.7,358.3 L226.3,355.6 L227,353.1 L225.9,351 L223.8,347.9 L219.9,345.1 L215.5,341.5 L213.3,339.3 L211.6,337 L210,334.4 L209.2,332.3 L210,330.9 L216.3,327.8 L217.5,326.6 L218.1,324.9 L217.6,323.2 L215.9,322.2 L214,321.6 L211.1,319.6 L205.7,314.2 L203.2,312.9 L200.6,311.4 L199.2,309.7 L197.6,305.2 L197,304.8 L195.5,306.2 L193.6,307.6 L192,307.4 L190.5,306.1 L189.8,304.4 L188.2,302 L186.5,300.1 L186,293.6 L185.7,291.5 L184.9,288.5 L183.5,287.5 L182.1,286.7 L178.7,281.3 L176.3,278.6 L166.7,271 L165.5,269.8 L162.9,266.7 L158.4,262.3 L155.2,258.8 L152.8,255.1 L151.7,251.9 L151.4,249.4 L148.8,245.9 L146.6,242.9 L144.5,242 L142.1,241.6 L139.9,239.9 L135.8,235.9 L134.1,233.4 L133,231.7 L133,229.9 L134,227 L135.2,225.4 L135.2,224.1 L134.1,223 L129.6,221.1 L119.5,218.3 L115.7,216.1 L112.2,213.3 L109.6,211.4 L97.2,203.4 L93.5,202 L90.2,200.6 L89.3,199.2 L89.4,197.9 L90.8,196.9 L94.2,194.8 L95.5,192.5 L95.1,189.4 L93.7,186.2 L94.4,185.1 L95.5,185 L97.9,184.9 L102.8,184.7 L113.2,187.6 L114.8,187.3 L120.5,182.1 L122.6,179 L123.1,176.4 L124.2,174.8 L127.2,172.1 L127.3,169.6 L125.8,166.4 L124.3,165.1 L123,164.6 L118.8,165 L118,164.3 L117.5,161.8 L117.3,160.3 L115.9,158.6 L111.4,157.1 L107.6,156.7 L106.7,156 L108.2,154.3 L110.8,152.7 L112.7,151.7 L114.3,150 L114.6,148.2 L112.7,146.6 L110.1,144.9 L106,141.6 L100.4,138.1 L97,136.9 L95.1,137 L88.9,140.1 L85.6,142 L82.8,145.5 L79.9,146.3 L76.9,144.8 L73.6,143.2 L64.3,140.8 L60.4,138.9 L52.4,127.1 L51.2,124.7 L51.9,122 L52.5,118.1 L53.3,115.5 L54.7,113.1 L55.1,111 L54.8,108.9 L53.6,107.7 L52.1,107.3 L51,106.9 L49.9,104.1 L49.2,104.5 L48.2,107.8 L47,109 L45.5,109.6 L44.2,109.1 L43.5,107.8 L43.1,105.5 L42.3,102.4 L41.3,100.4 L37.9,98.4 L36.2,95.8 L31,90 L26.7,86 L24.7,82.4 L26.4,81 L28.7,79.1 L31.1,76 L33.8,72.2 L34.9,69.9 L35.7,68.9 L37.2,68.3 L38.9,68.6 L41.9,70.2 L46.4,72.1 L50.4,74.5 L52,76.8 L54.2,79.1 L56,79.8 L56.8,79.6 L59.4,77.9 L61.6,76.2 L61.7,74.3 L63.7,72.5 L66.4,69.7 L67.6,67.7 L68.6,67.5 L69.7,68.1 L73.9,74.1 L74.7,74.4 L75.9,73.5 L77.5,68.9 L79.3,67.1 L80,67.5 L90.1,76.3 L91.1,76.3 L92.2,75.9 L92.9,74.5 L93.7,71.5 L95.2,68.2 L98.5,66.4 L101,66 L102,67.6 L104.2,69.7 L106.9,70 L112.5,66.2 L114.4,65.6 L116.4,65.7 L118.4,65.5 L120.3,64.1 L122.4,62.2 L123.1,58.4 L123.5,55 L124.9,53.6 L126.6,52.7 L129.7,51.4 L136.8,48.1 L138.6,46.5 L139.9,45.7 L142.7,47.1 L146,49.8 L148,51.9 L149.3,54.2 L149.9,56 L155.2,57.6 L158.5,60 L160.7,61.7 L162.9,61.6 L165.1,61.2 L166.5,59.7 L169,59.7 L171.9,59.9 L173.2,60.5 L175.6,63.7 L176.7,64.2 L178.9,64 L183,62.8 L186.3,62.3 L189.3,63.6 L195.1,67.2 L193.4,69.8 L192.2,72.6 L189.7,74.5 L187.8,75 L186.6,77.7 L186.1,81.8 L186.8,83.8 L188.2,84.5 L189.8,85.8 L190.4,87.6 L190.7,91.6 L190.6,96.1 L190.8,97.6 L192,97.3 L193.2,96.8 L195.6,97.5 L198.5,98.6 L200.4,99.8 L202,99.7 L203.3,100.8 L203.8,103.1 L205.4,104.6 L209.6,107.5 L213.1,107.8 L216,111.7 L219,110.4 L220.4,112.1 L226.6,111.5 L230.9,109.9 L232.5,110.3 L236.4,113.5 L238.7,115.5 Z M189.1,602.9 L188.1,603 L187.3,602.2 L190.6,599.7 L190.3,601.3 L190.4,602.2 L189.1,602.9 Z M209.2,537.7 L206.2,540 L206,538.1 L208.6,536.8 L209.6,535.9 L210.2,535.9 L209.2,537.7 Z M198.2,141.8 L197.8,142.5 L195.9,140.7 L194.7,140 L195.6,137.5 L197.8,140.2 L198.2,141.8 Z M225.2,126.6 L219.9,131.3 L217.9,131.2 L219.7,125.8 L220.5,124.6 L223.7,126.4 L225.2,126.6 Z M222.2,137.6 L220.1,138.6 L217.7,138.5 L220.6,136.6 L222.1,134.3 L223.3,133.5 L223.3,135.5 L222.2,137.6 Z M204.2,144.4 L202.7,144.6 L199.8,141.5 L201.4,139.8 L204.7,141 L205.5,141.7 L205.4,142.4 L204.6,143.9 L204.2,144.4 Z";

const HOANG_SA_ISLANDS = [
  { x: 371.5, y: 305.8, r: 4.5 },
  { x: 397.2, y: 294.4, r: 5.2 },
  { x: 411.8, y: 302.0, r: 4.0 },
  { x: 356.9, y: 332.4, r: 3.6 },
  { x: 404.5, y: 321.0, r: 3.8 },
];

const TRUONG_SA_ISLANDS = [
  { x: 382.5, y: 604.1, r: 4.2 },
  { x: 419.2, y: 568.0, r: 4.8 },
  { x: 470.4, y: 499.6, r: 4.2 },
  { x: 466.8, y: 541.4, r: 5.0 },
  { x: 481.4, y: 556.6, r: 3.8 },
  { x: 514.4, y: 526.2, r: 3.6 },
  { x: 448.5, y: 594.6, r: 4.0 },
  { x: 488.7, y: 598.4, r: 3.8 },
];

const HUBS = [
  { name: "Hà Nội", x: 161.0, y: 133.7, dx: -12, anchor: "end" as const },
  { name: "Đà Nẵng", x: 247.0, y: 322.9, dx: 12, anchor: "start" as const },
  { name: "TP.HCM", x: 192.1, y: 523.2, dx: 12, anchor: "start" as const },
  { name: "Cần Thơ", x: 157.3, y: 551.3, dx: -12, anchor: "end" as const },
];

/**
 * Hero Vietnam Photo Mask — hình dáng Việt Nam (đất liền + Phú Quốc + Côn Đảo +
 * Quần đảo Hoàng Sa & Trường Sa) lồng ảnh cộng đồng FoodSave, hiệu ứng thở nhẹ hiện đại.
 */
export function VietnamPhotoMask({
  imageSrc = "/images/chia-suat-an.jpg",
  imageAlt = "Trao nhận suất ăn cộng đồng tại Việt Nam",
}: {
  imageSrc?: string;
  imageAlt?: string;
}) {
  const clipId = useId();
  const reduced = useReducedMotion();

  return (
    <motion.div
      animate={reduced ? undefined : { y: [0, -7, 0], scale: [1, 1.018, 1] }}
      transition={{ duration: 7.5, repeat: Infinity, ease: "easeInOut" }}
      className="relative mx-auto w-full max-w-[33rem] select-none"
    >
      <svg
        viewBox="0 0 560 680"
        role="img"
        aria-label={`${imageAlt} — Bản đồ Việt Nam gồm đất liền, Quần đảo Hoàng Sa và Quần đảo Trường Sa`}
        className="h-auto w-full drop-shadow-[0_24px_48px_rgb(19_38_30_/_0.14)]"
      >
        <defs>
          <clipPath id={clipId}>
            <path d={VIETNAM_LAND_PATH} />
            {HOANG_SA_ISLANDS.map((isl, i) => (
              <circle key={`hs-c-${i}`} cx={isl.x} cy={isl.y} r={isl.r + 3} />
            ))}
            {TRUONG_SA_ISLANDS.map((isl, i) => (
              <circle key={`ts-c-${i}`} cx={isl.x} cy={isl.y} r={isl.r + 3} />
            ))}
          </clipPath>
        </defs>

        {/* Bóng nước bản đồ mờ phía sau tạo chiều sâu */}
        <path d={VIETNAM_LAND_PATH} fill="#EAE4D7" transform="translate(14, 14)" opacity={0.75} />

        {/* Ảnh thật lồng trong hình dáng Việt Nam */}
        <g clipPath={`url(#${clipId})`}>
          <image href={imageSrc} x="0" y="20" width="560" height="640" preserveAspectRatio="xMidYMid slice" />
          <rect x="0" y="0" width="560" height="680" fill="#13261E" opacity="0.06" />
        </g>

        {/* Viền mảnh sắc nét quanh đất liền */}
        <path d={VIETNAM_LAND_PATH} fill="none" stroke="#FAF9F6" strokeWidth="2.5" strokeLinejoin="round" />

        {/* Quần đảo Hoàng Sa */}
        <g>
          <circle
            cx={386}
            cy={310}
            r={44}
            fill="#E09F24"
            fillOpacity="0.08"
            stroke="#D89B2B"
            strokeWidth="1.2"
            strokeDasharray="4 4"
          />
          {HOANG_SA_ISLANDS.map((isl, i) => (
            <circle
              key={`hs-${i}`}
              cx={isl.x}
              cy={isl.y}
              r={isl.r}
              fill="#D89B2B"
              stroke="#FAF9F6"
              strokeWidth="1.4"
            />
          ))}
          <text
            x={386}
            y={372}
            textAnchor="middle"
            className="fill-[#4A5B53] font-sans text-[13px] font-semibold tracking-wide"
          >
            Quần đảo Hoàng Sa
          </text>
        </g>

        {/* Quần đảo Trường Sa */}
        <g>
          <ellipse
            cx={454}
            cy={554}
            rx={82}
            ry={66}
            fill="#1B6B47"
            fillOpacity="0.08"
            stroke="#1B6B47"
            strokeWidth="1.2"
            strokeDasharray="4 4"
          />
          {TRUONG_SA_ISLANDS.map((isl, i) => (
            <circle
              key={`ts-${i}`}
              cx={isl.x}
              cy={isl.y}
              r={isl.r}
              fill="#1B6B47"
              stroke="#FAF9F6"
              strokeWidth="1.4"
            />
          ))}
          <text
            x={454}
            y={640}
            textAnchor="middle"
            className="fill-[#4A5B53] font-sans text-[13px] font-semibold tracking-wide"
          >
            Quần đảo Trường Sa
          </text>
        </g>

        {/* Điểm sáng nhịp thở tại 3 trung tâm lớn */}
        {HUBS.slice(0, 3).map((hub, i) => (
          <g key={hub.name}>
            {!reduced ? (
              <motion.circle
                cx={hub.x}
                cy={hub.y}
                r={12}
                fill="#F7BE38"
                initial={{ opacity: 0.45, scale: 0.8 }}
                animate={{ opacity: [0.45, 0, 0.45], scale: [0.8, 1.8, 0.8] }}
                transition={{ duration: 3.2, delay: i * 0.8, repeat: Infinity, ease: "easeInOut" }}
                style={{ transformOrigin: `${hub.x}px ${hub.y}px` }}
              />
            ) : null}
            <circle cx={hub.x} cy={hub.y} r={5.5} fill="#FAF9F6" stroke="#D89B2B" strokeWidth="2.5" />
          </g>
        ))}
      </svg>
    </motion.div>
  );
}

/**
 * Bản đồ Việt Nam gradient vàng-hổ phách → xanh ngọc (khối Quỹ Suất treo & Tác động),
 * có đầy đủ đất liền, Phú Quốc, Côn Đảo, Quần đảo Hoàng Sa & Quần đảo Trường Sa.
 */
export function VietnamImpactMap() {
  const gradId = useId();
  const dotsId = useId();
  const reduced = useReducedMotion();

  return (
    <motion.div
      animate={reduced ? undefined : { y: [0, -5, 0] }}
      transition={{ duration: 8, repeat: Infinity, ease: "easeInOut" }}
      className="relative mx-auto w-full max-w-[30rem] select-none"
    >
      <svg
        viewBox="0 0 560 680"
        role="img"
        aria-label="Bản đồ mạng lưới tác động FoodSave tại Việt Nam, bao gồm Quần đảo Hoàng Sa và Quần đảo Trường Sa"
        className="h-auto w-full"
      >
        <defs>
          <linearGradient id={gradId} x1="0%" y1="0%" x2="85%" y2="100%">
            <stop offset="0%" stopColor="#E0A229" />
            <stop offset="52%" stopColor="#6D934A" />
            <stop offset="100%" stopColor="#1B6B47" />
          </linearGradient>
          <pattern id={dotsId} x="0" y="0" width="14" height="14" patternUnits="userSpaceOnUse">
            <circle cx="2" cy="2" r="1.4" fill="#D8D2C5" opacity="0.65" />
          </pattern>
        </defs>

        {/* Nền lưới chấm halftone nhẹ kiểu biên tập */}
        <ellipse cx="290" cy="340" rx="255" ry="290" fill={`url(#${dotsId})`} />

        {/* Đất liền + Phú Quốc + Côn Đảo + Cát Bà */}
        <path
          d={VIETNAM_LAND_PATH}
          fill={`url(#${gradId})`}
          stroke="#FAF9F6"
          strokeWidth="2"
          strokeLinejoin="round"
        />

        {/* Quần đảo Hoàng Sa */}
        <g>
          <circle
            cx={386}
            cy={310}
            r={42}
            fill="#E0A229"
            fillOpacity="0.12"
            stroke="#D89B2B"
            strokeWidth="1.2"
            strokeDasharray="4 4"
          />
          {HOANG_SA_ISLANDS.map((isl, i) => (
            <circle
              key={`ihs-${i}`}
              cx={isl.x}
              cy={isl.y}
              r={isl.r}
              fill="#D89B2B"
              stroke="#FAF9F6"
              strokeWidth="1.3"
            />
          ))}
          <text
            x={386}
            y={370}
            textAnchor="middle"
            className="fill-[#4A5B53] font-sans text-[13px] font-semibold"
          >
            Quần đảo Hoàng Sa
          </text>
        </g>

        {/* Quần đảo Trường Sa */}
        <g>
          <ellipse
            cx={454}
            cy={554}
            rx={80}
            ry={64}
            fill="#1B6B47"
            fillOpacity="0.12"
            stroke="#1B6B47"
            strokeWidth="1.2"
            strokeDasharray="4 4"
          />
          {TRUONG_SA_ISLANDS.map((isl, i) => (
            <circle
              key={`its-${i}`}
              cx={isl.x}
              cy={isl.y}
              r={isl.r}
              fill="#1B6B47"
              stroke="#FAF9F6"
              strokeWidth="1.3"
            />
          ))}
          <text
            x={454}
            y={638}
            textAnchor="middle"
            className="fill-[#4A5B53] font-sans text-[13px] font-semibold"
          >
            Quần đảo Trường Sa
          </text>
        </g>

        {/* Điểm sáng kết nối tại các thành phố */}
        {HUBS.map((hub, i) => (
          <g key={hub.name}>
            {!reduced ? (
              <motion.circle
                cx={hub.x}
                cy={hub.y}
                r={11}
                fill="#FFFFFF"
                initial={{ opacity: 0.6, scale: 0.7 }}
                animate={{ opacity: [0.6, 0, 0.6], scale: [0.7, 2.0, 0.7] }}
                transition={{ duration: 3.4, delay: i * 0.65, repeat: Infinity, ease: "easeInOut" }}
                style={{ transformOrigin: `${hub.x}px ${hub.y}px` }}
              />
            ) : null}
            <circle cx={hub.x} cy={hub.y} r={5} fill="#FFFFFF" stroke="#13261E" strokeWidth="2" />
            <text
              x={hub.x + hub.dx}
              y={hub.y + 4}
              textAnchor={hub.anchor}
              className="fill-[#13261E] font-sans text-[13px] font-bold"
            >
              {hub.name}
            </text>
          </g>
        ))}
      </svg>
    </motion.div>
  );
}
