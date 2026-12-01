import React from "react";
import {Easing, interpolate} from "remotion";

type Cue = {from: number; to: number; text: string};
type Props = {id: string; frame: number; duration: number; cues: Cue[]; activeCue?: Cue; speaking: boolean};

const ink = "#38203e";
const go = (frame: number, from: number, to: number) =>
  interpolate(frame, [from, Math.max(from + 1, to)], [0, 1], {
    extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.inOut(Easing.cubic),
  });

export const DEMO_SCENES = ["hook", "test", "reveal"];

export const Scene: React.FC<Props> = ({id, frame, duration, cues, speaking}) => {
  if (!DEMO_SCENES.includes(id)) throw new Error(`Нет постановки для сцены ${id}`);
  const reveal = id === "reveal";
  const test = id === "test";
  const action = cues[1]?.from ?? Math.floor(duration * 0.55);
  const lift = reveal ? 1 : test ? go(frame, action, action + 13) : 0;
  const approach = test ? go(frame, 0, action) : reveal ? 1 : 0;
  const blink = ((frame + 11) % 83) > 77 ? 0.15 : 1;
  const jolt = reveal ? Math.sin(Math.min(frame, 21) / 21 * Math.PI) : 0;
  const slide = 18 * go(frame, 0, duration) - 9;
  const lean = (test ? 8 * approach : 0) - 6 * jolt;
  const boxX = 605 - 88 * approach;
  const armX = 96 + 87 * approach;
  const mouthY = speaking ? 9 + 5 * Math.abs(Math.sin(frame * 0.77)) : 5;
  return (
    <svg width={1080} height={1920} viewBox="0 0 1080 1920" aria-hidden="true">
      <defs>
        <linearGradient id="facts-sky" x2="0%" y2="100%"><stop stopColor="#b2abef"/><stop offset="1" stopColor="#f9d7ae"/></linearGradient>
        <radialGradient id="facts-glow"><stop stopColor="#fff8c3"/><stop offset="1" stopColor="#ffe78c" stopOpacity="0"/></radialGradient>
      </defs>
      <rect width="1080" height="1920" fill="url(#facts-sky)"/>
      <g transform={`translate(${slide * 0.4} 0)`} opacity=".34">
        <path d="M110 1100V470Q110 221 335 221T560 470V1100Z" fill="#fff0d3" stroke="#785caa" strokeWidth="17"/>
        <path d="M335 229V1090M118 550H550" stroke="#785caa" strokeWidth="13"/>
        <circle cx="864" cy="381" r="158" fill="#b175c3"/>
      </g>
      <path d="M0 1255Q520 1170 1080 1240V1920H0Z" fill="#e6a589"/>
      <g transform={`translate(${slide} ${reveal ? 28 : 0})`}>
        <ellipse cx="565" cy="1270" rx="532" ry="100" fill="#4a2743" opacity=".18"/>
        <path d="M55 1128L805 1062L1025 1174L215 1281Z" fill="#ffd089" stroke={ink} strokeWidth="12" strokeLinejoin="round"/>
        <path d="M215 1281L1025 1174V1230L216 1345L55 1194V1128Z" fill="#b06a69" stroke={ink} strokeWidth="12" strokeLinejoin="round"/>
        <ellipse cx={boxX + 122} cy="1133" rx="155" ry="47" fill="#5d3a4c" opacity=".28"/>
        <g transform={`translate(${boxX} 891)`} stroke={ink} strokeWidth="10" strokeLinejoin="round">
          <path d="M0 64L124 3L273 57L146 119Z" fill="#563777"/>
          <path d="M0 64L146 119V246L0 191Z" fill="#9d70cf"/>
          <path d="M146 119L273 57V188L146 246Z" fill="#7850b2"/>
          {lift > 0.65 && <>
            <circle cx="112" cy={42 - 176 * lift} r={176 * lift} fill="url(#facts-glow)" stroke="none"/>
            <g transform={`translate(112 ${66 - 206 * lift + 4 * Math.sin(frame * 0.18)})`}>
              <path d="M-18 52V95Q0 115 19 95V52Z" fill="#e48d45"/>
              <path d="M-41 14Q-41 -25 0 -26Q41 -25 41 14Q39 39 19 52H-18Q-41 37-41 14Z" fill="#fff4a3"/>
              <path d="M0 -48V-69M-52 -27L-67 -43M54 -26L70 -42" fill="none" stroke="#fbf3b5" strokeLinecap="round"/>
            </g>
          </>}
          <g transform={`translate(${140 * lift} ${-74 * lift}) rotate(${14 * lift} 273 57)`}>
            <path d="M-9 61L124 -5L284 52L147 124Z" fill="#d3a8e9"/>
            <path d="M-9 61L147 124L284 52V80L147 154L-9 90Z" fill="#ad80dc"/>
          </g>
        </g>
        <g transform={`translate(${test ? 323 : 285} ${850 - 17 * jolt + 3 * Math.sin(frame * .14)}) rotate(${lean})`} stroke={ink} strokeWidth="11" strokeLinecap="round" strokeLinejoin="round">
          <path d="M-68 212L-84 288H-128M39 222L55 287H95" fill="none"/>
          <path d="M-77 191Q-68 100 -24 95Q46 92 68 191Q42 242 -34 230Z" fill="#54ae97"/>
          <path d={`M44 144Q${(44 + armX) / 2} ${test ? 202 : 195} ${armX} ${test ? 161 : 148}`} stroke="#f5ae7e" strokeWidth="20" fill="none"/>
          <path d="M-60 151Q-107 183 -121 224" stroke="#f5ae7e" strokeWidth="20" fill="none"/>
          <ellipse cy="-37" rx="127" ry="138" fill="#fac297"/>
          <path d="M-117 -67Q-134 -167 -40 -177Q27 -229 84 -161Q152 -142 123 -61Q62 -60 40 -106Q9 -71 -24 -94Q-60 -53 -117 -67Z" fill="#543254"/>
          <path d="M-98 -119Q-126 -162 -109 -190Q-78 -197 -52 -166Z" fill="#f17c75"/>
          <g transform={`translate(9 -29) scale(1 ${blink})`} stroke="none">
            <ellipse cx="-47" rx="26" ry="33" fill="#fff7db"/>
            <ellipse cx="37" rx="26" ry="33" fill="#fff7db"/>
            <ellipse cx="-38" cy={reveal ? -6 : 4} rx="11" ry="16" fill={ink}/>
            <ellipse cx="46" cy={reveal ? -6 : 4} rx="11" ry="16" fill={ink}/>
          </g>
          <path d={`M-66 ${reveal ? -88 : -76}Q-50 -88 -30 -74M25 -76Q44 ${reveal ? -105 : -86} 65 -77`} fill="none" strokeWidth="7"/>
          <ellipse cx="13" cy="37" rx={reveal ? 20 : 14} ry={reveal ? mouthY + 6 : mouthY} fill={ink} stroke="none"/>
          <ellipse cx="-80" cy="19" rx="20" ry="10" fill="#ed8c83" stroke="none"/>
          <ellipse cx="83" cy="19" rx="20" ry="10" fill="#ed8c83" stroke="none"/>
        </g>
      </g>
      <path d={`M0 1705Q${590 - 2 * slide} 1630 1080 1740V1920H0Z`} opacity=".26" fill="#81395d"/>
    </svg>
  );
};
